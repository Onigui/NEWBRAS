/**
 * O dia das finanças (etapas 14a e 14b): as transferências do dia no caixa da CPU, os salários
 * atrasados pagos assim que der e, todo dia 1, o mês do técnico (receitas e despesas fixas, depois
 * salários e parcelas do banco) e o mês da CPU (com a crise e o banco dos clubes da CPU).
 */
import { marcar } from "@newbras/textos";
import type { Carreira, Mundo, Noticia } from "../carreira/carreira";
import type { Transferencia } from "../mercado/comum";
import { recordesDoMercado } from "../carreira/recordes";
import { torcidaNoMercado } from "../carreira/torcidaNoMercado";
import { crisesDaCpu, pagarAtrasados, punicoesDaCpu, salariosEParcelas } from "./crise";
import { diaDoEstadio } from "./estadio";
import { convitesDoMes } from "./amistosos";
import {
  folhaSalarial,
  lancar,
  mesDaCpu,
  orcamentoMensal,
  transferenciasNoCaixa,
} from "./financas";

export function diaDasFinancas(
  c: Carreira,
  mundo: Mundo,
  data: string,
): { carreira: Carreira; noticias: Noticia[] } {
  let r = transferenciasNoCaixa(c, mundo, data);
  const noticias: Noticia[] = [];
  // A torcida reage às saídas de ídolos e às contratações de impacto (17j).
  const torcida = torcidaNoMercado(r, mundo, data);
  r = torcida.carreira;
  noticias.push(...torcida.noticias);
  const recordes = recordesDoMercado(r, mundo, data);
  r = recordes.carreira;
  noticias.push(...recordes.noticias);
  const estadio = diaDoEstadio(r, mundo, data);
  r = estadio.carreira;
  noticias.push(...estadio.noticias);
  const pagos = pagarAtrasados(r, mundo, data);
  r = pagos.carreira;
  noticias.push(...pagos.noticias);
  if (!data.endsWith("-01")) return { carreira: r, noticias };
  const convites = convitesDoMes(r, mundo, data);
  if (convites.convites.length || r.convitesAmistosos?.length)
    r = { ...r, convitesAmistosos: convites.convites };
  noticias.push(...convites.noticias);

  // O mês do técnico: o fixo primeiro, depois salários (prioridade) e parcelas.
  const valores = orcamentoMensal(r, mundo);
  const { salarios: _folha, ...fixos } = valores;
  r = lancar(r, mundo, data, fixos);
  const folha = folhaSalarial(r, mundo);
  const mes = salariosEParcelas(r, mundo, data, folha);
  r = mes.carreira;
  const receitas = (valores.tv ?? 0) + (valores.patrocinio ?? 0) + (valores.comercial ?? 0);
  const saldo = Object.values(fixos).reduce((s, v) => s + (v ?? 0), 0) - (mes.atrasou ? 0 : folha);
  noticias.push({
    data,
    tipo: "carreira",
    ...(mes.atrasou
      ? marcar(
          "Fechamento do mês: TV, patrocínio e comercial somaram {receitas}; os salários de {salarios} não foram pagos.",
          { receitas, salarios: folha },
        )
      : marcar(
          "Fechamento do mês: salários de {salarios} pagos; TV, patrocínio e comercial somaram {receitas}. Saldo fixo do mês: {saldo}.",
          { salarios: folha, receitas, saldo },
        )),
  });
  noticias.push(...mes.noticias);

  // O mês da CPU, com a crise, o banco e as rescisões.
  const cpu = mesDaCpuNoDia(r, mundo, data);
  r = cpu.carreira;
  noticias.push(...cpu.noticias);
  return { carreira: r, noticias };
}

/**
 * O mês da CPU (dia 1): caixa, crise, banco, punições e rescisões. Também roda quando o técnico
 * está sem clube (17j).
 */
export function mesDaCpuNoDia(
  c: Carreira,
  mundo: Mundo,
  data: string,
): { carreira: Carreira; noticias: Noticia[] } {
  let r = c;
  const noticias: Noticia[] = [];
  const crises = crisesDaCpu(r, mundo, data, mesDaCpu(r, mundo));
  r = { ...r, caixasCpu: crises.caixas, dividasCpu: crises.dividas };
  // A liga pune quem está afundando há 4 meses: 3 pontos por mês, até 12 na temporada (17j).
  const punicoes = punicoesDaCpu(r, mundo, data, crises.afundando);
  r = punicoes.carreira;
  noticias.push(...punicoes.noticias);
  if (crises.garotos.length) r = { ...r, garotosCpu: [...(r.garotosCpu ?? []), ...crises.garotos] };
  if (crises.rescisoes.length) {
    const novas: Transferencia[] = crises.rescisoes.map((x) => ({
      jogador: x.jogador,
      de: x.clube,
      data,
      valor: 0,
      tipo: "rescisao",
    }));
    r = { ...r, transferencias: [...(r.transferencias ?? []), ...novas] };
  }
  return { carreira: r, noticias };
}
