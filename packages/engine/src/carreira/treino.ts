/**
 * Treino e entrosamento (17j, primeira parte).
 *
 * **Treino:** o treino do dia tem atividade (físico, tático, finalização, defesa, recuperação e,
 * na 17j quarta parte, os formatos dos clubes: rondo, jogo reduzido pequeno, médio e grande e o
 * coletivo 11 contra 11) e intensidade (leve, normal ou forte). No automático, o auxiliar segue a
 * semana dos clubes (microciclo): recuperação depois do jogo, força com jogos pequenos 4 dias antes,
 * coletivo 3 dias antes, finalização 2 dias antes e ativação com rondo na véspera. O treino mexe na
 * recuperação diária, no risco de lesão, no entrosamento (o coletivo e o tático também deixam a
 * formação mais familiar) e na evolução dos jovens (que entra na virada da temporada).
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

export type FocoDoTreino =
  | "fisico"
  | "tatico"
  | "finalizacao"
  | "defesa"
  | "recuperacao"
  /** Roda de posse (5 contra 2): técnica e ativação, pouca carga. */
  | "rondo"
  /** 3 contra 3 e 4 contra 4: muita aceleração e freada, técnica em espaço curto. */
  | "reduzido-pequeno"
  /** 5 contra 5 a 7 contra 7: técnica e tática juntas. */
  | "reduzido-medio"
  /** 8 contra 8 a 10 contra 10: corrida em alta velocidade e transições. */
  | "reduzido-grande"
  /** 11 contra 11, titulares contra reservas: o esquema de jogo. */
  | "coletivo";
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
/** Quem sobe da base conhece o clube, mas nunca jogou com o grupo de cima. */
export const ENTROSAMENTO_DA_BASE = 55;
/**
 * O treino sozinho leva o entrosamento até aqui; acima disso, só jogando (pedido do dono: o
 * entrosamento não pode ser alto só porque o jogador já estava no clube).
 */
export const TETO_DO_TREINO = 80;
/** Jogos seguidos do time sem entrar a partir dos quais o reserva começa a perder entrosamento. */
export const RESERVA_LONGA = 6;
/** Até onde o reserva esquecido cai (e até onde o treino ainda o levanta). */
export const PISO_DA_RESERVA = 60;
const PERDA_DA_RESERVA = 0.15;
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
 * O treino do dia. No automático, a semana dos clubes (microciclo, pesquisado em 03/12/2026):
 *
 * - Dia do jogo e o seguinte: recuperação leve; 2 dias depois, recuperação normal.
 * - Véspera: ativação com rondo, leve.
 * - 2 dias antes: finalização (velocidade), normal.
 * - 3 dias antes: coletivo 11 contra 11 (o esquema), normal.
 * - 4 dias antes: força com jogos reduzidos pequenos, forte.
 * - 5 dias antes: jogo reduzido médio; mais longe, tático e defesa alternando.
 * - Jogos a cada 3 ou 4 dias: sobra só recuperação e a ativação (as regras acima já dão isso).
 * - Sem jogo por perto (pré-temporada): físico forte, jogo reduzido grande forte, jogo reduzido
 *   pequeno forte e rondo, em rodízio.
 */
export function treinoDoDia(
  c: Carreira,
  data: string,
): { foco: FocoDoTreino; intensidade: IntensidadeDoTreino } {
  const plano = planoDe(c);
  if (!plano.automatico) return { foco: plano.foco, intensidade: plano.intensidade };
  const { ate, desde } = distanciaDosJogos(c, data);
  const dia = diasEntre("2026-01-05", data);
  if (ate >= 10 && desde >= 10) {
    const rodizio: FocoDoTreino[] = ["fisico", "reduzido-grande", "reduzido-pequeno", "rondo"];
    const foco = rodizio[((dia % 4) + 4) % 4]!;
    return { foco, intensidade: foco === "rondo" ? "normal" : "forte" };
  }
  if (ate === 0 || desde <= 1) return { foco: "recuperacao", intensidade: "leve" };
  if (ate === 1) return { foco: "rondo", intensidade: "leve" };
  if (desde === 2) return { foco: "recuperacao", intensidade: "normal" };
  if (ate === 2) return { foco: "finalizacao", intensidade: "normal" };
  if (ate === 3) return { foco: "coletivo", intensidade: "normal" };
  if (ate === 4) return { foco: "reduzido-pequeno", intensidade: "forte" };
  if (ate === 5) return { foco: "reduzido-medio", intensidade: "normal" };
  return { foco: dia % 2 ? "defesa" : "tatico", intensidade: "normal" };
}

type Treino = ReturnType<typeof treinoDoDia>;

/**
 * O que cada atividade faz, além da intensidade: recuperação da condição, risco de lesão,
 * entrosamento por dia e familiaridade da formação por dia (pela pesquisa: os jogos pequenos
 * cansam e machucam mais e dão mais toques na bola; os grandes, mais corrida em velocidade e mais
 * esquema; o rondo é leve e técnico).
 */
const EFEITO: Record<
  FocoDoTreino,
  { recupera: number; lesao: number; entrosamento: number; formacao: number }
> = {
  fisico: { recupera: 1.1, lesao: 1, entrosamento: 0.12, formacao: 0 },
  tatico: { recupera: 1, lesao: 1, entrosamento: 0.35, formacao: 0.3 },
  finalizacao: { recupera: 1, lesao: 1, entrosamento: 0.12, formacao: 0 },
  defesa: { recupera: 1, lesao: 1, entrosamento: 0.12, formacao: 0 },
  recuperacao: { recupera: 1.3, lesao: 0.5, entrosamento: 0.05, formacao: 0 },
  rondo: { recupera: 1.1, lesao: 0.7, entrosamento: 0.15, formacao: 0 },
  "reduzido-pequeno": { recupera: 0.85, lesao: 1.2, entrosamento: 0.15, formacao: 0 },
  "reduzido-medio": { recupera: 0.95, lesao: 1, entrosamento: 0.25, formacao: 0.1 },
  "reduzido-grande": { recupera: 0.9, lesao: 1.1, entrosamento: 0.3, formacao: 0.2 },
  coletivo: { recupera: 0.95, lesao: 1, entrosamento: 0.4, formacao: 0.5 },
};

