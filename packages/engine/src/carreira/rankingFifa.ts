/**
 * Ranking da Fifa das seleções (17e), com a fórmula de verdade (a "SUM", usada desde 2018):
 * depois de cada jogo, P = P antes + I × (W − We), em que W é o resultado (vitória 1, empate 0,5,
 * derrota 0; nos pênaltis, 0,75 para quem ganha e 0,5 para quem perde), We = 1 / (10^(−dif/600) + 1)
 * é o resultado esperado pela diferença de pontos e I é a importância do jogo:
 *
 * - amistoso 10; Liga das Nações, fase de liga 15 e finais 25; eliminatórias 25;
 * - copas continentais 35 (40 das quartas em diante); Copa do Mundo 50 (60 das quartas em diante).
 *
 * No mata-mata das copas (continentais e do mundo), quem perde não perde pontos. Os pontos de
 * partida vêm do ranking oficial na fotografia do momento real; quem não estiver lá começa pela
 * reputação do país.
 */
import type { Competicao } from "@newbras/data";
import type { EstadoCompeticao, JogoCompeticao } from "../competicoes/competicao";
import type { MundoCompeticoes } from "../competicoes/mundo";
import type { Mundo } from "./carreira";
import { somarDias } from "./datas";

export interface RankingFifa {
  /** Pontos de cada seleção, pelo código do país. */
  pontos: Record<string, number>;
  /** As posições no começo do mês (para a seta de quem subiu ou caiu). */
  posicoesDoMes?: Record<string, number>;
}

/** Pontos de quem não está no ranking oficial: pela força das ligas do país (nível 0 a 3). */
function pontosEstimados(mundo: Mundo, pais: string): number {
  const nivel = mundo.pais(pais)?.nivel ?? 0;
  return [1000, 1200, 1400, 1600][nivel] ?? 1000;
}

/** O ranking do começo da carreira: o oficial da fotografia, mais quem faltar. */
export function rankingFifaInicial(mundo: Mundo, paises: readonly string[]): RankingFifa {
  const oficial = mundo.momento?.rankingFifa?.pontos ?? {};
  const pontos: Record<string, number> = {};
  for (const p of paises) pontos[p] = oficial[p] ?? pontosEstimados(mundo, p);
  for (const [p, v] of Object.entries(oficial)) pontos[p] ??= v;
  return { pontos, posicoesDoMes: posicoes(pontos) };
}

/** Posição de cada seleção (1 = a primeira). */
export function posicoes(pontos: Readonly<Record<string, number>>): Record<string, number> {
  const r: Record<string, number> = {};
  Object.entries(pontos)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .forEach(([p], i) => {
      r[p] = i + 1;
    });
  return r;
}

/** Importância do jogo e se é mata-mata de copa (quem perde não perde pontos). */
function importancia(
  comp: Competicao | undefined,
  e: EstadoCompeticao | undefined,
  j: JogoCompeticao | undefined,
): { i: number; semPerda: boolean } {
  if (!comp || !e || !j) return { i: 10, semPerda: false };
  const mataMata = j.chave !== undefined;
  const quartasEmDiante = mataMata && (e.fases[j.fase]?.chaves?.[j.chave ?? 0]?.length ?? 99) <= 4;
  if (comp.tipo === "eliminatorias") return { i: 25, semPerda: false };
  if (comp.escopo.tipo === "mundial") return { i: quartasEmDiante ? 60 : 50, semPerda: mataMata };
  if (comp.tipo === "selecoes") return { i: quartasEmDiante ? 40 : 35, semPerda: mataMata };
  if (/nations-league|liga-das-nacoes/.test(comp.id))
    return { i: mataMata ? 25 : 15, semPerda: false };
  return { i: 25, semPerda: false };
}

/** Aplica um jogo ao ranking. */
function aplicar(
  pontos: Record<string, number>,
  casa: string,
  fora: string,
  placar: readonly [number, number],
  penaltis: readonly [number, number] | undefined,
  i: number,
  semPerda: boolean,
  mundo: Mundo,
): void {
  const pa = pontos[casa] ?? pontosEstimados(mundo, casa);
  const pb = pontos[fora] ?? pontosEstimados(mundo, fora);
  let wa = placar[0] > placar[1] ? 1 : placar[0] < placar[1] ? 0 : 0.5;
  if (wa === 0.5 && penaltis) wa = penaltis[0] > penaltis[1] ? 0.75 : 0.5;
  let wb = 1 - wa;
  if (wa === 0.5 && penaltis && penaltis[1] > penaltis[0]) wb = 0.75;
  const ea = 1 / (10 ** (-(pa - pb) / 600) + 1);
  let da = i * (wa - ea);
  let db = i * (wb - (1 - ea));
  if (semPerda) {
    da = Math.max(0, da);
    db = Math.max(0, db);
  }
  pontos[casa] = Math.round((pa + da) * 100) / 100;
  pontos[fora] = Math.round((pb + db) * 100) / 100;
}

/**
 * Atualiza o ranking com os jogos de seleções de um dia (oficiais e amistosos), já jogados.
 * No 1º de cada mês, guarda as posições para a seta de subida e queda.
 */
export function atualizarRankingFifa(
  r: RankingFifa,
  mundo: Mundo,
  estado: MundoCompeticoes,
  dia: string,
): RankingFifa {
  let pontos: Record<string, number> | null = null;
  const mexer = () => (pontos ??= { ...r.pontos });
  for (const e of Object.values(estado.competicoes)) {
    const comp = mundo.competicao(e.id);
    if (comp?.categoria !== "selecoes") continue;
    for (const j of e.jogos) {
      if (!j.placar || e.datas[j.rodada] !== dia) continue;
      const { i, semPerda } = importancia(comp, e, j);
      aplicar(mexer(), j.casa, j.fora, j.placar, j.penaltis, i, semPerda, mundo);
    }
  }
  for (const a of estado.amistosos ?? []) {
    if (a.data !== dia || !a.placar || a.cancelado) continue;
    aplicar(mexer(), a.casa, a.fora, a.placar, undefined, 10, false, mundo);
  }
  const novo = pontos ?? r.pontos;
  // O dia que fecha é o último do mês: o mês seguinte compara com as posições de agora.
  const viraMes = somarDias(dia, 1).endsWith("-01");
  if (!pontos && !viraMes) return r;
  return {
    pontos: novo,
    ...(viraMes
      ? { posicoesDoMes: posicoes(novo) }
      : r.posicoesDoMes
        ? { posicoesDoMes: r.posicoesDoMes }
        : {}),
  };
}
