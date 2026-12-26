/**
 * Instruções individuais (17c): até 3 por jogador, por cima da função. A especialidade continua
 * puxando a decisão, mas a instrução manda ("chute de fora: menos" segura até quem tem Bomba).
 */
import type { Funcao } from "@newbras/data";
import { chave } from "@newbras/textos";
import type { Nivel } from "./tatica";

export interface InstrucoesIndividuais {
  /** Drible: menos (-1), normal, mais (1). */
  drible?: Nivel;
  /** Chute de fora: menos, normal, mais. */
  chuteDeFora?: Nivel;
  /** Passe: mais seguro (-1), normal, mais arriscado (1). */
  passe?: Nivel;
  /** Posição com a bola: fechar por dentro (-1), normal, ficar aberto (1). */
  posicao?: Nivel;
  /** Avanço: ficar mais atrás (-1), normal, pisar na área (1). */
  avanco?: Nivel;
  /** Pressão sem a bola: segurar a posição (-1), normal, pressionar mais (1). */
  pressao?: Nivel;
  /** Bote: cuidadoso, normal, duro. */
  bote?: Nivel;
  /** Jogadas de efeito (bicicleta, voleio, peixinho): evitar (-1), normal, à vontade (1). */
  efeito?: Nivel;
  /** Voltar para marcar: false = fica na frente esperando o contra-ataque. */
  voltar?: boolean;
}

export type ChaveIndividual = keyof InstrucoesIndividuais;
export const CHAVES_INDIVIDUAIS: readonly ChaveIndividual[] = [
  "drible",
  "chuteDeFora",
  "passe",
  "posicao",
  "avanco",
  "pressao",
  "bote",
  "efeito",
  "voltar",
];
export const MAXIMO_DE_INDIVIDUAIS = 3;

/** Quantas instruções fora do normal o jogador tem. */
export function quantasIndividuais(i: InstrucoesIndividuais | undefined): number {
  if (!i) return 0;
  return CHAVES_INDIVIDUAIS.filter((k) =>
    k === "voltar" ? i.voltar === false : i[k] !== undefined && i[k] !== 0,
  ).length;
}

/** Tira o que é normal (0 ou voltar) e o que passar do limite. */
export function limparIndividuais(i: InstrucoesIndividuais): InstrucoesIndividuais {
  const limpa: InstrucoesIndividuais = {};
  let n = 0;
  for (const k of CHAVES_INDIVIDUAIS) {
    if (n >= MAXIMO_DE_INDIVIDUAIS) break;
    if (k === "voltar") {
      if (i.voltar === false) {
        limpa.voltar = false;
        n++;
      }
      continue;
    }
    const v = i[k];
    if (v === -1 || v === 1) {
      limpa[k] = v;
      n++;
    }
  }
  return limpa;
}

/** Lê as instruções de um salvamento: um objeto por id de jogador, sempre limpo. */
export function normalizarIndividuais(bruto: unknown): Record<string, InstrucoesIndividuais> {
  if (!bruto || typeof bruto !== "object") return {};
  const saida: Record<string, InstrucoesIndividuais> = {};
  for (const [id, valor] of Object.entries(bruto as Record<string, unknown>)) {
    if (!valor || typeof valor !== "object") continue;
    const limpa = limparIndividuais(valor as InstrucoesIndividuais);
    if (quantasIndividuais(limpa)) saida[id] = limpa;
  }
  return saida;
}

const DEFESA: readonly string[] = [
  "zagueiro",
  "zagueiro-construtor",
  "libero",
  "zagueiro-que-sai",
  "volante",
  "volante-construtor",
];

/**
 * Instrução que briga com a função (a tela mostra em amarelo, com o motivo). Devolve as chaves
 * em conflito com o motivo de cada uma.
 */
export function conflitosComFuncao(
  i: InstrucoesIndividuais,
  funcao: Funcao | undefined,
): Partial<Record<ChaveIndividual, string>> {
  if (!funcao) return {};
  const conflitos: Partial<Record<ChaveIndividual, string>> = {};
  const defensivo = DEFESA.includes(funcao) || funcao.startsWith("goleiro");
  if (defensivo && i.posicao === 1)
    conflitos.posicao = chave("a função joga por dentro, protegendo a defesa");
  if (defensivo && i.avanco === 1) conflitos.avanco = chave("a função quase não passa do meio");
  if (defensivo && i.voltar === false) conflitos.voltar = chave("a função existe para defender");
  if (funcao === "ponta" && i.posicao === -1) conflitos.posicao = chave("o ponta vive aberto");
  if (funcao === "lateral-invertido" && i.posicao === 1)
    conflitos.posicao = chave("o lateral invertido fecha por dentro");
  if (funcao === "falso-9" && i.avanco === 1) conflitos.avanco = chave("o falso 9 sai da área");
  if (funcao === "ponta-que-volta" && i.voltar === false)
    conflitos.voltar = chave("o ponta que volta existe para ajudar na marcação");
  return conflitos;
}