/**
 * Quanto o treino do dia gasta da condição (pedido do dono): treinar cansa, bem menos que um
 * jogo (que tira de 25 a 40). A recuperação não gasta; o rondo, quase nada; o coletivo e os jogos
 * reduzidos, mais. A intensidade multiplica (leve 0,6; forte 1,4).
 */
const DESGASTE: Record<FocoDoTreino, number> = {
  recuperacao: 0,
  rondo: 1,
  finalizacao: 2,
  defesa: 2.5,
  tatico: 2.5,
  "reduzido-medio": 4,
  fisico: 5,
  "reduzido-pequeno": 5,
  "reduzido-grande": 5,
  coletivo: 6,
};

export function desgasteDoTreino(t: Treino): number {
  const daIntensidade = t.intensidade === "leve" ? 0.6 : t.intensidade === "forte" ? 1.4 : 1;
  return DESGASTE[t.foco] * daIntensidade;
}

/** A recuperação diária da condição, multiplicada pelo treino. */
export function fatorDeRecuperacao(t: Treino): number {
  const base = t.intensidade === "leve" ? 1.2 : t.intensidade === "forte" ? 0.85 : 1;
  return base * EFEITO[t.foco].recupera;
}

/** O risco de lesão no treino, multiplicado pelo treino. */
export function fatorDeLesaoNoTreino(t: Treino): number {
  if (t.foco === "recuperacao") return 0.5;
  return (
    (t.intensidade === "leve" ? 0.6 : t.intensidade === "forte" ? 1.5 : 1) * EFEITO[t.foco].lesao
  );
}

/** Entrosamento ganho num dia de treino. */
export function entrosamentoDoTreino(t: Treino): number {
  return (
    EFEITO[t.foco].entrosamento *
    (t.intensidade === "forte" ? 1.2 : t.intensidade === "leve" ? 0.8 : 1)
  );
}

/** Familiaridade da formação ganha num dia de treino (coletivo e tático, sobretudo). */
export const formacaoDoTreino = (t: Treino): number => EFEITO[t.foco].formacao;

const DO_FOCO: Record<FocoDoTreino, Partial<Record<Posicao, number>>> = {
  fisico: {},
  tatico: { G: 0.8, L: 0.8, Z: 0.8, M: 0.8, A: 0.8 },
  finalizacao: { A: 1.5, M: 1.3, Z: 0.6, L: 0.7, G: 0.4 },
  defesa: { Z: 1.5, L: 1.3, G: 1.2, M: 0.8, A: 0.5 },
  recuperacao: { G: 0, L: 0, Z: 0, M: 0, A: 0 },
  rondo: { M: 1.2, L: 1, Z: 0.8, A: 1, G: 0.4 },
  "reduzido-pequeno": { A: 1.3, M: 1.2, L: 1.1, Z: 1, G: 0.8 },
  "reduzido-medio": {},
  "reduzido-grande": { L: 1.2, A: 1.1, M: 1, Z: 1, G: 0.6 },
  coletivo: { G: 0.9, L: 0.9, Z: 0.9, M: 0.9, A: 0.9 },
};

/** A formação do time fica mais familiar com o treino do dia (fora das férias). */
export function formacaoNoTreino(c: Carreira, data: string): Carreira {
  const ganho = formacaoDoTreino(treinoDoDia(c, data));
  const formacao = c.escalacao?.formacao;
  if (!ganho || !formacao) return c;
  const atual = familiaridadeDa(c, formacao);
  if (atual >= 100) return c;
  return {
    ...c,
    formacoes: {
      ...(c.formacoes ?? {}),
      [formacao]: Math.min(100, Math.round((atual + ganho) * 100) / 100),
    },
  };
}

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

/**
 * O entrosamento do dia de quem treinou: o treino sobe até o teto (80); quem está há muito tempo
 * sem jogar (6 jogos ou mais do time) não ganha e cai devagar até 60, e quem já está abaixo disso
 * ainda sobe com o treino até 60.
 */
export function entrosamentoDoDia(
  e: Pick<EstadoJogador, "entrosamento" | "semJogar">,
  treino: Treino,
  auxiliar = 1,
): number {
  const atual = entrosamentoDe(e);
  const ganho = entrosamentoDoTreino(treino) * auxiliar;
  if ((e.semJogar ?? 0) >= RESERVA_LONGA)
    return atual > PISO_DA_RESERVA
      ? Math.max(PISO_DA_RESERVA, atual - PERDA_DA_RESERVA)
      : Math.min(PISO_DA_RESERVA, atual + ganho);
  return atual >= TETO_DO_TREINO ? atual : Math.min(TETO_DO_TREINO, atual + ganho);
}

/**
 * O entrosamento de uma dupla (a linha entre dois vizinhos no campo): pesa mais o do menos
 * entrosado (um recém-chegado puxa a dupla para baixo) e compatriotas se entendem um pouco melhor.
 */
export function entrosamentoDaDupla(a: number, b: number, compatriotas = false): number {
  return Math.min(
    100,
    Math.round(0.65 * Math.min(a, b) + 0.35 * Math.max(a, b) + (compatriotas ? 3 : 0)),
  );
}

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
