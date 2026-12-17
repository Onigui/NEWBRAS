import { describe, expect, it } from "vitest";
import { ANDANDO, jeitoDeAndar, PASSADA_DO_ANDAR, passoDoMovimento } from "./movimento25d";

describe("pés acompanhando o chão na 2.5D", () => {
  it("quem se mexe nunca fica na pose parada (sem deslizar)", () => {
    for (let v = ANDANDO + 0.01; v < 10; v += 0.1) expect(passoDoMovimento(v)).not.toBeNull();
    expect(passoDoMovimento(0.1)).toBeNull();
  });

  it("andando, cada passada cobre sempre a mesma distância no chão", () => {
    for (const v of [0.6, 1, 1.5, 2]) {
      const p = passoDoMovimento(v)!;
      expect(p.anim).toBe("andar");
      expect((p.ciclo / 1000) * v).toBeCloseTo(PASSADA_DO_ANDAR, 5);
    }
  });

  it("correndo mais rápido, a perna gira mais rápido", () => {
    expect(passoDoMovimento(7)!.ciclo).toBeLessThan(passoDoMovimento(3.5)!.ciclo);
  });
});

describe("jeito de andar olhando o lance", () => {
  const tem = { recuar: true, deLado: true };
  it("o zagueiro que volta devagar recua de costas, olhando a bola", () => {
    // Olha para +x (a bola) e anda para -x.
    const r = jeitoDeAndar(-1.5, 0, 0, tem)!;
    expect(r.anim).toBe("recuar");
    expect(r.angulo).toBe(0);
  });

  it("andando de lado, usa o passo lateral do lado certo", () => {
    // Olha para +x; a direita dele é -y (y cresce para o fundo do campo).
    expect(jeitoDeAndar(0, -1.5, 0, tem)!.anim).toBe("passoDir");
    expect(jeitoDeAndar(0, 1.5, 0, tem)!.anim).toBe("passoEsq");
  });

  it("correndo, olha para onde corre; sem as folhas novas, anda de frente", () => {
    expect(jeitoDeAndar(-6, 0, 0, tem)!).toEqual({ anim: "correr", angulo: Math.PI });
    expect(jeitoDeAndar(-1.5, 0, 0, { recuar: false, deLado: false })!.anim).toBe("andar");
  });
});
