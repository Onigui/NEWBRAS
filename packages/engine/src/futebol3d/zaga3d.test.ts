import { describe, expect, it } from "vitest";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { dist, type V2 } from "./vetor";
import { armarZaga, type Rival } from "./zaga3d";

const parado = { x: 0, y: 0 };
const linha = [-15, -5, 5, 15].map((y, i) => ({
  i,
  p: { x: -30, y },
  base: { x: -30, y },
}));
const armar = (bola: V2, rivais: Rival[]) =>
  armarZaga({ linha, rivais, bola, livre: 0, sai: -1, antes: null, dt: 0.1 });

describe("a marcação longe da bola", () => {
  it("o lateral do outro lado fica alguns metros por dentro do ponta aberto, sem abrir a linha", () => {
    const bola = { x: -15, y: -26 };
    const sem = armar(bola, []);
    const com = armar(bola, [{ i: 9, p: { x: -24, y: 18 }, v: parado }]);
    // Ninguém lá: fecha no meio.
    expect(sem.lugar.get(3)!.y).toBeLessThan(5);
    // Com o ponta lá: entre ele e o gol, a até 7 m.
    expect(com.lugar.get(3)!.y).toBeLessThan(17.5);
    expect(com.lugar.get(3)!.y).toBeGreaterThan(9.5);
    for (let i = 0; i < 3; i++)
      expect(com.lugar.get(i + 1)!.y - com.lugar.get(i)!.y).toBeLessThan(13.6);
  });

  it("nos jogos, quem está longe da bola costuma ter alguém entre ele e o gol, e quem recebe não é largado", () => {
    let instantes = 0;
    let sozinho = 0;
    let passes = 0;
    let largou = 0;
    for (let k = 0; k < 6; k++) {
      const g = new Jogo3D({
        semente: `longe-da-bola-${k}`,
        diaNormal: true,
        neutro: true,
        casa: timeDeExibicao("Rubro", 75, "4-3-3"),
        fora: timeDeExibicao("Celeste", 75, "4-4-2"),
      });
      let vistos = 0;
      let marca: { de: number; para: number; d: number } | null = null;
      while (!g.arbitro.acabou && g.t < 900) {
        g.umPasso();
        if (g.arbitro.fase !== "jogo") {
          marca = null;
          vistos = g.eventos.length;
          continue;
        }
        const time = g.posse;
        const deles = g.doTime(time ? 0 : 1).filter((q) => !q.goleiro && q.ativo);
        for (; vistos < g.eventos.length; vistos++) {
          // O passe saiu para quem tinha um marcador por perto: ele não pode largar o homem.
          const r = g.jogadores[g.destinatario];
          if (g.eventos[vistos]!.tipo !== "passe" || !r || r.time !== time) continue;
          const m = deles.find((q) => q.marca === r.i);
          if (m && g.q(time, r.corpo).x > 0 && dist(m.corpo, r.corpo) < 4.5)
            marca = { de: m.i, para: r.i, d: dist(m.corpo, r.corpo) };
        }
        if (marca && g.ultimo === marca.para && g.destinatario < 0) {
          const r = g.jogadores[marca.para]!.corpo;
          passes++;
          if (dist(g.jogadores[marca.de]!.corpo, r) > marca.d + 4) largou++;
          marca = null;
        }
        const dono = g.jogadores[g.ultimo];
        if (Math.round(g.t * 100) % 20 || !dono || dono.time !== time || g.destinatario >= 0)
          continue;
        const c = g.q(time, dono.corpo);
        if (c.x < 4 || dono.goleiro) continue;
        const gol = { x: 52.5, y: 0 };
        for (const a of g.doTime(time)) {
          const q = g.q(time, a.corpo);
          if (a === dono || a.goleiro || !a.ativo || dist(q, gol) > 35) continue;
          if (Math.abs(q.y) < 13 || q.y * c.y > 0 || Math.abs(q.y - c.y) < 20) continue;
          instantes++;
          const perto = deles.some((d) => {
            const p = g.q(time, d.corpo);
            return dist(p, q) < 7 && dist(p, gol) < dist(q, gol) + 1.5;
          });
          if (!perto) sozinho++;
        }
      }
    }
    // Antes do estudo 3: 0,54 e 0,33.
    expect(sozinho / instantes).toBeLessThan(0.47);
    expect(largou / passes).toBeLessThan(0.32);
  }, 240_000);
});
