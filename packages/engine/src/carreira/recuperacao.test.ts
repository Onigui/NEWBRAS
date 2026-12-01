import { describe, expect, it } from "vitest";
import { gerarAtributos, type Jogador } from "@newbras/data";
import { recuperacaoDiaria } from "./carreira";

const jogador = (nascimento: string, resistencia: number): Jogador =>
  ({
    id: `r-${nascimento}-${resistencia}`,
    posicao: "M",
    nascimento,
    atributos: { ...gerarAtributos({ semente: "r", posicao: "M", forca: 70 }), resistencia },
  }) as unknown as Jogador;

const diasAte100 = (j: Jogador, inicio: number, carga = 0) => {
  let c = inicio;
  let dias = 0;
  while (c < 99.5 && dias < 20) {
    c = Math.min(100, c + recuperacaoDiaria(j, "2026-10-01", carga));
    dias++;
  }
  return dias;
};

describe("recuperação entre os jogos", () => {
  it("o jogador médio sai de 65% e volta em 3 a 4 dias; de 40%, precisa de uns 5", () => {
    const medio = jogador("2000-01-01", 60);
    expect(diasAte100(medio, 65)).toBeGreaterThanOrEqual(3);
    expect(diasAte100(medio, 65)).toBeLessThanOrEqual(4);
    expect(diasAte100(medio, 40)).toBeGreaterThanOrEqual(5);
  });

  it("o garoto de muito fôlego se recupera antes do veterano", () => {
    const garoto = jogador("2005-01-01", 90);
    const veterano = jogador("1991-01-01", 45);
    expect(diasAte100(garoto, 50)).toBeLessThan(diasAte100(veterano, 50));
  });

  it("carga alta dos últimos jogos deixa a recuperação mais lenta", () => {
    const j = jogador("2000-01-01", 60);
    expect(recuperacaoDiaria(j, "2026-10-01", 90)).toBeLessThan(
      recuperacaoDiaria(j, "2026-10-01", 0),
    );
  });
});
