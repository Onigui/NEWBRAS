import { describe, expect, it } from "vitest";
import { comInstrucoes, TATICA_PADRAO, type Tatica } from "../partida/tatica";
import { timePerfeito } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { dist } from "./vetor";

/** O time como um todo: o bloco, os papéis sem a bola, o tempo com ela e o lateral. */
const novo = (semente: string, casa?: Tatica) => {
  const time = timePerfeito("Rubro", "4-3-3");
  return new Jogo3D({
    semente,
    diaNormal: true,
    neutro: true,
    casa: casa ? { ...time, tatica: casa } : time,
    fora: timePerfeito("Celeste", "4-4-2"),
  });
};
const media = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);

function medir(sementes: readonly string[], casa?: Tatica) {
  const m = { atacando: [], defendendo: [], fundo: [], perto: [], comEla: [] } as Record<
    "atacando" | "defendendo" | "fundo" | "perto" | "comEla",
    number[]
  >;
  for (const semente of sementes) {
    const g = novo(semente, casa);
    let visto = 0;
    let dono = -1;
    let recebeu = 0;
    while (!g.arbitro.acabou && g.t < 260) {
      g.umPasso();
      for (; visto < g.eventos.length; visto++) {
        const e = g.eventos[visto]!;
        if (e.jogador < 0 || !["toque", "passe", "desarme"].includes(e.tipo)) continue;
        if (e.jogador !== dono) recebeu = e.t;
        dono = e.jogador;
        if (e.tipo === "passe") m.comEla.push(e.t - recebeu);
      }
      if (g.passo % 50 || g.arbitro.fase !== "jogo") continue;
      const linha = g
        .doTime(0)
        .filter((j) => !j.goleiro)
        .map((j) => g.q(0, j.corpo));
      const xs = linha.map((q) => q.x);
      const compr = Math.max(...xs) - Math.min(...xs);
      if (g.posse === 0) {
        m.atacando.push(compr);
        const b = g.q(0, g.bola.p);
        m.perto.push(linha.filter((q) => dist(q, b) > 1.5 && dist(q, b) < 30).length);
      } else {
        m.defendendo.push(compr);
        m.fundo.push(Math.min(...xs));
      }
    }
  }
  return {
    atacando: media(m.atacando),
    defendendo: media(m.defendendo),
    fundo: media(m.fundo),
    perto: media(m.perto),
    comEla: media(m.comEla),
  };
}

describe("partida com corpo: o time joga junto", () => {
  it("o time é um bloco em volta da bola, com gente para quem tocar", () => {
    const m = medir(["bloco-1", "bloco-2", "bloco-3"]);
    // Eram 56 m com a bola e 52 m sem ela, 4,5 companheiros a até 30 m e 0,6 s com a bola.
    expect(m.atacando).toBeLessThan(43);
    expect(m.defendendo).toBeLessThan(38);
    expect(m.perto).toBeGreaterThan(5.2);
    expect(m.comEla).toBeGreaterThan(0.8);
  }, 120_000);

  it("bloco baixo e bloco alto mudam o lugar do time no campo", () => {
    const sementes = ["alt-1", "alt-2", "alt-3"];
    const baixo = medir(sementes, comInstrucoes(TATICA_PADRAO, { bloco: -1, linha: -1 }));
    const alto = medir(sementes, comInstrucoes(TATICA_PADRAO, { bloco: 1, linha: 1 }));
    expect(alto.fundo).toBeGreaterThan(baixo.fundo + 5);
  }, 120_000);

  it("no lateral, pelo menos três se oferecem, e a bola chega no companheiro", () => {
    let certos = 0;
    let perto = 0;
    const n = 24;
    for (let k = 0; k < n; k++) {
      const g = novo(`lateral-${k % 4}`);
      const time = k % 2 ? 1 : 0;
      g.avancar(4);
      g.arbitro.parar("lateral", time, { x: -40 + k * 3.4, y: k % 4 < 2 ? 33.9 : -33.9 });
      const de = g.eventos.length;
      while (!g.eventos.slice(de).some((e) => e.tipo === "cobranca")) g.umPasso();
      const cobrador = g.arbitro.cobrou;
      perto += g
        .doTime(time)
        .filter((j) => j.i !== cobrador && dist(j.corpo, g.bola.p) < 18).length;
      const saiu = g.eventos.length;
      while (g.eventos.length === saiu && g.arbitro.fase === "jogo") g.umPasso();
      const e = g.eventos[saiu];
      if (e && e.jogador >= 0 && g.jogadores[e.jogador]!.time === time) certos++;
    }
    expect(perto / n).toBeGreaterThan(2.8);
    // Na Europa, 83% chegam; o nosso acertava 47%.
    expect(certos / n).toBeGreaterThan(0.7);
  }, 120_000);
});
