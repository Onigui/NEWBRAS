import { describe, expect, it } from "vitest";
import { gerarAtributos, type Clube, type Jogador, type Pais } from "@newbras/data";
import { novaCarreira, type Mundo } from "../carreira/carreira";
import { somarDias } from "../carreira/datas";
import { baseDe } from "./base";
import { diaDasCompeticoesDaBase, tabelaDaBase, timeDaBase } from "./competicoesDaBase";
import { partidaDaBase, proximoJogoDaBase, registrarJogoDaBase } from "./jogoDaBaseNoMotor";
import { simularPartidaTR as simularPartida } from "../tempo-real/oficial";

const BRASIL = {
  codigo: "BRA",
  nome: "Brasil",
  confederacao: "CONMEBOL",
  nivel: 1,
  grupoNomes: "pt-br",
  temporada: { inicio: "01-20", fim: "12-10" },
  janelas: [],
  cores: { primaria: "#ffdf00", secundaria: "#009c3b" },
} as unknown as Pais;

function jogador(id: string, nascimento: string, forca: number, posicao = "A"): Jogador {
  return {
    id,
    nome: id,
    nascimento,
    nacionalidade: "BRA",
    posicao,
    lado: "C",
    forca,
    potencial: forca + 15,
    caracteristicas: [],
    atributos: gerarAtributos({ semente: id, posicao: posicao as "A", forca }),
    estrela: false,
    base: true,
    clube: "c0",
    aConferir: [],
  } as unknown as Jogador;
}

function mundo(pais = "BRA"): Mundo {
  const clubes = Array.from(
    { length: 40 },
    (_, i) => ({ id: `c${i}`, nomeCurto: `Clube ${i}`, pais, nivel: 80 - i }) as unknown as Clube,
  );
  const base = [jogador("craque", "2008-05-01", 70), jogador("menino", "2011-02-01", 55, "M")];
  return {
    competicoes: [],
    competicao: () => undefined,
    clube: (id) => clubes.find((x) => x.id === id),
    jogador: (id) => base.find((j) => j.id === id),
    elenco: () => [],
    base: (id) => (id === "c0" ? base : []),
    pais: (c) => (c === pais ? ({ ...BRASIL, codigo: pais } as Pais) : undefined),
    clubesDoPais: () => clubes,
    datasFifa: [],
  };
}

describe("competições de base (17j)", () => {
  it("liga sub-20 e sub-17 com semifinal e final; Copinha em janeiro; gols dos garotos contam", () => {
    const m = mundo();
    const c = novaCarreira(m, {
      id: "c",
      semente: "s",
      tecnico: "T",
      clube: "c0",
      referencia: "2026-12-01",
      versaoBanco: "0",
    });
    let base = {
      ...baseDe(c, m),
      jogadores: baseDe(c, m).jogadores.filter((b) => !b.j.id.startsWith("base-inicial")),
    };
    // O time completa com garotos sem ficha: 1 goleiro e 13 de linha.
    const time = timeDaBase(c, m, base, "liga-sub20", c.data);
    expect(time.filter((j) => j.posicao === "G").length).toBe(1);
    expect(time.filter((j) => j.posicao !== "G").length).toBe(13);
    expect(timeDaBase(c, m, base, "liga-sub17", c.data).some((j) => j.id === "craque")).toBe(false);
    const noticias: string[] = [];
    for (let d = 0; d < 330; d++) {
      const data = somarDias(c.data, d);
      const r = diaDasCompeticoesDaBase(c, m, base, data);
      base = r.base;
      noticias.push(...r.noticias.map((n) => n.texto));
    }
    const comps = base.competicoes ?? [];
    const copinha = comps.find((x) => x.tipo === "copinha")!;
    expect(copinha.campeao).toBeDefined();
    expect(copinha.jogos.length).toBe(31);
    const sub20 = comps.find((x) => x.tipo === "liga-sub20")!;
    expect(sub20.clubes.length).toBe(16);
    expect(sub20.jogos.filter((j) => j.fase === "liga").length).toBe(120);
    expect(sub20.campeao).toBeDefined();
    expect(tabelaDaBase(sub20)[0]!.jogos).toBe(15);
    expect(comps.find((x) => x.tipo === "liga-sub17")?.campeao).toBeDefined();
    expect(sub20.artilheiros.craque ?? 0).toBeGreaterThan(0);
    expect(noticias.some((t) => t.includes("fase de liga"))).toBe(true);
    expect(base.jogadores.find((b) => b.j.id === "craque")!.extra ?? 0).toBeGreaterThan(0);
  });

  it("fora do Brasil, a copa nacional sub-20 (16 clubes em mata-mata) no lugar da Copinha", () => {
    const m = mundo("ENG");
    const c = novaCarreira(m, {
      id: "c",
      semente: "s",
      tecnico: "T",
      clube: "c0",
      referencia: "2026-12-01",
      versaoBanco: "0",
    });
    let base = {
      ...baseDe(c, m),
      jogadores: baseDe(c, m).jogadores.filter((b) => !b.j.id.startsWith("base-inicial")),
    };
    for (let d = 0; d < 330; d++)
      base = diaDasCompeticoesDaBase(c, m, base, somarDias(c.data, d)).base;
    const comps = base.competicoes ?? [];
    expect(comps.some((x) => x.tipo === "copinha")).toBe(false);
    const copa = comps.find((x) => x.tipo === "copa-sub20")!;
    expect(copa.clubes).toHaveLength(16);
    expect(copa.jogos).toHaveLength(15);
    expect(copa.campeao).toBeDefined();
    expect(copa.jogos.every((j) => !j.neutro)).toBe(true);
  });
});

describe("jogo da base no motor (16c)", () => {
  it("o jogo de amanhã sai no motor, vale na competição e o dia não simula de novo", () => {
    const m = mundo();
    let c = novaCarreira(m, {
      id: "c",
      semente: "s",
      tecnico: "T",
      clube: "c0",
      referencia: "2026-12-01",
      versaoBanco: "0",
    });
    let base = {
      ...baseDe(c, m),
      jogadores: baseDe(c, m).jogadores.filter((b) => !b.j.id.startsWith("base-inicial")),
    };
    for (let d = 0; d < 330 && !proximoJogoDaBase({ ...c, base }, m); d++) {
      const data = somarDias(c.data, 1);
      base = diaDasCompeticoesDaBase({ ...c, base }, m, base, data).base;
      c = { ...c, base, data };
    }
    expect(proximoJogoDaBase(c, m)).toBeDefined();
    const partida = partidaDaBase(c, m)!;
    expect(partida.opcoes.casa.jogadores.length).toBeGreaterThanOrEqual(14);
    expect(partida.opcoes.fora.jogadores.length).toBeGreaterThanOrEqual(14);
    const r = simularPartida(partida.opcoes);
    const depois = registrarJogoDaBase(c, m, partida.competicao, partida.indice, r);
    const comp = depois.base!.competicoes!.find((x) => x.id === partida.competicao)!;
    expect(comp.jogos[partida.indice]!.placar).toEqual(r.placar);
    const amanha = somarDias(c.data, 1);
    const dia = diaDasCompeticoesDaBase(depois, m, depois.base!, amanha);
    const igual = dia.base.competicoes!.find((x) => x.id === partida.competicao)!;
    expect(igual.jogos[partida.indice]!.placar).toEqual(r.placar);
  });
});
