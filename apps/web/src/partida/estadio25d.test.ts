import { describe, expect, it } from "vitest";
import { esticar } from "./estadio25d";

/** Aplica a matriz do canvas (a, b, c, d, e, f) a um ponto da imagem. */
const aplicar = (m: number[], x: number, y: number) => [
  m[0]! * x + m[2]! * y + m[4]!,
  m[1]! * x + m[3]! * y + m[5]!,
];

describe("torcida da 2.5D", () => {
  it("fica presa no degrau em qualquer escala de tela (sem escorregar com a câmera)", () => {
    const img = { width: 2000, height: 40 } as HTMLCanvasElement;
    for (const dpr of [1, 1.25, 1.5, 2]) {
      // A câmera andando: o degrau muda de lugar na tela a cada quadro.
      for (let quadro = 0; quadro < 50; quadro++) {
        const desvio = quadro * 7.3;
        const a = { x: 100 + desvio, y: 300, prof: 50 };
        const b = { x: 700 + desvio, y: 290, prof: 50 };
        const c = { x: 102 + desvio, y: 280, prof: 50 };
        let matriz: number[] = [];
        const ctx = {
          setTransform: (...m: number[]) => (matriz = m),
          drawImage: () => {},
        } as unknown as CanvasRenderingContext2D;
        esticar(ctx, img, 0.25, 0.5, a, b, c, dpr);
        const sw = 0.25 * img.width;
        // O canto de cima à esquerda do pedaço cai no ponto do degrau (em pixels do canvas).
        const [x0, y0] = aplicar(matriz, 0, 0);
        expect(x0).toBeCloseTo(c.x * dpr, 6);
        expect(y0).toBeCloseTo(c.y * dpr, 6);
        // E o fim do pedaço anda junto com o degrau, na mesma escala.
        const [x1, y1] = aplicar(matriz, sw, 0);
        expect(x1).toBeCloseTo((c.x + b.x - a.x) * dpr, 6);
        expect(y1).toBeCloseTo((c.y + b.y - a.y) * dpr, 6);
      }
    }
  });
});
