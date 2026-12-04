/**
 * Recordes do técnico e dos times que ele treinou (17j, terceira parte; pedido nas ideias das
 * fases 9 e 15). Contam só os jogos oficiais, desde o começo da carreira (a história de antes
 * não está no banco):
 *
 * - Para o técnico e para cada clube ou seleção: jogos, vitórias, empates, derrotas, gols, a maior
 *   vitória, a pior derrota, o jogo com mais gols marcados, a maior série invicta e a maior série
 *   de vitórias.
 * - Para cada time: os jogadores (jogos, gols e assistências) e, nos clubes, a contratação mais
 *   cara e a maior venda.
 *
 * Goleada que vira a maior vitória do técnico (de 3 gols de saldo para cima) e contratação ou
 * venda que bate o recorde viram notícia.
 */
import { marcar } from "@newbras/textos";
import type { ResultadoPartida } from "../partida/tipos";
import type { Carreira, Compromisso, Mundo, Noticia } from "./carreira";

export interface JogoMarcante {
  data: string;
  adversario: string;
  /** Nosso placar primeiro. */
  placar: [number, number];
  competicao?: string;
}

export interface Serie {
  atual: number;
  maior: number;
  /** Quando a maior série terminou (ou o último jogo dela, se ainda está valendo). */
  ate?: string;
}

export interface NegocioMarcante {
  jogador: string;
  nome: string;
  valor: number;
  data: string;
  /** O outro clube. */
  clube?: string;
}

export interface RecordesDoTime {
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  maiorVitoria?: JogoMarcante;
  piorDerrota?: JogoMarcante;
  maisGols?: JogoMarcante;
  invicto: Serie;
  vitoriasSeguidas: Serie;
  jogadores?: Record<string, { nome: string; jogos: number; gols: number; assistencias: number }>;
  maiorContratacao?: NegocioMarcante;
  maiorVenda?: NegocioMarcante;
}

export interface Recordes {
  tecnico: RecordesDoTime;
  /** Por clube (id) ou seleção (código do país). */
  times: Record<string, RecordesDoTime>;
}

const vazio = (): RecordesDoTime => ({
  jogos: 0,
  vitorias: 0,
  empates: 0,
  derrotas: 0,
  golsPro: 0,
  golsContra: 0,
  invicto: { atual: 0, maior: 0 },
  vitoriasSeguidas: { atual: 0, maior: 0 },
});

export const recordesDe = (c: Carreira): Recordes => c.recordes ?? { tecnico: vazio(), times: {} };

const saldo = (j: JogoMarcante) => j.placar[0] - j.placar[1];

function serie(s: Serie, continua: boolean, data: string): Serie {
  const atual = continua ? s.atual + 1 : 0;
  return atual > s.maior ? { atual, maior: atual, ate: data } : { ...s, atual };
}

function somar(t: RecordesDoTime, jogo: JogoMarcante): RecordesDoTime {
  const [gp, gc] = jogo.placar;
  const s = gp - gc;
  return {
    ...t,
    jogos: t.jogos + 1,
    vitorias: t.vitorias + (s > 0 ? 1 : 0),
    empates: t.empates + (s === 0 ? 1 : 0),
    derrotas: t.derrotas + (s < 0 ? 1 : 0),
    golsPro: t.golsPro + gp,
    golsContra: t.golsContra + gc,
    ...(s > 0 &&
    (!t.maiorVitoria ||
      s > saldo(t.maiorVitoria) ||
      (s === saldo(t.maiorVitoria) && gp > t.maiorVitoria.placar[0]))
      ? { maiorVitoria: jogo }
      : {}),
    ...(s < 0 &&
    (!t.piorDerrota ||
      s < saldo(t.piorDerrota) ||
      (s === saldo(t.piorDerrota) && gc > t.piorDerrota.placar[1]))
      ? { piorDerrota: jogo }
      : {}),
    ...(gp > 0 && (!t.maisGols || gp > t.maisGols.placar[0]) ? { maisGols: jogo } : {}),
    invicto: serie(t.invicto, s >= 0, jogo.data),
    vitoriasSeguidas: serie(t.vitoriasSeguidas, s > 0, jogo.data),
  };
}

