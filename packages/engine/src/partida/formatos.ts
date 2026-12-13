/**
 * Os formatos dos coletivos (17m): 5 contra 5, 8 contra 8 e 11 contra 11, com o tamanho do campo,
 * o impedimento e o tempo de cada um, e as formações dos campos reduzidos.
 *
 * As medidas mantêm a proporção do campo inteiro (105 × 68), para a escala ser a mesma nos dois
 * sentidos. As formações ficam no quadro de ataque de sempre (x de 0 a 105, y de 0 a 68).
 */
import type { Lado, Posicao } from "@newbras/data";
import type { Vaga } from "./formacoes";
import type { FormatoDoJogo } from "./tipos";

export type TipoDeColetivo = "5x5" | "8x8" | "11x11";

export const FORMATOS: Readonly<Record<TipoDeColetivo, FormatoDoJogo & { jogadores: number }>> = {
  "5x5": { comprimento: 40, largura: 26, impedimento: false, minutosPorTempo: 10, jogadores: 5 },
  "8x8": { comprimento: 70, largura: 45, impedimento: true, minutosPorTempo: 15, jogadores: 8 },
  "11x11": { comprimento: 105, largura: 68, impedimento: true, minutosPorTempo: 20, jogadores: 11 },
};

/** Quantos metros de verdade vale um metro do quadro de 105 × 68 neste formato. */
export const escalaDoFormato = (f: Pick<FormatoDoJogo, "comprimento" | "largura">): number =>
  (f.comprimento / 105 + f.largura / 68) / 2;

const v = (posicao: Posicao, lado: Lado, x: number, y: number): Vaga => ({ posicao, lado, x, y });
const goleiro = v("G", "C", 5, 34);

/** Formações de 5 (goleiro e 4 na linha) e de 8 (goleiro e 7). */
export const FORMACOES_REDUZIDAS = {
  "5x5": {
    // Losango do futsal: fixo, dois alas e o pivô.
    "1-2-1": [
      goleiro,
      v("Z", "C", 26, 34),
      v("M", "D", 50, 12),
      v("M", "E", 50, 56),
      v("A", "C", 74, 34),
    ],
    // Quadrado: dois atrás e dois na frente.
    "2-2": [
      goleiro,
      v("Z", "C", 28, 22),
      v("Z", "C", 28, 46),
      v("A", "D", 64, 20),
      v("A", "E", 64, 48),
    ],
  },
  "8x8": {
    "3-3-1": [
      goleiro,
      v("Z", "C", 24, 16),
      v("Z", "C", 22, 34),
      v("Z", "C", 24, 52),
      v("M", "D", 48, 12),
      v("M", "C", 44, 34),
      v("M", "E", 48, 56),
      v("A", "C", 72, 34),
    ],
    "2-3-2": [
      goleiro,
      v("Z", "C", 24, 24),
      v("Z", "C", 24, 44),
      v("M", "D", 46, 10),
      v("M", "C", 42, 34),
      v("M", "E", 46, 58),
      v("A", "C", 70, 26),
      v("A", "C", 70, 42),
    ],
    "3-2-2": [
      goleiro,
      v("Z", "C", 24, 16),
      v("Z", "C", 22, 34),
      v("Z", "C", 24, 52),
      v("M", "C", 46, 24),
      v("M", "C", 46, 44),
      v("A", "D", 70, 22),
      v("A", "E", 70, 46),
    ],
  },
} as const satisfies Record<"5x5" | "8x8", Record<string, readonly Vaga[]>>;
