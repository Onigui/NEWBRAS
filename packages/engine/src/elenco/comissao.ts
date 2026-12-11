/**
 * A comissão técnica (17n, quarta parte): auxiliar, preparador físico, fisioterapeuta, analista e
 * técnico da base passam a existir como pessoas, com nível de 1 a 5 e salário. Os olheiros já eram
 * pessoas (base.ts). O nível 3 é o jogo de antes: acima dele a função ajuda, abaixo atrapalha.
 *
 * - Auxiliar: o treino rende mais (evolução dos jovens e entrosamento).
 * - Preparador físico: menos lesões no treino e no jogo.
 * - Fisioterapeuta: o lesionado volta antes.
 * - Analista: o relatório do adversário revela mais (de 1 a 5 itens).
 * - Técnico da base: os garotos evoluem um pouco mais e a faixa de potencial dele é mais justa.
 *
 * Quem começa a carreira herda a comissão do clube, do tamanho dele. Trocar alguém paga a rescisão
 * de quem sai (3 salários). Os salários saem todo mês do caixa, na linha "Comissão técnica".
 */
import { marcar } from "@newbras/textos";
import type { Carreira, Mundo, Noticia } from "../carreira/carreira";
import { gerarNome } from "../gerador/nomes";
import { Rng } from "../rng";

export type FuncaoDaComissao =
  "auxiliar" | "preparador" | "fisioterapeuta" | "analista" | "tecnicoDaBase";

export const FUNCOES_DA_COMISSAO: readonly FuncaoDaComissao[] = [
  "auxiliar",
  "preparador",
  "fisioterapeuta",
  "analista",
  "tecnicoDaBase",
];

export interface MembroDaComissao {
  id: string;
  nome: string;
  funcao: FuncaoDaComissao;
  /** De 1 a 5. */
  nivel: number;
  idade: number;
  /** Salário por mês, em euros. */
  salario: number;
}

export type Comissao = Record<FuncaoDaComissao, MembroDaComissao>;

/** O nível que não muda nada (o jogo de antes da comissão). */
export const NIVEL_NEUTRO = 3;
/** Rescisão de quem sai, em salários. */
export const SALARIOS_DE_RESCISAO = 3;
/** Candidatos por função a cada mês. */
const CANDIDATOS = 4;

/** Salário de nível 1, por função (o salário cresce com o quadrado do nível). */
const SALARIO_DA_FUNCAO: Record<FuncaoDaComissao, number> = {
  auxiliar: 3000,
  preparador: 2400,
  fisioterapeuta: 2000,
  analista: 2000,
  tecnicoDaBase: 2400,
};

export const salarioDaComissao = (funcao: FuncaoDaComissao, nivel: number) =>
  Math.round((SALARIO_DA_FUNCAO[funcao] * nivel * nivel) / 100) * 100;

const limitar = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

/** O nível típico da comissão de um clube (de 1 a 5), pelo tamanho dele. */
function nivelDoClube(mundo: Mundo, clube: string): number {
  const nivel = mundo.clube(clube)?.nivel ?? 60;
  return Math.max(1, Math.min(5, (nivel - 52) / 9));
}

function pessoa(
  rng: Rng,
  mundo: Mundo,
  clube: string,
  funcao: FuncaoDaComissao,
  id: string,
  nivel: number,
): MembroDaComissao {
  const grupo = mundo.pais(mundo.clube(clube)?.pais ?? "")?.grupoNomes ?? "pt-br";
  return {
    id,
    nome: gerarNome(rng, grupo).nome,
    funcao,
    nivel,
    idade: rng.int(32, 66),
    salario: salarioDaComissao(funcao, nivel),
  };
}

/** A comissão do técnico: a guardada ou, na primeira vez, a do clube (do tamanho dele). */
export function comissaoDe(c: Carreira, mundo: Mundo): Comissao {
  const guardada = c.comissao ?? {};
  const tipico = nivelDoClube(mundo, c.clube);
  const out = {} as Comissao;
  for (const f of FUNCOES_DA_COMISSAO) {
    const g = guardada[f];
    if (g) {
      out[f] = g;
      continue;
    }
    const rng = new Rng(`${c.semente}:comissao:${c.clube}:${f}`);
    out[f] = pessoa(
      rng,
      mundo,
      c.clube,
      f,
      `comissao-${c.clube}-${f}`,
      limitar(tipico + rng.int(-1, 1) * 0.6),
    );
  }
  return out;
}

export const nivelNaComissao = (c: Carreira, mundo: Mundo, f: FuncaoDaComissao): number =>
  comissaoDe(c, mundo)[f].nivel;

