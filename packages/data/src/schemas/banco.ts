import { z } from "zod";
import { Clube } from "./clube";
import { CodigoPais, Data, Id, NomeTexto } from "./comum";
import { Competicao } from "./competicao";
import { Jogador } from "./jogador";
import { DataFifa, Estado, Pais } from "./mundo";
import { Selecao, Tecnico } from "./pessoas";

export const FORMATO_BANCO = 1;

export const MetaBanco = z.object({
  /** Identificador no formato autor/nome (ex.: "newbras/mundo-2026"). */
  id: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/, "use o formato autor/nome"),
  nome: NomeTexto,
  versao: z.string().regex(/^\d+\.\d+\.\d+$/, "versão no formato 1.0.0"),
  descricao: z.string().max(500).optional(),
  atualizadoEm: Data,
});

/**
 * Fotografia do momento real (17e): o que aconteceu antes da carreira, para o jogo começar como o
 * futebol está de verdade. Atualizada antes do lançamento por quem mantém o banco.
 */
export const Momento = z.object({
  /** Dia da fotografia. */
  data: Data,
  /** Edições reais do melhor do mundo (temporada de agosto a julho), com o ranking em ordem. */
  melhoresDoMundo: z
    .array(
      z.object({
        ano: z.int(),
        /** Dia da cerimônia de verdade. */
        data: Data,
        /** Jogadores do 1º lugar em diante (ids do banco). */
        ranking: z.array(Id),
        revelacao: Id.optional(),
        tecnico: z.object({ nome: NomeTexto, clube: Id.optional() }).optional(),
      }),
    )
    .default([]),
  /** Temporadas antes da carreira: os primeiros da tabela final e o artilheiro de cada liga. */
  temporadas: z
    .array(
      z.object({
        competicao: Id,
        temporada: z.string(),
        /** Dia em que a temporada terminou. */
        data: Data,
        /** Do campeão em diante (ids dos clubes). */
        tabela: z.array(Id),
        artilheiro: z
          .object({ jogador: Id, clube: Id.optional(), gols: z.int().min(0) })
          .optional(),
      }),
    )
    .default([]),
  /** Ranking da Fifa das seleções (pontos oficiais), do dia da publicação. */
  rankingFifa: z
    .object({ data: Data, pontos: z.record(CodigoPais, z.number().min(0).max(3000)) })
    .optional(),
  /** Técnicos de verdade dos clubes e seleções, com a reputação (0 a 5, como os técnicos). */
  tecnicos: z
    .array(
      z.object({
        nome: NomeTexto,
        reputacao: z.int().min(0).max(5),
        clube: Id.optional(),
        selecao: CodigoPais.optional(),
      }),
    )
    .default([]),
});
export type Momento = z.infer<typeof Momento>;
export type MomentoEntrada = z.input<typeof Momento>;

/** Banco de dados completo: tudo que o jogo precisa para começar uma carreira. */
export const Banco = z.object({
  formato: z.literal(FORMATO_BANCO),
  meta: MetaBanco,
  paises: z.array(Pais).default([]),
  estados: z.array(Estado).default([]),
  datasFifa: z.array(DataFifa).default([]),
  clubes: z.array(Clube).default([]),
  jogadores: z.array(Jogador).default([]),
  competicoes: z.array(Competicao).default([]),
  selecoes: z.array(Selecao).default([]),
  tecnicos: z.array(Tecnico).default([]),
  momento: Momento.optional(),
});
export type Banco = z.infer<typeof Banco>;
export type BancoEntrada = z.input<typeof Banco>;

/**
 * Patch: muda um banco sem copiá-lo inteiro. Itens com o mesmo id substituem os do banco;
 * itens novos são acrescentados; `remover` tira itens pelo id.
 */
export const Patch = z.object({
  formato: z.literal(FORMATO_BANCO),
  meta: MetaBanco.extend({ estende: z.string() }),
  remover: z
    .object({
      clubes: z.array(Id).default([]),
      jogadores: z.array(Id).default([]),
      competicoes: z.array(Id).default([]),
      tecnicos: z.array(Id).default([]),
    })
    .default({ clubes: [], jogadores: [], competicoes: [], tecnicos: [] }),
  paises: z.array(Pais).default([]),
  estados: z.array(Estado).default([]),
  datasFifa: z.array(DataFifa).default([]),
  clubes: z.array(Clube).default([]),
  jogadores: z.array(Jogador).default([]),
  competicoes: z.array(Competicao).default([]),
  selecoes: z.array(Selecao).default([]),
  tecnicos: z.array(Tecnico).default([]),
  /** Substitui a fotografia do momento real inteira. */
  momento: Momento.optional(),
});
export type Patch = z.infer<typeof Patch>;
export type PatchEntrada = z.input<typeof Patch>;
