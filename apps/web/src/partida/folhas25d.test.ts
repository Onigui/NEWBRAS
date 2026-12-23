import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * As folhas de sprites da 2.5D, medidas quadro a quadro pelo conversor
 * (`ferramentas/sprites/gemini.py`, campo `medidas` do índice: altura, largura e cabeça em px, por
 * direção e quadro). O dono viu em 18/12 o jogador caído crescer antes de levantar: o Gemini tinha
 * desenhado o caído e o começo do levantar uns 35% maiores que a queda.
 */
interface Indice {
  celula: number;
  escala: number;
  medidas: Record<string, [number, number, number][]>;
  folhas: Record<string, { anims: Record<string, { quadros: number }> }>;
}

const indice = JSON.parse(
  readFileSync(new URL("../../public/sprites/gemini.json", import.meta.url), "utf8"),
) as Indice;
const anims = indice.folhas["tv-linha"]!.anims;
const pxPorMetro = indice.celula / indice.escala;

/** O tamanho da cabeça em cada quadro: a mediana das direções (uma direção pode errar a medida). */
function cabecaPorQuadro(nome: string): number[] {
  const quadros = anims[nome]!.quadros;
  const m = indice.medidas[nome]!;
  const direcoes = Math.min(4, m.length / quadros);
  return Array.from({ length: quadros }, (_, q) => {
    const v = Array.from({ length: direcoes }, (_, d) => m[d * quadros + q]![2])
      .filter((x) => x > 0)
      .sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length / 2)]! : 0;
  });
}

const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;
const referencia = mediana(cabecaPorQuadro("parado"));

describe("folhas da 2.5D: o jogador não muda de tamanho", () => {
  it("em pé, o jogador tem 1,75 m em todas as direções", () => {
    for (const nome of ["parado", "andar", "fila", "apertoDeMao"])
      for (const [altura] of indice.medidas[nome]!) {
        expect(altura / pxPorMetro).toBeGreaterThan(1.68);
        expect(altura / pxPorMetro).toBeLessThan(1.82);
      }
  });

  it("da queda ao caído e ao levantar, a cabeça fica do mesmo tamanho (antes crescia 35%)", () => {
    const cadeia = [
      ...cabecaPorQuadro("queda"),
      ...cabecaPorQuadro("caido"),
      ...cabecaPorQuadro("levantar"),
      ...cabecaPorQuadro("parado"),
    ];
    for (const c of cadeia) {
      expect(c / referencia).toBeGreaterThan(0.8);
      expect(c / referencia).toBeLessThan(1.2);
    }
    for (let i = 1; i < cadeia.length; i++)
      expect(Math.max(cadeia[i]! / cadeia[i - 1]!, cadeia[i - 1]! / cadeia[i]!)).toBeLessThan(1.2);
  });

  it("em nenhuma ação o jogador dá um salto de tamanho de um quadro para o outro", () => {
    // Com as mãos na cabeça (lamentar, cobrança de lateral) ou os braços em volta dela (o voo do
    // goleiro visto de lado), a cabeça não dá para medir.
    const semMedida = new Set(["lamentar", "lateral", "gVoo"]);
    for (const nome of Object.keys(anims)) {
      if (semMedida.has(nome)) continue;
      const c = cabecaPorQuadro(nome).filter((x) => x > 0);
      for (let i = 1; i < c.length; i++)
        expect(Math.max(c[i]! / c[i - 1]!, c[i - 1]! / c[i]!), nome).toBeLessThan(1.3);
      for (const x of c) {
        expect(x / referencia, nome).toBeGreaterThan(0.7);
        expect(x / referencia, nome).toBeLessThan(1.3);
      }
    }
  });
});
