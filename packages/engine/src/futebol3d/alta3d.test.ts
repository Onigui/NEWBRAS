import { describe, expect, it } from "vitest";
import { mirar } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { dist } from "./vetor";

/** Um lançamento para o atacante mais avançado, que corre a `vel` m/s, com ou sem marcador nas costas. */
function lancar(semente: string, nota: number, vel: number, marcador = false) {
  const g = new Jogo3D({
    semente,
    neutro: true,
    diaNormal: true,
    casa: timeDeExibicao("A", nota, "4-3-3"),
    fora: timeDeExibicao("B", nota, "4-4-2"),
  });
  while (g.arbitro.fase !== "jogo") g.umPasso();
  for (let i = 0; i < 50; i++) g.umPasso();
  const s = g.ataca[0];
  const linha = g.doTime(0).filter((q) => !q.goleiro);
  linha.sort((a, b) => b.corpo.x * s - a.corpo.x * s);
  const j = linha[0]!;
  const de = linha.at(-1)!;
  for (const q of g.jogadores)
    if (q !== j && q !== de && !q.goleiro)
      q.corpo.colocar(-s * (25 + q.i), (q.i % 2 ? 1 : -1) * 20, 0);
  // Alguém lá atrás, para ele não estar impedido.
  const deles = g.doTime(1).filter((q) => !q.goleiro);
  deles.at(-1)!.corpo.colocar(s * 32, 26, 0);
  de.corpo.colocar(-s * 22, 0, 0);
  j.corpo.colocar(-s * (vel * 1.6 - 4), 0, s * (Math.PI / 2));
  j.corpo.embalar({ x: s * vel, y: 0 });
  if (marcador) {
    deles[0]!.corpo.colocar(j.corpo.x - s * 1.6, 0.8, 0);
    deles[0]!.corpo.embalar({ x: s * vel, y: 0 });
  }
  const p = { x: de.corpo.x + s * 0.5, y: 0, z: 0.11 };
  g.bola.p = { ...p };
  const alvo = { x: j.corpo.x + s * vel * 1.9, y: 0, z: 1.1 };
  g.bola.tocar(mirar(p, alvo, dist(alvo, p) / 1.9));
  g.tocou(de, "passe", j.i);
  let saltou = false;
  let devagar = 99;
  let noToque = 0;
  let longe = 0;
  for (let t = 0, tocou = -1; t < 5 && (tocou < 0 || t < tocou + 1.5); t += 0.01) {
    g.umPasso();
    if (tocou < 0 && g.ultimo === j.i) {
      tocou = t;
      noToque = g.bola.p.z;
    }
    if (tocou < 0) {
      saltou ||= /header/.test(j.corpo.clipe.nome) && j.corpo.faltaParaTocar > 0;
      devagar = Math.min(devagar, j.corpo.velocidade);
    } else longe = Math.max(longe, dist(g.bola.p, j.corpo));
  }
  return { saltou, devagar, noToque, longe, ficou: g.ultimo === j.i };
}

describe("a bola que vem pelo alto", () => {
  it("lançado e sozinho, ele domina na corrida, sem saltar de cabeça nem frear", () => {
    for (let k = 0; k < 6; k++) {
      const r = lancar(`lancado-${k}`, 80, 7);
      expect(r.saltou).toBe(false);
      expect(r.ficou).toBe(true);
      expect(r.noToque).toBeGreaterThan(0.1);
      expect(r.devagar).toBeGreaterThan(2);
    }
  });

  it("parado, mata no peito; quem tem pouco domínio deixa a bola fugir mais", () => {
    const media = (nota: number) => {
      let soma = 0;
      for (let k = 0; k < 14; k++) {
        const r = lancar(`peito-${k}`, nota, 0);
        expect(r.saltou).toBe(false);
        soma += r.longe;
      }
      return soma / 14;
    };
    expect(media(45)).toBeGreaterThan(media(92) + 0.1);
  });

  it("com o marcador nas costas, às vezes segura com o corpo e domina, às vezes a briga é no alto", () => {
    let dominou = 0;
    for (let k = 0; k < 14; k++) if (!lancar(`marcado-${k}`, 75, 4, true).saltou) dominou++;
    expect(dominou).toBeGreaterThan(2);
    expect(dominou).toBeLessThan(14);
  });
});
