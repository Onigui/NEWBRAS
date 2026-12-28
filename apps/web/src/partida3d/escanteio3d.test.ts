import { Jogo3D, LINHA, timeDeExibicao } from "@newbras/engine/futebol3d";
import { describe, expect, it } from "vitest";
import { CameraDoEscanteio, enquadrarPontos, type Ponto3 } from "./escanteio3d";

/** Onde o ponto cai na tela (-1 a 1 é dentro), para quem olha de `olho` para `alvo`. */
function naTela(olho: Ponto3, alvo: Ponto3, abertura: number, aspecto: number, p: Ponto3) {
  const menos = (a: Ponto3, b: Ponto3): Ponto3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vezes = (a: Ponto3, b: Ponto3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cruz = (a: Ponto3, b: Ponto3): Ponto3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const um = (a: Ponto3): Ponto3 => {
    const n = Math.hypot(...a);
    return [a[0] / n, a[1] / n, a[2] / n];
  };
  const frente = um(menos(alvo, olho));
  const direita = um(cruz(frente, [0, 0, 1]));
  const cima = cruz(direita, frente);
  const d = menos(p, olho);
  const meia = Math.tan((abertura * Math.PI) / 360);
  return [
    vezes(d, direita) / vezes(d, frente) / (meia * aspecto),
    vezes(d, cima) / vezes(d, frente) / meia,
  ] as const;
}

describe("câmera do escanteio", () => {
  it.each([16 / 9, 0.5])("na tela de proporção %f, cabe tudo o que importa", (aspecto) => {
    const olho: Ponto3 = [30, -25, 10];
    const pontos: Ponto3[] = [
      [LINHA, 33, 1],
      [LINHA, -3.66, 1],
      [42, 6, 1.6],
      [47, 20, 7],
    ];
    const { alvo, abertura } = enquadrarPontos(olho, pontos, aspecto);
    for (const p of pontos)
      for (const x of naTela(olho, alvo, abertura, aspecto, p))
        expect(Math.abs(x)).toBeLessThan(aspecto > 1 ? 1 : 1.35);
  });

  it.each([1, -1])("no canto %i, anda do batedor até a área, sempre do lado da TV", (sy) => {
    const g = new Jogo3D({
      semente: "camera",
      diaNormal: true,
      neutro: true,
      casa: timeDeExibicao("Rubro", 78, "4-3-3"),
      fora: timeDeExibicao("Celeste", 78, "4-4-2"),
    });
    const camera = new CameraDoEscanteio();
    g.avancar(3);
    g.arbitro.parar("escanteio", 0, { x: (LINHA - 0.3) * g.ataca[0], y: sy * 33.7 });
    const olhos: Ponto3[] = [];
    let comBola = 0;
    for (let k = 0; k < 2500 && !(olhos.length && !g.arbitro.parada && !camera.tomada(g)); k++) {
      g.umPasso();
      const t = camera.tomada(g);
      if (!t) continue;
      olhos.push(t.olho);
      if (g.arbitro.parada) continue;
      const { alvo, abertura } = enquadrarPontos(t.olho, t.pontos!, 16 / 9);
      const b = g.bola.p;
      const [x, y] = naTela(t.olho, alvo, abertura, 16 / 9, [b.x, b.y, b.z]);
      expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1.02);
      comBola++;
    }
    expect(comBola).toBeGreaterThan(50);
    // Nunca do outro lado do campo, e nunca aos pulos.
    for (const o of olhos) expect(o[1]).toBeLessThan(0);
    for (let k = 1; k < olhos.length; k++) {
      const [a, b] = [olhos[k - 1]!, olhos[k]!];
      expect(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])).toBeLessThan(0.6);
    }
    const [de, ate] = [olhos[0]!, olhos.at(-1)!];
    expect(Math.hypot(ate[0] - de[0], ate[1] - de[1], ate[2] - de[2])).toBeGreaterThan(5);
  });
});
