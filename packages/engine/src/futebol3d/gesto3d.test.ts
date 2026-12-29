import { describe, expect, it } from "vitest";
import { POR_QUADRO } from "./clipes";
import { MAO_DIREITA, MAO_ESQUERDA, PE_DIREITO, PE_ESQUERDO, pontoDaJunta } from "./esqueleto";
import { apontar, bracoPara, noAlcance } from "./gesto3d";
import { cadencia, passada } from "./passada3d";
import { doRumo } from "./vetor";

const reto = () => {
  const p = new Float32Array(POR_QUADRO);
  for (let j = 0; j < 13; j++) p[3 + j * 4 + 3] = 1;
  return p;
};

describe("os braços respeitam o ombro", () => {
  it("em nenhuma direção, e em nenhum ponto do caminho, a mão passa por trás da cabeça", () => {
    for (let a = 0; a < 24; a++)
      for (const z of [-0.8, -0.2, 0.2, 0.8, 3])
        for (const braco of ["direito", "esquerdo"] as const)
          for (const k of [0.25, 0.5, 0.75, 1]) {
            const p = reto();
            const d = doRumo((a * Math.PI) / 12);
            apontar(p, 0, { ...d, z }, k, braco);
            const mao = pontoDaJunta(
              p,
              braco === "direito" ? MAO_DIREITA : MAO_ESQUERDA,
              0,
              0,
              -0.3,
            );
            // No espaço do corpo ele olha para -y: atrás é y positivo.
            expect(mao.y).toBeLessThan(mao.z > 1.5 ? 0.12 : 0.25);
          }
  });

  it("o que o braço alcança não muda, e quem aponta usa o braço daquele lado", () => {
    const frente = noAlcance({ x: 0.5, y: -0.8, z: 0.3 }, 1);
    expect(frente.x).toBeGreaterThan(0.45);
    expect(frente.y).toBeLessThan(-0.75);
    // Olhando para +y, a esquerda dele é -x.
    const olha = Math.PI;
    expect(bracoPara(olha, { x: -1, y: 0 })).toBe("esquerdo");
    expect(bracoPara(olha, { x: 1, y: 0 })).toBe("direito");
  });
});

describe("a passada", () => {
  it.each([1.4, 3.2, 5, 7.5])("a %f m/s, o pé que está no chão não escorrega", (v) => {
    const p = reto();
    const passo = 0.01;
    let antes: { y: number; z: number }[] | null = null;
    let escorrega = 0;
    let vistos = 0;
    for (let k = 0; k < 200; k++) {
      p[2] = 0;
      passada(p, {
        fase: cadencia(v) * k * passo,
        v,
        k: 1,
        desvio: 0,
        arranca: 0,
        curva: 0,
        baixo: 0,
        tronco: 0,
      });
      const pes = [PE_ESQUERDO, PE_DIREITO].map((j) => pontoDaJunta(p, j, 0, 0.04, 0));
      if (antes)
        pes.forEach((f, i) => {
          const a = antes![i]!;
          if (f.z > 0.115 || a.z > 0.115) return;
          vistos++;
          // O corpo vai para -y a `v`; o pé no chão tem de ir para +y na mesma rapidez.
          escorrega += Math.abs((f.y - a.y) / passo - v);
        });
      antes = pes;
    }
    expect(vistos).toBeGreaterThan(10);
    expect(escorrega / vistos).toBeLessThan(0.12 * v);
  });
});
