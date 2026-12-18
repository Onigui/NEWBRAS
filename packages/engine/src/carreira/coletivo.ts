/**
 * Os jogos do treino no motor (16c, 17m): nos dias de jogo reduzido e de coletivo do plano, o
 * elenco joga de verdade, em campo do tamanho certo, sem o técnico precisar assistir.
 *
 * - Jogo reduzido pequeno e médio: 5 contra 5 (até dois jogos, para caber mais gente).
 * - Jogo reduzido grande: 8 contra 8.
 * - Coletivo: 11 contra 11, titulares contra reservas.
 *
 * Os times saem sorteados pela semente do dia e equilibrados pela força (no 11 contra 11, os
 * titulares da escalação contra os reservas). O relatório guarda o placar e quem se destacou, e os
 * destaques ganham um pouco de moral no dia seguinte. O técnico pode assistir ao primeiro jogo do
 * dia (o mesmo do relatório), uma vez, fora do dia de jogo.
 */
import { marcar } from "@newbras/textos";
import { FORMACOES } from "../partida/formacoes";
import { FORMACOES_REDUZIDAS, FORMATOS, type TipoDeColetivo } from "../partida/formatos";
import { escalacaoAutomatica } from "../partida/escalacao";
import { simularPartidaTR } from "../tempo-real/oficial";
import type { JogadorPartida, OpcoesPartida, TimePartida } from "../partida/tipos";
import { Rng } from "../rng";
import {
  compromissoDoDia,
  indisponiveisNoJogo,
  timeDoCompromisso,
  type Carreira,
  type Mundo,
  type Noticia,
} from "./carreira";
import { treinoDoDia, type FocoDoTreino } from "./treino";

/** O formato de cada foco de treino jogado no motor (os outros focos não têm jogo). */
export const FORMATO_DO_FOCO: Partial<Record<FocoDoTreino, TipoDeColetivo>> = {
  "reduzido-pequeno": "5x5",
  "reduzido-medio": "5x5",
  "reduzido-grande": "8x8",
  coletivo: "11x11",
};

/** A formação de cada lado nos campos reduzidos. */
const FORMACAO_DO_FORMATO = {
  "5x5": FORMACOES_REDUZIDAS["5x5"]["1-2-1"],
  "8x8": FORMACOES_REDUZIDAS["8x8"]["2-3-2"],
} as const;

/** Quantos jogos cabem por dia em cada formato. */
const JOGOS_POR_DIA: Readonly<Record<TipoDeColetivo, number>> = { "5x5": 2, "8x8": 1, "11x11": 1 };

/** Moral a mais para quem se destacou num jogo do treino. */
export const MORAL_DO_DESTAQUE = 2;

export interface JogoDoTreino {
  formato: TipoDeColetivo;
  /** Os dois times (ids), na ordem [casa, fora]. */
  times: [string[], string[]];
  placar: [number, number];
  /** Os dois melhores pela nota, do melhor para o pior. */
  destaques: { id: string; nota: number }[];
}

export interface TreinoEmJogo {
  data: string;
  jogos: JogoDoTreino[];
}

/** O formato do treino de hoje, se for dia de jogo no treino. */
export const formatoDoTreino = (c: Carreira, data = c.data): TipoDeColetivo | undefined =>
  FORMATO_DO_FOCO[treinoDoDia(c, data).foco];

/** Por que não dá para assistir ao jogo do treino hoje (ou null, se dá). */
export function semColetivoHoje(c: Carreira): "dia-de-jogo" | "nao-e-dia" | "ja-assistiu" | null {
  if (compromissoDoDia(c)) return "dia-de-jogo";
  if (!formatoDoTreino(c)) return "nao-e-dia";
  if (c.coletivoAssistido === c.data) return "ja-assistiu";
  return null;
}

/** Marca o jogo do treino de hoje como assistido (um por dia). */
export const assistirAoColetivo = (c: Carreira): Carreira => ({ ...c, coletivoAssistido: c.data });

