import { describe, expect, it } from "vitest";
import { gerarAtributos, type Clube, type Jogador, type Pais } from "@newbras/data";
import { novaCarreira, type Carreira, type Mundo } from "../carreira/carreira";
import { Rng } from "../rng";
import {
  BASE_MAXIMA,
  baseDe,
  chamarDaBase,
  chamadosDe,
  contratarOlheiro,
  devolverABase,
  faltaNaPosicao,
  contratarProspecto,
  diaDaBase,
  enviarOlheiro,
  faixaDoOlheiro,
  focoDaBase,
  mudarFocoDaBase,
  nivelDaBase,
  reduzirBase,
  vagasNaBase,
  jogadorDaBaseNaData,
  olheirosDisponiveis,
  podePromover,
  promover,
  convidarParaTeste,
  DIAS_DE_TESTE,
  emTeste,
  mediaDoTeste,
  type Relatorio,
  VAGAS_LIVRES_NO_COMECO,
} from "./base";
import { aprovarProspecto, custoDeFormacao, impedimentoDaAprovacao } from "./formacao";
import {
  candidatosDaComissao,
  comissaoDe,
  fatorDoAuxiliar,
  fatorDoFisioterapeuta,
  fatorDoPreparador,
  folhaDaComissao,
  FUNCOES_DA_COMISSAO,
  rescisaoDaComissao,
} from "./comissao";
import { contratarParaAComissao } from "../financas/financas";
import { mundoNaData } from "./mundo";
import { melhorarBase } from "../financas/estruturaDaBase";
import { caixaDe } from "../mercado/comum";
import { somarDias } from "../carreira/datas";
import { contratoDe } from "./vida";
import { porAVenda } from "../mercado/mercado";

const BRASIL = {
  codigo: "BRA",
  nome: "Brasil",
  confederacao: "CONMEBOL",
  nivel: 1,
  grupoNomes: "pt-br",
  temporada: { inicio: "01-10", fim: "12-10" },
  janelas: [],
  cores: { primaria: "#ffdf00", secundaria: "#009c3b" },
} as unknown as Pais;

function jogador(id: string, nascimento: string, forca: number, base = false): Jogador {
  return {
    id,
    nome: id,
    nascimento,
    nacionalidade: "BRA",
    posicao: "M",
    lado: "C",
    forca,
    potencial: forca + 15,
    caracteristicas: ["passe"],
    atributos: gerarAtributos({ semente: id, posicao: "M", forca }),
    estrela: false,
    base,
    clube: "clube",
    aConferir: [],
  } as unknown as Jogador;
}

function mundo(): Mundo {
  const clube = { id: "clube", nomeCurto: "Clube", pais: "BRA", nivel: 70 } as unknown as Clube;
  const elenco = Array.from({ length: 20 }, (_, i) => jogador(`p${i}`, "1998-01-01", 70));
  const base = [
    jogador("garoto", "2010-03-01", 50, true),
    jogador("quase20", "2007-02-01", 55, true),
  ];
  return {
    competicoes: [],
    competicao: () => undefined,
    clube: (id) => (id === "clube" ? clube : undefined),
    jogador: (id) => [...elenco, ...base].find((j) => j.id === id),
    elenco: (id) => (id === "clube" ? elenco : []),
    base: (id) => (id === "clube" ? base : []),
    pais: (c) => (c === "BRA" ? BRASIL : undefined),
    clubesDoPais: () => [clube],
    datasFifa: [],
  };
}

const novaPreenchida = (m: Mundo): Carreira =>
  novaCarreira(m, {
    id: "c",
    semente: "s",
    tecnico: "T",
    clube: "clube",
    referencia: "2026-07-01",
    versaoBanco: "0",
  });
/** Carreira com a base só do banco (sem os garotos do começo), para os testes antigos. */
const nova = (m: Mundo): Carreira => {
  const c = novaPreenchida(m);
  const jogadores = (m.base?.(c.clube) ?? []).map((j) => ({
    j,
    potencialReal: j.potencial,
    entrada: c.inicio,
    origem: "banco" as const,
  }));
  return { ...c, base: { jogadores, olheiros: [], relatorios: [], preenchida: true } };
};

