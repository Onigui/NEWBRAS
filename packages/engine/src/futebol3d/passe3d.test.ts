import { describe, expect, it } from "vitest";
import { Bola, forcaDoPasse, RAIO } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { passeRasteiro, tempoRolando } from "./passe3d";
import { dist } from "./vetor";

const novo = (semente: string) =>
  new Jogo3D({
    diaNormal: true,
    neutro: true,
    semente,
    casa: timeDeExibicao("Rubro", 80, "4-3-3"),
    fora: timeDeExibicao("Celeste", 80, "4-4-2"),
  });

describe("partida com corpo: quem joga sabe para quem toca", () => {
  it("a bola que ele imagina é a bola que rola de verdade", () => {
    for (const d of [8, 16, 26]) {
      const v = forcaDoPasse(d, 6);
      const b = new Bola();
      b.p = { x: -10, y: 0, z: RAIO };
      b.tocar({ x: v, y: 0, z: 0 });
      let t = 0;
      while (b.p.x < d - 10 && t < 5) {
        b.andar();
        t += 0.01;
      }
      expect(Math.abs(tempoRolando(v, d) - t)).toBeLessThan(0.08);
    }
  });

  it("vê o companheiro livre e vê o adversário no caminho", () => {
    const g = novo("leitura");
    const m = g.jogadores.find((j) => j.time === 0 && !j.goleiro)!;
    const o = g.jogadores.find((j) => j.time === 1 && !j.goleiro)!;
    m.corpo.colocar(16, 0, Math.PI);
    const nada = { x: 0, y: 0 };
    const chance = (x: number, y: number) => {
      o.corpo.colocar(x, y, Math.PI);
      return passeRasteiro({ x: 0, y: 0 }, m, [o], nada, false).chance;
    };
    expect(chance(8, 14)).toBeGreaterThan(0.9);
    expect(chance(8, 0.3)).toBeLessThan(0.15);
    // Quem marca colado, do lado da bola, corta; por trás do companheiro, não.
    expect(chance(14.5, 0)).toBeLessThan(chance(18, 0));
  });

  it("no jogo, o passe chega no companheiro e a bola não foge de quem domina", () => {
    let passes = 0;
    let certos = 0;
    let toques = 0;
    let fugiu = 0;
    // Com poucos jogos, meia dúzia de toques muda a conta.
    for (let k = 1; k <= 8; k++) {
      const semente = `sentido-${k}`;
      const g = novo(semente);
      let visto = 0;
      let para = -1;
      let toque: { i: number; t: number } | null = null;
      while (g.t < 200) {
        g.umPasso();
        if (g.arbitro.fase !== "jogo") para = -1;
        if (toque && (g.ultimo !== toque.i || g.arbitro.fase !== "jogo")) toque = null;
        if (toque && g.t - toque.t > 0.7) {
          toques++;
          if (dist(g.jogadores[toque.i]!.corpo, g.bola.p) > 2.4) fugiu++;
          toque = null;
        }
        for (; visto < g.eventos.length; visto++) {
          const e = g.eventos[visto]!;
          const j = g.jogadores[e.jogador];
          if (!j || !["toque", "passe", "desarme", "afastou", "chute"].includes(e.tipo)) continue;
          if (para >= 0) {
            passes++;
            if (e.jogador === para) certos++;
          }
          para = e.tipo === "passe" && g.bola.v.z < 2 ? (e.outro ?? -1) : -1;
          toque = e.tipo === "toque" ? { i: e.jogador, t: g.t } : null;
        }
      }
    }
    expect(passes).toBeGreaterThan(120);
    expect(certos / passes).toBeGreaterThan(0.76);
    expect(fugiu / toques).toBeLessThan(0.12);
  }, 120000);
});
