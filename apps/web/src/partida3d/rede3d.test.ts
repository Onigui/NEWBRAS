import { Bola } from "@newbras/engine/futebol3d";
import { describe, expect, it } from "vitest";
import { Rede } from "./rede3d";

/** Solta a bola de `p` com a velocidade `v` e passa `s` segundos na rede, a 60 quadros por segundo. */
function chuta(p: [number, number, number], v: [number, number, number], s = 3) {
  const b = new Bola();
  b.p = { x: p[0], y: p[1], z: p[2] };
  b.tocar({ x: v[0], y: v[1], z: v[2] });
  const r = new Rede(1);
  const maior: number[] = [];
  let feio = 0;
  for (let t = 0; t < s; t += 1 / 60) {
    for (let k = 0; k < 2; k++) b.andar();
    r.passar(b.p, 1 / 60);
    maior.push(r.maior);
    for (const q of r.pontos) if (!Number.isFinite(q)) feio++;
  }
  return { b, r, maior, pico: Math.max(...maior), feio };
}

describe("a rede do gol", () => {
  it("a bola forte estica o pano, que balança e vai parando", () => {
    const g = chuta([46, 1, 0.8], [27, 1, 1]);
    expect(g.feio).toBe(0);
    expect(g.pico).toBeGreaterThan(0.35);
    expect(g.pico).toBeLessThan(1.1);
    // Depois do tranco ele ainda se mexe, e no fim quase parou.
    const quando = g.maior.indexOf(g.pico);
    expect(Math.max(...g.maior.slice(quando + 20, quando + 40))).toBeGreaterThan(0.03);
    expect(g.maior.at(-1)!).toBeLessThan(0.12);
    // A bola ficou no gol.
    expect(g.b.p.x).toBeGreaterThan(52.5);
    expect(g.b.p.x).toBeLessThan(55);
  });

  it("a bola fraca mexe menos do que a forte, mas mexe", () => {
    const fraca = chuta([49, 1, 0.11], [9, 0, 0]);
    expect(fraca.pico).toBeGreaterThan(0.05);
    expect(fraca.pico).toBeLessThan(chuta([46, 1, 0.8], [27, 1, 1]).pico);
  });

  it("no ângulo, a bola levanta o teto e o lado", () => {
    const g = chuta([46, 2.2, 1.2], [24, 4.6, 4.8]);
    expect(g.b.p.x).toBeGreaterThan(52.5);
    expect(g.pico).toBeGreaterThan(0.1);
  });

  it("a que bate por fora balança a rede sem entrar", () => {
    const g = chuta([48, 8, 0.6], [20, -14, 1.5]);
    expect(Math.abs(g.b.p.y)).toBeGreaterThan(3.6);
    expect(g.pico).toBeGreaterThan(0.08);
  });

  it("longe do gol, não gasta conta", () => {
    const r = new Rede(-1);
    expect(r.passar({ x: 0, y: 0, z: 0.11 }, 1 / 60)).toBe(false);
    expect(r.parada).toBe(true);
  });
});
