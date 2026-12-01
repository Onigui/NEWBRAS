/**
 * Placas da partida (etapa 16c): o que a TV mostra por cima do jogo. O cartão com o jogador punido,
 * a placa do quarto árbitro com os acréscimos, a placa de substituição, o gol com o autor, a lesão e
 * o pênalti. Uma de cada vez, embaixo, sem cobrir o campo; com menos movimento, aparecem paradas.
 */
import { useEffect, useState } from "react";
import type { Clube } from "@newbras/data";
import type { Evento, JogadorPartida, LadoCampo } from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";

/** Quanto cada placa fica na tela, em ms (a partida espera por ela, ver usePartidaAoVivo). */
export const DURACAO_DAS_PLACAS: Partial<Record<Evento["tipo"], number>> = {
  "cartao-amarelo": 2600,
  "cartao-vermelho": 3200,
  acrescimo: 3200,
  substituicao: 2800,
  gol: 3400,
  "gol-contra": 3400,
  lesao: 2600,
  penalti: 2200,
};

const DURACAO = DURACAO_DAS_PLACAS;

/** Na velocidade rápida as placas (e a espera por elas) ficam mais curtas; na lenta, mais longas. */
export const FATOR_DA_PLACA: Record<"lenta" | "normal" | "rapida", number> = {
  lenta: 1.2,
  normal: 1,
  rapida: 0.6,
};

/** Muitos lances de uma vez: o técnico pulou, as placas ficam de fora. */
const PULO = 25;

interface Placa {
  id: number;
  ev: Evento;
}

