/**
 * Moeda do jogo: tudo é guardado em euros (a régua dos valores de mercado de verdade) e só vira real,
 * dólar ou libra na hora de mostrar, com o câmbio fixo de julho de 2026 (a data do banco).
 *
 * Câmbio de 1 euro: real 5,85 (média de julho de 2026, PTAX do Banco Central); dólar 1,1383 e libra
 * 0,8597 (referência do BCE em 01/07/2026).
 */
import { locale, t } from "@newbras/textos";
import { preferencias } from "./opcoes/preferencias";

export type Moeda = "BRL" | "EUR" | "USD" | "GBP";
export const MOEDAS: readonly Moeda[] = ["BRL", "EUR", "USD", "GBP"];
export const CAMBIO: Readonly<Record<Moeda, number>> = {
  EUR: 1,
  BRL: 5.85,
  USD: 1.1383,
  GBP: 0.8597,
};

/** A moeda escolhida nas Opções; no automático, a do idioma (real em português). */
export function moedaAtual(): Moeda {
  const escolhida = preferencias().moeda;
  if (escolhida !== "auto") return escolhida;
  const l = locale();
  if (l.startsWith("pt")) return "BRL";
  if (l === "en-US") return "USD";
  if (l === "en-GB") return "GBP";
  return "EUR";
}

/** Euros na moeda da tela (sem formatar), para campos de digitar valor. */
export const paraMoeda = (euros: number, moeda = moedaAtual()) => euros * CAMBIO[moeda];
/** O valor digitado na moeda da tela, de volta para euros. */
export const deMoeda = (valor: number, moeda = moedaAtual()) => valor / CAMBIO[moeda];

/** Valor em euros mostrado na moeda escolhida, com símbolo: "R$ 24.570.000". */
export function dinheiro(euros: number, moeda = moedaAtual()): string {
  try {
    return new Intl.NumberFormat(locale(), {
      style: "currency",
      currency: moeda,
      maximumFractionDigits: 0,
    }).format(Math.round(paraMoeda(euros, moeda)));
  } catch {
    return `${moeda} ${Math.round(paraMoeda(euros, moeda)).toLocaleString(locale())}`;
  }
}

/** Partes dos textos do motor que são dinheiro (guardadas em euros). */
const DE_DINHEIRO =
  /^(valor|salario|salarios|receita|receitas|saldo|cache|renda|preco|lance|multa|taxa|pedido|custo|parcela|caixa|divida|premio|premios|bilheteria|patrocinio|opcao)$/i;

/** Os parâmetros de um texto do motor, com o dinheiro já na moeda da tela. */
export function comDinheiro(
  params: Readonly<Record<string, string | number>> | undefined,
): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(params ?? {}).map(([k, v]) => [
      k,
      typeof v !== "number"
        ? v
        : DE_DINHEIRO.test(k)
          ? dinheiro(v)
          : // Número com casa decimal (média de notas): no formato do idioma.
            Number.isInteger(v)
            ? v
            : v.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    ]),
  );
}

/** Texto guardado pelo motor (notícia, aviso), traduzido e com o dinheiro na moeda da tela. */
export function textoDoMotor(
  texto: string,
  params?: Readonly<Record<string, string | number>>,
): string {
  return t(texto, comDinheiro(params));
}
