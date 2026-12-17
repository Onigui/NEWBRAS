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

/**
 * Para onde o corpo olha e com que passo, quando o jogador sem a bola anda devagar olhando o
 * lance: recuando de costas (o zagueiro que volta sem dar as costas para a jogada), de lado
 * (passo de marcação) ou de frente. Correndo, olha para onde corre.
 */
export function jeitoDeAndar(
  vx: number,
  vy: number,
  olhar: number,
  tem: { recuar: boolean; deLado: boolean },
): { anim: "andar" | "correr" | "recuar" | "passoDir" | "passoEsq"; angulo: number } | null {
  const v = Math.hypot(vx, vy);
  const passo = passoDoMovimento(v);
  if (!passo) return null;
  const rumo = Math.atan2(vy, vx);
  if (v <= OLHANDO_O_LANCE) {
    // Diferença entre para onde anda e para onde olha (de 0 a 180 graus).
    const dif = Math.abs(Math.atan2(Math.sin(rumo - olhar), Math.cos(rumo - olhar)));
    if (tem.recuar && dif > (135 * Math.PI) / 180) return { anim: "recuar", angulo: olhar };
    if (tem.deLado && dif > (50 * Math.PI) / 180 && dif < (130 * Math.PI) / 180) {
      // A direita de quem olha para `olhar` (campo com x para a direita, y para o fundo, z para cima).
      const paraDireita = vx * Math.sin(olhar) - vy * Math.cos(olhar) > 0;
      return { anim: paraDireita ? "passoDir" : "passoEsq", angulo: olhar };
    }
  }
  return { anim: passo.anim, angulo: rumo };
}

/** Até essa velocidade (m/s), quem está sem a bola anda olhando o lance (de costas ou de lado). */
export const OLHANDO_O_LANCE = 3.6;
