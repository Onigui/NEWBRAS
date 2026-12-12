import { describe, expect, it } from "vitest";
import { gerarAtributos, type Clube, type Jogador, type Pais } from "@newbras/data";
import { salarioBase } from "../gerador/jogador";
import { caixaDaCpu } from "../financas/financas";
import { avancarDia, novaCarreira, type Carreira, type Mundo } from "./carreira";
import { somarDias } from "./datas";
import { diaDaDiretoria } from "./conversas";
import {
  aceitarConvite,
  boatoDoTecnico,
  convitesDeEmprego,
  esperarConvites,
  recusarConvite,
  perfilDe,
  resultadoNaCarreira,
  titulosNaCarreira,
} from "./tecnico";

const PAIS = {
  codigo: "BRA",
  nome: "Brasil",
  confederacao: "CONMEBOL",
  nivel: 1,
  grupoNomes: "pt-br",
  temporada: { inicio: "01-10", fim: "12-10" },
  janelas: [{ inicio: "01-05", fim: "03-03" }],
  cores: { primaria: "#ffdf00", secundaria: "#009c3b" },
} as unknown as Pais;

function jogador(id: string, clube: string, forca: number): Jogador {
  return {
    id,
    nome: id,
    nascimento: "1999-01-01",
    nacionalidade: "BRA",
    posicao: "M",
    lado: "C",
    forca,
    potencial: forca,
    caracteristicas: [],
    atributos: gerarAtributos({ semente: id, posicao: "M", forca }),
    estrela: false,
    base: false,
    clube,
    contrato: { fim: "2029-12-31", salario: salarioBase(forca) },
    aConferir: [],
  } as unknown as Jogador;
}

function mundo(): Mundo {
  const estadio = (capacidade: number) => ({ nome: "Estádio", capacidade });
  const clubes = [
    {
      id: "nosso",
      nomeCurto: "Nosso",
      pais: "BRA",
      nivel: 75,
      reputacao: 4,
      estadio: estadio(40_000),
    },
    {
      id: "rico",
      nomeCurto: "Rico",
      pais: "ENG",
      nivel: 85,
      reputacao: 5,
      estadio: estadio(60_000),
    },
    {
      id: "pobre",
      nomeCurto: "Pobre",
      pais: "BRA",
      nivel: 55,
      reputacao: 2,
      estadio: estadio(8_000),
    },
  ] as unknown as Clube[];
  const elencos: Record<string, Jogador[]> = {
    nosso: Array.from({ length: 22 }, (_, i) => jogador(`n${i}`, "nosso", 66 + (i % 10))),
    rico: Array.from({ length: 24 }, (_, i) => jogador(`r${i}`, "rico", 76 + (i % 12))),
    pobre: Array.from({ length: 24 }, (_, i) => jogador(`p${i}`, "pobre", 46 + (i % 10))),
  };
  const todos = Object.values(elencos).flat();
  return {
    competicoes: [],
    competicao: (id: string) =>
      id === "liga"
        ? ({ id, nome: "Liga", tipo: "liga", escopo: { tipo: "pais" } } as never)
        : undefined,
    clube: (id: string) => clubes.find((c) => c.id === id),
    jogador: (id: string) => todos.find((j) => j.id === id),
    elenco: (id: string) => elencos[id] ?? [],
    pais: () => PAIS,
    clubesDoPais: () => clubes,
    datasFifa: [],
    clubes,
  } as unknown as Mundo;
}

const nova = (m: Mundo): Carreira =>
  novaCarreira(m, {
    id: "t",
    semente: "s",
    tecnico: "T",
    clube: "nosso",
    referencia: "2027-01-10",
    versaoBanco: "1",
  });

