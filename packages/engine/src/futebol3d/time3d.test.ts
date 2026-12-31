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

  it("cara a cara, o finalizador faz mais gols que o perna de pau, e o goleiro bom leva menos", () => {
    // Um contra um com o goleiro: o finalizador faz mais gols que o perna de pau.
    const gols = (chute: number, reflexo: number) => {
      let n = 0;
      for (let k = 0; k < 160; k++) {
        const g = novo(`chute-${k}`);
        g.avancar(2.5);
        const s = g.ataca[0];
        const j = g.jogadores[9]!;
        const gol = g.goleiroDe(1)!;
        Object.assign(j.base, { chute, longe: chute });
        Object.assign(j.notas, j.base);
        Object.assign(gol.base, { reflexo, posicao: reflexo });
        Object.assign(gol.notas, gol.base);
        for (const q of g.jogadores)
          if (!q.goleiro && q !== j) q.corpo.colocar(-30 * s, (q.i % 11) * 5 - 25, 0);
        const [x, y] = [34 + (k % 5) * 2, ((k * 7) % 21) - 10];
        j.corpo.colocar(x * s, y * s, s > 0 ? 0 : Math.PI);
        gol.corpo.colocar(50.5 * s, y * 0.12 * s, s > 0 ? Math.PI : 0);
        g.bola.p = { x: (x + 0.5) * s, y: y * s, z: 0.11 };
        g.bola.tocar({ x: 0, y: 0, z: 0 });
        g.ultimo = j.i;
        g.ultimoEm = g.posseEm = g.donoDesde = g.t;
        g.posse = 0;
        g.ultimoToque = "toque";
        const de = g.eventos.length;
        const t = g.t;
        while (g.t < t + 5 && g.arbitro.fase === "jogo") g.umPasso();
        if (g.eventos.slice(de).some((e) => e.tipo === "gol")) n++;
      }
      return n / 160;
    };
    const medio = gols(0.5, 0.5);
    const r = [gols(0.95, 0.5), medio, gols(0.1, 0.5), gols(0.5, 0.95), gols(0.5, 0.1)] as const;
    expect([r, r[0] > r[2] + 0.1, r[3] < r[1], r[4] > r[1]]).toEqual([r, true, true, true]);
  }, 180_000);

  it("a zaga é uma linha: mesma altura e sem buraco no meio dela", () => {
    const altura: number[] = [];
    const deTras: number[] = [];
    const vao: number[] = [];
    for (const semente of ["zaga-a", "zaga-b", "zaga-c", "zaga-d", "zaga-e", "zaga-f", "zaga-g"]) {
      const g = novo(semente);
      while (!g.arbitro.acabou && g.t < 220) {
        g.umPasso();
        if (g.passo % 40 || g.arbitro.fase !== "jogo" || g.posse !== 1 || g.t - g.posseEm < 3)
          continue;
        const b = g.q(0, g.bola.p);
        // Com a bola no fundo a linha se desfaz e cada um pega o seu.
        if (b.x < -34 || b.x > 0) continue;
        const linha = g
          .doTime(0)
          .filter((j) => j.vaga.posicao === "Z" || j.vaga.posicao === "L")
          .map((j) => g.q(0, j.corpo));
        const xs = linha.map((q) => q.x).sort((p, q) => p - q);
        const ys = linha.map((q) => q.y).sort((p, q) => p - q);
        altura.push(xs.at(-1)! - xs[0]!);
        deTras.push(xs.at(-2)! - xs[0]!);
        vao.push(Math.max(...ys.slice(1).map((y, k) => y - ys[k]!)));
      }
    }
    expect(altura.length).toBeGreaterThan(30);
    // Antes de jogarem juntos: 8,6 m de desnível e 16 m de buraco. Desde o estudo da marcação longe da
    // bola um deles sai da linha para encostar no homem dele, e os outros continuam na mesma altura.
    expect(media(deTras)).toBeLessThan(4);
    expect(media(altura)).toBeLessThan(6.8);
    expect(media(vao)).toBeLessThan(13.5);
  }, 120_000);

  it("com a bola no fundo, quem está em condição na área tem marcador perto", () => {
    let vistos = 0;
    let soltos = 0;
    for (const semente of ["area-a", "area-b", "area-c", "area-d", "area-e", "area-f"]) {
      const g = novo(semente);
      while (!g.arbitro.acabou && g.t < 480) {
        g.umPasso();
        if (g.passo % 20 || g.arbitro.fase !== "jogo" || g.t - g.posseEm < 1.5) continue;
        const ataca = g.posse;
        const b = g.q(ataca, g.bola.p);
        if (b.x < 36) continue;
        const defesa = g.doTime(ataca === 0 ? 1 : 0).filter((j) => !j.goleiro);
        for (const a of g.doTime(ataca)) {
          const q = g.q(ataca, a.corpo);
          if (a.goleiro || a.i === g.ultimo || q.x < 33 || Math.abs(q.y) > 16) continue;
          vistos++;
          const perto = Math.min(
            ...defesa.map((j) => Math.hypot(j.corpo.x - a.corpo.x, j.corpo.y - a.corpo.y)),
          );
          if (perto > 2.5) soltos++;
        }
      }
    }
    expect(vistos).toBeGreaterThan(100);
    // Era 57%.
    expect(soltos / vistos).toBeLessThan(0.47);
  }, 120_000);

  it("toda falta tem contato: a perna que acerta, ou o corpo encostado", () => {
    let faltas = 0;
    for (const semente of ["falta-a", "falta-b", "falta-c"]) {
      const g = novo(semente);
      while (!g.arbitro.acabou && g.t < 700) {
        const de = g.eventos.length;
        g.umPasso();
        for (const e of g.eventos.slice(de)) {
          if (e.tipo !== "falta") continue;
          faltas++;
          const fez = g.jogadores[e.jogador]!.corpo;
          const sofreu = g.jogadores[e.outro!]!.corpo;
          const d = Math.hypot(fez.x - sofreu.x, fez.y - sofreu.y);
          const naPerna = fez.clipe.tipo === "bote" || fez.clipe.tipo === "carrinho";
          // Antes, 3 em cada 10 eram marcadas com o outro a até 2,2 m, só andando.
          expect(d).toBeLessThan(naPerna ? 1.6 : 0.7);
        }
      }
    }
    expect(faltas).toBeGreaterThan(8);
  }, 120_000);
});