export function Placas({
  eventos,
  jogadores,
  clubes,
  nomes,
  noCampo = false,
  velocidade = "normal",
}: {
  /** Velocidade da partida: a placa dura o mesmo tempo que a partida espera por ela. */
  velocidade?: "lenta" | "normal" | "rapida";
  /** Por cima do mini-campo (embaixo dele); sem o campo (modo clássico), embaixo da tela. */
  noCampo?: boolean;
  eventos: readonly Evento[];
  jogadores: ReadonlyMap<string, JogadorPartida>;
  clubes: Record<LadoCampo, Clube | undefined>;
  nomes: Record<LadoCampo, string>;
}) {
  const [fila, setFila] = useState<Placa[]>([]);
  const [vistos, setVistos] = useState(eventos.length);

  // Lances novos viram placas (ajuste de estado durante a renderização).
  if (eventos.length !== vistos) {
    const novos = eventos.slice(vistos);
    setVistos(eventos.length);
    if (novos.length <= PULO) {
      // O índice do lance na lista é o id da placa.
      const placas = novos
        .map((ev, i) => ({ id: vistos + i, ev }))
        .filter((p) => DURACAO[p.ev.tipo] !== undefined);
      if (placas.length) setFila((f) => [...f, ...placas].slice(-4));
    }
  }

  const atual = fila[0];
  useEffect(() => {
    if (!atual) return;
    const fim = setTimeout(
      () => setFila((f) => f.slice(1)),
      (DURACAO[atual.ev.tipo] ?? 2500) * FATOR_DA_PLACA[velocidade],
    );
    return () => clearTimeout(fim);
  }, [atual, velocidade]);

  if (!atual) return null;
  const { ev } = atual;
  const j = ev.jogador ? jogadores.get(ev.jogador) : undefined;
  const outro = ev.outro ? jogadores.get(ev.outro) : undefined;
  const clube = ev.time ? clubes[ev.time] : undefined;
  const time = ev.time ? nomes[ev.time] : "";
  const minuto = ev.acrescimo ? `${ev.minuto}+${ev.acrescimo}'` : `${ev.minuto}'`;
  const quem = (x: JogadorPartida | undefined) =>
    x ? `${x.numero !== undefined ? `${x.numero} ` : ""}${x.nome}` : "";

  return (
    <div
      key={atual.id}
      className={`placa-da-partida pointer-events-none ${noCampo ? "absolute bottom-10" : "fixed bottom-6"} left-1/2 z-40 -translate-x-1/2 ${ev.tipo === "gol" || ev.tipo === "gol-contra" ? "placa-atrasada" : ""}`}
      role="status"
      aria-live="polite"
    >
      {(ev.tipo === "cartao-amarelo" || ev.tipo === "cartao-vermelho") && (
        <div className="flex items-center gap-4 rounded-md border-2 border-placar-borda bg-placar/95 px-5 py-3 shadow-2xl">
          <span
            className={`placa-cartao block h-16 w-11 rounded-[4px] shadow-lg ${ev.tipo === "cartao-amarelo" ? "bg-[#ffd400]" : "bg-[#e3262f]"}`}
            aria-hidden
          />
          <div>
            <p className="font-placar text-lg text-suave">
              {ev.tipo === "cartao-amarelo" ? t("Cartão amarelo") : t("Cartão vermelho")} {minuto}
            </p>
            <p className="flex items-center gap-2 font-placar text-3xl leading-none font-bold">
              {clube && <Escudo clube={clube} tamanho={26} />}
              {quem(j)}
            </p>
            <p className="text-xs text-suave">{time}</p>
          </div>
        </div>
      )}
      {ev.tipo === "acrescimo" && (
        <div className="flex flex-col items-center rounded-md border-4 border-[#2b2b2b] bg-[#0a0a0a] px-6 py-2 shadow-2xl">
          <span className="text-[11px] tracking-wide text-[#9ad08a]">{t("Acréscimos")}</span>
          <span className="placa-led font-placar text-6xl leading-none font-black text-[#3cff5a] tabular-nums">
            +{ev.valor ?? 0}
          </span>
        </div>
      )}
      {ev.tipo === "substituicao" && (
        <div className="flex items-stretch gap-0 overflow-hidden rounded-md border-4 border-[#2b2b2b] bg-[#0a0a0a] shadow-2xl">
          <div className="flex items-center gap-2 px-4 py-2">
            {clube && <Escudo clube={clube} tamanho={30} />}
            <span className="font-placar text-sm text-suave">{minuto}</span>
          </div>
          <div className="flex flex-col justify-center gap-1 border-l border-[#2b2b2b] px-4 py-2">
            <p className="flex items-center gap-2 font-placar text-2xl leading-none text-[#3cff5a]">
              <span aria-hidden>▲</span>
              <span className="sr-only">{t("Entra")}</span>
              {quem(outro)}
            </p>
            <p className="flex items-center gap-2 font-placar text-2xl leading-none text-[#ff4b4b]">
              <span aria-hidden>▼</span>
              <span className="sr-only">{t("Sai")}</span>
              {quem(j)}
            </p>
          </div>
        </div>
      )}
      {(ev.tipo === "gol" || ev.tipo === "gol-contra") && (
        <div className="flex items-center gap-4 rounded-md border-2 border-canarinho bg-placar/95 px-5 py-3 shadow-2xl">
          {clube && <Escudo clube={clube} tamanho={44} />}
          <div>
            <p className="font-placar text-4xl leading-none font-black text-canarinho">
              {ev.tipo === "gol" ? t("GOL!") : t("GOL CONTRA")}{" "}
              <span className="text-2xl text-cal">{minuto}</span>
            </p>
            <p className="font-placar text-2xl font-bold">{quem(j)}</p>
            {ev.tipo === "gol" && outro && (
              <p className="text-xs text-suave">{t("Assistência: {nome}", { nome: outro.nome })}</p>
            )}
          </div>
          {ev.placar && (
            <p className="ml-2 font-placar text-4xl font-black tabular-nums">
              {ev.placar[0]} x {ev.placar[1]}
            </p>
          )}
        </div>
      )}
      {ev.tipo === "lesao" && (
        <div className="flex items-center gap-3 rounded-md border-2 border-placar-borda bg-placar/95 px-5 py-3 shadow-2xl">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white font-black text-[#e3262f]"
            aria-hidden
          >
            +
          </span>
          <div>
            <p className="font-placar text-lg text-suave">
              {t("Atendimento médico")} {minuto}
            </p>
            <p className="font-placar text-2xl font-bold">{quem(j)}</p>
          </div>
        </div>
      )}
      {ev.tipo === "penalti" && (
        <div className="flex items-center gap-3 rounded-md border-2 border-canarinho bg-placar/95 px-5 py-3 shadow-2xl">
          {clube && <Escudo clube={clube} tamanho={32} />}
          <p className="font-placar text-3xl font-black">{t("Pênalti para o {time}", { time })}</p>
        </div>
      )}
    </div>
  );
}
