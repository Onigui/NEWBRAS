/**
 * Mapas do jogo (16c), na tela depois do jogo: o mapa de calor (onde cada jogador, ou o time todo,
 * passou o jogo) e o mapa de passes (de onde para onde, certos em verde e errados em vermelho).
 * Sempre no quadro de quem ataca para a direita, para os dois tempos ficarem juntos.
 */
import { useMemo, useState } from "react";
import {
  MAPA_COLUNAS,
  MAPA_LINHAS,
  type JogadorPartida,
  type LadoCampo,
  type ResultadoPartida,
  type TimePartida,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { MarcacoesCampo } from "../components/Pitch";

const L = 105;
const W = 68;
const tela = (y: number) => W - y;

/** Cor da célula pela fração do máximo: do amarelo transparente ao vermelho. */
function corDoCalor(f: number): string {
  const r = 255;
  const g = Math.round(220 - 170 * f);
  const b = Math.round(60 - 40 * f);
  return `rgba(${r},${g},${b},${Math.min(0.85, 0.12 + f * 0.8)})`;
}

export function Mapas({
  resultado,
  times,
  porId,
  inicial,
  jogadorInicial = "",
}: {
  resultado: ResultadoPartida;
  times: Record<LadoCampo, TimePartida>;
  porId: ReadonlyMap<string, JogadorPartida>;
  inicial: LadoCampo;
  /** Abre já nos mapas de um jogador (clicado nas notas). */
  jogadorInicial?: string;
}) {
  const mapas = resultado.mapas;
  const [lado, setLado] = useState<LadoCampo>(
    resultado.jogadores.find((e) => e.id === jogadorInicial)?.time ?? inicial,
  );
  const [tipo, setTipo] = useState<"calor" | "passes">("calor");
  const [jogador, setJogador] = useState<string>(jogadorInicial);
  const jogaram = useMemo(
    () =>
      resultado.jogadores
        .filter((e) => e.time === lado && e.minutos > 0)
        .sort((a, b) => b.minutos - a.minutos),
    [resultado, lado],
  );
  if (!mapas) return <p className="text-sm text-suave">{t("Sem mapas para este jogo.")}</p>;
  const ids = jogador ? [jogador] : jogaram.map((e) => e.id);

  // Calor: soma das células de quem está selecionado. No time todo, sem os goleiros, que ficariam
  // com o vermelho todo para eles.
  const soma = new Array<number>(MAPA_COLUNAS * MAPA_LINHAS).fill(0);
  for (const id of ids)
    if (jogador || porId.get(id)?.posicao !== "G")
      mapas.calor[id]?.forEach((n, i) => (soma[i]! += n));
  const maximo = Math.max(1, ...soma);
  const passes = mapas.passes.filter((p) => p.time === lado && (!jogador || p.de === jogador));
  const certos = passes.filter((p) => p.certo).length;
  const cw = L / MAPA_COLUNAS;
  const ch = W / MAPA_LINHAS;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {(["casa", "fora"] as const).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={lado === l}
            onClick={() => {
              setLado(l);
              setJogador("");
            }}
            className={`rounded-full px-3 py-1 text-sm ${lado === l ? "bg-canarinho font-bold text-placar" : "bg-aba text-[#c9d4dc]"}`}
          >
            {times[l].nome}
          </button>
        ))}
        <span className="ml-auto flex rounded-lg bg-fundo p-0.5">
          {(
            [
              ["calor", t("Calor")],
              ["passes", t("Passes")],
            ] as const
          ).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tipo === id}
              onClick={() => setTipo(id)}
              className={`rounded-md px-3 py-1 text-sm font-bold ${tipo === id ? "bg-aba text-white" : "text-suave"}`}
            >
              {nome}
            </button>
          ))}
        </span>
      </div>
      <div role="group" aria-label={t("Jogador")} className="flex flex-wrap gap-1.5">
        {[
          { id: "", nome: t("Time todo"), minutos: 0 },
          ...jogaram.map((e) => ({
            id: e.id,
            nome: porId.get(e.id)?.nome ?? e.id,
            minutos: e.minutos,
          })),
        ].map((x) => (
          <button
            key={x.id || "time"}
            type="button"
            aria-pressed={jogador === x.id}
            onClick={() => setJogador(x.id)}
            className={`rounded-lg border px-2.5 py-1 text-xs ${
              jogador === x.id
                ? "border-canarinho bg-canarinho font-bold text-placar"
                : "border-placar-borda bg-fundo text-[#c9d4dc] hover:text-white"
            }`}
          >
            {x.nome}
            {x.id && <span className="ml-1 opacity-60">{x.minutos}'</span>}
          </button>
        ))}
      </div>
      <svg
        viewBox={`-3 -3 ${L + 6} ${W + 6}`}
        className="w-full rounded-lg"
        role="img"
        aria-label={
          tipo === "calor"
            ? t("Mapa de calor, atacando para a direita")
            : t("Mapa de passes, atacando para a direita")
        }
      >
        <defs>
          <filter id="mapa-borrao" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
          <marker
            id="mapa-ponta"
            viewBox="0 0 6 6"
            refX="5"
            refY="3"
            markerWidth="4"
            markerHeight="4"
            orient="auto"
          >
            <path d="M0 0 L6 3 L0 6 Z" fill="context-stroke" />
          </marker>
        </defs>
        <MarcacoesCampo />
        {tipo === "calor" ? (
          <g filter="url(#mapa-borrao)">
            {soma.map((n, i) => {
              if (!n) return null;
              const col = i % MAPA_COLUNAS;
              const lin = Math.floor(i / MAPA_COLUNAS);
              return (
                <rect
                  key={i}
                  x={col * cw}
                  y={tela((lin + 1) * ch)}
                  width={cw}
                  height={ch}
                  fill={corDoCalor(n / maximo)}
                />
              );
            })}
          </g>
        ) : (
          <g strokeLinecap="round">
            {passes.map((p, i) => (
              <line
                key={i}
                x1={p.x1}
                y1={tela(p.y1)}
                x2={p.x2}
                y2={tela(p.y2)}
                stroke={p.certo ? "#7ed37a" : "#ff6b5c"}
                strokeOpacity={jogador ? 0.9 : 0.35}
                strokeWidth={jogador ? 0.55 : 0.3}
                markerEnd={jogador ? "url(#mapa-ponta)" : undefined}
              />
            ))}
          </g>
        )}
        <text x={L - 1} y={W + 2.4} textAnchor="end" fontSize="2.2" fill="#c9d4dc">
          {t("Ataca para a direita")} →
        </text>
      </svg>
      <p className="text-xs text-suave">
        {tipo === "calor"
          ? t(
              "Quanto mais vermelho, mais tempo ali. Os dois tempos juntos, sempre atacando para a direita.",
            )
          : t("{certos} de {total} passes certos ({pct}%). Verde: certo; vermelho: errado.", {
              certos,
              total: passes.length,
              pct: passes.length ? Math.round((certos / passes.length) * 100) : 0,
            })}
      </p>
    </div>
  );
}
