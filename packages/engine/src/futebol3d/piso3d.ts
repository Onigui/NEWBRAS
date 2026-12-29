/**
 * O peso do gramado: molhado, a bola corre menos; com neve, corre menos ainda e o jogador escorrega. É
 * tempero, não outro jogo: a soma dos efeitos muda no máximo uns 5% dos números da partida (medido em `docs/DECISOES.md`).
 */
export type Piso = "seco" | "molhado" | "neve";

export interface Chao {
  /** Quanto a grama segura a bola que rola (1 é a grama seca). */
  segura: number;
  /** Quanto da altura a bola devolve no quique, e quanto da velocidade ela guarda. */
  quica: number;
  guarda: number;
  /** Quanto a chuteira agarra (1: não escorrega). */
  agarra: number;
  /** A chance de perder o pé numa freada ou virada em velocidade, a cada décimo de segundo. */
  escorrega: number;
}

export const CHAO: Record<Piso, Chao> = {
  seco: { segura: 1, quica: 0.56, guarda: 0.8, agarra: 1, escorrega: 0 },
  molhado: { segura: 1.1, quica: 0.51, guarda: 0.82, agarra: 0.93, escorrega: 0.0008 },
  neve: { segura: 1.16, quica: 0.46, guarda: 0.78, agarra: 0.9, escorrega: 0.0022 },
};
