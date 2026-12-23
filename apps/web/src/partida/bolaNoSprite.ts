/**
 * Alguns quadros das folhas do Gemini já trazem a bola desenhada (o goleiro segurando, o domínio,
 * o drible, a cobrança de lateral). Para não aparecerem duas bolas, a regra é uma bola só na tela:
 *
 * - quem está nesse quadro tem a bola e ela está perto: a do sprite vale e a do jogo não é
 *   desenhada;
 * - sem a bola (ela já saiu do pé ou da mão, ou é um rebote solto perto dele): o quadro troca por
 *   um parecido sem bola. Antes valia só a distância, e no rebote do goleiro a bola de verdade
 *   sumia e a do desenho ficava nas mãos dele enquanto o atacante fazia o gol (visto pelo dono em
 *   18/12).
 */

export interface PoseComQuadro {
  anim: string;
  quadro: number;
}

/** Quadros (de 0 em diante) em que a folha já tem a bola desenhada. */
export const BOLA_NO_QUADRO: Readonly<Record<string, readonly number[]>> = {
  gAgarra: [2, 3, 4],
  gAgarraAlto: [2, 3, 4],
  gSaida: [1, 2, 3],
  gRasteira: [1, 2, 3],
  gEspalma: [2],
  gChutao: [0, 1, 2, 3, 4],
  gArremesso: [0, 1, 2],
  // Versões viradas para a esquerda (folhas 32 e 33): a bola só nos primeiros quadros.
  gChutaoEsq: [0, 1, 2],
  gArremessoEsq: [0, 1],
  gMergulhoEsq: [3, 4],
  gMergulhoDir: [3, 4],
  gVoo: [3, 4],
  gSalto: [3, 4],
  gAndarBola: [0, 1, 2, 3, 4, 5],
  lateral: [0, 1, 2],
  dominio: [1, 2, 3],
  drible: [0, 1, 2, 3, 4],
  dividida: [1, 2, 3],
};

/** Mais perto que isso (metros, no chão), a bola do jogo é a do sprite. */
export const PERTO_DA_BOLA = 2.6;

/** O quadro parecido sem a bola, para quando ela já saiu. */
const SEM_BOLA: Readonly<Record<string, (q: number) => PoseComQuadro>> = {
  gAgarra: (q) => ({ anim: "gAgarra", quadro: Math.min(q, 1) }),
  gAgarraAlto: (q) => ({ anim: "gAgarraAlto", quadro: Math.min(q, 1) }),
  gSaida: (q) => ({ anim: "gSaida", quadro: q === 0 ? 0 : 4 }),
  gRasteira: (q) => ({ anim: "gRasteira", quadro: q === 0 ? 0 : 4 }),
  gEspalma: () => ({ anim: "gEspalma", quadro: 3 }),
  gChutao: (q) => ({ anim: "chute", quadro: Math.min(q, 4) }),
  gArremesso: (q) => ({ anim: "passe", quadro: Math.min(q + 1, 3) }),
  gChutaoEsq: (q) => ({ anim: "chute", quadro: Math.min(q + 1, 4) }),
  gArremessoEsq: () => ({ anim: "gArremesso", quadro: 3 }),
  gMergulhoEsq: () => ({ anim: "gMergulhoEsq", quadro: 2 }),
  gVoo: () => ({ anim: "gVoo", quadro: 2 }),
  gSalto: (q) => ({ anim: "gSalto", quadro: q === 3 ? 2 : 0 }),
  gAndarBola: (q) => ({ anim: "andar", quadro: q }),
  gMergulhoDir: () => ({ anim: "gMergulhoDir", quadro: 2 }),
  lateral: () => ({ anim: "lateral", quadro: 3 }),
  dominio: () => ({ anim: "parado", quadro: 0 }),
  drible: (q) => ({ anim: "correr", quadro: q }),
  dividida: (q) => ({ anim: "passe", quadro: Math.min(q, 3) }),
};

/**
 * Decide qual bola aparece: devolve a pose (talvez trocada por uma sem bola) e se a bola do jogo
 * deve sumir, porque a do sprite está no lugar dela.
 */
export function umaBolaSo<P extends PoseComQuadro>(
  pose: P,
  distanciaDaBola: number,
  /** Nome da animação que a folha vai desenhar de fato (a versão "Esq", virado para a esquerda). */
  desenhada = pose.anim,
  /** Quem está nesse quadro é o dono da bola (nas cenas, sem bola do jogo, vale como dono). */
  comABola = true,
): { pose: P; esconderBola: boolean } {
  if (!BOLA_NO_QUADRO[desenhada]?.includes(pose.quadro)) return { pose, esconderBola: false };
  if (comABola && distanciaDaBola <= PERTO_DA_BOLA) return { pose, esconderBola: true };
  const troca = SEM_BOLA[desenhada]?.(pose.quadro);
  return { pose: troca ? { ...pose, ...troca } : pose, esconderBola: false };
}
