import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import { PartidaTempoReal } from "./partida";

/** Média por partida (os dois times somados) de N partidas entre times de força 70. */
function medias(n: number) {
  const soma: Record<string, number> = {};
  let energia = 0;
  for (let i = 0; i < n; i++) {
    const p = new PartidaTempoReal({
      semente: `calibracao-${i}`,
      casa: timeDeTeste("A", 70),
      fora: timeDeTeste("B", 70),
    });
    while (!p.terminada) p.avancar(10);
    for (const lado of ["casa", "fora"] as const)
      for (const [k, v] of Object.entries(p.times[lado].est)) soma[k] = (soma[k] ?? 0) + v;
    const linha = p.times.casa.jogadores.filter((j) => !j.goleiro);
    energia += linha.reduce((t, j) => t + (j.corpo.energia ?? 1), 0) / linha.length;
  }
  const m = (k: string) => (soma[k] ?? 0) / n;
  return { m, energia: energia / n, passe: (soma.passesCertos ?? 0) / (soma.passes ?? 1) };
}

describe("motor em tempo real: calibração (números de futebol em 10 minutos)", () => {
  it("entre times iguais, os números decisivos ficam nos de um jogo de verdade", () => {
    const { m, energia, passe } = medias(16);
    // Alvo: ~2,6 gols, ~24 chutes (8 no gol), ~10 escanteios, ~24 faltas, ~4 cartões, ~4 impedimentos.
    expect(m("gols")).toBeGreaterThan(1.6);
    expect(m("gols")).toBeLessThan(3.6);
    expect(m("chutes")).toBeGreaterThan(17);
    expect(m("chutes")).toBeLessThan(30);
    expect(m("chutesNoGol")).toBeGreaterThan(5);
    expect(m("chutesNoGol")).toBeLessThan(11);
    expect(m("escanteios")).toBeGreaterThan(5);
    expect(m("escanteios")).toBeLessThan(14);
    expect(m("faltas")).toBeGreaterThan(14);
    expect(m("faltas")).toBeLessThan(30);
    expect(m("amarelos") + m("vermelhos")).toBeGreaterThan(1.5);
    expect(m("amarelos") + m("vermelhos")).toBeLessThan(6);
    expect(m("impedimentos")).toBeGreaterThan(1);
    expect(m("impedimentos")).toBeLessThan(7);
    expect(passe).toBeGreaterThan(0.6);
    // Termina cansado, mas de pé.
    expect(energia).toBeGreaterThan(0.4);
    expect(energia).toBeLessThan(0.75);
  });

  it("o time melhor vence mais, sem o pior deixar de jogar", () => {
    let forte = 0;
    let fraco = 0;
    let chutesDoFraco = 0;
    const n = 12;
    for (let i = 0; i < n; i++) {
      const p = new PartidaTempoReal({
        semente: `equilibrio-${i}`,
        casa: timeDeTeste("A", 75),
        fora: timeDeTeste("B", 65),
      });
      while (!p.terminada) p.avancar(10);
      if (p.placar[0] > p.placar[1]) forte++;
      if (p.placar[0] < p.placar[1]) fraco++;
      chutesDoFraco += p.times.fora.est.chutes;
    }
    expect(forte).toBeGreaterThan(fraco);
    expect(chutesDoFraco / n).toBeGreaterThan(3);
  });
});
