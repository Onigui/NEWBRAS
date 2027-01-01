import { describe, expect, it } from "vitest";
import { lerAparelho, type Aparelho } from "./controle3d";

const aparelho = (apertados: number[], axes = [0, 0], mapping = "standard", id = "DualShock 4") =>
  ({
    id,
    mapping,
    axes,
    connected: true,
    buttons: Array.from({ length: 18 }, (_, i) => ({
      pressed: apertados.includes(i),
      value: apertados.includes(i) ? 1 : 0,
    })),
  }) as unknown as Aparelho;

describe("o controle na tela", () => {
  it("os botões do DualShock são os do PES 2013, tipo 1", () => {
    expect(lerAparelho(aparelho([0])).botoes).toEqual(["passe"]);
    expect(lerAparelho(aparelho([1])).botoes).toEqual(["longo"]);
    expect(lerAparelho(aparelho([2])).botoes).toEqual(["chute"]);
    expect(lerAparelho(aparelho([3, 5])).botoes.sort()).toEqual(["correr", "fundo"]);
    expect(lerAparelho(aparelho([8])).tela).toEqual(["marcar"]);
    expect(lerAparelho(aparelho([17])).tela).toEqual(["marcar"]);
    expect(lerAparelho(aparelho([9])).tela).toEqual(["pausar"]);
  });

  it("sem a tradução do navegador, o xis continua sendo o passe", () => {
    const cru = aparelho([1], [0, 0], "", "Wireless Controller (Vendor: 054c Product: 09cc)");
    expect(lerAparelho(cru).botoes).toEqual(["passe"]);
  });

  it("para cima na alavanca é para o fundo da tela, e o meio tem folga", () => {
    const cima = lerAparelho(aparelho([], [0, -1]));
    expect(cima.y).toBeCloseTo(1);
    expect(lerAparelho(aparelho([], [0.1, 0.08]))).toMatchObject({ x: 0, y: 0 });
  });
});
