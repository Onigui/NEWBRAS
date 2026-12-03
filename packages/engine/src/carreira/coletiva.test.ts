import { describe, expect, it } from "vitest";
import { gerarAtributos, type Clube, type Jogador, type Pais } from "@newbras/data";
import type { ResultadoPartida } from "../partida/tipos";
import { salarioBase } from "../gerador/jogador";
import { novaCarreira, estadoDe, type Carreira, type Compromisso, type Mundo } from "./carreira";
import { moralDe } from "../elenco/vida";
import { coletivaAntes, coletivaDepois, efeitoDaColetiva, EFEITO_DA_RESPOSTA } from "./coletiva";
import { conversasDepoisDoJogo, responderColetiva, type Conversa } from "./conversas";
import { VEICULOS } from "./imprensa";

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

const resultado = (time: "casa" | "fora", jogaram: [string, number][], placar: [number, number]) =>
  ({
    placar,
    eventos: [],
    jogadores: jogaram.map(([id, minutos]) => ({ id, time, minutos, nota: 6, gols: 0 })),
  }) as unknown as ResultadoPartida;

const jogo = (id: string, data: string, tipo: "oficial" | "amistoso" = "oficial"): Compromisso =>
  ({ id, data, tipo, adversario: "rico", mando: "casa" }) as Compromisso;

const comNota = (r: ResultadoPartida, id: string, nota: number): ResultadoPartida => ({
  ...r,
  jogadores: r.jogadores.map((j) => (j.id === id ? { ...j, nota } : j)),
});

const onze: [string, number][] = Array.from({ length: 11 }, (_, i) => [`n${i}`, 90]);

