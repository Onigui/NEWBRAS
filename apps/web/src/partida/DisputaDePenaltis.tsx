/**
 * Disputa de pênaltis cobrança a cobrança (17k): o batedor, a bola indo para um canto, o goleiro
 * pulando e o resultado, com o placar das cobranças de cada time. O motor já decidiu tudo (os
 * eventos "disputa-penaltis"); a tela só escolhe, de forma fixa para cada cobrança, o canto e o
 * pulo, sem mexer no resultado. Sempre com "Pular"; com menos movimento, sem animação.
 */
import { useEffect, useState } from "react";
import type { Clube } from "@newbras/data";
import type { Evento, LadoCampo, TimePartida } from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { usePreferencias } from "../opcoes/preferencias";

type Canto = 0 | 1 | 2;
type Desfecho = "gol" | "defesa" | "fora" | "trave";

interface Cobranca {
  lado: LadoCampo;
  jogador: string;
  convertido: boolean;
  placar: [number, number];
  canto: Canto;
  pulo: Canto;
  desfecho: Desfecho;
}

/** Número fixo a partir de um texto (o mesmo jogo mostra sempre a mesma cobrança). */
function hash(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function cobrancasDa(eventos: readonly Evento[]): Cobranca[] {
  return eventos
    .filter((e) => e.tipo === "disputa-penaltis" && e.time && e.jogador)
    .map((e, i) => {
      const h = hash(`${i}:${e.jogador}`);
      const canto = (h % 3) as Canto;
      const convertido = e.valor === 1;
      // Gol: o goleiro erra o canto quase sempre (ou acerta e não alcança). Perdido: defesa,
      // para fora ou na trave.
      const resto = (h >>> 3) % 100;
      const desfecho: Desfecho = convertido
        ? "gol"
        : resto < 60
          ? "defesa"
          : resto < 85
            ? "fora"
            : "trave";
      const pulo: Canto =
        desfecho === "defesa" || (convertido && resto < 30)
          ? canto
          : (((canto + 1 + ((h >>> 9) % 2)) % 3) as Canto);
      return {
        lado: e.time as LadoCampo,
        jogador: e.jogador as string,
        convertido,
        placar: (e.placar ?? [0, 0]) as [number, number],
        canto,
        pulo,
        desfecho,
      };
    });
}

const X_DO_CANTO = [22, 50, 78];
const TEXTO: Record<Desfecho, string> = {
  gol: t("GOL!"),
  defesa: t("Defendeu!"),
  fora: t("Para fora!"),
  trave: t("Na trave!"),
};

export function DisputaDePenaltis({
  eventos,
  jogadores,
  nomes,
  clubes,
  onFechar,
}: {
  eventos: readonly Evento[];
  jogadores: Map<string, TimePartida["jogadores"][number]>;
  nomes: Record<LadoCampo, string>;
  clubes: Record<LadoCampo, Clube | undefined>;
  onFechar: () => void;
}) {
  const parado = usePreferencias().menosMovimento;
  const cobrancas = cobrancasDa(eventos);
  // Quantas cobranças já foram mostradas; a última está "voando" até o resultado aparecer.
  const [vistas, setVistas] = useState(parado ? cobrancas.length : 0);
  const [voou, setVoou] = useState(parado);
  const fim = vistas >= cobrancas.length && voou;
  useEffect(() => {
    if (fim) return;
    const espera = window.setTimeout(
      () => {
        if (!voou && vistas > 0) setVoou(true);
        else {
          setVistas((v) => Math.min(cobrancas.length, v + 1));
          setVoou(false);
        }
      },
      !voou && vistas > 0 ? 900 : 1500,
    );
    return () => window.clearTimeout(espera);
  }, [vistas, voou, fim, cobrancas.length]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (fim) onFechar();
        else {
          setVistas(cobrancas.length);
          setVoou(true);
        }
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fim, onFechar, cobrancas.length]);

  const atual = vistas > 0 ? cobrancas[vistas - 1] : undefined;
  const mostradas = cobrancas.slice(0, voou ? vistas : Math.max(0, vistas - 1));
  const placar = mostradas.at(-1)?.placar ?? [0, 0];
  const linha = (lado: LadoCampo) => {
    const minhas = cobrancas.filter((x) => x.lado === lado);
    const feitas = mostradas.filter((x) => x.lado === lado);
    return Array.from({ length: Math.max(5, minhas.length) }, (_, i) => feitas[i]);
  };
  const final = cobrancas.at(-1)?.placar ?? [0, 0];
  const vencedor = final[0] > final[1] ? nomes.casa : nomes.fora;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Disputa de pênaltis")}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex w-full max-w-2xl flex-col gap-3 rounded-md border-2 border-placar-borda bg-placar p-4">
        <h2 className="text-center font-placar text-3xl font-black text-canarinho">
          {t("Disputa de pênaltis")}
        </h2>
        {(["casa", "fora"] as const).map((lado) => (
          <div key={lado} className="flex items-center gap-2">
            {clubes[lado] && <Escudo clube={clubes[lado]} tamanho={28} />}
            <span className="w-40 truncate font-bold">{nomes[lado]}</span>
            <span className="flex gap-1.5" aria-hidden="true">
              {linha(lado).map((x, i) => (
                <span
                  key={i}
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ${
                    !x
                      ? "border border-white/30"
                      : x.convertido
                        ? "bg-[#7ed37a] text-placar"
                        : "bg-[#ff6b5b] text-placar"
                  }`}
                >
                  {x ? (x.convertido ? "✓" : "✕") : ""}
                </span>
              ))}
            </span>
            <span className="ml-auto font-placar text-2xl font-black tabular-nums">
              {lado === "casa" ? placar[0] : placar[1]}
            </span>
          </div>
        ))}
        {!parado && atual && (
          <figure className="flex flex-col items-center gap-1">
            <svg viewBox="0 0 100 60" className="w-full max-w-md" aria-hidden="true">
              <rect x="0" y="0" width="100" height="60" fill="#2f7d3a" />
              {/* Rede e traves. */}
              <rect x="10" y="8" width="80" height="30" fill="#ffffff14" />
              {Array.from({ length: 16 }, (_, i) => (
                <line
                  key={`v${i}`}
                  x1={10 + i * 5}
                  y1="8"
                  x2={10 + i * 5}
                  y2="38"
                  stroke="#ffffff22"
                  strokeWidth="0.3"
                />
              ))}
              {Array.from({ length: 6 }, (_, i) => (
                <line
                  key={`h${i}`}
                  x1="10"
                  y1={8 + i * 5}
                  x2="90"
                  y2={8 + i * 5}
                  stroke="#ffffff22"
                  strokeWidth="0.3"
                />
              ))}
              <path d="M10 38 V8 H90 V38" fill="none" stroke="#fff" strokeWidth="1.6" />
              <line x1="0" y1="38" x2="100" y2="38" stroke="#ffffff88" strokeWidth="0.4" />
              {/* Goleiro: começa no meio e pula para o canto escolhido. */}
              <g
                className="transition-transform duration-500 ease-out"
                style={{
                  transform: voou
                    ? `translate(${X_DO_CANTO[atual.pulo]! - 50}px, ${atual.pulo === 1 ? -4 : 6}px) rotate(${atual.pulo === 0 ? -55 : atual.pulo === 2 ? 55 : 0}deg)`
                    : "none",
                  transformOrigin: "50px 30px",
                  transformBox: "view-box",
                }}
              >
                <rect x="47" y="20" width="6" height="14" rx="2" fill="#f4c430" />
                <circle cx="50" cy="17" r="3" fill="#e8c39e" />
                <line
                  x1="47"
                  y1="23"
                  x2="42"
                  y2="18"
                  stroke="#f4c430"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <line
                  x1="53"
                  y1="23"
                  x2="58"
                  y2="18"
                  stroke="#f4c430"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>
              {/* Bola: da marca do pênalti até o canto (ou para fora, ou na trave). */}
              <circle
                r="2.2"
                fill="#fff"
                stroke="#222"
                strokeWidth="0.4"
                className="transition-all duration-700 ease-out"
                style={{
                  cx: voou
                    ? atual.desfecho === "trave"
                      ? atual.canto === 2
                        ? 89.5
                        : 10.5
                      : X_DO_CANTO[atual.canto]! +
                        (atual.desfecho === "fora"
                          ? atual.canto === 0
                            ? -18
                            : atual.canto === 2
                              ? 18
                              : 0
                          : 0)
                    : 50,
                  cy: voou ? (atual.desfecho === "fora" && atual.canto === 1 ? 3 : 24) : 54,
                }}
              />
            </svg>
            <figcaption className="text-center">
              <span className="font-bold">{jogadores.get(atual.jogador)?.nome ?? ""}</span>{" "}
              <span className="text-suave">({nomes[atual.lado]})</span>
              <span
                className={`ml-2 font-placar text-2xl font-black ${voou ? (atual.convertido ? "text-[#7ed37a]" : "text-[#ff6b5b]") : "invisible"}`}
                aria-live="polite"
              >
                {TEXTO[atual.desfecho]}
              </span>
            </figcaption>
          </figure>
        )}
        {parado && (
          <ol className="text-sm">
            {cobrancas.map((x, i) => (
              <li key={i}>
                {nomes[x.lado]}: {jogadores.get(x.jogador)?.nome ?? ""} —{" "}
                {x.convertido ? t("converteu") : t("perdeu")}
              </li>
            ))}
          </ol>
        )}
        {fim && (
          <p className="text-center font-placar text-2xl font-black text-canarinho">
            {t("{time} vence nos pênaltis por {a} a {b}.", {
              time: vencedor,
              a: Math.max(final[0], final[1]),
              b: Math.min(final[0], final[1]),
            })}
          </p>
        )}
        <div className="flex justify-center gap-2">
          {fim ? (
            <button
              type="button"
              autoFocus
              className="rounded bg-canarinho px-4 py-1.5 font-bold text-placar"
              onClick={onFechar}
            >
              {t("Continuar")}
            </button>
          ) : (
            <button
              type="button"
              className="rounded bg-white/10 px-4 py-1.5 font-bold hover:bg-white/20"
              onClick={() => {
                setVistas(cobrancas.length);
                setVoou(true);
              }}
            >
              {t("Pular (Esc)")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
