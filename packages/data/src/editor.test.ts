import { describe, expect, it } from "vitest";
import {
  importarNoPatch,
  juntarPatches,
  moverDeLiga,
  novoId,
  patchVazio,
  removerClube,
  removerJogador,
  salvarClube,
  comoPacote,
  resumoDoPatch,
  salvarJogador,
  salvarMomento,
  salvarPais,
  salvarSelecao,
  slugId,
  totalDeEdicoes,
  transferirJogador,
} from "./editor";
import { bancoExemplo } from "./exemplo.test-utils";
import { aplicarPatch } from "./patch";
import { Banco } from "./schemas/banco";
import { validarIntegridade } from "./validacao";

const base = Banco.parse(bancoExemplo());
const vazio = () => patchVazio(base, "2026-11-25");
const [clubeA, clubeB] = base.clubes as [(typeof base.clubes)[0], (typeof base.clubes)[0]];
const doClube = (b: typeof base, id: string) => b.jogadores.filter((j) => j.clube === id);

describe("editor: patch sobre o banco", () => {
  it("o patch vazio não muda o banco", () => {
    const p = vazio();
    expect(p.meta.estende).toBe(base.meta.id);
    expect(aplicarPatch(base, p)).toEqual(base);
    expect(totalDeEdicoes(p)).toBe(0);
  });

  it("editar um clube substitui só ele", () => {
    const p = salvarClube(vazio(), { ...clubeA, nome: "Novo Nome" });
    const b = aplicarPatch(base, p);
    expect(b.clubes.find((c) => c.id === clubeA.id)!.nome).toBe("Novo Nome");
    expect(b.clubes).toHaveLength(base.clubes.length);
    expect(totalDeEdicoes(p)).toBe(1);
  });

  it("deletar um clube do banco libera os jogadores e tira dos rivais", () => {
    const p = removerClube(vazio(), clubeA.id, true);
    const b = aplicarPatch(base, p);
    expect(b.clubes.some((c) => c.id === clubeA.id)).toBe(false);
    expect(doClube(b, clubeA.id)).toHaveLength(0);
    expect(b.clubes.every((c) => !c.rivais.includes(clubeA.id))).toBe(true);
    expect(validarIntegridade(b).filter((x) => x.nivel === "erro")).toEqual([]);
  });

  it("deletar um clube criado no patch tira ele do patch", () => {
    const novo = { ...clubeA, id: "bra-novo", nome: "Novo" };
    const p = removerClube(salvarClube(vazio(), novo), novo.id, false);
    expect(p.clubes).toHaveLength(0);
    expect(p.remover.clubes).toHaveLength(0);
  });

  it("refazer um clube deletado tira ele da lista de remoção", () => {
    const p = salvarClube(removerClube(vazio(), clubeA.id, true), clubeA);
    expect(p.remover.clubes).toEqual([]);
    expect(aplicarPatch(base, p).clubes.some((c) => c.id === clubeA.id)).toBe(true);
  });

  it("transferir leva o jogador e tira o número ocupado", () => {
    const j = doClube(base, clubeA.id)[0]!;
    const ocupados = new Set(doClube(base, clubeB.id).flatMap((x) => (x.numero ? [x.numero] : [])));
    const p = transferirJogador(vazio(), j, clubeB.id, ocupados);
    const b = aplicarPatch(base, p);
    const movido = b.jogadores.find((x) => x.id === j.id)!;
    expect(movido.clube).toBe(clubeB.id);
    expect(movido.numero).toBeUndefined();
    expect(movido.contrato).toEqual(j.contrato);
  });

  it("transferir sem destino deixa o jogador livre e sem contrato", () => {
    const j = doClube(base, clubeA.id)[0]!;
    const movido = aplicarPatch(base, transferirJogador(vazio(), j, undefined)).jogadores.find(
      (x) => x.id === j.id,
    )!;
    expect(movido.clube).toBeUndefined();
    expect(movido.contrato).toBeUndefined();
  });

  it("deletar e recriar um jogador", () => {
    const j = doClube(base, clubeA.id)[0]!;
    let p = removerJogador(vazio(), j.id, true);
    expect(aplicarPatch(base, p).jogadores.some((x) => x.id === j.id)).toBe(false);
    p = salvarJogador(p, j);
    expect(p.remover.jogadores).toEqual([]);
  });

  it("planilha e patch de terceiros entram por cima", () => {
    const p1 = importarNoPatch(vazio(), { clubes: [{ ...clubeB, nome: "Planilha" }] });
    const terceiro = removerClube(
      salvarClube(vazio(), { ...clubeB, nome: "Terceiro" }),
      clubeA.id,
      true,
    );
    const p = juntarPatches(p1, terceiro);
    const b = aplicarPatch(base, p);
    expect(b.clubes.find((c) => c.id === clubeB.id)!.nome).toBe("Terceiro");
    expect(b.clubes.some((c) => c.id === clubeA.id)).toBe(false);
  });
});

