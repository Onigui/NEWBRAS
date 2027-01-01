import { describe, expect, it } from "vitest";
import { Bancada } from "./bancada3d";

describe("lesão", () => {
  it("na falta, o juiz apita, ele fica no chão, e só depois sai o aviso", () => {
    const b = new Bancada("lesao", 80);
    const { g } = b;
    b.armar({ x: 5, y: 0 });
    const a = b.quem(0, "M", { x: 5, y: 0 });
    const z = b.quem(1, "M", { x: 6, y: 0 });
    b.por(a, { x: 5, y: 0 }, { x: 52, y: 0 }, 5);
    b.por(z, { x: 5.8, y: 0.3 }, { x: 5, y: 0 }, 3);
    b.noPe(a);
    // Risco tão alto que esta pancada machuca com certeza.
    const dados = a.dados as { risco?: number };
    dados.risco = 1e6;
    g.arbitro.falta(z, a, { carrinho: false, porTras: false });
    dados.risco = 1;
    const t0 = g.t;
    const machucou = () => g.eventos.find((e) => e.tipo === "lesao" && e.jogador === a.i);
    expect(a.sentiu).toBe(true);
    expect(machucou()).toBeUndefined();
    let apitou = 0;
    let noChao = 0;
    while (g.t - t0 < 8 && !machucou()) {
      g.umPasso();
      if (!apitou && g.arbitro.fase === "parada") apitou = g.t - t0;
      if (a.corpo.deitado) noChao += 0.01;
    }
    // Sem vantagem: o jogo para logo, e o aviso vem com ele no chão, antes da cobrança.
    expect(apitou).toBeGreaterThan(0);
    expect(apitou).toBeLessThan(0.6);
    expect(noChao).toBeGreaterThan(0.5);
    expect(g.t - t0 - apitou).toBeGreaterThan(2);
    expect(g.arbitro.parada?.arrumada).toBe(false);
    expect(a.lesionado).toBe(true);
  });

  it("sozinho, ele cai, o jogo para, e o aviso sai do mesmo jeito", () => {
    const b = new Bancada("lesao-2", 80);
    const { g } = b;
    const a = b.quem(0, "L");
    g.lesionar(a, true);
    expect(g.arbitro.fase).toBe("parada");
    expect(a.lesionado).toBe(false);
    b.rodar(5, () => (a.lesionado ? true : undefined));
    expect(a.lesionado).toBe(true);
    expect(g.eventos.filter((e) => e.tipo === "lesao")).toHaveLength(1);
  });
});