describe("reputação do técnico", () => {
  it("começa pelo tamanho do clube; resultados e títulos contam", () => {
    const m = mundo();
    let c = nova(m);
    expect(perfilDe(c, m).reputacao).toBe(50);
    c = resultadoNaCarreira(c, m, 2, 0);
    c = resultadoNaCarreira(c, m, 0, 1);
    expect(c.perfil?.passagens[0]).toMatchObject({ jogos: 2, vitorias: 1, derrotas: 1 });
    c = titulosNaCarreira(c, m, "2027-12-10", [{ competicao: "liga", campeao: "nosso" }]);
    expect(c.perfil?.reputacao).toBeCloseTo(58.1, 1);
    expect(c.perfil?.passagens[0]?.titulos).toEqual(["Liga"]);
  });
});

describe("demissão e convites", () => {
  it("confiança abaixo de 10: demitido, com convites de clubes menores; aceitar troca de clube", () => {
    const m = mundo();
    const c: Carreira = {
      ...nova(m),
      caixa: 5_000_000,
      diretoria: { confianca: 5 },
      promovidos: [],
      aVenda: ["n1"],
    };
    const r = diaDaDiretoria(c, m, "2027-03-02");
    expect(r.decisao).toBe(true);
    const p = r.carreira.perfil!;
    expect(p.demitido?.clube).toBe("nosso");
    expect(p.reputacao).toBe(44);
    expect(p.convites?.length).toBeGreaterThan(0);
    expect(p.convites!.every((x) => (m.clube(x.clube)?.nivel ?? 99) < 75)).toBe(true);
    const novo = aceitarConvite(r.carreira, m, p.convites![0]!.id);
    expect(novo.clube).toBe(p.convites![0]!.clube);
    expect(novo.perfil?.demitido).toBeUndefined();
    expect(novo.perfil?.passagens.map((x) => x.motivo)).toEqual(["demitido", undefined]);
    expect(novo.caixasCpu?.nosso).toBe(5_000_000);
    expect(novo.caixa).toBe(caixaDaCpu(c, m, novo.clube));
    expect(novo.aVenda).toBeUndefined();
    expect(novo.agenda).toEqual([]);
  });

  it("quem vai bem recebe convite de clube maior, até onde a reputação alcança", () => {
    const m = mundo();
    const base: Carreira = { ...nova(m), diretoria: { confianca: 85 } };
    const fraco = { ...base, perfil: { ...perfilDe(base, m), reputacao: 40 } };
    const forte = { ...base, perfil: { ...perfilDe(base, m), reputacao: 90 } };
    let convite;
    for (let i = 1; i <= 24 && !convite; i++) {
      const data = `${2027 + Math.floor((i - 1) / 12)}-${String(((i - 1) % 12) + 1).padStart(2, "0")}-01`;
      expect(
        convitesDeEmprego({ ...fraco, data }, m, data).carreira.perfil?.convites ?? [],
      ).toEqual([]);
      convite = convitesDeEmprego({ ...forte, data }, m, data).carreira.perfil?.convites?.[0];
    }
    expect(convite?.clube).toBe("rico");
  });
});