describe("editor: países, seleções e técnicos (17g)", () => {
  it("país, seleção e fotografia do momento entram no patch e contam como edições", () => {
    const pais = base.paises[0]!;
    let p = salvarPais(vazio(), { ...pais, nome: "Terra Nova" });
    p = salvarPais(p, { ...pais, codigo: "XYZ", nome: "País Novo", nivel: 0 });
    p = salvarSelecao(p, { pais: pais.codigo, reputacao: 5 });
    p = salvarMomento(p, {
      data: "2026-11-25",
      melhoresDoMundo: [],
      temporadas: [],
      tecnicos: [{ nome: "Fulano", reputacao: 4, selecao: pais.codigo }],
    });
    const b = aplicarPatch(base, p);
    expect(b.paises.find((x) => x.codigo === pais.codigo)!.nome).toBe("Terra Nova");
    expect(b.paises.some((x) => x.codigo === "XYZ")).toBe(true);
    expect(b.selecoes.find((s) => s.pais === pais.codigo)!.reputacao).toBe(5);
    expect(b.momento?.tecnicos[0]?.nome).toBe("Fulano");
    expect(totalDeEdicoes(p)).toBe(4);
    // Salvar o mesmo país de novo troca, não duplica.
    expect(salvarPais(p, { ...pais, nome: "Outra" }).paises).toHaveLength(2);
  });

  it("o patch de terceiros traz países, seleções e a fotografia também", () => {
    const pais = base.paises[0]!;
    const terceiro = salvarMomento(
      salvarSelecao(salvarPais(vazio(), { ...pais, nome: "De Fora" }), {
        pais: pais.codigo,
        reputacao: 1,
      }),
      { data: "2026-11-25", melhoresDoMundo: [], temporadas: [], tecnicos: [] },
    );
    const p = juntarPatches(salvarPais(vazio(), { ...pais, nome: "Meu" }), terceiro);
    expect(p.paises).toHaveLength(1);
    expect(p.paises[0]!.nome).toBe("De Fora");
    expect(p.selecoes[0]!.reputacao).toBe(1);
    expect(p.momento).toBeDefined();
  });
});

describe("editor: pacote completo (17g)", () => {
  it("resume o que o pacote muda e leva nome e autor", () => {
    let p = salvarClube(vazio(), {
      ...clubeA,
      nome: "Outro Nome",
      escudo: { forma: "redondo", padrao: "liso", imagem: "data:image/png;base64,AAAA" },
    });
    p = salvarClube(p, { ...clubeB });
    p = removerJogador(p, doClube(base, clubeB.id)[0]!.id, true);
    const r = resumoDoPatch(base, p);
    const clubes = r.tipos.find((x) => x.tipo === "clubes")!;
    // O B foi gravado igual: não conta como mudança.
    expect(clubes).toMatchObject({ novos: 0, alterados: 1, removidos: 0 });
    expect(clubes.exemplos).toEqual(["Outro Nome"]);
    expect(r.tipos.find((x) => x.tipo === "jogadores")?.removidos).toBe(1);
    expect(r.imagens).toBe(1);
    const pacote = comoPacote(p, { nome: "Brasil 2027", autor: "Zé da Silva", hoje: "2026-12-03" });
    expect(pacote.meta.id).toBe("ze-da-silva/brasil-2027");
    expect(pacote.meta.nome).toBe("Brasil 2027");
  });
});

describe("editor: liga do clube", () => {
  it("tira de uma liga e põe em outra", () => {
    const serieA = base.competicoes.find((c) => c.id === "bra-serie-a")!;
    const fora = moverDeLiga(vazio(), [serieA], clubeA.id, undefined);
    expect(
      aplicarPatch(base, fora).competicoes.find((c) => c.id === "bra-serie-a")!.participantes.fixos,
    ).not.toContain(clubeA.id);
    const volta = moverDeLiga(
      fora,
      aplicarPatch(base, fora).competicoes.filter((c) => c.id === "bra-serie-a"),
      clubeA.id,
      "bra-serie-a",
    );
    expect(
      aplicarPatch(base, volta).competicoes.find((c) => c.id === "bra-serie-a")!.participantes
        .fixos,
    ).toContain(clubeA.id);
  });
});

describe("editor: ids", () => {
  it("gera ids legíveis e livres", () => {
    expect(slugId("São Paulo FC")).toBe("sao-paulo-fc");
    const usados = new Set(["bra-novo-clube", "bra-novo-clube-2"]);
    expect(novoId("bra", "Novo Clube", (id) => usados.has(id))).toBe("bra-novo-clube-3");
    expect(novoId("BRA", "!!!", () => false)).toBe("bra-novo");
  });
});
