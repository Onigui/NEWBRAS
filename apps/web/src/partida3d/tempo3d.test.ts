import { describe, expect, it } from "vitest";
import { ambienteDaPartida, pisoDoTempo, TEMPOS } from "./tempo3d";

describe("a hora e o tempo da partida", () => {
  it("a mesma partida tem sempre o mesmo tempo, e todos aparecem, o limpo mais", () => {
    expect(ambienteDaPartida("a")).toEqual(ambienteDaPartida("a"));
    const vezes = new Map<string, number>();
    for (let i = 0; i < 2000; i++) {
      const { tempo } = ambienteDaPartida(`jogo-${i}`);
      vezes.set(tempo, (vezes.get(tempo) ?? 0) + 1);
    }
    for (const t of TEMPOS) expect(vezes.get(t) ?? 0).toBeGreaterThan(80);
    expect(vezes.get("limpo")!).toBeGreaterThan(1000);
  });

  it("o que a pessoa escolhe vale, e só a chuva e a neve pesam no gramado", () => {
    expect(ambienteDaPartida("a", { hora: "noite", tempo: "neve" })).toEqual({
      hora: "noite",
      tempo: "neve",
    });
    expect(TEMPOS.map(pisoDoTempo)).toEqual(["seco", "molhado", "seco", "neve"]);
  });
});