/** Separa os times do dia: sorteio pela semente, goleiros um para cada lado, força equilibrada. */
function timesDoDia(
  c: Carreira,
  disponiveis: readonly JogadorPartida[],
  titulares: ReadonlySet<string>,
  formato: TipoDeColetivo,
): [string[], string[]][] {
  if (formato === "11x11") {
    const tit = disponiveis.filter((j) => titulares.has(j.id));
    const res = disponiveis.filter((j) => !titulares.has(j.id));
    if (tit.length < 11 || res.length < 11) return [];
    return [[tit.map((j) => j.id), res.map((j) => j.id)]];
  }
  const n = FORMATOS[formato].jogadores;
  const rng = new Rng(`${c.semente}:treino:${c.data}`);
  const sorteados = rng.shuffle(disponiveis);
  const goleiros = sorteados.filter((j) => j.posicao === "G");
  const linha = sorteados.filter((j) => j.posicao !== "G");
  const jogos = Math.min(JOGOS_POR_DIA[formato], Math.floor(sorteados.length / (2 * n)));
  const resultado: [string[], string[]][] = [];
  for (let k = 0; k < jogos; k++) {
    const doJogo: JogadorPartida[] = [];
    // Um goleiro de cada lado, se houver; o resto da linha.
    const gols = goleiros.splice(0, 2);
    doJogo.push(...linha.splice(0, 2 * n - gols.length));
    const casa: JogadorPartida[] = [];
    const fora: JogadorPartida[] = [];
    if (gols[0]) casa.push(gols[0]);
    if (gols[1]) fora.push(gols[1]);
    // Em cobra (1-2-2-1...), pela força: os dois times ficam parecidos.
    const porForca = [...doJogo].sort((a, b) => b.forca - a.forca || (a.id < b.id ? -1 : 1));
    porForca.forEach((j, i) => {
      const lado = i % 4 === 0 || i % 4 === 3 ? casa : fora;
      (lado.length < n ? lado : lado === casa ? fora : casa).push(j);
    });
    if (casa.length < n || fora.length < n) break;
    resultado.push([casa.map((j) => j.id), fora.map((j) => j.id)]);
  }
  return resultado;
}

/** As opções do jogo do treino com estes times (o mesmo jogo no relatório e para assistir). */
export function opcoesDoJogoDoTreino(
  c: Carreira,
  mundo: Mundo,
  formato: TipoDeColetivo,
  times: readonly [readonly string[], readonly string[]],
  k: number,
): OpcoesPartida | undefined {
  if (!c.clube) return undefined;
  const time = timeDoCompromisso(c, mundo, c.clube, undefined, c.data);
  const porId = new Map(time.jogadores.map((j) => [j.id, j]));
  const lado = (ids: readonly string[], id: string, nome: string): TimePartida | undefined => {
    const jogadores = ids.map((x) => porId.get(x)).filter((j): j is JogadorPartida => !!j);
    if (jogadores.length < FORMATOS[formato].jogadores) return undefined;
    if (formato === "11x11" && id === time.id)
      return {
        ...time,
        jogadores,
        escalacao: { ...time.escalacao, reservas: [] },
        cpu: true,
      };
    const vagas =
      formato === "11x11"
        ? time.escalacao.formacao === "personalizada"
          ? (time.escalacao.vagas ?? FORMACOES["4-4-2"])
          : FORMACOES[time.escalacao.formacao]
        : FORMACAO_DO_FORMATO[formato];
    return {
      id,
      nome,
      jogadores,
      escalacao: escalacaoAutomatica(jogadores, vagas, { reservas: 0 }),
      ...(time.tatica ? { tatica: time.tatica } : {}),
      cpu: true,
      ...(time.moral !== undefined ? { moral: time.moral } : {}),
    };
  };
  const casa = lado(times[0], formato === "11x11" ? time.id : `${c.clube}-treino-a`, time.nome);
  const fora = lado(times[1], `${c.clube}-treino-b`, time.nome);
  if (!casa || !fora) return undefined;
  const f = FORMATOS[formato];
  return {
    semente: `${c.semente}:treino:${c.data}:${k}`,
    neutro: true,
    casa,
    fora,
    formato: {
      comprimento: f.comprimento,
      largura: f.largura,
      impedimento: f.impedimento,
      minutosPorTempo: f.minutosPorTempo,
    },
  };
}

