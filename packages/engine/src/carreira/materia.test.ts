import { describe, expect, it } from "vitest";
import type { Clube, Jogador } from "@newbras/data";
import type { Carreira, Compromisso, Mundo, Noticia } from "./carreira";
import { corpoDaMateria } from "./materia";
import type { Transferencia } from "../mercado/comum";

const clubes = [
  {
    id: "nosso",
    nome: "Nosso FC",
    nomeCurto: "Nosso",
    cores: { primaria: "#0b6b3a", secundaria: "#ffffff" },
    estadio: { nome: "Arena Nossa", capacidade: 40000 },
  },
  {
    id: "rival",
    nome: "Rival FC",
    nomeCurto: "Rival",
    cores: { primaria: "#ffffff", secundaria: "#000000" },
    estadio: { nome: "Estádio Rival", capacidade: 30000 },
  },
] as unknown as Clube[];
const jogadores = [
  {
    id: "ata",
    nome: "Artilheiro",
    posicao: "A",
    forca: 82,
    potencial: 85,
    nascimento: "2000-01-01",
  },
  {
    id: "rva",
    nome: "Rival Nove",
    posicao: "A",
    forca: 75,
    potencial: 75,
    nascimento: "1998-01-01",
  },
  {
    id: "rvz",
    nome: "Zagueiro Rival",
    posicao: "Z",
    forca: 74,
    potencial: 74,
    nascimento: "1996-01-01",
  },
  { id: "nov", nome: "Novato", posicao: "A", forca: 78, potencial: 88, nascimento: "2004-06-01" },
] as unknown as Jogador[];
const mundo = {
  clubes,
  clube: (id: string) => clubes.find((c) => c.id === id),
  jogador: (id: string) => jogadores.find((j) => j.id === id),
  competicao: () => undefined,
  pais: () => undefined,
  elenco: (id: string) => (id === "nosso" ? jogadores.filter((j) => j.id === "ata") : []),
} as unknown as Mundo;

const amistoso = (r: Compromisso["resultado"]): Compromisso => ({
  id: "a1",
  data: "2027-02-10",
  tipo: "amistoso",
  adversario: "rival",
  mando: "casa",
  ...(r ? { resultado: r } : {}),
});

const carreira = (agenda: Compromisso[], transferencias: Transferencia[] = []) =>
  ({
    semente: "s",
    clube: "nosso",
    data: "2027-02-11",
    agenda,
    transferencias,
    jogadores: {},
    competicoes: { competicoes: {} },
  }) as unknown as Carreira;

const placar = (gc: number, gf: number): Noticia => ({
  data: "2027-02-10",
  tipo: "jogo",
  texto: "Amistoso: {casa} {gc} x {gf} {fora}.",
  params: { casa: "Nosso", gc, gf, fora: "Rival" },
});

describe("matéria aberta (16c)", () => {
  it("virada: a abertura, o estádio, o nome do jogo e os gols do adversário", () => {
    const c = carreira([
      amistoso({
        placar: [2, 1],
        gols: [
          { minuto: "10'", jogador: "rva", time: "fora" },
          { minuto: "50'", jogador: "ata", time: "casa" },
          { minuto: "80'", jogador: "ata", time: "casa" },
        ],
      }),
    ]);
    const corpo = corpoDaMateria(c, mundo, placar(2, 1));
    const textos = corpo.paragrafos.map((p) => p.texto);
    expect(corpo.jogo?.id).toBe("a1");
    expect(textos[0]).toBe("De virada, {nos} venceu {eles} por {pro} a {contra}.");
    expect(textos).toContain("Amistoso. Local: {estadio}.");
    expect(textos).toContain("{jogador} foi o nome do jogo, com {n} gols.");
    expect(textos).toContain("Gol de {eles}: {lista}.");
    const deles = corpo.paragrafos.find((p) => p.texto === "Gol de {eles}: {lista}.");
    expect(deles?.params?.lista).toBe("Rival Nove (10')");
  });

  it("placar igual de outro jogo do dia não vira matéria do técnico", () => {
    const c = carreira([amistoso({ placar: [1, 0], gols: [] })]);
    const outro: Noticia = {
      data: "2027-02-10",
      tipo: "jogo",
      texto: "Amistoso: {casa} {gc} x {gf} {fora}.",
      params: { casa: "Outro", gc: 1, gf: 0, fora: "Terceiro" },
    };
    expect(corpoDaMateria(c, mundo, outro)).toEqual({ paragrafos: [] });
  });

  it("transferência: quem é, de onde vem, valor e com quem disputa posição", () => {
    const tr: Transferencia = {
      jogador: "nov",
      de: "rival",
      para: "nosso",
      data: "2027-02-10",
      valor: 12_000_000,
      tipo: "compra",
    };
    const c = carreira([], [tr]);
    const n: Noticia = {
      data: "2027-02-10",
      tipo: "elenco",
      texto: "Contratado: {jogador} chega do {clube} por {valor}.",
      params: { jogador: "Novato", clube: "Rival", valor: 12_000_000 },
    };
    const corpo = corpoDaMateria(c, mundo, n);
    const textos = corpo.paragrafos.map((p) => p.texto);
    expect(corpo.transferencia).toBe(tr);
    expect(textos[0]).toBe("Reforço para {para}: {jogador}, {idade} anos, vem de {de}.");
    expect(corpo.paragrafos[0]?.params?.idade).toBe(22);
    expect(textos).toContain("O negócio foi fechado por {valor}.");
    expect(textos).toContain("É atacante, com força {forca} e potencial {potencial}.");
    expect(corpo.paragrafos.at(-1)?.params?.rival).toBe("Artilheiro");
  });

  it("notícia sem dados: corpo vazio", () => {
    const c = carreira([]);
    const n: Noticia = { data: "2027-02-10", tipo: "calendario", texto: "Termina a Data FIFA." };
    expect(corpoDaMateria(c, mundo, n).paragrafos).toEqual([]);
  });
});
