import { describe, expect, it } from "vitest";
import { montarBanco } from "../index";
import { OLHEIRO } from "./olheiro";

describe("olheiro", () => {
  const banco = montarBanco({ nomesReais: true });

  it("cada perfil acha exatamente um jogador do banco, da posição certa", () => {
    const porNome = new Map<string, typeof banco.jogadores>();
    for (const j of banco.jogadores) porNome.set(j.nome, [...(porNome.get(j.nome) ?? []), j]);
    const problemas: string[] = [];
    for (const [chave, perfil] of Object.entries(OLHEIRO)) {
      const [nome, clube] = chave.split("@") as [string, string | undefined];
      const achados = (porNome.get(nome) ?? []).filter((j) => !clube || j.clube?.endsWith(clube));
      if (achados.length !== 1) {
        problemas.push(`${chave}: ${achados.length} jogadores`);
        continue;
      }
      const goleiro = achados[0]!.posicao === "G";
      if (goleiro !== "reflexo" in perfil) problemas.push(`${chave}: posição não confere`);
    }
    expect(problemas).toEqual([]);
  });

  it("o perfil aparece nos atributos: qualidade acima, fraqueza abaixo", () => {
    const xhaka = banco.jogadores.find((j) => j.nome === "Granit Xhaka")!;
    expect(xhaka.atributos.velocidade!).toBeLessThan(65);
    expect(xhaka.atributos.passe!).toBeGreaterThan(xhaka.atributos.desarme!);
    const haaland = banco.jogadores.find((j) => j.nome === "Erling Haaland")!;
    expect(haaland.caracteristicas).toContain("finalizacao");
    expect(haaland.atributos.desarme!).toBeLessThan(55);
  });

  it("os jogadores reais trazem a altura do Wikidata", () => {
    const saliba = banco.jogadores.find((j) => j.nome === "William Saliba")!;
    expect(saliba.altura).toBe(192);
    const comAltura = banco.jogadores.filter((j) => j.altura !== undefined).length;
    expect(comAltura).toBeGreaterThan(5500);
  });
});