describe("categoria de base", () => {
  it("começa com a base do banco; o garoto cresce pela curva", () => {
    const m = mundo();
    const c = nova(m);
    const base = baseDe(c, m);
    expect(base.jogadores.map((b) => b.j.id)).toEqual(["garoto", "quase20"]);
    const g = base.jogadores[0]!;
    expect(jogadorDaBaseNaData(g, "2029-01-10").forca).toBeGreaterThan(g.j.forca);
  });

  it("faixa do olheiro: contém o potencial e estreita com o nível", () => {
    const rng = new Rng("faixa");
    for (let nivel = 1; nivel <= 5; nivel++)
      for (let i = 0; i < 50; i++) {
        const [a, b] = faixaDoOlheiro(rng, 80, nivel);
        expect(a).toBeLessThanOrEqual(80);
        expect(b).toBeGreaterThanOrEqual(80);
        expect(b - a).toBeLessThanOrEqual(2 * Math.max(1, 9 - 2 * nivel));
      }
  });

  it("olheiro contratado e enviado manda relatórios; o garoto vem para a base", () => {
    const m = mundo();
    let c = nova(m);
    const disponiveis = olheirosDisponiveis(c, m);
    expect(disponiveis).toHaveLength(3);
    expect(olheirosDisponiveis(c, m)).toEqual(disponiveis);
    c = contratarOlheiro(c, m, disponiveis[0]!.id);
    c = enviarOlheiro(c, m, disponiveis[0]!.id, "BRA", 3);
    expect(c.base?.olheiros[0]?.missao?.pais).toBe("BRA");
    let relatorios = 0;
    for (let d = 1; d <= 90; d++) {
      const data = new Date(Date.parse(`${c.data}T00:00:00Z`) + 86_400_000)
        .toISOString()
        .slice(0, 10);
      const r = diaDaBase({ ...c, data }, m, data, false);
      c = { ...c, data, ...(r.base ? { base: r.base } : {}) };
      relatorios = Math.max(relatorios, c.base?.relatorios.length ?? 0);
    }
    expect(relatorios).toBeGreaterThan(0);
    const r = c.base!.relatorios[0] ?? c.base!.relatorios.at(-1);
    if (r) {
      // O olheiro pode errar (17n), mas não muito longe do potencial de verdade.
      expect(Math.abs((r.faixa[0] + r.faixa[1]) / 2 - r.potencialReal)).toBeLessThanOrEqual(14);
      expect(r.observacoes).toBeGreaterThanOrEqual(1);
      const antes = baseDe(c, m).jogadores.length;
      c = contratarProspecto(c, m, r.id);
      expect(baseDe(c, m).jogadores.length).toBe(antes + 1);
    }
  });

  it("promoção a partir dos 16: entra no elenco com contrato; aos 20 sai; a peneira traz garotos", () => {
    const m = mundo();
    let c = nova(m);
    expect(podePromover(c, m, "garoto")).toBe(true);
    c = promover(c, m, "garoto");
    expect(baseDe(c, m).jogadores.map((b) => b.j.id)).toEqual(["quase20"]);
    expect(c.contratos?.garoto).toBeDefined();
    // Sobe com pouco entrosamento com o grupo de cima (pedido do dono).
    expect(c.jogadores.garoto?.entrosamento).toBe(55);
    const elenco = mundoNaData(m, c, c.data).elenco("clube");
    expect(elenco.some((j) => j.id === "garoto")).toBe(true);
    expect(elenco.find((j) => j.id === "garoto")?.base).toBe(false);
    // Aos 20, quem não subiu é dispensado.
    const dispensa = diaDaBase(c, m, "2027-02-02", false);
    expect(dispensa.base?.jogadores.some((b) => b.j.id === "quase20")).toBe(false);
    // Peneira na virada: 2 a 4 garotos de 15 e 16 anos.
    const peneira = diaDaBase(c, m, "2028-01-10", true);
    const novos = peneira.base!.jogadores.filter((b) => b.origem === "peneira");
    expect(novos.length).toBeGreaterThanOrEqual(2);
    expect(novos.length).toBeLessThanOrEqual(Math.min(4, BASE_MAXIMA));
  });
});

