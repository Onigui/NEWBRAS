/**
 * Olheiros vivos (17n, segunda parte): o olheiro como pessoa (idade, especialidade, região que
 * conhece e jeito de avaliar) e o relatório em camadas, que cresce com os jogos observados.
 *
 * O que o olheiro "vê" é calculado na hora, sempre igual para o mesmo relatório:
 * - **Potencial:** uma faixa em volta do que ele acha. A faixa estreita com o nível, com os jogos
 *   vistos, na especialidade dele e na região que conhece, mas nunca fica mais estreita que a
 *   dúvida que sobra. O centro puxa para o jeito dele
 *   (otimista +2, exigente −2) e carrega um erro que diminui com os jogos vistos. O olheiro de 1
 *   ou 2 estrelas às vezes erra feio, e aí o potencial de verdade pode ficar fora da faixa.
 * - **Camadas:** com 1 ou 2 jogos, a primeira impressão; a partir de 3, as 6 notas do cartão com
 *   margem e o físico; a partir de 5, notas mais precisas, especialidades e o jeito do garoto.
 */
import {
  NOTAS_GOLEIRO,
  NOTAS_LINHA,
  notasDoCartao,
  type Confederacao,
  type Jogador,
  type NotaDoCartao,
  type Posicao,
} from "@newbras/data";
import { Rng } from "../rng";
import { detalhesDoJogador } from "./detalhes";
import { destaquesDaPersonalidade, personalidadeDe } from "./personalidade";
import type { DestaqueDaPersonalidade } from "./personalidade";

export type EspecialidadeDoOlheiro = "goleiros" | "defensores" | "meias" | "atacantes";
export type JeitoDoOlheiro = "otimista" | "realista" | "exigente";

export interface PerfilDoOlheiro {
  idade: number;
  especialidade: EspecialidadeDoOlheiro;
  regiao: Confederacao;
  jeito: JeitoDoOlheiro;
}

/** Missão por perfil: só manda garotos que batem com ela. */
export interface PerfilDaMissao {
  posicao?: Posicao;
  idadeMaxima?: number;
  potencialMinimo?: number;
}

/** Máximo de jogos observados num relatório. */
export const OBSERVACOES_MAXIMAS = 10;
/** Relatórios aprovados com o olheiro para o técnico conhecer o jeito dele. */
export const FEITOS_PARA_CONHECER = 3;

const FAMILIA: Record<Posicao, EspecialidadeDoOlheiro> = {
  G: "goleiros",
  Z: "defensores",
  L: "defensores",
  M: "meias",
  A: "atacantes",
};
export const familiaDoOlheiro = (p: Posicao): EspecialidadeDoOlheiro => FAMILIA[p];

/** O perfil do olheiro, sempre o mesmo para o mesmo olheiro (sai do id). */
export function perfilDoOlheiro(o: { id: string }): PerfilDoOlheiro {
  const rng = new Rng(`olheiro:${o.id}`);
  return {
    idade: rng.int(32, 64),
    especialidade: rng.weighted<EspecialidadeDoOlheiro>(
      ["goleiros", "defensores", "meias", "atacantes"],
      (x) => (x === "goleiros" ? 1 : x === "meias" ? 3 : 2),
    ),
    regiao: rng.weighted<Confederacao>(
      ["CONMEBOL", "UEFA", "CONCACAF", "AFC", "CAF", "OFC"],
      (x) => (x === "CONMEBOL" || x === "UEFA" ? 3 : x === "OFC" ? 0.5 : 1.5),
    ),
    jeito: rng.weighted<JeitoDoOlheiro>(["otimista", "realista", "exigente"], (x) =>
      x === "realista" ? 4.5 : x === "otimista" ? 3 : 2.5,
    ),
  };
}

const VIES: Record<JeitoDoOlheiro, number> = { otimista: 2, realista: 0, exigente: -2 };

export interface ContextoDoOlheiro {
  nivel: number;
  perfil: PerfilDoOlheiro;
  /** O olheiro conhece a região do país do garoto. */
  conheceARegiao: boolean;
}

/** Quanto o olheiro acerta na posição do garoto: 0,6 na especialidade, 1 fora dela. */
const naEspecialidade = (ctx: ContextoDoOlheiro, p: Posicao) =>
  FAMILIA[p] === ctx.perfil.especialidade ? 0.6 : 1;

/** Erro fixo do relatório (o mesmo a cada vez que o técnico olha), antes de dividir pelos jogos. */
function erroDoRelatorio(id: string, nivel: number): number {
  const rng = new Rng(`relatorio:${id}`);
  const comum = rng.normal(0, (6 - nivel) * 0.9);
  // Olheiro fraco às vezes erra feio: a joia que ele não viu, o garoto que ele exagerou.
  const feio = nivel <= 2 && rng.chance(nivel === 1 ? 0.22 : 0.12);
  return comum + (feio ? (rng.chance(0.5) ? 1 : -1) * rng.float(7, 11) : 0);
}

/** Faixa de potencial que o olheiro vê agora. */
export function faixaVista(
  r: { id: string; jogador: Jogador; potencialReal: number; observacoes?: number },
  ctx: ContextoDoOlheiro,
): [number, number] {
  const obs = Math.max(1, r.observacoes ?? 1);
  const fator = naEspecialidade(ctx, r.jogador.posicao) * (ctx.conheceARegiao ? 0.8 : 1);
  // A faixa nunca fica mais estreita que a dúvida que sobra: o mínimo do nível (4 no de
  // 1 estrela, 1 no de 4 e 5) e uma vez e meia o erro típico daquele relatório.
  const duvida = ((6 - ctx.nivel) * 0.9 * fator) / Math.sqrt(obs);
  const meia = Math.max(
    5 - ctx.nivel,
    1,
    Math.round((9 - 2 * ctx.nivel - Math.floor((obs - 1) / 2)) * fator),
    Math.round(1.5 * duvida),
  );
  const erro = (erroDoRelatorio(r.id, ctx.nivel) * fator) / Math.sqrt(obs);
  const centro = Math.round(r.potencialReal + VIES[ctx.perfil.jeito] + erro);
  return [Math.max(30, centro - meia), Math.min(99, Math.max(centro - meia + 1, centro + meia))];
}

