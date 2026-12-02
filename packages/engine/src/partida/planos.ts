/**
 * Planos de jogo (17c): o plano A é a tática e a formação com que o time começa; B e C são
 * alternativas prontas, trocadas com um clique ou por gatilhos (placar, minuto, um a menos).
 */
import { normalizarTatica, type Tatica } from "./tatica";

export type LetraDoPlano = "A" | "B" | "C";
export const LETRAS_DOS_PLANOS: readonly LetraDoPlano[] = ["A", "B", "C"];

export interface PlanoDeJogo {
  tatica: Tatica;
  /** Formação pronta do plano; null = fica na formação em uso. */
  formacao: string | null;
}

export type SituacaoDoPlacar = "perdendo" | "empatando" | "ganhando";

export interface Gatilho {
  plano: LetraDoPlano;
  placar: SituacaoDoPlacar;
  /** Minuto a partir do qual vale (1 a 120). */
  aPartirDe: number;
  /** Só com um a menos em campo. */
  umAMenos?: boolean;
}

export interface Planos {
  B: PlanoDeJogo | null;
  C: PlanoDeJogo | null;
  gatilhos: Gatilho[];
  /** O que acontece quando um gatilho bate no time do técnico: perguntar (o padrão) ou trocar. */
  aoDisparar: "perguntar" | "trocar";
}

export const PLANOS_VAZIOS: Planos = { B: null, C: null, gatilhos: [], aoDisparar: "perguntar" };

/** Gatilhos que a tela oferece de partida (o técnico liga os que quiser). */
export const GATILHOS_SUGERIDOS: readonly Gatilho[] = [
  { plano: "B", placar: "perdendo", aPartirDe: 70 },
  { plano: "C", placar: "ganhando", aPartirDe: 80 },
  { plano: "C", placar: "empatando", aPartirDe: 1, umAMenos: true },
];

const SITUACOES: readonly SituacaoDoPlacar[] = ["perdendo", "empatando", "ganhando"];

function normalizarPlano(bruto: unknown): PlanoDeJogo | null {
  if (!bruto || typeof bruto !== "object") return null;
  const b = bruto as Partial<PlanoDeJogo>;
  return {
    tatica: normalizarTatica(b.tatica),
    formacao: typeof b.formacao === "string" ? b.formacao : null,
  };
}

/** Lê os planos de um salvamento (ou nada) e devolve sempre completos e válidos. */
export function normalizarPlanos(bruto: unknown): Planos {
  if (!bruto || typeof bruto !== "object") return { ...PLANOS_VAZIOS, gatilhos: [] };
  const b = bruto as Partial<Planos>;
  const gatilhos = (Array.isArray(b.gatilhos) ? b.gatilhos : [])
    .filter(
      (g): g is Gatilho =>
        !!g &&
        (g.plano === "A" || g.plano === "B" || g.plano === "C") &&
        SITUACOES.includes(g.placar) &&
        typeof g.aPartirDe === "number",
    )
    .map((g) => ({
      plano: g.plano,
      placar: g.placar,
      aPartirDe: Math.max(1, Math.min(120, Math.round(g.aPartirDe))),
      ...(g.umAMenos ? { umAMenos: true } : {}),
    }))
    .slice(0, 6);
  return {
    B: normalizarPlano(b.B),
    C: normalizarPlano(b.C),
    gatilhos,
    aoDisparar: b.aoDisparar === "trocar" ? "trocar" : "perguntar",
  };
}

/** O gatilho vale agora? */
export function gatilhoBate(g: Gatilho, saldo: number, minuto: number, umAMenos: boolean): boolean {
  if (minuto < g.aPartirDe) return false;
  if (g.umAMenos && !umAMenos) return false;
  if (g.placar === "perdendo") return saldo < 0;
  if (g.placar === "ganhando") return saldo > 0;
  return saldo === 0;
}
