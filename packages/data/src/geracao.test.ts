import { describe, expect, it } from "vitest";
import { alturaDoJogador, estimarAltura, forcaDosAtributos, gerarAtributos } from "./atributos";

const media = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
const amostra = <T>(n: number, f: (i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => f(i));

describe("gerador por função e idade", () => {
  it("o volante é mais lento e desarma mais que o ponta da mesma força", () => {
    const vol = amostra(200, (i) =>
      gerarAtributos({ semente: `v${i}`, posicao: "M", forca: 80, posicaoCampo: "VOL", idade: 26 }),
    );
    const meia = amostra(200, (i) =>
      gerarAtributos({ semente: `m${i}`, posicao: "M", forca: 80, posicaoCampo: "MD", idade: 26 }),
    );
    expect(media(vol.map((a) => a.velocidade!))).toBeLessThan(
      media(meia.map((a) => a.velocidade!)) - 8,
    );
    expect(media(vol.map((a) => a.desarme!))).toBeGreaterThan(
      media(meia.map((a) => a.desarme!)) + 8,
    );
  });

  it("o veterano sai mais lento que o jovem, com a mesma força", () => {
    const jovem = amostra(200, (i) =>
      gerarAtributos({ semente: `j${i}`, posicao: "A", forca: 80, posicaoCampo: "CA", idade: 25 }),
    );
    const velho = amostra(200, (i) =>
      gerarAtributos({ semente: `j${i}`, posicao: "A", forca: 80, posicaoCampo: "CA", idade: 35 }),
    );
    expect(media(velho.map((a) => a.velocidade!))).toBeLessThan(
      media(jovem.map((a) => a.velocidade!)) - 8,
    );
    for (const a of velho) expect(forcaDosAtributos("A", a)).toBe(80);
  });

  it("o molde do olheiro dá o formato e a força continua a pedida", () => {
    const a = gerarAtributos({
      semente: "x",
      posicao: "M",
      forca: 85,
      posicaoCampo: "VOL",
      idade: 34,
      molde: { passe: 90, chuteLonge: 85, velocidade: 50, desarme: 75 },
    });
    expect(forcaDosAtributos("M", a)).toBe(85);
    expect(a.velocidade!).toBeLessThan(65);
    expect(a.passe!).toBeGreaterThan(a.desarme!);
    expect(a.passe! - a.velocidade!).toBeGreaterThanOrEqual(35);
  });

  it("destaque baixo é fraqueza e não puxa o resto para baixo", () => {
    const a = gerarAtributos({
      semente: "y",
      posicao: "A",
      forca: 85,
      destaques: { finalizacao: 95, cabeceio: 40 },
    });
    expect(a.cabeceio).toBe(40);
    expect(forcaDosAtributos("A", a)).toBe(85);
  });
});

describe("altura", () => {
  it("o alto cabeceia mais e dribla menos que o baixo, com a mesma força", () => {
    const perfil = { posicao: "A" as const, forca: 80, posicaoCampo: "CA" as const, idade: 26 };
    const alto = amostra(150, (i) => gerarAtributos({ semente: `h${i}`, ...perfil, altura: 195 }));
    const baixo = amostra(150, (i) => gerarAtributos({ semente: `h${i}`, ...perfil, altura: 170 }));
    expect(media(alto.map((a) => a.cabeceio!))).toBeGreaterThan(
      media(baixo.map((a) => a.cabeceio!)) + 10,
    );
    expect(media(alto.map((a) => a.drible!))).toBeLessThan(media(baixo.map((a) => a.drible!)));
    for (const a of alto) expect(forcaDosAtributos("A", a)).toBe(80);
  });

  it("estima a altura de quem não tem, sempre igual e dentro do razoável", () => {
    const a = gerarAtributos({ semente: "e", posicao: "G", forca: 70 });
    const h = estimarAltura("e", "G", a);
    expect(h).toBe(estimarAltura("e", "G", a));
    expect(h).toBeGreaterThanOrEqual(180);
    expect(h).toBeLessThanOrEqual(198);
    expect(alturaDoJogador({ id: "e", posicao: "G", atributos: a })).toEqual({
      cm: h,
      estimada: true,
    });
    expect(alturaDoJogador({ id: "e", posicao: "G", atributos: a, altura: 192 })).toEqual({
      cm: 192,
      estimada: false,
    });
  });
});