/** Folha da comissão por mês (euros). */
export const folhaDaComissao = (c: Carreira, mundo: Mundo): number =>
  FUNCOES_DA_COMISSAO.reduce((s, f) => s + comissaoDe(c, mundo)[f].salario, 0);

// ------------------------------------------------------------------------------- Os efeitos

/** Multiplicador do risco de lesão (preparador físico): de 1,16 (nível 1) a 0,84 (nível 5). */
export const fatorDoPreparador = (nivel: number) => 1 + 0.08 * (NIVEL_NEUTRO - nivel);
/** Multiplicador dos dias fora por lesão (fisioterapeuta): de 1,14 a 0,86. */
export const fatorDoFisioterapeuta = (nivel: number) => 1 + 0.07 * (NIVEL_NEUTRO - nivel);
/** Multiplicador do ganho do treino e do entrosamento (auxiliar): de 0,9 a 1,1. */
export const fatorDoAuxiliar = (nivel: number) => 1 + 0.05 * (nivel - NIVEL_NEUTRO);
/** Evolução a mais por dia na base (técnico da base), na mesma escala da estrutura. */
export const extraDoTecnicoDaBase = (nivel: number) => 0.0006 * (nivel - NIVEL_NEUTRO);

// --------------------------------------------------------------------------- O mercado

/** Os candidatos de uma função neste mês (mudam todo mês). */
export function candidatosDaComissao(
  c: Carreira,
  mundo: Mundo,
  f: FuncaoDaComissao,
): MembroDaComissao[] {
  const mes = c.data.slice(0, 7);
  const rng = new Rng(`${c.semente}:candidatos:${f}:${mes}`);
  // Clube grande atrai gente melhor, mas sempre aparece de tudo um pouco.
  const media = 1.2 + 0.5 * nivelDoClube(mundo, c.clube);
  const atual = comissaoDe(c, mundo)[f];
  return Array.from({ length: CANDIDATOS }, (_, i) =>
    pessoa(rng, mundo, c.clube, f, `candidato-${f}-${mes}-${i}`, limitar(rng.normal(media, 1.1))),
  ).filter((x) => x.id !== atual.id);
}

/** Rescisão de quem sai da função (euros). */
export const rescisaoDaComissao = (c: Carreira, mundo: Mundo, f: FuncaoDaComissao) =>
  comissaoDe(c, mundo)[f].salario * SALARIOS_DE_RESCISAO;

/** A notícia da troca, por função (cada uma é um texto inteiro, para a tradução). */
function noticiaDaTroca(f: FuncaoDaComissao, p: Record<string, string | number>) {
  switch (f) {
    case "auxiliar":
      return marcar(
        "Comissão técnica: {novo} é o novo auxiliar técnico (nível {nivel}), no lugar de {sai}. Rescisão: {custo}.",
        p,
      );
    case "preparador":
      return marcar(
        "Comissão técnica: {novo} é o novo preparador físico (nível {nivel}), no lugar de {sai}. Rescisão: {custo}.",
        p,
      );
    case "fisioterapeuta":
      return marcar(
        "Comissão técnica: {novo} é o novo fisioterapeuta (nível {nivel}), no lugar de {sai}. Rescisão: {custo}.",
        p,
      );
    case "analista":
      return marcar(
        "Comissão técnica: {novo} é o novo analista de desempenho (nível {nivel}), no lugar de {sai}. Rescisão: {custo}.",
        p,
      );
    case "tecnicoDaBase":
      return marcar(
        "Comissão técnica: {novo} é o novo técnico da base (nível {nivel}), no lugar de {sai}. Rescisão: {custo}.",
        p,
      );
  }
}

/**
 * Troca quem está na função pelo candidato: paga a rescisão de quem sai e o novo começa já. O
 * lançamento no caixa fica com quem chama (as finanças dependem deste módulo): devolve a rescisão.
 */
export function trocarNaComissao(
  c: Carreira,
  mundo: Mundo,
  f: FuncaoDaComissao,
  candidato: string,
): { carreira: Carreira; rescisao: number } {
  const novo = candidatosDaComissao(c, mundo, f).find((x) => x.id === candidato);
  if (!novo) return { carreira: c, rescisao: 0 };
  const atual = comissaoDe(c, mundo);
  const sai = atual[f];
  const rescisao = sai.salario * SALARIOS_DE_RESCISAO;
  const noticia: Noticia = {
    data: c.data,
    tipo: "elenco",
    ...noticiaDaTroca(f, { novo: novo.nome, nivel: novo.nivel, sai: sai.nome, custo: rescisao }),
  };
  return {
    carreira: {
      ...c,
      comissao: { ...atual, [f]: novo },
      noticias: [noticia, ...c.noticias],
    },
    rescisao,
  };
}
