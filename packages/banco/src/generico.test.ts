/** O jogo não mostra nenhum nome real, e o pacote pessoal com os nomes reais devolve o banco. */
import { describe, expect, it } from "vitest";
import { aplicarPatch, lerPatch } from "@newbras/data";
import { montarBanco } from "./montar";
import { jogadorGerado } from "./generico";
import { normal } from "./generico/clubes";

const real = montarBanco({ nomesReais: true });
const jogo = montarBanco();

describe("nomes genéricos", () => {
  it("muda só os nomes: ids, notas, elencos e regras ficam iguais", () => {
    const semNomes = (o: object) =>
      JSON.stringify(o, (k, v: unknown) =>
        ["nome", "nomeCurto", "nomeCompleto", "abreviacao"].includes(k) ? undefined : v,
      );
    expect(semNomes(jogo.clubes)).toBe(semNomes(real.clubes));
    expect(semNomes(jogo.jogadores)).toBe(semNomes(real.jogadores));
    expect(semNomes(jogo.competicoes)).toBe(semNomes(real.competicoes));
    expect(semNomes(jogo.momento!)).toBe(semNomes(real.momento!));
    // Países, estados e cidades continuam os de verdade.
    expect(jogo.paises).toEqual(real.paises);
    expect(jogo.estados).toEqual(real.estados);
  });

  it("nenhum clube, estádio ou competição leva o nome real de algum outro", () => {
    const clubes = new Set(real.clubes.flatMap((c) => [normal(c.nome), normal(c.nomeCurto)]));
    expect(jogo.clubes.filter((c) => clubes.has(normal(c.nomeCurto))).map((c) => c.nome)).toEqual(
      [],
    );
    const estadios = new Set(real.clubes.map((c) => c.estadio.nome));
    expect(jogo.clubes.filter((c) => estadios.has(c.estadio.nome)).map((c) => c.id)).toEqual([]);
    const marcas =
      /fifa|uefa|conmebol|concacaf|\bafc\b|\bcaf\b|\bofc\b|libertadores|champions|premier|laliga|bundesliga|eredivisie|brasileirão|copa do mundo|euroco|copa américa|sul-americana$|mls|dimayor/i;
    const nomes = jogo.competicoes.flatMap((c) => [
      c.nome,
      c.nomeCurto ?? "",
      ...c.fases.map((f) => f.nome),
    ]);
    expect([...nomes, ...jogo.datasFifa.map((d) => d.nome)].filter((n) => marcas.test(n))).toEqual(
      [],
    );
  });

  it("os nomes de clubes e competições não se repetem e cabem nas tabelas", () => {
    const curtos = jogo.clubes.map((c) => c.nomeCurto);
    expect(new Set(curtos).size).toBe(curtos.length);
    const comps = jogo.competicoes.map((c) => c.nome);
    expect(comps.filter((n, i) => comps.indexOf(n) !== i)).toEqual([]);
    const abrevs = jogo.clubes.map((c) => `${c.pais}:${c.abreviacao}`);
    expect(abrevs.filter((n, i) => abrevs.indexOf(n) !== i)).toEqual([]);
    // Nenhum ficou com número no lugar de um nome.
    expect(curtos.filter((n) => / \d+$/.test(n))).toEqual([]);
  });

  it("nenhum jogador ou técnico conhecido aparece com o nome de verdade", () => {
    const conhecidos = new Set(
      real.jogadores
        .filter((j) => !jogadorGerado(j.id) && (j.nome.includes(" ") || j.forca >= 78))
        .map((j) => normal(j.nome)),
    );
    const iguais = jogo.jogadores.filter(
      (j) => (!jogadorGerado(j.id) || j.nome.includes(" ")) && conhecidos.has(normal(j.nome)),
    );
    expect(iguais.map((j) => `${j.id}: ${j.nome}`)).toEqual([]);
    // Nem o jogador menos conhecido fica com o próprio nome.
    const nomeReal = new Map(real.jogadores.map((j) => [j.id, j.nome]));
    expect(
      jogo.jogadores.filter((j) => !jogadorGerado(j.id) && nomeReal.get(j.id) === j.nome),
    ).toEqual([]);
    const tecnicos = new Set(real.momento!.tecnicos.map((t) => t.nome));
    expect(jogo.momento!.tecnicos.filter((t) => tecnicos.has(t.nome))).toEqual([]);
  });

  it("companheiros de time não ficam com o mesmo nome", () => {
    const vistos = new Set<string>();
    const repetidos = jogo.jogadores.filter((j) => {
      if (jogadorGerado(j.id)) return false;
      const k = `${j.clube}:${j.nome}`;
      if (vistos.has(k)) return true;
      vistos.add(k);
      return false;
    });
    expect(repetidos.map((j) => j.id)).toEqual([]);
  });

  it("o pacote pessoal devolve todos os nomes reais", () => {
    // O mesmo conteúdo que scripts/exportar-nomes-reais.ts grava.
    const lido = lerPatch({
      formato: real.formato,
      meta: { ...real.meta, id: "pessoal/nomes-reais", estende: real.meta.id },
      paises: real.paises,
      estados: real.estados,
      datasFifa: real.datasFifa,
      clubes: real.clubes,
      jogadores: real.jogadores.filter((j) => !jogadorGerado(j.id)),
      competicoes: real.competicoes,
      selecoes: real.selecoes,
      momento: real.momento,
    });
    if (!lido.ok) throw new Error("pacote inválido");
    const volta = aplicarPatch(jogo, lido.valor);
    const porId = <T extends { id: string }>(l: readonly T[]) => new Map(l.map((x) => [x.id, x]));
    expect(porId(volta.clubes)).toEqual(porId(real.clubes));
    expect(porId(volta.competicoes)).toEqual(porId(real.competicoes));
    expect(volta.momento).toEqual(real.momento);
    const nomes = porId(volta.jogadores);
    expect(
      real.jogadores.filter((j) => !jogadorGerado(j.id) && nomes.get(j.id)!.nome !== j.nome),
    ).toEqual([]);
  });
});
