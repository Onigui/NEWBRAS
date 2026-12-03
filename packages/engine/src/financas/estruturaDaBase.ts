/**
 * Obra na estrutura da base (17j): sobe um nível, paga na hora (lançada em "Obras") e fica pronta
 * em 4 meses. Separada de `elenco/base.ts` para a base não depender das finanças.
 */
import type { Carreira, Mundo } from "../carreira/carreira";
import { somarDias } from "../carreira/datas";
import {
  baseDe,
  custoDaObraNaBase,
  MESES_DE_OBRA_NA_BASE,
  NIVEL_MAXIMO_DA_BASE,
  nivelDaBase,
} from "../elenco/base";
import { caixaDe } from "../mercado/comum";
import { lancar } from "./financas";

export function melhorarBase(
  c: Carreira,
  mundo: Mundo,
): { carreira: Carreira; resultado: "ok" | "em-obra" | "maximo" | "caixa" } {
  const base = baseDe(c, mundo);
  if (base.obra) return { carreira: c, resultado: "em-obra" };
  const nivel = nivelDaBase(c, mundo) + 1;
  if (nivel > NIVEL_MAXIMO_DA_BASE) return { carreira: c, resultado: "maximo" };
  const custo = custoDaObraNaBase(nivel);
  if (caixaDe(c, mundo) < custo) return { carreira: c, resultado: "caixa" };
  const pago = lancar(c, mundo, c.data, { obras: -custo });
  return {
    carreira: {
      ...pago,
      base: {
        ...base,
        estrutura: nivelDaBase(c, mundo),
        obra: { nivel, fim: somarDias(c.data, Math.round(MESES_DE_OBRA_NA_BASE * 30.4)) },
      },
    },
    resultado: "ok",
  };
}