describe("coletiva de imprensa (17f)", () => {
  it("antes do jogo grande: três perguntas, a primeira é o tom e os desfalques aparecem", () => {
    const m = mundo();
    const x = { ...jogo("j0", "2027-02-10"), competicao: "liga" };
    const base = nova(m);
    // O n9 (o mais forte) está suspenso.
    const c: Carreira = {
      ...base,
      data: "2027-02-10",
      jogadores: { ...base.jogadores, n9: { ...estadoDe(base, "n9"), suspensoes: { liga: 1 } } },
    };
    const ps = coletivaAntes(c, m, x, "imprensa-antes:j0");
    expect(ps).toHaveLength(3);
    expect(ps[0]?.tema).toBe("jogo");
    expect(ps[0]?.opcoes).toEqual(["confiante", "cauteloso", "provocador"]);
    // O Rico é bem mais forte: a pergunta fala do favoritismo.
    expect(ps[0]?.texto).toMatch(/favorito|mais forte/);
    expect(ps.find((p) => p.tema === "desfalques")?.params?.jogador).toBe("n9");
    for (const p of ps) {
      expect(VEICULOS).toContain(p.veiculo);
      expect(p.reporter.length).toBeGreaterThan(3);
      expect(p.opcoes).toContain(p.neutra);
    }
    // Determinística: a mesma coletiva tem as mesmas perguntas e os mesmos repórteres.
    expect(coletivaAntes(c, m, x, "imprensa-antes:j0")).toEqual(ps);
  });

  it("depois da derrota: só culpa a arbitragem quando houve expulsão ou pênalti contra", () => {
    const m = mundo();
    const c = { ...nova(m), data: "2027-02-10" };
    const x = jogo("j0", "2027-02-10");
    const limpa = coletivaDepois(c, m, x, resultado("casa", onze, [0, 2]), "d");
    expect(limpa[0]?.tema).toBe("resultado");
    expect(limpa[0]?.opcoes).not.toContain("culpar-arbitragem");
    const comVermelho = {
      ...resultado("casa", onze, [0, 2]),
      eventos: [{ tipo: "cartao-vermelho", time: "casa", jogador: "n4", periodo: 2 }],
    } as unknown as ResultadoPartida;
    const ps = coletivaDepois(c, m, x, comVermelho, "d");
    expect(ps[0]?.opcoes).toContain("culpar-arbitragem");
    const destaque = ps.find((p) => p.tema === "destaque");
    expect(destaque?.jogador).toBe("n4");
    expect(destaque?.opcoes).toContain("ele-errou");
    // Pênalti da disputa não conta como lance para reclamar.
    const disputa = {
      ...resultado("casa", onze, [0, 2]),
      eventos: [{ tipo: "penalti", time: "fora", periodo: 5 }],
    } as unknown as ResultadoPartida;
    expect(coletivaDepois(c, m, x, disputa, "d")[0]?.opcoes).not.toContain("culpar-arbitragem");
  });

  it("depois da vitória: o melhor em campo vira pergunta e o elogio sobe a moral dele", () => {
    const m = mundo();
    const x = jogo("j0", "2027-02-10");
    const r = comNota(resultado("casa", onze, [3, 0]), "n7", 8.4);
    const c0 = { ...nova(m), data: "2027-02-10" };
    const ps = coletivaDepois(c0, m, x, r, "imprensa-vitoria:j0");
    expect(ps).toHaveLength(3);
    const k = ps.findIndex((p) => p.tema === "destaque");
    expect(ps[k]?.jogador).toBe("n7");
    const conv: Conversa = {
      id: "imprensa-vitoria:j0",
      tipo: "imprensa-vitoria",
      data: "2027-02-10",
      prazo: "2027-02-12",
      jogo: "j0",
      adversario: "rico",
      perguntas: ps,
    };
    const c: Carreira = { ...c0, conversas: [conv] };
    const respostas = ps.map((p, i) => (i === k ? "elogiar-jogador" : p.neutra));
    const depois = responderColetiva(c, m, conv.id, respostas);
    expect(depois.conversas).toEqual([]);
    expect(moralDe(estadoDe(depois, "n7"))).toBe(moralDe(estadoDe(c, "n7")) + 6);
    const e = efeitoDaColetiva(ps, respostas);
    expect(depois.moral).toBeCloseTo(Math.min(100, c.moral + e.moral), 5);
    expect(depois.noticias[0]?.texto).toMatch(/elogios/);
    // Resposta que não é opção da pergunta não vale nada.
    expect(
      efeitoDaColetiva(
        ps,
        ps.map(() => "culpar-arbitragem"),
      ),
    ).toMatchObject({
      moral: 0,
      torcida: 0,
      diretoria: 0,
    });
  });

  it("o tom da primeira resposta de antes do jogo ainda pesa no resultado", () => {
    const m = mundo();
    const x = jogo("j0", "2027-02-10");
    const c0 = { ...nova(m), data: "2027-02-10" };
    const ps = coletivaAntes(c0, m, x, "imprensa-antes:j0");
    const conv: Conversa = {
      id: "imprensa-antes:j0",
      tipo: "imprensa-antes",
      data: "2027-02-10",
      prazo: "2027-02-10",
      jogo: "j0",
      adversario: "rico",
      perguntas: ps,
    };
    const c: Carreira = { ...c0, conversas: [conv] };
    const depois = responderColetiva(c, m, conv.id, [
      "provocador",
      ...ps.slice(1).map((p) => p.neutra),
    ]);
    expect(depois.entrevista).toEqual({ jogo: "j0", tom: "provocador" });
    expect(depois.noticias[0]?.texto).toMatch(/provocou/);
  });

  it("a coletiva depois do jogo já vem com as perguntas", () => {
    const m = mundo();
    let achou = false;
    for (let i = 0; i < 12 && !achou; i++) {
      const c = { ...nova(m), semente: `s${i}`, data: "2027-02-10" };
      const depois = conversasDepoisDoJogo(
        c,
        c,
        m,
        jogo("j0", "2027-02-10"),
        resultado("casa", onze, [0, 3]),
      ).carreira;
      const conv = depois.conversas?.find((v) => v.tipo === "imprensa-derrota");
      if (!conv) continue;
      achou = true;
      expect(conv.perguntas).toHaveLength(3);
      expect(conv.perguntas?.[0]?.tema).toBe("resultado");
    }
    expect(achou).toBe(true);
  });

  it("toda resposta tem um efeito definido", () => {
    for (const e of Object.values(EFEITO_DA_RESPOSTA)) expect(e).toBeTypeOf("object");
  });
});
