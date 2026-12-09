/**
 * Cena do sorteio (17k; arte da 16c): um palco com os potes de vidro, a bolinha aberta mostrando o
 * papel com o time sorteado e os grupos (ou os confrontos) se preenchendo ao lado, com o time do
 * técnico em destaque. Nos grupos, sai um time de cada grupo por vez (um pote por rodada); no
 * mata-mata, um confronto por vez. O sorteio já foi feito pelo motor; a cena só mostra. Sempre com
 * "Pular" (Esc); com menos movimento, aparece tudo de uma vez.
 */
import { useEffect, useState } from "react";
import { clubeOuSelecao, type Mundo } from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { usePreferencias } from "../opcoes/preferencias";
import type { Sorteio } from "./useComemoracoes";

const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function CenaDoSorteio({
  sorteio,
  mundo,
  onFechar,
}: {
  sorteio: Sorteio;
  mundo: Mundo;
  onFechar: () => void;
}) {
  const parado = usePreferencias().menosMovimento;
  // A ordem em que os times aparecem: um de cada grupo por vez, ou um confronto por vez.
  const grupos = sorteio.grupos ?? [];
  const chaves = sorteio.chaves ?? [];
  const maior = Math.max(0, ...grupos.map((g) => g.length));
  const ordem: string[] = grupos.length
    ? Array.from({ length: maior }, (_, k) =>
        grupos.map((g) => g[k]).filter((x): x is string => !!x),
      ).flat()
    : chaves.map((_, i) => String(i));
  const [saidos, setSaidos] = useState(parado ? ordem.length : 0);
  const fim = saidos >= ordem.length;
  const ultimo = ordem[saidos - 1];
  const doDestaque = grupos.length
    ? ultimo === sorteio.destaque
    : chaves[Number(ultimo)]?.includes(sorteio.destaque);
  useEffect(() => {
    if (fim) return;
    // O time do técnico segura a tela um pouco mais.
    const espera = window.setTimeout(
      () => setSaidos((n) => n + 1),
      doDestaque ? 1400 : grupos.length ? 260 : 650,
    );
    return () => window.clearTimeout(espera);
  }, [saidos, fim, doDestaque, grupos.length]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Enter") return;
      if (fim) onFechar();
      else setSaidos(ordem.length);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fim, onFechar, ordem.length]);

  const visiveis = new Set(ordem.slice(0, saidos));
  // Potes: nos grupos, um por rodada (a 1ª linha de cada grupo é o pote 1); no mata-mata, um só.
  const porPote = grupos.length || 1;
  const potes = grupos.length ? maior : 1;
  const poteAtual = Math.min(potes - 1, Math.floor(Math.max(0, saidos - 1) / porPote));
  const restantesNoPote = (k: number) =>
    grupos.length
      ? Math.max(0, Math.min(porPote, (k + 1) * porPote - saidos))
      : Math.max(0, ordem.length - saidos) * 2;
  const nomeDe = (id: string) => clubeOuSelecao(mundo, id)?.nomeCurto ?? mundo.pais(id)?.nome ?? id;
  // O papel da última bolinha: o time (nos grupos) ou o confronto (no mata-mata).
  const papel = ultimo
    ? grupos.length
      ? {
          times: [ultimo],
          onde: t("Grupo {letra}", {
            letra: LETRAS[grupos.findIndex((g) => g.includes(ultimo))] ?? "",
          }),
        }
      : { times: chaves[Number(ultimo)] ?? [], onde: t("Confronto {n}", { n: Number(ultimo) + 1 }) }
    : undefined;
  const meuGrupo = grupos.findIndex((g) => g.includes(sorteio.destaque));
  const meuConfronto = chaves.findIndex((ch) => ch.includes(sorteio.destaque));
  const jaSaiu = grupos.length
    ? visiveis.has(sorteio.destaque)
    : meuConfronto >= 0 && visiveis.has(String(meuConfronto));
  const situacao = !jaSaiu
    ? t("Seu time ainda não saiu.")
    : grupos.length
      ? t("Seu time caiu no Grupo {letra}.", { letra: LETRAS[meuGrupo] ?? "" })
      : t("Seu adversário: {adversario}.", {
          adversario: nomeDe(chaves[meuConfronto]?.find((x) => x !== sorteio.destaque) ?? ""),
        });

  const time = (id: string, aparece: boolean) => {
    const clube = clubeOuSelecao(mundo, id);
    const meu = id === sorteio.destaque;
    return (
      <li
        key={id}
        className={`flex h-7 items-center gap-2 text-sm ${aparece ? "sorteio-sai" : ""} ${meu && aparece ? "font-bold text-white" : aparece ? "text-cal" : "text-[#6f82a8]"}`}
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
          style={{ background: aparece && clube ? clube.cores.primaria : "rgba(255,255,255,0.12)" }}
        />
        <span className="truncate">{aparece ? nomeDe(id) : t("a sortear")}</span>
      </li>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Sorteio")}
      className="fixed inset-0 z-50 overflow-auto bg-[#050a18]"
    >
      <Palco />
      <div className="relative mx-auto flex min-h-full max-w-[1280px] flex-col gap-5 p-5 lg:p-8">
        <header className="flex flex-col gap-1">
          <span className="text-sm font-bold text-[#9fc2ff]">
            {t("{competicao} · sorteio: {fase}", {
              competicao: sorteio.competicao,
              fase: t(sorteio.fase),
            })}
          </span>
          <h2 className="font-placar text-4xl leading-none font-black">
            {fim
              ? t("Sorteio encerrado")
              : grupos.length
                ? t("Pote {pote} · bolinha {n} de {total}", {
                    pote: poteAtual + 1,
                    n: Math.max(1, saidos - poteAtual * porPote),
                    total: porPote,
                  })
                : t("Bolinha {n} de {total}", { n: Math.max(1, saidos), total: ordem.length })}
          </h2>
        </header>

        <div className="flex flex-1 flex-wrap gap-6">
          <div className="relative flex min-h-[380px] flex-[1_1_520px] flex-col justify-end">
            {papel && (
              <div
                key={ultimo}
                role="status"
                className="sorteio-sai absolute top-6 left-1/2 flex w-[290px] -translate-x-1/2 -rotate-3 items-center gap-3.5 rounded-md bg-gradient-to-b from-[#fffdf4] to-[#ece4c8] px-5 py-4 text-[#0c1620] shadow-[0_22px_40px_rgba(0,0,0,0.55)]"
              >
                {papel.times.map((id) => {
                  const clube = clubeOuSelecao(mundo, id);
                  return clube ? (
                    <Escudo
                      key={id}
                      clube={clube}
                      tamanho={papel.times.length > 1 ? 34 : 50}
                      relevo
                    />
                  ) : null;
                })}
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-xs font-bold text-[#5a6470]">{papel.onde}</span>
                  <span className="font-placar text-3xl leading-[0.95] font-black uppercase">
                    {papel.times.map(nomeDe).join(" x ")}
                  </span>
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-end justify-center gap-4 pb-2">
              {Array.from({ length: Math.min(potes, 8) }, (_, k) => (
                <Pote
                  key={k}
                  rotulo={potes > 1 ? t("Pote {n}", { n: k + 1 }) : t("Pote")}
                  bolinhas={restantesNoPote(k)}
                  ativo={!fim && k === poteAtual}
                />
              ))}
            </div>
          </div>

          <section
            aria-label={grupos.length ? t("Grupos") : t("Confrontos")}
            className="flex flex-[1_1_420px] flex-col gap-3 rounded-2xl bg-[#09122ae0] p-4 shadow-[0_0_0_1px_rgba(159,194,255,0.18),0_22px_40px_rgba(0,0,0,0.5)]"
          >
            {grupos.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                {grupos.map((g, i) => (
                  <div
                    key={i}
                    className={`flex flex-col gap-1 rounded-[10px] px-3 py-2 ${
                      i === meuGrupo && jaSaiu
                        ? "bg-canarinho/10 shadow-[0_0_0_2px_var(--color-canarinho)]"
                        : "bg-white/[0.04]"
                    }`}
                  >
                    <span className="text-xs font-bold text-[#9fc2ff]">
                      {t("Grupo {letra}", { letra: LETRAS[i] ?? String(i + 1) })}
                    </span>
                    <ol className="flex flex-col">{g.map((id) => time(id, visiveis.has(id)))}</ol>
                  </div>
                ))}
              </div>
            ) : (
              <ol className="grid gap-2">
                {chaves.map(([a, b], i) => {
                  const aparece = visiveis.has(String(i));
                  const meu = i === meuConfronto && aparece;
                  return (
                    <li
                      key={i}
                      className={`grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[10px] px-3 py-1.5 ${meu ? "bg-canarinho/10 shadow-[0_0_0_2px_var(--color-canarinho)]" : "bg-white/[0.04]"}`}
                    >
                      <ul>{time(a, aparece)}</ul>
                      <span className="font-placar text-lg text-[#6f82a8]">x</span>
                      <ul>{time(b, aparece)}</ul>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        <footer className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-[#c9d4dc]">{situacao}</span>
          {fim ? (
            <button
              type="button"
              autoFocus
              className="ml-auto rounded-[10px] bg-gradient-to-b from-[#ffd95e] to-[#e0ac17] px-6 py-3 font-bold text-[#0c1620] shadow-[0_5px_0_-1px_#9c7a0e]"
              onClick={onFechar}
            >
              {t("Continuar")}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="ml-auto rounded-[10px] bg-gradient-to-b from-[#ffd95e] to-[#e0ac17] px-5 py-3 font-bold text-[#0c1620] shadow-[0_5px_0_-1px_#9c7a0e]"
                onClick={() => setSaidos((n) => Math.min(ordem.length, n + 1))}
              >
                {t("Próxima bolinha")}
              </button>
              <button
                type="button"
                className="rounded-full border border-white/30 bg-[#09122ae0] px-5 py-2.5 font-bold text-white"
                onClick={() => setSaidos(ordem.length)}
              >
                {t("Pular (Esc)")}
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}

/** O palco: fundo azul com fachos de luz e o piso de LED (também nas cenas do calendário). */
export function Palco() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
      viewBox="0 0 1280 760"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="palco-fundo" cx="0.38" cy="0.15" r="0.9">
          <stop offset="0" stopColor="#1b2f63" />
          <stop offset="0.55" stopColor="#0a1430" />
          <stop offset="1" stopColor="#050a18" />
        </radialGradient>
        <linearGradient id="palco-luz" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9c8ff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#a9c8ff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="palco-piso" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e1b3d" />
          <stop offset="1" stopColor="#060c1e" />
        </linearGradient>
      </defs>
      <rect width="1280" height="760" fill="url(#palco-fundo)" />
      <polygon points="150,0 230,0 380,560 0,560" fill="url(#palco-luz)" />
      <polygon points="420,0 500,0 700,560 300,560" fill="url(#palco-luz)" />
      <polygon points="0,560 1280,560 1280,760 0,760" fill="url(#palco-piso)" />
      <g stroke="#2d4b8f" strokeOpacity="0.35" strokeWidth="1.5">
        <path d="M0 600 H1280 M0 650 H1280 M0 710 H1280" />
        <path d="M120 560 L60 760 M300 560 L270 760 M480 560 L480 760 M660 560 L690 760 M840 560 L900 760 M1020 560 L1110 760" />
      </g>
    </svg>
  );
}

/** Lugares das bolinhas dentro do pote (até 8 aparecem). */
const BOLINHAS: [number, number][] = [
  [-18, 26],
  [6, 32],
  [28, 20],
  [-6, 8],
  [16, 0],
  [0, -16],
  [-22, -8],
  [24, -12],
];

/** Pote de vidro com as bolinhas que ainda faltam. */
function Pote({ rotulo, bolinhas, ativo }: { rotulo: string; bolinhas: number; ativo: boolean }) {
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 140 150" width="120" height="128" aria-hidden="true">
        <defs>
          <radialGradient id="pote-vidro" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="0.6" stopColor="#bcd4ff" stopOpacity="0.08" />
            <stop offset="1" stopColor="#bcd4ff" stopOpacity="0.18" />
          </radialGradient>
          <radialGradient id="pote-bolinha" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.7" stopColor="#d9dee6" />
            <stop offset="1" stopColor="#8c96a6" />
          </radialGradient>
        </defs>
        <ellipse cx="70" cy="142" rx="56" ry="8" fill="#000" fillOpacity="0.5" />
        <path d="M30 142 H110 L116 128 H24 Z" fill="#1d2c52" />
        <circle
          cx="70"
          cy="68"
          r="56"
          fill="url(#pote-vidro)"
          stroke={ativo ? "#f4c430" : "#cfe0ff"}
          strokeOpacity={ativo ? 0.9 : 0.5}
          strokeWidth={ativo ? 3 : 2}
        />
        {BOLINHAS.slice(0, Math.min(8, bolinhas)).map(([x, y], i) => (
          <circle key={i} cx={70 + x} cy={68 + y} r="11" fill="url(#pote-bolinha)" />
        ))}
        <path
          d="M36 36 Q50 20 72 16"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.6"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
      <figcaption className={`text-sm font-bold ${ativo ? "text-canarinho" : "text-[#9fb6e6]"}`}>
        {rotulo}
      </figcaption>
    </figure>
  );
}