describe("período sem clube (17j)", () => {
  it("esperando, o tempo anda, a reputação cai e chegam convites; aceitar acaba a espera", () => {
    const m = mundo();
    const c: Carreira = { ...nova(m), caixa: 5_000_000, diretoria: { confianca: 5 } };
    const demitido = diaDaDiretoria(c, m, "2027-03-02").carreira;
    // Sem esperar, o tempo não anda.
    expect(avancarDia(demitido, m).parouPor).toBe("decisao");
    let r = esperarConvites(demitido, m);
    expect(r.perfil?.demitido?.esperando).toBe(true);
    expect(r.perfil!.convites!.every((x) => x.ate <= somarDias(r.data, 30))).toBe(true);
    // Esperando, dá para recusar.
    const primeiro = r.perfil!.convites![0]!.id;
    expect(recusarConvite(r, m, primeiro).perfil!.convites!.some((x) => x.id === primeiro)).toBe(
      false,
    );
    const reputacao = r.perfil!.reputacao;
    let convitesNovos = 0;
    for (let i = 0; i < 70; i++) {
      const a = avancarDia(r, m);
      if (a.novidades.some((n) => n.texto.startsWith("Convite:"))) convitesNovos++;
      r = a.carreira;
    }
    expect(r.data > demitido.data).toBe(true);
    expect(r.perfil!.reputacao).toBeLessThan(reputacao);
    expect(convitesNovos).toBeGreaterThan(0);
    const convite = r.perfil!.convites![0]!;
    const novo = aceitarConvite(r, m, convite.id);
    expect(novo.clube).toBe(convite.clube);
    expect(novo.perfil?.demitido).toBeUndefined();
  });

  it("sem clube, dá para aceitar uma seleção e ficar só nela (17l)", () => {
    const m = mundo();
    const c: Carreira = { ...nova(m), caixa: 5_000_000, diretoria: { confianca: 5 } };
    const demitido = diaDaDiretoria(c, m, "2027-03-02").carreira;
    const convite = {
      id: "selecao:BRA:x",
      clube: "BRA",
      data: demitido.data,
      ate: somarDias(demitido.data, 30),
      motivo: "reputacao" as const,
      tipo: "selecao" as const,
    };
    const comConvite = (x: Carreira): Carreira => ({
      ...x,
      perfil: { ...x.perfil!, convites: [...(x.perfil!.convites ?? []), convite] },
    });
    // Demitido escolhendo clube: não.
    expect(aceitarConvite(comConvite(demitido), m, convite.id).selecao).toBeUndefined();
    // Esperando convites: sim, e continua sem clube esperando.
    const so = aceitarConvite(comConvite(esperarConvites(demitido, m)), m, convite.id);
    expect(so.selecao?.pais).toBe("BRA");
    expect(so.perfil?.demitido?.esperando).toBe(true);
    expect(so.noticias[0]?.texto).toContain("convites de clubes continuam");
    expect(avancarDia(so, m).carreira.data > so.data).toBe(true);
  });
});

describe("boatos com o nome do técnico (17o)", () => {
  it("no dia 15 sai o boato; no dia 1 o verdadeiro vira convite e o falso é desmentido", () => {
    const m = mundo();
    const base: Carreira = { ...nova(m), diretoria: { confianca: 85 } };
    const forte = { ...base, perfil: { ...perfilDe(base, m), reputacao: 90 } };
    let comBoato: Carreira | undefined;
    for (let i = 1; i <= 36 && !comBoato; i++) {
      const data = `${2027 + Math.floor((i - 1) / 12)}-${String(((i - 1) % 12) + 1).padStart(2, "0")}-15`;
      const r = boatoDoTecnico({ ...forte, data }, m, data);
      if (r.carreira.perfil?.boato) {
        comBoato = r.carreira;
        expect(r.noticias[0]?.texto.startsWith("Boato:")).toBe(true);
      }
    }
    expect(comBoato?.perfil?.boato?.clube).toBe("rico");
    // Fora do dia 15, nada.
    expect(boatoDoTecnico({ ...forte, data: "2027-03-14" }, m, "2027-03-14").noticias).toEqual([]);
    const perfil = comBoato!.perfil!;
    const verdade = {
      ...comBoato!,
      perfil: { ...perfil, boato: { ...perfil.boato!, verdade: true } },
    };
    const v = convitesDeEmprego(verdade, m, "2030-01-01");
    expect(v.carreira.perfil?.convites?.[0]?.clube).toBe("rico");
    expect(v.carreira.perfil?.boato).toBeUndefined();
    const falso = {
      ...comBoato!,
      perfil: { ...perfil, boato: { ...perfil.boato!, verdade: false } },
    };
    const f = convitesDeEmprego(falso, m, "2030-01-01");
    expect(f.carreira.perfil?.convites ?? []).toEqual([]);
    expect(f.noticias[0]?.texto.startsWith("Boato desmentido")).toBe(true);
  });
});
