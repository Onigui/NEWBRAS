/**
 * Coletivo para assistir (16c): titulares contra reservas, no motor de verdade e em campo inteiro,
 * como o coletivo tático do treino (11 contra 11). Só para ver: o efeito e o cansaço do treino
 * saem do plano do dia. Só no dia de coletivo do plano, fora do dia de jogo, uma vez por dia
 * (pedido do dono: antes dava para assistir sem parar, até no dia do jogo).
 */
import { FORMACOES } from "../partida/formacoes";
import { escalacaoAutomatica } from "../partida/escalacao";
import type { OpcoesPartida } from "../partida/tipos";
import {
  compromissoDoDia,
  indisponiveisNoJogo,
  timeDoCompromisso,
  type Carreira,
  type Mundo,
} from "./carreira";
import { treinoDoDia } from "./treino";

/** Por que não dá para assistir ao coletivo hoje (ou null, se dá). */
export function semColetivoHoje(c: Carreira): "dia-de-jogo" | "nao-e-dia" | "ja-assistiu" | null {
  if (compromissoDoDia(c)) return "dia-de-jogo";
  if (treinoDoDia(c, c.data).foco !== "coletivo") return "nao-e-dia";
  if (c.coletivoAssistido === c.data) return "ja-assistiu";
  return null;
}

/** Marca o coletivo de hoje como assistido (um por dia). */
export const assistirAoColetivo = (c: Carreira): Carreira => ({ ...c, coletivoAssistido: c.data });

export function partidaDoColetivo(c: Carreira, mundo: Mundo): OpcoesPartida | undefined {
  if (!c.clube) return undefined;
  const time = timeDoCompromisso(c, mundo, c.clube, undefined, c.data);
  const fora = indisponiveisNoJogo(c, mundo, undefined, c.data);
  const titulares = new Set(time.escalacao.titulares.filter(Boolean));
  const reservas = time.jogadores.filter((j) => !titulares.has(j.id) && !fora.has(j.id));
  if (titulares.size < 11 || reservas.length < 11) return undefined;
  const vagas =
    time.escalacao.formacao === "personalizada"
      ? (time.escalacao.vagas ?? FORMACOES["4-4-2"])
      : FORMACOES[time.escalacao.formacao];
  return {
    semente: `${c.semente}:coletivo:${c.data}`,
    neutro: true,
    casa: {
      ...time,
      jogadores: time.jogadores.filter((j) => titulares.has(j.id)),
      escalacao: { ...time.escalacao, reservas: [] },
      cpu: true,
    },
    fora: {
      id: `${c.clube}-reservas`,
      nome: time.nome,
      jogadores: reservas,
      escalacao: escalacaoAutomatica(reservas, vagas, { reservas: 0 }),
      ...(time.tatica ? { tatica: time.tatica } : {}),
      cpu: true,
      ...(time.moral !== undefined ? { moral: time.moral } : {}),
    },
  };
}
