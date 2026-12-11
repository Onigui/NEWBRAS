/**
 * O custo de formação (17n, terceira parte): trazer um garoto de um relatório paga ao clube que o
 * formou. O preço sai do que o olheiro estimou, da idade, do país e da disputa com outros clubes.
 * Fica fora de `base.ts` porque lança no caixa (as finanças já dependem da base).
 */
import { marcar } from "@newbras/textos";
import type { Carreira, Mundo, Noticia } from "../carreira/carreira";
import { idadeEm } from "../evolucao";
import { lancar } from "../financas/financas";
import { caixaDe } from "../mercado/comum";
import { baseDe, contratarProspecto, nivelDaBase, vagasNaBase, type Relatorio } from "./base";

/** Teto do custo de formação, em euros. */
const CUSTO_MAXIMO = 3_000_000;
/** A estimativa a partir da qual a chegada vira notícia de joia. */
const ESTIMATIVA_DE_JOIA = 80;

/** O que o clube de origem pede para liberar o garoto (em euros). */
export function custoDeFormacao(mundo: Mundo, r: Relatorio, data: string): number {
  const estimado = (r.faixa[0] + r.faixa[1]) / 2;
  const nivel = mundo.pais(r.pais)?.nivel ?? 3;
  const doPais = nivel <= 1 ? 1.5 : nivel === 2 ? 1 : 0.6;
  const idade = idadeEm(r.jogador.nascimento, data);
  const daIdade = idade <= 15 ? 0.8 : idade === 16 ? 1 : 1.2;
  // Cada clube de olho encarece um quarto.
  const disputa = 1 + 0.25 * (r.interessados ?? 0);
  const v = 20_000 * 2 ** ((estimado - 65) / 5) * doPais * daIdade * disputa;
  return Math.min(CUSTO_MAXIMO, Math.max(5_000, Math.round(v / 5_000) * 5_000));
}

/** Por que não dá para trazer agora (ou indefinido, se dá). */
export function impedimentoDaAprovacao(
  c: Carreira,
  mundo: Mundo,
  relatorio: string,
): "sem-vaga" | "sem-caixa" | undefined {
  const base = baseDe(c, mundo);
  const r = base.relatorios.find((x) => x.id === relatorio);
  if (!r) return undefined;
  if (base.jogadores.length >= vagasNaBase(nivelDaBase(c, mundo))) return "sem-vaga";
  if (caixaDe(c, mundo) < custoDeFormacao(mundo, r, c.data)) return "sem-caixa";
  return undefined;
}

/** Traz para a base o garoto do relatório, pagando a formação; a joia vira notícia. */
export function aprovarProspecto(c: Carreira, mundo: Mundo, relatorio: string): Carreira {
  const r = baseDe(c, mundo).relatorios.find((x) => x.id === relatorio);
  if (!r || impedimentoDaAprovacao(c, mundo, relatorio)) return c;
  const depois = contratarProspecto(c, mundo, relatorio);
  if (depois === c) return c;
  const custo = custoDeFormacao(mundo, r, c.data);
  const params = {
    jogador: r.jogador.nome,
    idade: idadeEm(r.jogador.nascimento, c.data),
    pais: mundo.pais(r.pais)?.nome ?? r.pais,
    clube: mundo.clube(c.clube)?.nomeCurto ?? c.clube,
    custo,
  };
  const noticia: Noticia = {
    data: c.data,
    tipo: "elenco",
    ...((r.faixa[0] + r.faixa[1]) / 2 >= ESTIMATIVA_DE_JOIA
      ? marcar(
          "Joia na base: o {clube} acertou com {jogador}, {idade} anos, que vem de {pais}. Custo de formação: {custo}.",
          params,
        )
      : marcar(
          "{jogador}, {idade} anos, vem de {pais} para a base. Custo de formação: {custo}.",
          params,
        )),
  };
  return lancar({ ...depois, noticias: [noticia, ...depois.noticias] }, mundo, c.data, {
    base: -custo,
  });
}
