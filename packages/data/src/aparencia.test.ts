import { describe, expect, it } from "vitest";
import { Aparencia, aparenciaDoTexto, aparenciaEmTexto } from "./aparencia";
import { exportarJogadoresCsv, importarJogadoresCsv } from "./planilhas";
import { Jogador } from "./schemas/jogador";

const jeito: Aparencia = {
  pele: "#7f5237",
  corte: "dreads",
  cabelo: "#e2cc7e",
  barba: "cavanhaque",
  porte: 104,
  luvas: "longa",
  corDaLuva: "#d02030",
  meiaBaixa: true,
  termica: false,
  faixa: "sem",
  bandagemJoelho: "esquerdo",
  tatuagemAntebracoD: "tribal",
  comemoracao: "coracao",
};
const jogador = Jogador.parse({
  id: "teste-1",
  nome: "Teste",
  nascimento: "2000-01-01",
  nacionalidade: "BRA",
  posicao: "A",
  lado: "C",
  forca: 70,
  potencial: 75,
  aparencia: jeito,
});

describe("aparência do jogador", () => {
  it("vai para o texto e volta igual", () => {
    expect(Aparencia.parse(aparenciaDoTexto(aparenciaEmTexto(jeito)))).toEqual(jeito);
    expect(aparenciaEmTexto(undefined)).toBe("");
    expect(aparenciaDoTexto("")).toBeUndefined();
  });

  it("sobrevive à planilha, e a linha sem ela não apaga a que já existe", () => {
    const { itens, problemas } = importarJogadoresCsv(exportarJogadoresCsv([jogador]));
    expect(problemas).toEqual([]);
    expect(itens[0]!.aparencia).toEqual(jeito);
    const so = importarJogadoresCsv("id,altura\nteste-1,190", new Map([[jogador.id, jogador]]));
    expect(so.itens[0]!.altura).toBe(190);
    expect(so.itens[0]!.aparencia).toEqual(jeito);
  });

  it("recusa cor, peça e tamanho que não existem", () => {
    expect(Aparencia.safeParse({ pele: "roxo" }).success).toBe(false);
    expect(Aparencia.safeParse({ corte: "peruca" }).success).toBe(false);
    expect(Aparencia.safeParse({ porte: 300 }).success).toBe(false);
  });
});
