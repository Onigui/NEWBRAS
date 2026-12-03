/**
 * Treino e entrosamento (17j, primeira parte).
 *
 * **Treino:** o plano da semana tem foco (físico, tático, finalização, defesa ou recuperação) e
 * intensidade (leve, normal ou forte). Automático por padrão: o auxiliar alivia perto dos jogos e
 * carrega na pré-temporada. O plano mexe na recuperação diária, no risco de lesão no treino, no
 * entrosamento e na evolução dos jovens (que entra na virada da temporada, junto com os minutos).
 *
 * **Entrosamento:** sai do tempo jogando e treinando junto, não de clube, liga ou país. Cada
 * jogador tem o seu (o contratado chega mais baixo; compatriotas no elenco aceleram), e o do time
 * é a média dos titulares com a familiaridade da formação. Abaixo de 70, o time rende até 5% menos.
 */
import type { Jogador, Posicao } from "@newbras/data";
import { idadeEm } from "../evolucao";
import type { ResultadoPartida } from "../partida/tipos";
import type { Carreira, Compromisso, EstadoJogador, Mundo } from "./carreira";
import { agendaCompleta } from "./carreira";
import { diasEntre } from "./datas";

export type FocoDoTreino = "fisico" | "tatico" | "finalizacao" | "defesa" | "recuperacao";
export type IntensidadeDoTreino = "leve" | "normal" | "forte";

export interface PlanoDeTreino {
  /** O auxiliar monta a semana (o foco e a intensidade abaixo valem só fora do automático). */
  automatico: boolean;
  foco: FocoDoTreino;
  intensidade: IntensidadeDoTreino;
}

export const PLANO_PADRAO: PlanoDeTreino = {
  automatico: true,
  foco: "tatico",
  intensidade: "normal",
};

/** Entrosamento de quem já estava no elenco quando o técnico chegou, e de quem chega depois. */
export const ENTROSAMENTO_INICIAL = 75;
export const ENTROSAMENTO_NOVO = 45;
/** Familiaridade de uma formação ainda não usada, e a da formação que o time já usava. */
const FORMACAO_NOVA = 65;
const FORMACAO_DE_SEMPRE = 80;

export const planoDe = (c: Pick<Carreira, "treino">): PlanoDeTreino => c.treino ?? PLANO_PADRAO;

/** Muda o plano de treino. */
export function mudarTreino(c: Carreira, mudanca: Partial<PlanoDeTreino>): Carreira {
  return { ...c, treino: { ...planoDe(c), ...mudanca } };
}

/** Dias até o próximo jogo do clube e desde o último (Infinity sem jogo). */
function distanciaDosJogos(c: Carreira, data: string): { ate: number; desde: number } {
  let ate = Infinity;
  let desde = Infinity;
  for (const x of agendaCompleta(c)) {
    if (x.selecao) continue;
    const d = diasEntre(data, x.data);
    if (d >= 0 && d < ate) ate = d;
    if (d < 0 && -d < desde) desde = -d;
  }
  return { ate, desde };
}

/**
 * O treino do dia. No automático: recuperação na véspera e no dia seguinte ao jogo; carga forte de
 * físico sem jogo por perto (a pré-temporada); no resto, tático e finalização alternando.
 */
export function treinoDoDia(
  c: Carreira,
  data: string,
): { foco: FocoDoTreino; intensidade: IntensidadeDoTreino } {
  const plano = planoDe(c);
  if (!plano.automatico) return { foco: plano.foco, intensidade: plano.intensidade };
  const { ate, desde } = distanciaDosJogos(c, data);
  if (ate <= 1 || desde <= 1) return { foco: "recuperacao", intensidade: "leve" };
  if (ate >= 10 && desde >= 10) return { foco: "fisico", intensidade: "forte" };
  const semana = Math.floor(diasEntre("2026-01-05", data) / 7);
  return { foco: semana % 2 ? "finalizacao" : "tatico", intensidade: "normal" };
}

type Treino = ReturnType<typeof treinoDoDia>;

/** A recuperação diária da condição, multiplicada pelo treino. */
export function fatorDeRecuperacao(t: Treino): number {
  const base = t.intensidade === "leve" ? 1.2 : t.intensidade === "forte" ? 0.85 : 1;
  return base * (t.foco === "recuperacao" ? 1.3 : t.foco === "fisico" ? 1.1 : 1);
}

/** O risco de lesão no treino, multiplicado pelo treino. */
export function fatorDeLesaoNoTreino(t: Treino): number {
  if (t.foco === "recuperacao") return 0.5;
  return t.intensidade === "leve" ? 0.6 : t.intensidade === "forte" ? 1.5 : 1;
}

/** Entrosamento ganho num dia de treino. */
export function entrosamentoDoTreino(t: Treino): number {
  const base = t.foco === "tatico" ? 0.35 : t.foco === "recuperacao" ? 0.05 : 0.12;
  return base * (t.intensidade === "forte" ? 1.2 : t.intensidade === "leve" ? 0.8 : 1);
}