/** Os jogos do treino de hoje: monta os times e joga (sem ninguém olhando). */
export function jogosDoTreino(c: Carreira, mundo: Mundo): TreinoEmJogo | undefined {
  const formato = formatoDoTreino(c);
  if (!formato || !c.clube || compromissoDoDia(c)) return undefined;
  const time = timeDoCompromisso(c, mundo, c.clube, undefined, c.data);
  const fora = indisponiveisNoJogo(c, mundo, undefined, c.data);
  const disponiveis = time.jogadores.filter((j) => !fora.has(j.id));
  const titulares = new Set(time.escalacao.titulares.filter(Boolean));
  const jogos: JogoDoTreino[] = [];
  timesDoDia(c, disponiveis, titulares, formato).forEach((times, k) => {
    const opcoes = opcoesDoJogoDoTreino(c, mundo, formato, times, k);
    if (!opcoes) return;
    const r = simularPartidaTR(opcoes);
    const destaques = r.jogadores
      .filter((j) => j.minutos > 0)
      .sort((a, b) => b.nota - a.nota || (a.id < b.id ? -1 : 1))
      .slice(0, 2)
      .map((j) => ({ id: j.id, nota: j.nota }));
    jogos.push({ formato, times, placar: [r.placar[0], r.placar[1]], destaques });
  });
  return jogos.length ? { data: c.data, jogos } : undefined;
}

/**
 * O dia dos jogos do treino, no avanço: os destaques do dia que fecha ganham moral, e os jogos do
 * dia que começa são jogados (com a notícia do placar e do destaque).
 */
export function diaDosJogosDoTreino(
  c: Carreira,
  mundo: Mundo,
  ferias: boolean,
): { carreira: Carreira; noticias: Noticia[] } {
  let carreira = c;
  const ontem = c.treinoEmJogo;
  if (ontem && ontem.data < c.data) {
    const jogadores = { ...carreira.jogadores };
    for (const jogo of ontem.jogos)
      for (const { id } of jogo.destaques) {
        const e = jogadores[id];
        if (e) jogadores[id] = { ...e, moral: Math.min(100, (e.moral ?? 60) + MORAL_DO_DESTAQUE) };
      }
    const { treinoEmJogo: _, ...sem } = carreira;
    carreira = { ...sem, jogadores };
  }
  if (ferias) return { carreira, noticias: [] };
  const hoje = jogosDoTreino(carreira, mundo);
  if (!hoje) return { carreira, noticias: [] };
  const primeiro = hoje.jogos[0]!;
  const destaque = primeiro.destaques[0];
  const nomeDoDestaque = destaque ? (mundo.jogador(destaque.id)?.nome ?? destaque.id) : "";
  const noticia: Noticia = {
    data: c.data,
    tipo: "elenco",
    ...(primeiro.formato === "11x11"
      ? marcar("Coletivo: titulares {a} x {b} reservas. Destaque: {jogador}.", {
          a: primeiro.placar[0],
          b: primeiro.placar[1],
          jogador: nomeDoDestaque,
        })
      : primeiro.formato === "8x8"
        ? marcar("Jogo reduzido (8 contra 8): {a} x {b}. Destaque: {jogador}.", {
            a: primeiro.placar[0],
            b: primeiro.placar[1],
            jogador: nomeDoDestaque,
          })
        : marcar("Jogo reduzido (5 contra 5): {a} x {b}. Destaque: {jogador}.", {
            a: primeiro.placar[0],
            b: primeiro.placar[1],
            jogador: nomeDoDestaque,
          })),
  };
  return { carreira: { ...carreira, treinoEmJogo: hoje }, noticias: [noticia] };
}

/** O primeiro jogo do treino de hoje, para assistir (o mesmo do relatório). */
export function partidaDoColetivo(c: Carreira, mundo: Mundo): OpcoesPartida | undefined {
  const formato = formatoDoTreino(c);
  if (!formato || !c.clube) return undefined;
  const salvo = c.treinoEmJogo?.data === c.data ? c.treinoEmJogo.jogos[0] : undefined;
  if (salvo) return opcoesDoJogoDoTreino(c, mundo, salvo.formato, salvo.times, 0);
  // Salvamento de antes da 17m (ou o dia ainda sem jogos): monta os times agora.
  const time = timeDoCompromisso(c, mundo, c.clube, undefined, c.data);
  const fora = indisponiveisNoJogo(c, mundo, undefined, c.data);
  const disponiveis = time.jogadores.filter((j) => !fora.has(j.id));
  const titulares = new Set(time.escalacao.titulares.filter(Boolean));
  const times = timesDoDia(c, disponiveis, titulares, formato)[0];
  return times ? opcoesDoJogoDoTreino(c, mundo, formato, times, 0) : undefined;
}
