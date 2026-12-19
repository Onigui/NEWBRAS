import { describe, expect, it } from "vitest";
import { BOLA_NO_QUADRO, PERTO_DA_BOLA, umaBolaSo } from "./bolaNoSprite";

describe("uma bola só na tela", () => {
  it("goleiro segurando: a bola do sprite fica e a do jogo some", () => {
    const r = umaBolaSo({ anim: "gAgarra", quadro: 4, angulo: 0 }, 0.3);
    expect(r.esconderBola).toBe(true);
    expect(r.pose.anim).toBe("gAgarra");
  });

  it("bola já longe: o quadro troca por um sem bola (nunca duas bolas)", () => {
    for (const [desenhada, quadros] of Object.entries(BOLA_NO_QUADRO))
      for (const quadro of quadros) {
        const anim = desenhada.replace(/Esq$/, "");
        const r = umaBolaSo({ anim, quadro }, PERTO_DA_BOLA + 5, desenhada);
        expect(r.esconderBola).toBe(false);
        // O quadro novo não tem bola desenhada (nem na versão para a esquerda).
        for (const nome of [r.pose.anim, `${r.pose.anim}Esq`])
          expect(BOLA_NO_QUADRO[nome]?.includes(r.pose.quadro) ?? false).toBe(false);
      }
  });

  it("quadro sem bola desenhada não muda nada", () => {
    const r = umaBolaSo({ anim: "correr", quadro: 2 }, 0.2);
    expect(r).toEqual({ pose: { anim: "correr", quadro: 2 }, esconderBola: false });
  });

  it("rebote solto perto do goleiro: a bola do jogo aparece e o desenho fica sem bola", () => {
    // O goleiro espalmou (quadro com a bola nas mãos) e a bola está a 1 m, solta: ela não some.
    for (const anim of ["gRasteira", "gEspalma", "gAgarra"]) {
      const quadro = BOLA_NO_QUADRO[anim]![0]!;
      const r = umaBolaSo({ anim, quadro }, 1, anim, false);
      expect(r.esconderBola).toBe(false);
      expect(BOLA_NO_QUADRO[r.pose.anim]?.includes(r.pose.quadro) ?? false).toBe(false);
    }
  });
});
