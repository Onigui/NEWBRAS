/**
 * Qual animação acompanha o deslocamento de um jogador na 2.5D, e em que ritmo, para os pés
 * acompanharem o chão (sem deslizar): parado, andando ou correndo.
 */

/** Acima disso (metros por segundo) o jogador corre; entre os dois, anda; abaixo, fica parado. */
export const CORRENDO = 2.2;
export const ANDANDO = 0.25;
/** Uma passada do andar (os dois passos da folha) cobre uns 1,5 m. */
export const PASSADA_DO_ANDAR = 1.5;

/** A animação e quanto dura um ciclo dela (ms) nessa velocidade; null quando está parado. */
export function passoDoMovimento(
  v: number,
  duracaoDoAndar = 1,
  duracaoDoCorrer = 0.83,
): { anim: "andar" | "correr"; ciclo: number } | null {
  if (v > CORRENDO)
    return { anim: "correr", ciclo: duracaoDoCorrer * Math.min(1.6, Math.max(0.6, 5 / v)) * 1000 };
  if (v > ANDANDO)
    return { anim: "andar", ciclo: (duracaoDoAndar * PASSADA_DO_ANDAR * 1000) / Math.max(0.5, v) };
  return null;
}
