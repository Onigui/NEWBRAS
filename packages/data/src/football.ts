/**
 * Vocabulário básico do futebol no NewBras, igual ao do Brasfoot.
 * Os esquemas completos (time, jogador, liga) chegam na Fase 2.
 */

export const POSICOES = ["G", "L", "Z", "M", "A"] as const;
export type Posicao = (typeof POSICOES)[number];

export const NOME_POSICAO: Record<Posicao, string> = {
  G: "Goleiro",
  L: "Lateral",
  Z: "Zagueiro",
  M: "Meia",
  A: "Atacante",
};

export const LADOS = ["D", "E", "C"] as const;
export type Lado = (typeof LADOS)[number];

/**
 * Atributos de goleiro. As características (as 2 que o Brasfoot mostra) são os atributos mais altos.
 */
export const CARACTERISTICAS_GOLEIRO = [
  "colocacao",
  "saida",
  "reflexo",
  "penalti",
  "reposicao",
] as const;

/** Atributos de jogador de linha: os 10 do Brasfoot, mais chute de longe e força física. */
export const CARACTERISTICAS_LINHA = [
  "armacao",
  "cabeceio",
  "cruzamento",
  "desarme",
  "drible",
  "finalizacao",
  "marcacao",
  "passe",
  "resistencia",
  "velocidade",
  "chuteLonge",
  "forcaFisica",
] as const;

export type CaracteristicaGoleiro = (typeof CARACTERISTICAS_GOLEIRO)[number];
export type CaracteristicaLinha = (typeof CARACTERISTICAS_LINHA)[number];
export type Caracteristica = CaracteristicaGoleiro | CaracteristicaLinha;

export const NOME_CARACTERISTICA: Record<Caracteristica, string> = {
  colocacao: "Colocação",
  saida: "Saída do gol",
  reflexo: "Reflexo",
  penalti: "Defesa de pênalti",
  reposicao: "Reposição",
  armacao: "Armação",
  cabeceio: "Cabeceio",
  cruzamento: "Cruzamento",
  desarme: "Desarme",
  drible: "Drible",
  finalizacao: "Finalização",
  marcacao: "Marcação",
  passe: "Passe",
  resistencia: "Resistência",
  velocidade: "Velocidade",
  chuteLonge: "Chute de longe",
  forcaFisica: "Força física",
};

/** Força vai de 1 a 100, como no Brasfoot. */
export const FORCA_MIN = 1;
export const FORCA_MAX = 100;

/**
 * Regra do NewBras: só o Cristiano Ronaldo, o jogador mais completo da história, chega a 99 de força
 * (no auge). Messi vem em segundo, com 97. Nenhum outro jogador passa de 97: nem força, nem potencial.
 */
export const FORCA_RECORDE = 99;
export const FORCA_TETO = 97;

/**
 * Elenco profissional: no máximo 30 jogadores por clube, como a lista A da CBF a partir de 2027
 * (as ligas europeias inscrevem 25 mais os jovens). Jogadores da base ficam fora dessa conta.
 */
export const ELENCO_MAXIMO = 30;
/** Idade máxima para um jogador que sobra no elenco ir para a base em vez de sair do clube. */
export const IDADE_MAXIMA_BASE = 20;
/** Vagas na base de cada clube. */
export const BASE_MAXIMA = 15;

/** Características válidas para a posição. */
export function caracteristicasDaPosicao(posicao: Posicao): readonly Caracteristica[] {
  return posicao === "G" ? CARACTERISTICAS_GOLEIRO : CARACTERISTICAS_LINHA;
}

/**
 * Rótulos dos jogadores (pedido do dono, 03/12/2026): só ganha título quem chega lá de verdade.
 * Pela força já alcançada (a de hoje ou o auge): craque a partir de 86, estrela de 88, lenda de 90
 * e gênio de 92. Ter potencial alto não basta.
 */
export const FORCA_CRAQUE = 86;
export const FORCA_ESTRELA = 88;
export const FORCA_LENDA = 90;
export const FORCA_GENIO = 92;
/**
 * Para os jovens (base e até 23 anos), pelo potencial: promessa a partir de 86, joia de 88,
 * fenômeno de 90 e prodígio de 92. O rótulo não garante nada: quem não joga ou vive machucado
 * pode nunca chegar lá e ficar como a eterna promessa.
 */
export const POTENCIAL_PROMESSA = 86;
export const POTENCIAL_JOIA = 88;
export const POTENCIAL_FENOMENO = 90;
export const POTENCIAL_PRODIGIO = 92;
/** Até essa idade o jovem ainda leva o rótulo pelo potencial. */
export const IDADE_DE_PROMESSA = 23;

export type RotuloPelaForca = "craque" | "estrela" | "lenda" | "genio";
export type RotuloPeloPotencial = "promessa" | "joia" | "fenomeno" | "prodigio";
export type RotuloDoJogador = RotuloPelaForca | RotuloPeloPotencial;

/** O rótulo pela força alcançada (a de hoje ou o auge da carreira). */
export function rotuloPelaForca(forca: number, auge = 0): RotuloPelaForca | undefined {
  const f = Math.max(forca, auge);
  return f >= FORCA_GENIO
    ? "genio"
    : f >= FORCA_LENDA
      ? "lenda"
      : f >= FORCA_ESTRELA
        ? "estrela"
        : f >= FORCA_CRAQUE
          ? "craque"
          : undefined;
}

/** O rótulo pelo potencial (só para os jovens). */
export function rotuloPeloPotencial(potencial: number): RotuloPeloPotencial | undefined {
  return potencial >= POTENCIAL_PRODIGIO
    ? "prodigio"
    : potencial >= POTENCIAL_FENOMENO
      ? "fenomeno"
      : potencial >= POTENCIAL_JOIA
        ? "joia"
        : potencial >= POTENCIAL_PROMESSA
          ? "promessa"
          : undefined;
}

/** Craque ou acima (o que pesa no valor, no salário, na frieza e na liderança). */
export const ehCraque = (j: { forca: number; forcaAuge?: number | undefined }) =>
  rotuloPelaForca(j.forca, j.forcaAuge ?? 0) !== undefined;

/** O rótulo do jogador na idade: pela força, se tiver; senão, até 23 anos, pelo potencial. */
export function rotuloDoJogador(
  j: { forca: number; forcaAuge?: number | undefined; potencial: number },
  idade: number,
): RotuloDoJogador | undefined {
  return (
    rotuloPelaForca(j.forca, j.forcaAuge ?? 0) ??
    (idade <= IDADE_DE_PROMESSA ? rotuloPeloPotencial(j.potencial) : undefined)
  );
}