const DO_FOCO: Record<FocoDoTreino, Partial<Record<Posicao, number>>> = {
  fisico: {},
  tatico: { G: 0.8, L: 0.8, Z: 0.8, M: 0.8, A: 0.8 },
  finalizacao: { A: 1.5, M: 1.3, Z: 0.6, L: 0.7, G: 0.4 },
  defesa: { Z: 1.5, L: 1.3, G: 1.2, M: 0.8, A: 0.5 },
  recuperacao: { G: 0, L: 0, Z: 0, M: 0, A: 0 },
};

/**
 * Força ganha num dia de treino (fração; o inteiro entra na virada da temporada). Só os jovens
 * crescem pelo treino: forte rende uns 1,2 ponto por temporada aos 20 anos; normal, uns 0,45.
 */
export function evolucaoDoTreino(t: Treino, j: Jogador, data: string): number {
  const idade = idadeEm(j.nascimento, data);
  const daIdade = idade <= 21 ? 1.5 : idade <= 24 ? 1 : idade <= 27 ? 0.5 : 0;
  const daIntensidade = t.intensidade === "forte" ? 0.004 : t.intensidade === "normal" ? 0.0015 : 0;
  return daIntensidade * daIdade * (DO_FOCO[t.foco][j.posicao] ?? 1);
}

export const entrosamentoDe = (e: Pick<EstadoJogador, "entrosamento"> | undefined): number =>
  e?.entrosamento ?? ENTROSAMENTO_INICIAL;

/** Familiaridade do time com a formação (de 40 a 100). */
export const familiaridadeDa = (
  c: Pick<Carreira, "formacoes"> & { escalacao?: { formacao: string } | null },
  formacao: string,
): number =>
  c.formacoes?.[formacao] ??
  (!c.formacoes && c.escalacao?.formacao === formacao ? FORMACAO_DE_SEMPRE : FORMACAO_NOVA);

/** Entrosamento do time com estes titulares nesta formação (de 0 a 100). */
export function entrosamentoDoTime(
  c: Pick<Carreira, "jogadores" | "formacoes"> & { escalacao?: { formacao: string } | null },
  titulares: readonly string[],
  formacao: string,
): number {
  if (!titulares.length) return ENTROSAMENTO_INICIAL;
  const media =
    titulares.reduce((s, id) => s + entrosamentoDe(c.jogadores[id]), 0) / titulares.length;
  return Math.round(0.8 * media + 0.2 * familiaridadeDa(c, formacao));
}

/** A partir daqui o time rende normal; abaixo, perde até 5% (em 35 ou menos). */
export const ENTROSAMENTO_SEM_DESCONTO = 70;
const ENTROSAMENTO_DESCONTO_MAXIMO = 35;
const DESCONTO_MAXIMO = 0.05;

/**
 * O rendimento pelo entrosamento (pedido do dono): entrosamento alto não dá bônus, só o baixo
 * cobra. De 70 para cima, normal; abaixo, o desconto cresce até 5% em 35 ou menos (60: −1,4%;
 * 50: −2,9%; 40: −4,3%). Vale para todas as ações do time (passe, drible, chute, desarme).
 */
export function fatorDeEntrosamento(entrosamento: number): number {
  const falta = Math.max(0, ENTROSAMENTO_SEM_DESCONTO - entrosamento);
  return 1 - Math.min(1, falta / ENTROSAMENTO_DESCONTO_MAXIMO) * DESCONTO_MAXIMO;
}

/**
 * Depois do jogo do clube: quem jogou ganha entrosamento pelos minutos (compatriotas no elenco
 * aceleram), e a formação usada fica mais familiar (as outras esfriam um pouco).
 */
export function entrosamentoDepoisDoJogo(
  c: Carreira,
  mundo: Mundo,
  x: Compromisso,
  r: ResultadoPartida,
): Carreira {
  const lado = x.mando === "casa" ? "casa" : "fora";
  const elenco = mundo.elenco(c.clube);
  const porPais = new Map<string, number>();
  for (const j of elenco) porPais.set(j.nacionalidade, (porPais.get(j.nacionalidade) ?? 0) + 1);
  const jogadores = { ...c.jogadores };
  for (const e of r.jogadores) {
    if (e.time !== lado || !e.minutos) continue;
    const antes = jogadores[e.id];
    const j = mundo.jogador(e.id);
    if (!antes || !j) continue;
    const compatriotas = (porPais.get(j.nacionalidade) ?? 1) - 1;
    const ganho = (e.minutos / 90) * 3 * (compatriotas >= 2 ? 1.4 : 1);
    jogadores[e.id] = {
      ...antes,
      entrosamento: Math.min(100, Math.round((entrosamentoDe(antes) + ganho) * 10) / 10),
    };
  }
  const formacao = c.escalacao?.formacao;
  const formacoes = { ...(c.formacoes ?? {}) };
  if (formacao) {
    for (const f of Object.keys(formacoes)) formacoes[f] = Math.max(40, (formacoes[f] ?? 0) - 1);
    formacoes[formacao] = Math.min(100, familiaridadeDa(c, formacao) + 5);
  }
  return { ...c, jogadores, ...(formacao ? { formacoes } : {}) };
}
