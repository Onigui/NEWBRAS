import { describe, expect, it } from "vitest";
import { Jogo3D, timeDeExibicao } from "@newbras/engine/futebol3d";
import { OuvidoDoJuiz, type Apito } from "./apito3d";

describe("o apito do juiz", () => {
  it("apita quando a bola sai, quando marca, no gol e quando autoriza cada cobrança", () => {
    const g = new Jogo3D({
      semente: "apito",
      casa: timeDeExibicao("Rubro", 80, "4-3-3"),
      fora: timeDeExibicao("Celeste", 70, "4-4-2"),
    });
    const juiz = new OuvidoDoJuiz();
    const ouviu: Apito[] = [];
    const paradas = new Set<unknown>();
    while (g.t < 420 && !g.arbitro.acabou) {
      g.umPasso();
      const { parada } = g.arbitro;
      if (parada && parada.tipo !== "saida" && parada.tipo !== "bola-ao-chao") paradas.add(parada);
      const a = juiz.ouvir(g.arbitro);
      if (a) ouviu.push(a);
    }
    const quantos = (a: Apito) => ouviu.filter((x) => x === a).length;
    expect(ouviu[0]).toBe("saida");
    expect(paradas.size).toBeGreaterThan(6);
    // Um apito ao parar e outro ao liberar (a última cobrança pode não ter saído ainda).
    const pararam = quantos("saiu") + quantos("marcou") + quantos("penalti");
    expect(pararam).toBe(paradas.size);
    expect(quantos("autoriza")).toBeGreaterThanOrEqual(paradas.size - 1);
    expect(quantos("gol")).toBe(g.placar[0] + g.placar[1]);
  }, 60_000);
});
