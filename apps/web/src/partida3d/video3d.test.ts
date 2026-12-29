import { describe, expect, it } from "vitest";
import { ajustesDe, comAjuste, Compasso, DESCIDA, NIVEIS, VIDEO_PADRAO } from "./video3d";

describe("as opções de vídeo", () => {
  it("o automático começa na alta e só desce", () => {
    expect(ajustesDe(VIDEO_PADRAO, 0)).toEqual(NIVEIS.alta);
    for (let k = 1; k < DESCIDA.length; k++) {
      const [a, b] = [DESCIDA[k - 1]!, DESCIDA[k]!];
      for (const q of Object.keys(a) as (keyof typeof a)[]) expect(b[q]).toBeLessThanOrEqual(a[q]);
    }
    expect(ajustesDe(VIDEO_PADRAO, 99)).toEqual(DESCIDA.at(-1));
  });

  it("mudar um ajuste parte do nível que estava valendo", () => {
    const v = comAjuste({ ...VIDEO_PADRAO, nivel: "baixa" }, { sombras: 3 });
    expect(v.nivel).toBe("minha");
    expect(ajustesDe(v, 0)).toMatchObject({ ...NIVEIS.baixa, sombras: 3 });
  });

  it("o limite de quadros vale em qualquer monitor", () => {
    for (const [monitor, limite, sai] of [
      [60, 30, 30],
      [144, 60, 60],
      [144, 0, 144],
      [60, 120, 60],
      [240, 144, 144],
    ] as const) {
      const c = new Compasso();
      let n = 0;
      for (let k = 0; k < monitor * 4; k++) if (c.bate(5000 + (k * 1000) / monitor, limite)) n++;
      expect(Math.abs(n / 4 - sai)).toBeLessThan(sai * 0.06 + 1);
    }
  });
});