describe("estrutura da base (17j)", () => {
  it("a obra cobra na hora, fica pronta em 4 meses e abre mais vagas; reduzir desce na hora", () => {
    const m = mundo();
    let c = nova(m);
    expect(nivelDaBase(c, m)).toBe(2);
    c = { ...c, caixa: 50_000_000 };
    const r = melhorarBase(c, m);
    expect(r.resultado).toBe("ok");
    expect(caixaDe(r.carreira, m)).toBe(50_000_000 - 3_600_000);
    expect(melhorarBase(r.carreira, m).resultado).toBe("em-obra");
    const pronta = diaDaBase(r.carreira, m, somarDias(c.data, 125), false);
    expect(pronta.base?.estrutura).toBe(3);
    expect(pronta.base?.obra).toBeUndefined();
    expect(vagasNaBase(3)).toBe(18);
    expect(nivelDaBase(reduzirBase({ ...c, base: pronta.base! }, m), m)).toBe(2);
  });

  it("as joias em foco evoluem além da curva; o técnico pode trocar o foco", () => {
    const m = mundo();
    let c = nova(m);
    expect(focoDaBase(c, m).length).toBe(2);
    c = mudarFocoDaBase(c, m, "quase20");
    expect(focoDaBase(c, m)).toEqual(["garoto"]);
    // Técnico da base no nível neutro (17n): só a estrutura e o foco pesam aqui.
    c = { ...c, comissao: { tecnicoDaBase: { ...comissaoDe(c, m).tecnicoDaBase, nivel: 3 } } };
    // Um ano com o garoto em foco: ganha força além da curva.
    let atual = c;
    for (let d = 0; d < 365; d += 1) {
      const data = somarDias(c.data, d + 1);
      atual = { ...atual, base: diaDaBase(atual, m, data, false).base! };
    }
    const garoto = baseDe(atual, m).jogadores.find((b) => b.j.id === "garoto")!;
    expect(garoto.extra ?? 0).toBeGreaterThan(1);
    expect(jogadorDaBaseNaData(garoto, somarDias(c.data, 366)).forca).toBeGreaterThan(
      jogadorDaBaseNaData({ ...garoto, extra: 0 }, somarDias(c.data, 366)).forca,
    );
  });
});

