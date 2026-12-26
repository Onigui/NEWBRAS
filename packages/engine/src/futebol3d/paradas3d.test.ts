import { describe, expect, it } from "vitest";
import type { TipoDeParada } from "./arbitro3d";
import { LINHA, RAIO } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { dist } from "./vetor";

const novo = (semente: string) => {
  const g = new Jogo3D({
    diaNormal: true,
    neutro: true,
    semente,
    casa: timeDeExibicao("Rubro", 80, "4-3-3"),
    fora: timeDeExibicao("Celeste", 80, "4-4-2"),
  });
  while (g.t < 20 || g.arbitro.fase !== "jogo") g.umPasso();
  return g;
};

describe("partida com corpo: a bola parada", () => {
  it("corta a cena com todo mundo no lugar permitido, sem gastar o relógio", () => {
    const casos: [TipoDeParada, { x: number; y: number }][] = [
      ["meta", { x: -LINHA + 5.3, y: 5 }],
      ["escanteio", { x: LINHA - 0.45, y: 33.5 }],
      ["lateral", { x: 10, y: -33.8 }],
      ["falta", { x: 28, y: 4 }],
      ["falta", { x: -10, y: 12 }],
      ["penalti", { x: LINHA - 11, y: 0 }],
    ];
    for (const [tipo, ponto] of casos) {
      const g = novo(`parada-${tipo}`);
      const { relogio } = g.arbitro;
      const { cortes } = g;
      g.arbitro.parar(tipo, 0, g.q(0, ponto));
      // Primeiro o lance termina na tela; depois corta.
      g.avancar(0.5);
      expect(g.cortes).toBe(cortes);
      while (g.cortes === cortes) g.umPasso();
      expect([tipo, g.jogadores.filter((j) => g.arbitro.irregular(j)).map((j) => j.i)]).toEqual([
        tipo,
        [],
      ]);
      if (tipo !== "lateral") expect(dist(g.bola.p, g.q(0, ponto))).toBeLessThan(0.3);
      expect(g.bola.p.z).toBeLessThan(RAIO + 2);
      const { barreira } = g.arbitro.parada!;
      for (const a of g.jogadores)
        for (const b of g.jogadores)
          if (a.i < b.i && !barreira.includes(a.i) && !barreira.includes(b.i))
            expect(dist(a.corpo, b.corpo)).toBeGreaterThan(0.5);
      const antes = g.t;
      while (g.arbitro.fase === "parada") g.umPasso();
      // Cobra logo, e o tempo do jogo não andou.
      expect([tipo, g.t - antes < 6]).toEqual([tipo, true]);
      expect(g.arbitro.relogio - relogio).toBeLessThan(0.05);
    }
  });

  it("o arremesso de lateral entra no campo antes de a linha valer de novo", () => {
    // A bola sai das mãos de fora do campo: não é lateral para o outro time.
    for (let k = 0; k < 12; k++) {
      const g = novo(`arremesso-${k % 3}`);
      const time = k % 2 ? 1 : 0;
      g.arbitro.parar("lateral", time, { x: -36 + k * 6, y: k % 4 < 2 ? 33.8 : -33.8 });
      const antes = g.eventos.length;
      const saiu = () => g.eventos.slice(antes).findIndex((e) => e.tipo === "cobranca");
      while (saiu() < 0) g.umPasso();
      g.avancar(0.3);
      const depois = g.eventos.slice(antes + saiu());
      expect([k, depois.filter((e) => e.tipo === "lateral" && e.valor !== time)]).toEqual([k, []]);
      expect(g.arbitro.fase).toBe("jogo");
    }
  });

  it("oferece o replay da falta, e não o do lateral", () => {
    const g = novo("replay");
    g.arbitro.parar("lateral", 0, { x: 0, y: 33.8 });
    expect(g.arbitro.repetir).toBeNull();
    const h = novo("replay");
    const [de, em] = [h.doTime(0)[5]!, h.doTime(1)[5]!];
    h.evento("falta", de.i, { outro: em.i });
    h.arbitro.parar("falta", 1, { x: em.corpo.x, y: em.corpo.y });
    expect(h.arbitro.repetir).toMatchObject({ tipo: "falta", quem: em.i });
  });

  it("goleiro com a bola na mão: a zaga sai para jogar, não recua para dentro do gol", () => {
    let soma = 0;
    let n = 0;
    for (const semente of ["mao-1", "mao-2", "mao-3"]) {
      const g = novo(semente);
      const gk = g.goleiroDe(0)!;
      const p = g.q(0, { x: -48, y: 0 });
      gk.corpo.colocar(p.x, p.y, 0);
      // O resto do time vem do lance que acabou de ser defendido.
      for (const j of g.doTime(0))
        if (!j.goleiro) {
          const q = g.q(0, { x: -40 + j.vaga.x * 0.15, y: (j.vaga.y - 34) * 0.5 });
          j.corpo.colocar(q.x, q.y, 0);
        }
      g.naMao = gk.i;
      g.maosDesde = g.t;
      g.tocou(gk, "mao");
      g.avancar(2.5);
      const linha = g
        .doTime(0)
        .filter((j) => !j.goleiro)
        .map((j) => g.q(0, j.corpo).x)
        .sort((a, b) => a - b);
      soma += (linha[0]! + linha[1]! + linha[2]! + linha[3]!) / 4;
      n++;
    }
    expect(soma / n).toBeGreaterThan(-36);
  });
});
