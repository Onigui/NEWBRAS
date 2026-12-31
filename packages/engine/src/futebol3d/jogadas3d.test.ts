/** O que o dono viu errado na madrugada de 29/12: cada defeito vira um teste. */
import { alturaDoJogador } from "@newbras/data";
import { describe, expect, it } from "vitest";
import { COMEMORACOES } from "./comemoracao3d";
import { timeDeExibicao, timePerfeito } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { Trio } from "./trio3d";

const novo = (semente: string) =>
  new Jogo3D({
    semente,
    neutro: true,
    diaNormal: true,
    casa: timePerfeito("Rubro", "4-3-3"),
    fora: timePerfeito("Celeste", "4-4-2"),
  });
const media = (l: readonly number[]) => l.reduce((s, x) => s + x, 0) / Math.max(1, l.length);

describe("partida com corpo: jogar com ideia", () => {
  it("na falta ninguém espera impedido, e o time que defende volta para o próprio campo", () => {
    let faltas = 0;
    let impedidos = 0;
    let marcados = 0;
    const adiantados: number[] = [];
    for (const semente of ["linha-a", "linha-b", "linha-c", "linha-d", "linha-e", "linha-f"]) {
      const g = novo(semente);
      while (!g.arbitro.acabou && g.t < 520) {
        const p = g.arbitro.parada;
        g.umPasso();
        if (!p || g.arbitro.parada || g.arbitro.fase !== "jogo") continue;
        if (p.tipo !== "falta" && p.tipo !== "indireto") continue;
        faltas++;
        const linha = g.arbitro.linhaDeImpedimento(p.time);
        impedidos += g
          .doTime(p.time)
          .filter((j) => !j.goleiro && g.q(p.time, j.corpo).x > linha + 0.2).length;
        // Falta do campo deles: quase todo mundo atrás do meio.
        const outro = p.time ? 0 : 1;
        if (g.q(outro, p.ponto).x > 3)
          adiantados.push(g.doTime(outro).filter((j) => g.q(outro, j.corpo).x > 4).length);
      }
      marcados += g.eventos.filter((e) => e.tipo === "impedimento").length;
    }
    expect(faltas).toBeGreaterThan(10);
    expect(impedidos / faltas).toBeLessThan(0.15);
    expect(media(adiantados)).toBeLessThan(1.5);
    // Eram 8 por jogo, em série.
    expect(marcados / 6).toBeLessThan(4);
  }, 180_000);

  it("a bandeira sobe do lado para onde o time do impedido ataca", () => {
    for (const quem of [0, 1] as const) {
      const g = novo("bandeira");
      const trio = new Trio(g);
      g.avancar(1);
      // Mesmo com o lance em cima do meio do campo.
      const j = g.doTime(quem).at(-1)!;
      j.corpo.colocar(0.4 * -g.ataca[quem], 5, 0);
      trio.andar();
      g.evento("impedimento", j.i);
      trio.andar();
      const c = trio.corpos[trio.emCena]!;
      expect(trio.emCena).toBeGreaterThan(0);
      expect(Math.sign(c.x || g.ataca[quem])).toBe(g.ataca[quem]);
    }
  });

  it("o juiz acompanha o lance sem trombar em ninguém", () => {
    let [n, perto, longe] = [0, 0, 0];
    for (const semente of ["juiz-a", "juiz-b"]) {
      const g = novo(semente);
      const trio = new Trio(g);
      while (!g.arbitro.acabou && g.t < 400) {
        g.umPasso();
        trio.andar();
        if (g.arbitro.fase !== "jogo" || g.passo % 10) continue;
        const c = trio.corpos[0]!;
        const d = Math.min(
          ...g.jogadores
            .filter((j) => !j.fora)
            .map((j) => Math.hypot(j.corpo.x - c.x, j.corpo.y - c.y)),
        );
        n++;
        if (d < 1) perto++;
        if (Math.hypot(g.bola.p.x - c.x, g.bola.p.y - c.y) > 30) longe++;
      }
    }
    // Antes: 3% do tempo encostado em alguém.
    expect(perto / n).toBeLessThan(0.008);
    expect(longe / n).toBeLessThan(0.1);
  }, 120_000);

  it("a bola dá a volta no corpo de quem domina, em vez de passar por baixo", () => {
    let [toques, porBaixo] = [0, 0];
    for (const semente of ["baixo-a", "baixo-b", "baixo-c"]) {
      const g = novo(semente);
      let lidos = 0;
      let segue: { i: number; t: number; min: number } | null = null;
      while (!g.arbitro.acabou && g.t < 300) {
        g.umPasso();
        if (segue) {
          const c = g.jogadores[segue.i]!.corpo;
          const passou = g.t - segue.t;
          if (passou > 0.4 || g.ultimoEm > segue.t + 0.02) {
            toques++;
            if (segue.min < 0.14) porBaixo++;
            segue = null;
          } else if (passou > 0.12)
            segue.min = Math.min(segue.min, Math.hypot(g.bola.p.x - c.x, g.bola.p.y - c.y));
        }
        for (; lidos < g.eventos.length; lidos++) {
          const e = g.eventos[lidos]!;
          if (e.tipo === "toque" && !segue) segue = { i: e.jogador, t: g.t, min: 9 };
        }
      }
    }
    expect(toques).toBeGreaterThan(100);
    expect(porBaixo / toques).toBeLessThan(0.08);
  }, 120_000);

  it("cada comemoração tem o seu tempo, e o jogo espera por ela", () => {
    expect(Math.min(...COMEMORACOES.map((c) => c.dura))).toBeGreaterThanOrEqual(10);
    const g = novo("festa");
    for (let k = 0; k < 60000 && g.arbitro.fase !== "gol" && !g.arbitro.acabou; k++) g.umPasso();
    expect(g.arbitro.fase).toBe("gol");
    const { comemora, autorDoGol } = g.arbitro;
    const comecou = g.t;
    let perto = 0;
    while (g.arbitro.fase === "gol") {
      g.umPasso();
      const a = g.jogadores[autorDoGol]!;
      perto = Math.max(
        perto,
        g.doTime(a.time).filter((j) => Math.hypot(j.corpo.x - a.corpo.x, j.corpo.y - a.corpo.y) < 4)
          .length,
      );
    }
    expect(g.t - comecou).toBeCloseTo(comemora?.dura ?? 4.5, 0);
    if (comemora) expect(perto).toBeGreaterThan(4);
  }, 60_000);

  it("a altura em campo é a da ficha, e o elenco tem de tudo", () => {
    const g = new Jogo3D({
      semente: "alturas",
      casa: timeDeExibicao("Rubro", 80, "4-3-3"),
      fora: timeDeExibicao("Celeste", 80, "4-4-2"),
    });
    const alturas = g.jogadores.map((j) => {
      expect(j.corpo.fisico.altura).toBeCloseTo(alturaDoJogador(j.dados).cm / 100, 5);
      return j.corpo.fisico.altura;
    });
    expect(Math.max(...alturas) - Math.min(...alturas)).toBeGreaterThan(0.18);
    for (const j of g.jogadores)
      if (j.goleiro) expect(j.corpo.fisico.altura).toBeGreaterThan(media(alturas));
  });

  it("companheiro nenhum fica na frente de quem está com a bola", () => {
    let [n, atrapalha] = [0, 0];
    for (const semente of ["a", "b", "c", "d", "e", "f"].map((x) => `frente-${x}`)) {
      const g = novo(semente);
      while (!g.arbitro.acabou && g.t < 400) {
        g.umPasso();
        const j = g.jogadores[g.ultimo];
        if (g.passo % 10 || g.arbitro.fase !== "jogo" || !j || j.goleiro) continue;
        const c = j.corpo;
        if (Math.hypot(g.bola.p.x - c.x, g.bola.p.y - c.y) > 1.5 || c.velocidade < 1) continue;
        n++;
        const [dx, dy] = [c.vx / c.velocidade, c.vy / c.velocidade];
        const naFrente = g.doTime(j.time).some((o) => {
          if (o === j || o.goleiro) return false;
          const [x, y] = [o.corpo.x - c.x, o.corpo.y - c.y];
          const ao = x * dx + y * dy;
          return ao > 0 && ao < 4 && Math.abs(y * dx - x * dy) < 1.3;
        });
        if (naFrente) atrapalha++;
      }
    }
    expect(n).toBeGreaterThan(500);
    // Era 4% do tempo, trinta vezes por jogo. Em 30 jogos a média é 2,2%, e cada jogo varia 0,75 ponto.
    expect(atrapalha / n).toBeLessThan(0.03);
  }, 120_000);

  it("ao parar ou girar, quem domina bem fica com a bola; quem domina mal vê ela escapar", () => {
    const foge = (tecnica: number) => {
      let [n, longe] = [0, 0];
      for (const semente of ["sola-a", "sola-b", "sola-c", "sola-d", "sola-e"]) {
        const g = novo(semente);
        for (const j of g.jogadores) j.notas.tecnica = j.base.tecnica = tecnica;
        let lidos = 0;
        let toque: { i: number; t: number; max: number } | null = null;
        while (!g.arbitro.acabou && g.t < 400) {
          g.umPasso();
          if (g.arbitro.fase !== "jogo") {
            toque = null;
            lidos = g.eventos.length;
            continue;
          }
          if (toque) {
            const c = g.jogadores[toque.i]!.corpo;
            toque.max = Math.max(toque.max, Math.hypot(g.bola.p.x - c.x, g.bola.p.y - c.y));
          }
          for (; lidos < g.eventos.length; lidos++) {
            const e = g.eventos[lidos]!;
            if (toque) {
              n++;
              if (toque.max > 1.25) longe++;
              toque = null;
            }
            const j = g.jogadores[e.jogador];
            if (e.tipo !== "toque" || !j || j.goleiro) continue;
            if (Math.hypot(j.corpo.quer.x, j.corpo.quer.y) < 3.2)
              toque = { i: j.i, t: g.t, max: 0 };
          }
        }
      }
      expect(n).toBeGreaterThan(80);
      return longe / n;
    };
    const craque = foge(0.98);
    expect(craque).toBeLessThan(0.03);
    expect(foge(0.3)).toBeGreaterThan(craque + 0.01);
  }, 240_000);

  it("com o buraco aberto na frente, ele leva a bola em vez de devolver para trás", () => {
    let leva = 0;
    for (let k = 0; k < 8; k++) {
      const g = novo(`buraco-${k}`);
      while (g.arbitro.fase !== "jogo") g.umPasso();
      const s = g.ataca[0];
      const j = g.doTime(0).find((o) => o.vaga.posicao === "A")!;
      const rumo = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      // Todo mundo atrás da linha da bola, menos dois zagueiros longe.
      g.jogadores.forEach((o, i) => {
        if (o.goleiro || o === j) return;
        const x = o.time === 0 ? -8 - (i % 5) * 4 : i % 11 > 8 ? 34 : -6 - (i % 6) * 3;
        o.corpo.colocar(x * s, -26 + (i % 11) * 5.2, rumo);
      });
      j.corpo.colocar(4 * s, 3, rumo);
      j.corpo.embalar({ x: 5 * s, y: 0 });
      g.naMao = -1;
      g.bola.p = { x: 4.8 * s, y: 3, z: 0.11 };
      g.bola.tocar({ x: 5.4 * s, y: 0, z: 0 });
      g.ultimo = j.i;
      g.ultimoEm = g.t;
      g.ultimoToque = "toque";
      g.posse = 0;
      const de = g.eventos.length;
      for (let q = 0; q < 200; q++) g.umPasso();
      const passou = g.eventos.slice(de).some((e) => e.tipo === "passe" && e.jogador === j.i);
      if (!passou && g.q(0, j.corpo).x > 13) leva++;
    }
    expect(leva).toBeGreaterThanOrEqual(6);
  }, 60_000);
});