describe("chamados da base (pedido do dono)", () => {
  it("sobe por um tempo sem contrato, aparece no elenco e volta à base", () => {
    const m = mundo();
    let c = chamarDaBase(nova(m), m, "garoto");
    expect(chamadosDe(c)).toEqual(["garoto"]);
    expect(c.jogadores?.garoto?.entrosamento).toBe(55);
    const hoje = mundoNaData(m, c, c.data);
    const noElenco = hoje.elenco("clube").find((j) => j.id === "garoto");
    expect(noElenco?.base).toBe(true);
    expect(hoje.elenco("clube")).toHaveLength(21);
    expect(contratoDe(c, hoje, "garoto")).toBeUndefined();
    // Não dá para vender sem promover.
    expect(porAVenda(c, "garoto", true).aVenda ?? []).not.toContain("garoto");
    // Com 20 meias prontos, a posição não precisa dele: sai o aviso.
    expect(faltaNaPosicao(c, hoje, "M", c.data)).toBe(0);
    const dia = diaDaBase(c, hoje, somarDias(c.data, 1), false);
    expect(dia.noticias.some((n) => n.texto.startsWith("Os titulares voltaram"))).toBe(true);
    expect(dia.base?.avisados).toEqual(["garoto"]);
    // Sem goleiros, falta gente no gol.
    expect(faltaNaPosicao(c, hoje, "G", c.data)).toBe(2);
    c = devolverABase(c, m, "garoto");
    expect(chamadosDe(c)).toEqual([]);
    expect(mundoNaData(m, c, c.data).elenco("clube")).toHaveLength(20);
    expect(baseDe(c, m).jogadores.some((b) => b.j.id === "garoto")).toBe(true);
  });

  it("o chamado pode ser promovido de vez, mesmo com o elenco cheio de chamados", () => {
    const m = mundo();
    let c = chamarDaBase(nova(m), m, "quase20");
    c = promover(c, mundoNaData(m, c, c.data), "quase20");
    expect(chamadosDe(c)).toEqual([]);
    expect(c.contratos?.quase20).toBeDefined();
    expect(
      mundoNaData(m, c, c.data)
        .elenco("clube")
        .filter((j) => j.id === "quase20"),
    ).toHaveLength(1);
  });

  it("17n: período de testes, outros clubes de olho e custo de formação", () => {
    const m = mundo();
    let c = nova(m);
    const o = olheirosDisponiveis(c, m)[0]!;
    c = contratarOlheiro(c, m, o.id);
    c = enviarOlheiro(c, m, o.id, "BRA", 3);
    const avancar = (dias: number) => {
      for (let d = 0; d < dias; d++) {
        const data = somarDias(c.data, 1);
        const r = diaDaBase({ ...c, data }, m, data, false);
        c = { ...c, data, ...(r.base ? { base: r.base } : {}) };
      }
    };
    while (!c.base?.relatorios.length) avancar(1);
    const r = c.base.relatorios[0]!;
    // O teste: uma nota por dia, sete dias; no fim, três jogos a mais no relatório.
    c = convidarParaTeste(c, m, r.id);
    expect(emTeste(c.base!.relatorios.find((x) => x.id === r.id)!)).toBe(true);
    expect(convidarParaTeste(c, m, r.id)).toBe(c);
    avancar(DIAS_DE_TESTE);
    const testado = c.base!.relatorios.find((x) => x.id === r.id)!;
    expect(testado.teste?.notas).toHaveLength(DIAS_DE_TESTE);
    expect(emTeste(testado)).toBe(false);
    expect(testado.observacoes).toBeGreaterThan(r.observacoes ?? 1);
    const media = mediaDoTeste(testado)!;
    expect(media).toBeGreaterThanOrEqual(1);
    expect(media).toBeLessThanOrEqual(10);
    // O custo de formação sobe com a estimativa e com a disputa.
    const caro: Relatorio = { ...testado, faixa: [84, 90] };
    expect(custoDeFormacao(m, caro, c.data)).toBeGreaterThan(custoDeFormacao(m, testado, c.data));
    expect(custoDeFormacao(m, { ...testado, interessados: 2 }, c.data)).toBeGreaterThan(
      custoDeFormacao(m, testado, c.data),
    );
    // Sem caixa, não traz; com caixa, traz, paga e dá notícia.
    const custo = custoDeFormacao(m, testado, c.data);
    expect(impedimentoDaAprovacao({ ...c, caixa: custo - 1 }, m, r.id)).toBe("sem-caixa");
    const caixa = caixaDe(c, m);
    const antes = baseDe(c, m).jogadores.length;
    const depois = aprovarProspecto(c, m, r.id);
    expect(baseDe(depois, m).jogadores.length).toBe(antes + 1);
    expect(caixaDe(depois, m)).toBe(caixa - custo);
    expect(depois.noticias[0]?.params?.custo).toBe(custo);
  });

  it("17n: com outros clubes de olho, o garoto às vezes acerta com outro", () => {
    const m = mundo();
    let c = nova(m);
    c = contratarOlheiro(c, m, olheirosDisponiveis(c, m)[0]!.id);
    c = enviarOlheiro(c, m, c.base!.olheiros[0]!.id, "BRA", 1);
    while (!c.base?.relatorios.length) {
      const data = somarDias(c.data, 1);
      const r = diaDaBase({ ...c, data }, m, data, false);
      c = { ...c, data, ...(r.base ? { base: r.base } : {}) };
    }
    const modelo = c.base.relatorios[0]!;
    const disputados = Array.from({ length: 40 }, (_, i) => ({
      ...modelo,
      id: `disputado-${i}`,
      ultima: c.data,
      interessados: 3,
    }));
    // Um deles em teste: ninguém leva enquanto ele treina com a base.
    disputados[0] = { ...disputados[0]!, teste: { inicio: c.data, notas: [] } };
    const base = { ...c.base, olheiros: [], relatorios: disputados };
    let d: Carreira = { ...c, base };
    for (let i = 0; i < 30; i++) {
      const data = somarDias(d.data, 1);
      const r = diaDaBase({ ...d, data }, m, data, false);
      d = { ...d, data, ...(r.base ? { base: r.base } : {}) };
    }
    const sobraram = d.base!.relatorios.length;
    expect(sobraram).toBeLessThan(40);
    expect(sobraram).toBeGreaterThan(0);
    expect(d.base!.relatorios.some((x) => x.id === "disputado-0")).toBe(true);
  });

  it("17n: a comissão técnica nasce do clube, troca pagando a rescisão e pesa na folha", () => {
    const m = mundo();
    const c = nova(m);
    const comissao = comissaoDe(c, m);
    expect(comissaoDe(c, m)).toEqual(comissao);
    for (const f of FUNCOES_DA_COMISSAO) {
      expect(comissao[f].nivel).toBeGreaterThanOrEqual(1);
      expect(comissao[f].nivel).toBeLessThanOrEqual(5);
      expect(comissao[f].salario).toBeGreaterThan(0);
    }
    expect(folhaDaComissao(c, m)).toBe(
      FUNCOES_DA_COMISSAO.reduce((s, f) => s + comissao[f].salario, 0),
    );
    // O nível 3 não muda nada; acima dele ajuda.
    expect(fatorDoPreparador(3)).toBe(1);
    expect(fatorDoPreparador(5)).toBeLessThan(1);
    expect(fatorDoFisioterapeuta(5)).toBeLessThan(fatorDoFisioterapeuta(1));
    expect(fatorDoAuxiliar(5)).toBeGreaterThan(fatorDoAuxiliar(1));
    const candidato = candidatosDaComissao(c, m, "preparador")[0]!;
    const rescisao = rescisaoDaComissao(c, m, "preparador");
    const caixa = caixaDe(c, m);
    const depois = contratarParaAComissao(c, m, "preparador", candidato.id);
    expect(comissaoDe(depois, m).preparador.nome).toBe(candidato.nome);
    expect(caixaDe(depois, m)).toBe(caixa - rescisao);
    // Sem caixa para a rescisão, não troca.
    expect(
      contratarParaAComissao({ ...c, caixa: rescisao - 1 }, m, "preparador", candidato.id).comissao,
    ).toBeUndefined();
  });

  it("a base já começa com garotos, deixando vagas para os olheiros (pedido do dono)", () => {
    const m = mundo();
    const c = novaPreenchida(m);
    const alvo = vagasNaBase(nivelDaBase(c, m)) - VAGAS_LIVRES_NO_COMECO;
    const base = baseDe(c, m);
    expect(base.jogadores.length).toBe(Math.max(alvo, (m.base?.(c.clube) ?? []).length));
    expect(base.preenchida).toBe(true);
    expect(baseDe(c, m).jogadores.map((b) => b.j.id)).toEqual(base.jogadores.map((b) => b.j.id));
    const posicoes = new Set(base.jogadores.map((b) => b.j.posicao));
    for (const p of ["G", "Z", "L", "M", "A"] as const) expect(posicoes.has(p)).toBe(true);
    // Carreira de antes (base guardada sem a marca): completa uma vez no dia seguinte.
    const antiga = { ...c, base: { jogadores: [], olheiros: [], relatorios: [] } };
    const data = somarDias(c.data, 1);
    const r = diaDaBase({ ...antiga, data }, m, data, false);
    expect(r.base?.jogadores.length).toBe(alvo);
    expect(r.base?.preenchida).toBe(true);
  });
});
