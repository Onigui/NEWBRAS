import { describe, expect, it } from "vitest";
import { timeDeExibicao } from "./elencos";
import { pontaDoCorpo, verImpedidos } from "./impedimento3d";
import { Jogo3D } from "./jogo3d";
import { dist, rumoDe } from "./vetor";

const novo = (semente: string, nota = 80) =>
  new Jogo3D({
    semente,
    casa: timeDeExibicao("Rubro", nota, "4-3-3"),
    fora: timeDeExibicao("Celeste", nota, "4-4-2"),
  });

/** Todo mundo longe do lance, menos quem o teste põe no lugar. */
function cena() {
  const g = novo("linhas");
  g.avancar(4);
  const s = g.ataca[0];
  const passa = g.jogadores[7]!;
  const atacante = g.jogadores[9]!;
  const [goleiro, ...linha] = g.doTime(1);
  for (const j of g.doTime(0)) j.corpo.colocar(-s * 10, j.i, rumoDe(s, 0));
  goleiro!.corpo.colocar(s * 51, 0, rumoDe(-s, 0));
  for (const j of linha) j.corpo.colocar(s * 5, j.i, rumoDe(-s, 0));
  const zagueiro = linha[2]!;
  zagueiro.corpo.colocar(s * 25, 8, rumoDe(-s, 0));
  passa.corpo.colocar(s * 5, 0, rumoDe(s, 0));
  g.bola.p = { x: s * 5.5, y: 0, z: 0.11 };
  return { g, s, passa, atacante, zagueiro };
}

describe("impedimento como no VAR", () => {
  it("vale a parte do corpo mais adiantada, e os braços não contam", () => {
    const { s, atacante } = cena();
    const c = atacante.corpo;
    c.colocar(s * 20, 0, rumoDe(s, 0));
    const antes = pontaDoCorpo(atacante, s);
    // De pé, a ponta do corpo fica logo à frente do centro dele.
    expect((antes.x - c.x) * s).toBeGreaterThan(0.05);
    expect((antes.x - c.x) * s).toBeLessThan(0.7);
    // Os braços esticados para a frente não mudam nada.
    for (const junta of [3, 4, 5, 6]) c.pose.set([0.7, 0, 0, 0.71], 3 + junta * 4);
    expect(pontaDoCorpo(atacante, s)).toEqual(antes);
  });

  it("a linha é a do penúltimo defensor, e o juiz marca por centímetros", () => {
    const { g, s, passa, atacante, zagueiro } = cena();
    const pe = (j: typeof atacante) => pontaDoCorpo(j, s).x * s;
    const por = (sobra: number) => {
      atacante.corpo.colocar(s * 25, -6, rumoDe(s, 0));
      atacante.corpo.x += s * (pe(zagueiro) - pe(atacante) + sobra);
      return verImpedidos(g, 0, passa.i).find((l) => l.atacante.i === atacante.i);
    };
    expect(por(-0.05)).toBeUndefined();
    const l = por(0.05)!;
    expect(l.defensor.i).toBe(zagueiro.i);
    expect((l.atacante.p.x - l.defensor.p.x) * s).toBeCloseTo(0.05, 3);
    // Atrás da linha da bola não há impedimento.
    g.bola.p.x = s * 30;
    expect(por(0.05)).toBeUndefined();
  });

  it("no jogo, todo impedimento marcado traz as linhas que o provam", () => {
    let marcados = 0;
    // Sai perto de 0,75 por jogo: cinco jogos seguidos podem não ter nenhum, e aí ele vê mais alguns.
    for (let k = 0; k < 5 || (marcados === 0 && k < 14); k++) {
      const g = novo(`var-${k}`);
      let visto = 0;
      while (!g.arbitro.acabou && g.t < 900) {
        g.umPasso();
        for (; visto < g.eventos.length; visto++) {
          const e = g.eventos[visto]!;
          if (e.tipo !== "impedimento") continue;
          marcados++;
          const r = g.arbitro.repetir!;
          const l = r.linhas!;
          expect(r.tipo).toBe("impedimento");
          expect(l.atacante.i).toBe(e.jogador);
          expect((l.atacante.p.x - l.defensor.p.x) * l.s).toBeGreaterThan(0);
          expect(l.em).toBeGreaterThan(r.de);
          expect(l.em).toBeLessThan(r.ate);
        }
      }
    }
    expect(marcados).toBeGreaterThan(0);
  }, 300_000);
});

describe("o time joga junto, como nos jogos estudados", () => {
  it("os vinte de linha cabem num bloco só, e cada um tem um adversário por perto", () => {
    const comprimento: number[] = [];
    const vizinho: number[] = [];
    for (let k = 0; k < 4; k++) {
      const g = novo(`bloco-${k}`, 86);
      let proximo = 5;
      while (g.t < 220) {
        g.umPasso();
        if (g.t < proximo || g.arbitro.fase !== "jogo") continue;
        proximo = g.t + 3;
        const [a, b] = ([0, 1] as const).map((t) =>
          g
            .doTime(t)
            .filter((j) => !j.goleiro)
            .map((j) => j.corpo),
        ) as [Jogo3D["jogadores"][0]["corpo"][], Jogo3D["jogadores"][0]["corpo"][]];
        const xs = [...a, ...b].map((c) => c.x);
        comprimento.push(Math.max(...xs) - Math.min(...xs));
        for (const c of a) vizinho.push(Math.min(...b.map((o) => dist(c, o))));
      }
    }
    const media = comprimento.reduce((x, y) => x + y, 0) / comprimento.length;
    vizinho.sort((x, y) => x - y);
    // FC 26: 36 m; PES 2021: 34 m. Antes do estudo, 46 m.
    expect(media).toBeLessThan(43);
    // FC 26: 5,1 m. Antes, 6,9 m.
    expect(vizinho[vizinho.length >> 1]!).toBeLessThan(6);
  }, 120_000);
});
