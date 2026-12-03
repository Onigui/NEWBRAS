import { z } from "zod";
import { CodigoPais, Cor, Id, NomeTexto } from "./comum";

export const CAMPOS_A_CONFERIR = ["nome", "cidade", "estadio", "capacidade", "cores"] as const;

/** Formas de escudo que o jogo desenha (sem logotipos oficiais: o escudo é gerado nas cores do clube). */
export const FORMAS_ESCUDO = ["classico", "redondo", "diamante", "flamula", "moderno"] as const;
/** Desenho dentro do escudo. */
export const PADROES_ESCUDO = ["liso", "faixa", "listras", "metades", "cruz", "chevron"] as const;
/** Desenhos de camisa. */
export const PADROES_CAMISA = [
  "lisa",
  "listras-verticais",
  "listras-horizontais",
  "faixa-diagonal",
  "metades",
  "gola-contraste",
] as const;

/**
 * Imagem própria enviada no editor (17g): PNG, WebP ou JPEG em data URL, já reduzida pelo editor.
 * Fica só no aparelho de quem enviou e no pacote que ele exportar; o jogo nunca traz logotipos.
 */
export const ImagemPropria = z
  .string()
  .max(200_000, "imagem grande demais")
  .regex(/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/, "imagem em PNG, WebP ou JPEG");

export const Escudo = z.object({
  forma: z.enum(FORMAS_ESCUDO),
  padrao: z.enum(PADROES_ESCUDO),
  /** Imagem própria no lugar do escudo desenhado. */
  imagem: ImagemPropria.optional(),
});
export type Escudo = z.infer<typeof Escudo>;

export const Camisa = z.object({
  padrao: z.enum(PADROES_CAMISA),
  /** Cor de fundo. */
  cor1: Cor,
  /** Cor do desenho, da gola e dos números. */
  cor2: Cor,
  /** Imagem própria da camisa (as cores continuam valendo no mini-campo e nos números). */
  imagem: ImagemPropria.optional(),
});
export type Camisa = z.infer<typeof Camisa>;

export const Clube = z.object({
  id: Id,
  nome: NomeTexto,
  /** Nome curto mostrado em tabelas e placares (ex.: "Flamengo"). */
  nomeCurto: z.string().trim().min(1).max(20),
  /** Abreviação de 3 letras (ex.: "FLA"). */
  abreviacao: z.string().regex(/^[A-Z0-9]{3}$/, "3 letras ou números maiúsculos"),
  pais: CodigoPais,
  estado: z
    .string()
    .regex(/^[A-Z]{2,3}$/)
    .optional(),
  cidade: NomeTexto,
  estadio: z.object({
    nome: NomeTexto,
    capacidade: z.int().min(500).max(200_000),
  }),
  cores: z.object({
    primaria: Cor,
    secundaria: Cor,
    terciaria: Cor.optional(),
  }),
  /** Reputação de 1 (municipal) a 5 (mundial), como no Brasfoot. */
  reputacao: z.int().min(1).max(5),
  /** Nível técnico de referência (1 a 100), usado para gerar jogadores. */
  nivel: z.int().min(1).max(100),
  /** Clássicos: ids dos rivais. */
  rivais: z.array(Id).default([]),
  /** Equipe B ou sub-23 de outro clube. Não pode jogar a mesma divisão do clube principal. */
  filialDe: Id.optional(),
  tecnico: NomeTexto.optional(),
  fundacao: z.int().min(1850).max(2100).optional(),
  /** Escudo desenhado pelo jogo. Sem ele, o jogo escolhe forma e desenho a partir do id. */
  escudo: Escudo.optional(),
  /** Até 3 camisas (titular, reserva e terceira). Sem elas, o jogo usa as cores do clube. */
  camisas: z.array(Camisa).min(1).max(3).optional(),
  /** Campos ainda não confirmados em fonte; o editor destaca para correção. */
  aConferir: z.array(z.enum(CAMPOS_A_CONFERIR)).default([]),
});
export type Clube = z.infer<typeof Clube>;
export type ClubeEntrada = z.input<typeof Clube>;