export type ImpressaoDoOlheiro =
  "fora-de-serie" | "muito-promissor" | "promissor" | "elenco" | "comum";
export type ConfiancaDoOlheiro = "pouca" | "media" | "alta";

export interface NotaVista {
  nota: NotaDoCartao;
  min: number;
  max: number;
}

export interface VistaDoRelatorio {
  observacoes: number;
  /** 1: primeira impressão; 2: notas e físico; 3: notas precisas, especialidades e o jeito. */
  camada: 1 | 2 | 3;
  faixa: [number, number];
  impressao: ImpressaoDoOlheiro;
  confianca: ConfiancaDoOlheiro;
  /** As 6 notas do cartão com a margem do olheiro (a partir da camada 2). */
  notas: NotaVista[];
  /** As duas notas mais fortes e a mais fraca, pelo que o olheiro viu. */
  fortes: NotaDoCartao[];
  fraca?: NotaDoCartao;
  /** O jeito do garoto (camada 3). */
  destaques: DestaqueDaPersonalidade[];
}

export function impressaoPelo(potencial: number): ImpressaoDoOlheiro {
  return potencial >= 86
    ? "fora-de-serie"
    : potencial >= 80
      ? "muito-promissor"
      : potencial >= 72
        ? "promissor"
        : potencial >= 65
          ? "elenco"
          : "comum";
}

export function vistaDoRelatorio(
  r: { id: string; jogador: Jogador; potencialReal: number; observacoes?: number },
  ctx: ContextoDoOlheiro,
  data: string,
): VistaDoRelatorio {
  const obs = Math.max(1, r.observacoes ?? 1);
  const camada = obs >= 5 ? 3 : obs >= 3 ? 2 : 1;
  const faixa = faixaVista(r, ctx);
  const fator = naEspecialidade(ctx, r.jogador.posicao) * (ctx.conheceARegiao ? 0.8 : 1);
  const reais = notasDoCartao(r.jogador.posicao, detalhesDoJogador(r.jogador, data));
  const lista = r.jogador.posicao === "G" ? NOTAS_GOLEIRO : NOTAS_LINHA;
  const margem = Math.max(1, Math.round(((6 - ctx.nivel) * 1.6 * fator) / Math.sqrt(obs)));
  const vistas = lista.map((nota) => {
    const rng = new Rng(`relatorio:${r.id}:${nota}`);
    const centro = Math.round(
      reais[nota] +
        VIES[ctx.perfil.jeito] / 2 +
        (rng.normal(0, (6 - ctx.nivel) * 1.2) * fator) / Math.sqrt(obs),
    );
    return { nota, min: Math.max(1, centro - margem), max: Math.min(99, centro + margem) };
  });
  const ordem = [...vistas].sort((a, b) => b.min + b.max - (a.min + a.max));
  const centro = (faixa[0] + faixa[1]) / 2;
  return {
    observacoes: obs,
    camada,
    faixa,
    impressao: impressaoPelo(centro),
    confianca: obs <= 2 ? "pouca" : obs <= 4 ? "media" : "alta",
    notas: camada >= 2 ? vistas : [],
    fortes: camada >= 2 ? ordem.slice(0, 2).map((x) => x.nota) : [],
    ...(camada >= 2 ? { fraca: ordem.at(-1)!.nota } : {}),
    destaques: camada >= 3 ? destaquesDaPersonalidade(personalidadeDe(r.jogador)) : [],
  };
}

/** O jogador do elenco que mais lembra o garoto (mesma família de posição, notas parecidas). */
export function quemLembra(
  garoto: Jogador,
  notas: readonly NotaVista[],
  elenco: readonly Jogador[],
  data: string,
): Jogador | undefined {
  if (!notas.length) return undefined;
  let melhor: Jogador | undefined;
  let menor = Infinity;
  for (const j of elenco) {
    if (FAMILIA[j.posicao] !== FAMILIA[garoto.posicao] || j.id === garoto.id) continue;
    const n = notasDoCartao(j.posicao, detalhesDoJogador(j, data));
    // Compara o formato (o que é forte e o que é fraco), não o nível.
    const media = notas.reduce((s, x) => s + (x.min + x.max) / 2, 0) / notas.length;
    const mediaJ = notas.reduce((s, x) => s + n[x.nota], 0) / notas.length;
    const d = notas.reduce(
      (s, x) => s + Math.abs((x.min + x.max) / 2 - media - (n[x.nota] - mediaJ)),
      0,
    );
    if (d < menor) {
      menor = d;
      melhor = j;
    }
  }
  return melhor;
}

/** O garoto bate com o perfil da missão (pelo que o olheiro vê, no potencial). */
export function bateComOPerfil(
  perfil: PerfilDaMissao | undefined,
  posicao: Posicao,
  idade: number,
  faixa: readonly [number, number],
): boolean {
  if (!perfil) return true;
  if (perfil.posicao && perfil.posicao !== posicao) return false;
  if (perfil.idadeMaxima && idade > perfil.idadeMaxima) return false;
  if (perfil.potencialMinimo && (faixa[0] + faixa[1]) / 2 < perfil.potencialMinimo) return false;
  return true;
}
