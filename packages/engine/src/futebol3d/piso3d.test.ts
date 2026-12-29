import { describe, expect, it } from "vitest";
import { Bola, RAIO } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { CHAO, type Piso } from "./piso3d";

const PISOS: readonly Piso[] = ["seco", "molhado", "neve"];

describe("o peso do gramado", () => {
  it("a bola corre um pouco menos no molhado e menos ainda na neve", () => {
    const [seco, molhado, neve] = PISOS.map((piso) => {
      const b = new Bola();
      b.chao = CHAO[piso];
      b.tocar({ x: 14, y: 0, z: 0 });
      for (let k = 0; k < 250; k++) b.andar();
      return b.p.x;
    }) as [number, number, number];
    expect(molhado / seco).toBeGreaterThan(0.92);
    expect(molhado / seco).toBeLessThan(0.98);
    expect(neve / seco).toBeGreaterThan(0.87);
    expect(neve).toBeLessThan(molhado);
  });

  it("o que a bola prevê é o que ela faz, em qualquer gramado", () => {
    for (const piso of PISOS) {
      const b = new Bola();
      b.chao = CHAO[piso];
      b.p = { x: 0, y: 0, z: RAIO };
      b.tocar({ x: 9, y: 3, z: 5 });
      const p = { ...b.prever(1.5) };
      for (let k = 0; k < 150; k++) b.andar();
      expect(b.p.x).toBeCloseTo(p.x, 6);
      expect(b.p.z).toBeCloseTo(p.z, 6);
    }
  });

  it("na neve alguém perde o pé de vez em quando; no seco, nunca", () => {
    const tombos = (piso: Piso) => {
      let n = 0;
      for (let s = 0; s < 3; s++) {
        const g = new Jogo3D({
          semente: `tombo-${s}`,
          casa: timeDeExibicao("A", 75, "4-3-3"),
          fora: timeDeExibicao("B", 75, "4-4-2"),
          piso,
        });
        g.avancar(240);
        n += g.escorregoes;
      }
      return n;
    };
    expect(tombos("seco")).toBe(0);
    const neve = tombos("neve");
    expect(neve).toBeGreaterThan(0);
    // Uns poucos por jogo: é detalhe, não atrapalha.
    expect(neve).toBeLessThan(24);
  }, 120000);
});
