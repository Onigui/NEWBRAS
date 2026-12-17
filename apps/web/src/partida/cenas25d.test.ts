import { describe, expect, it } from "vitest";
import {
  ARBITROS,
  DURACAO_DA_CENA,
  FRENTE_DO_CUMPRIMENTO,
  LADO_DO_CUMPRIMENTO,
  quadroDaCena,
  TUNEL,
} from "./cenas25d";

// Onze de cada lado, espalhados pelo campo (o visitante sem um, expulso).
const base = Array.from({ length: 44 }, (_, k) => (k % 2 ? 10 + (k % 7) * 7 : 8 + (k % 13) * 7));
base[42] = NaN;
base[43] = NaN;

describe("cenas da 2.5D", () => {
  it("na entrada, os times saem do túnel e se perfilam de frente para a câmera", () => {
    const comeco = quadroDaCena("entrada", 0, base, 11);
    for (const a of comeco.atores) expect(Math.abs(a.y - TUNEL[1])).toBeLessThan(0.01);
    const perfilados = quadroDaCena("entrada", 10000, base, 11);
    // 21 jogadores (um expulso fica de fora) e o trio de arbitragem.
    expect(perfilados.atores).toHaveLength(24);
    const ys = new Set(perfilados.atores.filter((a) => a.i < ARBITROS).map((a) => a.y));
    expect(ys.size).toBe(1);
    expect(perfilados.atores.every((a) => a.anim !== "andar")).toBe(true);
    const fim = quadroDaCena("entrada", DURACAO_DA_CENA.entrada, base, 11);
    expect(fim.acabou).toBe(true);
    expect(fim.escuro).toBe(1);
  });

  it("no intervalo, todos vão para o túnel e o campo esvazia", () => {
    expect(quadroDaCena("intervalo", 500, base, 11).atores.length).toBeGreaterThan(20);
    expect(quadroDaCena("intervalo", 60000, base, 11).atores).toHaveLength(0);
  });

  it("na volta, cada um chega à posição do reinício", () => {
    const q = quadroDaCena("volta", 60000, base, 11);
    for (const a of q.atores) {
      expect(a.x).toBeCloseTo(base[a.i * 2]!, 5);
      expect(a.y).toBeCloseTo(base[a.i * 2 + 1]!, 5);
    }
  });

  it("no fim, quem ganhou comemora e quem perdeu lamenta; no empate, todos aplaudem", () => {
    const q = quadroDaCena("fim", 1000, base, 11, "casa");
    expect(q.atores.find((a) => a.i === 3)?.anim).toBe("comemorar");
    expect(q.atores.find((a) => a.i === 14)?.anim).toBe("lamentar");
    // Quem perdeu nunca comemora nem aplaude: lamenta até sair de campo.
    for (let ms = 0; ms <= DURACAO_DA_CENA.fim; ms += 250)
      for (const a of quadroDaCena("fim", ms, base, 11, "casa").atores)
        if (a.i >= 11 && a.i < ARBITROS) expect(["lamentar", "andar"]).toContain(a.anim);
    const empate = quadroDaCena("fim", 1000, base, 11, null);
    expect(empate.atores.filter((a) => a.i < ARBITROS).every((a) => a.anim === "aplaudir")).toBe(
      true,
    );
  });
});

describe("cumprimento na entrada", () => {
  it("a fila do visitante cumprimenta o trio e a casa, de frente e com a mão certa", () => {
    const pares = new Set<string>();
    for (let ms = 0; ms <= DURACAO_DA_CENA.entrada; ms += 50) {
      const q = quadroDaCena("entrada", ms, base, 11);
      const apertando = q.atores.filter((a) => a.anim === "apertoDeMao");
      for (const a of apertando) {
        // Só de frente ou de costas para a câmera: de lado, o espelho trocaria a mão.
        expect(Math.abs(Math.cos(a.angulo))).toBeLessThan(1e-9);
      }
      for (const v of apertando.filter((a) => a.i >= 11 && a.i < ARBITROS)) {
        // Quem está na fila e aperta junto: logo atrás, um pouco para o lado.
        const outro = apertando.find(
          (a) =>
            (a.i < 11 || a.i >= ARBITROS) &&
            Math.abs(a.y - v.y - FRENTE_DO_CUMPRIMENTO) < 1e-6 &&
            Math.abs(a.x - v.x - LADO_DO_CUMPRIMENTO) < 1e-6,
        );
        expect(outro).toBeDefined();
        expect(Math.sin(outro!.angulo)).toBeCloseTo(-1, 6);
        expect(Math.sin(v.angulo)).toBeCloseTo(1, 6);
        pares.add(`${v.i}-${outro!.i}`);
      }
    }
    // Vários cumprimentos, incluindo o juiz; e ninguém comemora.
    expect(pares.size).toBeGreaterThan(10);
    expect([...pares].some((p) => p.endsWith(`-${ARBITROS}`))).toBe(true);
    for (let ms = 0; ms <= DURACAO_DA_CENA.entrada; ms += 250)
      for (const a of quadroDaCena("entrada", ms, base, 11).atores)
        expect(["comemorar", "aplaudir"]).not.toContain(a.anim);
  });
});
