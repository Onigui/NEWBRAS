/**
 * Calendário do mês: temporada do país, janelas de transferência, datas FIFA e os jogos do time.
 * Clicar num dia livre a partir de amanhã marca um amistoso nele.
 */
import { useState } from "react";
import {
  agendaCompleta,
  diasDaSemanaCurtos,
  marcasDoMes,
  mesEAno,
  type Carreira,
  clubeOuSelecao,
} from "@newbras/engine";
import { Escudo } from "../components/Escudo";
import { BLOCO, Painel } from "../components/Painel";
import { Botao } from "../editor/ui";
import { MarcarAmistoso } from "./Jogos";
import type { MundoMontado } from "./useCarreira";
import { t } from "@newbras/textos";
import { textoDoMotor } from "../moeda";

const DIAS = diasDaSemanaCurtos();

export function Calendario({
  c,
  montado,
  mudar,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (x: Carreira) => Carreira) => void;
}) {
  const { mundo } = montado;
  const [mes, setMes] = useState(() => ({
    ano: Number(c.data.slice(0, 4)),
    mes: Number(c.data.slice(5, 7)),
  }));
  const [dia, setDia] = useState<string | null>(null);
  const clube = mundo.clube(c.clube);
  const pais = clube ? mundo.pais(clube.pais) : undefined;
  if (!pais) return null;
  const dias = marcasDoMes(mes.ano, mes.mes, pais, mundo.datasFifa);
  const vazios = new Date(Date.UTC(mes.ano, mes.mes - 1, 1)).getUTCDay();
  const jogoNoDia = new Map(agendaCompleta(c).map((x) => [x.data, x]));
  const andar = (d: number) =>
    setMes((m) => {
      const total = m.ano * 12 + (m.mes - 1) + d;
      return { ano: Math.floor(total / 12), mes: (total % 12) + 1 };
    });
  const selecionado = dia ? dias.find((d) => d.data === dia) : undefined;

  const navegar =
    "grid h-9 w-9 place-items-center rounded-full border border-placar-borda bg-aba font-sans text-xs text-cal hover:border-canarinho";
  const nosso = mundo.clube(c.clube);
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Painel
        titulo={
          <span className="flex items-center gap-2">
            <button
              type="button"
              className={navegar}
              onClick={() => andar(-1)}
              aria-label={t("Mês anterior")}
            >
              ◀
            </button>
            <span className="min-w-52 text-center font-placar text-3xl">
              {mesEAno(mes.ano, mes.mes)}
            </span>
            <button
              type="button"
              className={navegar}
              onClick={() => andar(1)}
              aria-label={t("Próximo mês")}
            >
              ▶
            </button>
          </span>
        }
        acao={
          <Botao
            onClick={() =>
              setMes({ ano: Number(c.data.slice(0, 4)), mes: Number(c.data.slice(5, 7)) })
            }
          >
            {t("Hoje")}
          </Botao>
        }
      >
        <ul className="flex flex-wrap gap-1.5 text-[11px]" aria-label={t("Legenda")}>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#2a3e54]" /> {t("Temporada")}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-black/40" /> {t("Férias")}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="h-1 w-3 rounded-full bg-[#7cc4f5]" /> {t("Janela aberta")}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="rounded-sm bg-[#9b8cff]/30 px-1 font-bold text-[#cfc6ff]">
              {t("SEL")}
            </span>{" "}
            {t("Data de seleções (as ligas param)")}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="h-2.5 w-2.5 rounded-full ring-2 ring-canarinho" /> {t("Hoje")}
          </li>
        </ul>
        <div className="grid grid-cols-7 gap-1.5 text-sm">
          {DIAS.map((d) => (
            <div key={d} className="pb-1 text-center text-[11px] font-bold text-suave">
              {d}
            </div>
          ))}
          {Array.from({ length: vazios }, (_, i) => (
            <div key={`v${i}`} />
          ))}
          {dias.map((d) => {
            const jogo = jogoNoDia.get(d.data);
            const adv = jogo ? clubeOuSelecao(mundo, jogo.adversario) : undefined;
            const hoje = d.data === c.data;
            const livre = !jogo && d.data > c.data;
            const r = jogo?.resultado;
            const nossos = r && jogo ? (jogo.mando === "casa" ? r.placar[0] : r.placar[1]) : 0;
            const deles = r && jogo ? (jogo.mando === "casa" ? r.placar[1] : r.placar[0]) : 0;
            const corDoPlacar = !r
              ? ""
              : nossos > deles
                ? "text-[#9be59a]"
                : nossos < deles
                  ? "text-[#ffaaa0]"
                  : "text-suave";
            return (
              <button
                key={d.data}
                type="button"
                onClick={() => setDia(d.data === dia ? null : d.data)}
                aria-label={`${Number(d.data.slice(8))}${jogo ? t(", jogo contra {nomeCurto}", { nomeCurto: adv?.nomeCurto }) : ""}${d.dataFifa ? `, ${d.dataFifa}` : ""}${d.janela ? t(", janela aberta") : ""}`}
                className={`relative flex min-h-20 flex-col items-start gap-1 overflow-hidden rounded-xl border p-1.5 text-left transition ${
                  d.temporada ? "bg-gradient-to-b from-[#22344a] to-[#1a2939]" : "bg-black/25"
                } ${
                  hoje
                    ? "border-canarinho shadow-[0_0_0_1px_#f4c430,0_0_14px_-2px_rgba(244,196,48,0.5)]"
                    : dia === d.data
                      ? "border-cal/60"
                      : "border-white/5"
                } ${livre ? "hover:border-white/30" : ""}`}
              >
                <span className="flex w-full items-center justify-between">
                  <span className={`text-xs ${hoje ? "font-bold text-canarinho" : "text-suave"}`}>
                    {Number(d.data.slice(8))}
                  </span>
                  {d.dataFifa && (
                    <span className="rounded-sm bg-[#9b8cff]/30 px-1 text-[10px] font-bold text-[#cfc6ff]">
                      {t("SEL")}
                    </span>
                  )}
                </span>
                {jogo && adv && (
                  <span className="flex w-full flex-col items-center gap-0.5">
                    <Escudo clube={adv} tamanho={22} />
                    <span className="text-[11px] font-bold">
                      {jogo.mando === "casa" ? adv.abreviacao : `@ ${adv.abreviacao}`}
                    </span>
                    {r && (
                      <span className={`text-[11px] font-bold tabular-nums ${corDoPlacar}`}>
                        {r.placar[0]}x{r.placar[1]}
                      </span>
                    )}
                  </span>
                )}
                {d.janela && (
                  <span className="absolute inset-x-1.5 bottom-1 h-1 rounded-full bg-[#7cc4f5]/70" />
                )}
              </button>
            );
          })}
        </div>
      </Painel>
      <Painel
        titulo={
          selecionado
            ? t("Dia {dia}", { dia: Number(selecionado.data.slice(8)) })
            : t("Escolha um dia")
        }
        descricao={
          selecionado
            ? undefined
            : t("Clique num dia livre a partir de amanhã para marcar um amistoso nele.")
        }
        className="self-start"
      >
        {selecionado && (
          <div className="flex flex-col gap-2 text-sm">
            {selecionado.eventos.map((ev) => (
              <p key={ev.tipo} className={`px-3 py-2 ${BLOCO}`}>
                {textoDoMotor(ev.texto, ev.params)}
              </p>
            ))}
            {jogoNoDia.get(selecionado.data) ? (
              <p className={`flex items-center gap-2 px-3 py-2 ${BLOCO}`}>
                {nosso && <Escudo clube={nosso} tamanho={20} />}
                {t("Jogo marcado contra o {nomeCurto}.", {
                  nomeCurto: clubeOuSelecao(mundo, jogoNoDia.get(selecionado.data)!.adversario)
                    ?.nomeCurto,
                })}
              </p>
            ) : selecionado.data > c.data ? (
              <MarcarAmistoso
                c={c}
                montado={montado}
                mudar={mudar}
                dataInicial={selecionado.data}
              />
            ) : (
              selecionado.eventos.length === 0 && (
                <p className="text-suave">{t("Nada marcado nesse dia.")}</p>
              )
            )}
          </div>
        )}
      </Painel>
    </div>
  );
}
