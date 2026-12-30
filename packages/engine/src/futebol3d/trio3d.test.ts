import { describe, expect, it } from "vitest";
import { LATERAL, LINHA } from "./bola";
import { timeDeExibicao } from "./elencos";
import { MAO_DIREITA, pontoDaJunta } from "./esqueleto";
import { Jogo3D } from "./jogo3d";
import { Trio } from "./trio3d";
import { dist } from "./vetor";

const novo = (semente: string) =>
  new Jogo3D({
    semente,
    diaNormal: true,
    neutro: true,
    casa: timeDeExibicao("Rubro", 78, "4-3-3"),
    fora: timeDeExibicao("Celeste", 78, "4-4-2"),
  });

describe("trio de arbitragem", () => {
  it("é só para ver: com ele ou sem ele, o jogo é o mesmo", () => {
    const correr = (comTrio: boolean) => {
      const g = novo("trio");
      const trio = comTrio ? new Trio(g) : null;
      while (g.t < 90) {
        g.umPasso();
        trio?.andar();
      }
      return JSON.stringify([g.eventos, g.bola.p, g.jogadores.map((j) => [j.corpo.x, j.corpo.y])]);
    };
    expect(correr(true)).toBe(correr(false));
  }, 60_000);

  it("o juiz fica perto do lance e fora do caminho; os assistentes, na lateral e na linha", () => {
    let vistos = 0;
    let longe = 0;
    let trombou = 0;
    let foraDaLinha = 0;
    let olhados = 0;
    for (const semente of ["juiz-a", "juiz-b"]) {
      const g = novo(semente);
      const trio = new Trio(g);
      while (g.t < 260) {
        g.umPasso();
        trio.andar();
        const [juiz, a, b] = trio.corpos;
        expect(Math.abs(juiz!.x)).toBeLessThan(LINHA);
        expect(Math.abs(juiz!.y)).toBeLessThan(LATERAL);
        for (const [c, s] of [
          [a!, 1],
          [b!, -1],
        ] as const) {
          expect(Math.abs(c.y)).toBeGreaterThan(LATERAL);
          expect(Math.abs(c.y)).toBeLessThan(LATERAL + 2.5);
          expect(c.x * s).toBeGreaterThan(-1.5);
        }
        if (g.passo % 10 || g.arbitro.fase !== "jogo") continue;
        vistos++;
        if (dist(juiz!, g.bola.p) > 28) longe++;
        if (g.jogadores.some((j) => !j.fora && dist(j.corpo, juiz!) < 0.5)) trombou++;
        // A bola na metade dele: na altura do penúltimo defensor, ou da bola.
        const s = g.bola.p.x > 0 ? 1 : -1;
        const c = s > 0 ? a! : b!;
        const defende = g.ataca[0] === s ? 1 : 0;
        const fundos = g
          .doTime(defende)
          .map((j) => j.corpo.x * s)
          .sort((p, q) => q - p);
        olhados++;
        if (Math.abs(c.x * s - Math.max(0, fundos[1]!, g.bola.p.x * s)) > 5) foraDaLinha++;
      }
    }
    expect(longe / vistos).toBeLessThan(0.08);
    expect(trombou / vistos).toBeLessThan(0.02);
    expect(foraDaLinha / olhados).toBeLessThan(0.15);
  }, 90_000);

  it("no cartão, vai até quem fez a falta e mostra com o braço no alto antes de a cena cortar", () => {
    let cartoes = 0;
    let mostrou = 0;
    for (let k = 0; k < 5 && cartoes < 6; k++) {
      const g = novo(`cartao-${k}`);
      const trio = new Trio(g);
      let proxima = 12;
      while (!g.arbitro.acabou && g.t < 400 && cartoes < 6) {
        const de = g.eventos.length;
        // Cartão é raro numa partida limpa: aqui a falta feia vem por encomenda.
        if (g.t > proxima && g.arbitro.fase === "jogo") {
          proxima = g.t + 12;
          const dono = g.jogadores[g.ultimo]!;
          const perto = g
            .doTime(dono.time ? 0 : 1)
            .filter((j) => !j.goleiro)
            .sort((a, b) => dist(a.corpo, dono.corpo) - dist(b.corpo, dono.corpo))[0]!;
          g.arbitro.falta(perto, dono, { carrinho: true, porTras: true });
        }
        g.umPasso();
        trio.andar();
        const e = g.eventos.slice(de).find((o) => o.tipo === "amarelo" || o.tipo === "vermelho");
        if (!e || !g.arbitro.parada) continue;
        cartoes++;
        const { cortes } = g;
        let alto = 0;
        while (g.cortes === cortes && g.t < 760) {
          g.umPasso();
          trio.andar();
          if (trio.cartao)
            alto = Math.max(alto, pontoDaJunta(trio.poses[0]!, MAO_DIREITA, 0, 0, -0.27).z);
        }
        if (alto > 1.85) mostrou++;
      }
    }
    expect(cartoes).toBeGreaterThan(2);
    expect(mostrou).toBe(cartoes);
  }, 120_000);
});