/** Soma o jogo oficial aos recordes do técnico e do time (clube ou seleção). */
export function recordesDepoisDoJogo(
  c: Carreira,
  mundo: Mundo,
  x: Compromisso,
  r: ResultadoPartida,
): Carreira {
  if (x.tipo !== "oficial") return c;
  const lado = x.mando === "casa" ? "casa" : "fora";
  const placar: [number, number] =
    lado === "casa" ? [r.placar[0], r.placar[1]] : [r.placar[1], r.placar[0]];
  const jogo: JogoMarcante = {
    data: x.data,
    adversario: x.adversario,
    placar,
    ...(x.competicao ? { competicao: x.competicao } : {}),
  };
  const rec = recordesDe(c);
  const chave = x.selecao ?? c.clube;
  let time = somar(rec.times[chave] ?? vazio(), jogo);
  const jogadores = { ...time.jogadores };
  for (const e of r.jogadores) {
    if (e.time !== lado || e.papel === null) continue;
    const j = mundo.jogador(e.id);
    const antes = jogadores[e.id] ?? { nome: j?.nome ?? e.id, jogos: 0, gols: 0, assistencias: 0 };
    jogadores[e.id] = {
      nome: j?.nome ?? antes.nome,
      jogos: antes.jogos + 1,
      gols: antes.gols + e.gols,
      assistencias: antes.assistencias + e.assistencias,
    };
  }
  time = { ...time, jogadores };
  const tecnico = somar(rec.tecnico, jogo);
  let noticias = c.noticias;
  if (
    tecnico.maiorVitoria === jogo &&
    saldo(jogo) >= 3 &&
    rec.tecnico.maiorVitoria &&
    rec.tecnico.maiorVitoria !== jogo
  )
    noticias = [
      {
        data: x.data,
        tipo: "carreira" as const,
        ...marcar("Goleada histórica: {placar} no {adversario} é a maior vitória da carreira.", {
          placar: `${placar[0]} x ${placar[1]}`,
          adversario: mundo.clube(x.adversario)?.nomeCurto ?? mundo.pais(x.adversario)?.nome ?? "",
        }),
      },
      ...noticias,
    ].slice(0, 200);
  return { ...c, noticias, recordes: { tecnico, times: { ...rec.times, [chave]: time } } };
}

const CHEGADAS = new Set(["compra", "leilao", "troca", "opcao-de-compra"]);
const SAIDAS = new Set(["venda", "leilao", "troca"]);

/** A contratação mais cara e a maior venda de cada clube do técnico (pelas transferências do dia). */
export function recordesDoMercado(
  c: Carreira,
  mundo: Mundo,
  data: string,
): { carreira: Carreira; noticias: Noticia[] } {
  const hoje = (c.transferencias ?? []).filter(
    (t) => t.data === data && t.valor > 0 && (t.de === c.clube || t.para === c.clube),
  );
  if (!hoje.length) return { carreira: c, noticias: [] };
  const rec = recordesDe(c);
  let time = rec.times[c.clube] ?? vazio();
  const noticias: Noticia[] = [];
  for (const t of hoje) {
    const nome = mundo.jogador(t.jogador)?.nome ?? t.jogador;
    if (t.para === c.clube && CHEGADAS.has(t.tipo)) {
      const antes = time.maiorContratacao;
      if (!antes || t.valor > antes.valor) {
        time = {
          ...time,
          maiorContratacao: {
            jogador: t.jogador,
            nome,
            valor: t.valor,
            data,
            ...(t.de ? { clube: t.de } : {}),
          },
        };
        if (antes)
          noticias.push({
            data,
            tipo: "carreira",
            ...marcar("{jogador} é a contratação mais cara do clube na sua era: {valor}.", {
              jogador: nome,
              valor: t.valor,
            }),
          });
      }
    } else if (t.de === c.clube && SAIDAS.has(t.tipo)) {
      const antes = time.maiorVenda;
      if (!antes || t.valor > antes.valor) {
        time = {
          ...time,
          maiorVenda: {
            jogador: t.jogador,
            nome,
            valor: t.valor,
            data,
            ...(t.para ? { clube: t.para } : {}),
          },
        };
        if (antes)
          noticias.push({
            data,
            tipo: "carreira",
            ...marcar("Recorde: a venda de {jogador} por {valor} é a maior do clube na sua era.", {
              jogador: nome,
              valor: t.valor,
            }),
          });
      }
    }
  }
  return {
    carreira: { ...c, recordes: { ...rec, times: { ...rec.times, [c.clube]: time } } },
    noticias,
  };
}
