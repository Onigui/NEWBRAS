/**
 * A aparência do jogador na partida em 3D. Tudo é opcional: o que não vem, o jogo sugere pelo próprio
 * jogador (sempre igual). Só há peças e cores; o rosto continua apenas sugerido, por decisão do dono.
 */
import { z } from "zod";
import { Cor } from "./schemas/comum";

export const CORTES = [
  "careca",
  "maquina",
  "curto",
  "degrade",
  "topete",
  "para-tras",
  "moicano",
  "cacheado",
  "black",
  "trancas",
  "dreads",
  "ondulado",
  "comprido",
  "coque",
  "rabo",
] as const;
export type Corte = (typeof CORTES)[number];

export const BARBAS = ["sem", "curta", "cheia", "longa", "bigode", "cavanhaque"] as const;
export type Barba = (typeof BARBAS)[number];

export const MANGAS = ["curta", "dobrada", "comprida", "termica"] as const;
export type Manga = (typeof MANGAS)[number];

/** Em que braço ou perna vai a peça que pode ir de um lado só. */
export const LADOS_DA_PECA = ["sem", "esquerdo", "direito", "os-dois"] as const;
export type LadoDaPeca = (typeof LADOS_DA_PECA)[number];

export const LUVAS = ["sem", "curta", "longa"] as const;
export type Luva = (typeof LUVAS)[number];

/** O que prende ou enfeita o cabelo. */
export const ENFEITES = ["sem", "elastico", "laco"] as const;
export type Enfeite = (typeof ENFEITES)[number];
/** Só estes cortes têm onde prender um elástico; o laço vai em qualquer um que tenha volume. */
export const CORTES_PRESOS: readonly Corte[] = ["coque", "rabo"];
export const CORTES_SEM_LACO: readonly Corte[] = ["careca", "maquina", "moicano"];

export const FAIXAS = ["fina", "larga"] as const;

/** Os desenhos de tatuagem: formas grandes, que combinam com o corpo de facetas. */
export const TATUAGENS = [
  "sem",
  "faixas",
  "tribal",
  "geometrica",
  "ondas",
  "estrelas",
  "folhas",
  "fechada",
] as const;
export type Tatuagem = (typeof TATUAGENS)[number];

export const COMEMORACOES_DO_JOGO = [
  "bandeirinha",
  "aviao",
  "torcida",
  "ceu",
  "garcom",
  "de-bracos-abertos",
  "coracao",
  "silencio",
  "bracos-cruzados",
  "mao-no-peito",
] as const;
export type IdDaComemoracao = (typeof COMEMORACOES_DO_JOGO)[number];

/** Os limites do corpo, em % do corpo base (a barriga vai de 0 a 100). */
export const LIMITES_DO_CORPO = {
  porte: [86, 120],
  ombros: [90, 116],
  barriga: [0, 100],
} as const;
const entre = ([a, b]: readonly [number, number]) => z.int().min(a).max(b);

export const Aparencia = z.object({
  pele: Cor.optional(),
  corte: z.enum(CORTES).optional(),
  cabelo: Cor.optional(),
  barba: z.enum(BARBAS).optional(),
  /** Sem ela, a barba é da cor do cabelo. */
  corDaBarba: Cor.optional(),
  porte: entre(LIMITES_DO_CORPO.porte).optional(),
  ombros: entre(LIMITES_DO_CORPO.ombros).optional(),
  barriga: entre(LIMITES_DO_CORPO.barriga).optional(),
  chuteira: Cor.optional(),
  sola: Cor.optional(),
  manga: z.enum(MANGAS).optional(),
  /** Sem ela, a manga térmica e a calça térmica são pretas. */
  corDaTermica: Cor.optional(),
  /** Calça térmica por baixo do calção. */
  termica: z.boolean().optional(),
  meiaBaixa: z.boolean().optional(),
  luvas: z.enum(LUVAS).optional(),
  corDaLuva: Cor.optional(),
  /** A faixa da cabeça: a cor, ou "sem". */
  faixa: z.union([Cor, z.literal("sem")]).optional(),
  formaDaFaixa: z.enum(FAIXAS).optional(),
  enfeite: z.enum(ENFEITES).optional(),
  corDoEnfeite: Cor.optional(),
  oculos: z.union([Cor, z.literal("sem")]).optional(),
  mascara: z.union([Cor, z.literal("sem")]).optional(),
  munhequeira: z.enum(LADOS_DA_PECA).optional(),
  corDaMunhequeira: Cor.optional(),
  bandagemPunho: z.enum(LADOS_DA_PECA).optional(),
  bandagemAntebraco: z.enum(LADOS_DA_PECA).optional(),
  bandagemJoelho: z.enum(LADOS_DA_PECA).optional(),
  bandagemCoxa: z.enum(LADOS_DA_PECA).optional(),
  corDaBandagem: Cor.optional(),
  tatuagemBracoE: z.enum(TATUAGENS).optional(),
  tatuagemAntebracoE: z.enum(TATUAGENS).optional(),
  tatuagemBracoD: z.enum(TATUAGENS).optional(),
  tatuagemAntebracoD: z.enum(TATUAGENS).optional(),
  corDaTatuagem: Cor.optional(),
  comemoracao: z.enum(COMEMORACOES_DO_JOGO).optional(),
});
export type Aparencia = z.infer<typeof Aparencia>;

/** A aparência numa célula de planilha: `pele=#cf9a72 corte=black barba=curta porte=104`. */
export function aparenciaEmTexto(a: Aparencia | undefined): string {
  if (!a) return "";
  return Object.entries(a)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${typeof v === "boolean" ? (v ? "sim" : "nao") : v}`)
    .join(" ");
}

/** O contrário de `aparenciaEmTexto`. O que não reconhece fica como veio, para a validação apontar. */
export function aparenciaDoTexto(texto: string): Record<string, unknown> | undefined {
  const r: Record<string, unknown> = {};
  for (const parte of texto.trim().split(/[\s,;|]+/)) {
    const i = parte.indexOf("=");
    if (i < 1) continue;
    const k = parte.slice(0, i);
    const v = parte.slice(i + 1);
    r[k] =
      v === "sim" ? true : v === "nao" || v === "não" ? false : /^\d+$/.test(v) ? Number(v) : v;
  }
  return Object.keys(r).length ? r : undefined;
}
