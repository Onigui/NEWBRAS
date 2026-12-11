/**
 * Finanças (etapa 14a): caixa, orçamento do mês (TV, patrocínio, comercial, salários, estrutura,
 * manutenção e olheiros), estádio (preço, público e renda por jogo), extrato mês a mês com a
 * bilheteria, as premiações e as transferências, e a folha salarial.
 */
import { Fragment, useState } from "react";
import {
  caixaDe,
  contratoDe,
  criseDe,
  ofertaDeCredito,
  parcelaDoEmprestimo,
  pegarEmprestimoBancario,
  PRAZOS_DO_EMPRESTIMO,
  proibidoDeContratar,
  quitarEmprestimo,
  folhaSalarial,
  orcamentoMensal,
  receitaAnual,
  type Carreira,
  type CategoriaFinanceira,
} from "@newbras/engine";
import { locale, t } from "@newbras/textos";
import { CampoDeDinheiro } from "../components/CampoDeDinheiro";
import { dinheiro } from "../moeda";
import { NOME_POSICAO } from "@newbras/data";
import { Botao, estiloCampo } from "../editor/ui";
import { PainelDoEstadio } from "./Estadio";

import { BLOCO, BOTAO_PEQUENO, Numero, Painel, SubAbas, TABELA } from "../components/Painel";
const botao = BOTAO_PEQUENO;
import type { MundoMontado } from "./useCarreira";

const NOME: Record<CategoriaFinanceira, string> = {
  tv: t("Cotas de TV"),
  patrocinio: t("Patrocínio"),
  comercial: t("Comercial"),
  bilheteria: t("Bilheteria"),
  premios: t("Premiações"),
  salarios: t("Salários"),
  estrutura: t("Estrutura e funcionários"),
  manutencao: t("Manutenção do estádio"),
  olheiros: t("Olheiros"),
  base: t("Categoria de base"),
  emprestimo: t("Parcelas do banco"),
  credito: t("Crédito bancário"),
  socios: t("Sócios"),
  naming: t("Nome do estádio"),
  eventos: t("Eventos"),
  obras: t("Obras"),
  amistosos: t("Cachês de amistosos"),
  comissao: t("Comissão técnica"),
};
const RECEITAS: CategoriaFinanceira[] = [
  "tv",
  "patrocinio",
  "comercial",
  "bilheteria",
  "premios",
  "socios",
  "naming",
  "eventos",
  "amistosos",
  "credito",
];
const DESPESAS: CategoriaFinanceira[] = [
  "salarios",
  "estrutura",
  "comissao",
  "manutencao",
  "olheiros",
  "base",
  "obras",
  "emprestimo",
];

function Valor({ v }: { v: number }) {
  return (
    <span className={v < 0 ? "text-[#ff8a7a]" : v > 0 ? "text-[#7ed37a]" : "text-suave"}>
      {v > 0 ? "+" : ""}
      {dinheiro(v)}
    </span>
  );
}

export function Financas({
  c,
  montado,
  mudar,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (c: Carreira) => Carreira) => void;
}) {
  const { mundo } = montado;
  const crise = criseDe(c);
  const proibido = proibidoDeContratar(c, mundo);
  const oferta = ofertaDeCredito(c, mundo);
  const [valor, setValor] = useState(0);
  const [prazo, setPrazo] = useState<number>(24);
  const [mesAberto, setMesAberto] = useState("");
  const [parte, setParte] = useState<"resumo" | "estadio" | "banco" | "extrato">("resumo");
  const caixa = caixaDe(c, mundo);
  const receita = receitaAnual(mundo, c.clube);
  const orcamento = orcamentoMensal(c, mundo);
  const saldoFixo = Object.values(orcamento).reduce((s, v) => s + (v ?? 0), 0);
  const folha = folhaSalarial(c, mundo);
  const meses = [...(c.financas ?? [])].reverse().slice(0, 12);
  const transferenciasDoMes = (mes: string) => {
    let compras = 0;
    let vendas = 0;
    for (const x of c.transferencias ?? []) {
      if (!x.valor || !x.data.startsWith(mes)) continue;
      if (x.para === c.clube) compras += x.valor;
      else if (x.de === c.clube) vendas += x.valor;
    }
    return { compras, vendas };
  };
  const salarios = mundo
    .elenco(c.clube)
    .map((j) => ({ j, salario: contratoDe(c, mundo, j.id)?.salario ?? 0 }))
    .sort((a, b) => b.salario - a.salario)
    .slice(0, 10);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Numero rotulo={t("Caixa")} valor={dinheiro(caixa)} tom={caixa < 0 ? "ruim" : undefined} />
        <Numero rotulo={t("Receita anual estimada")} valor={dinheiro(receita)} />
        <Numero rotulo={t("Folha salarial por mês")} valor={dinheiro(folha)} />
        <Numero
          rotulo={t("Saldo fixo do mês")}
          valor={`${saldoFixo > 0 ? "+" : ""}${dinheiro(saldoFixo)}`}
          tom={saldoFixo < 0 ? "ruim" : saldoFixo > 0 ? "bom" : undefined}
        />
      </div>

      {(crise.mesesAtrasados > 0 || proibido) && (
        <section className="rounded-2xl border border-[#ff8a7a]/50 bg-[#ff8a7a]/10 px-4 py-3 text-sm text-[#ffb3a8]">
          <h2 className="font-placar text-xl font-bold">{t("Crise")}</h2>
          {crise.mesesAtrasados > 0 && (
            <p>
              {t(
                "Salários atrasados há {meses} mês(es): {valor} devidos. A moral do elenco cai todo mês, ninguém renova e, a partir de 3 meses, os melhores podem rescindir e sair de graça.",
                { meses: crise.mesesAtrasados, valor: dinheiro(crise.salariosAtrasados) },
              )}
            </p>
          )}
          {proibido && (
            <p>{t("Proibido de contratar até pagar os atrasados e sair da dívida grave.")}</p>
          )}
          {crise.pontosPerdidos?.pontos ? (
            <p>
              {t("Pontos perdidos na liga por punição: {n}.", { n: crise.pontosPerdidos.pontos })}
            </p>
          ) : null}
          <p className="mt-1 text-xs">
            {t(
              "Os atrasados são pagos sozinhos assim que houver caixa. Vender jogadores ou pegar um empréstimo no banco são as saídas.",
            )}
          </p>
        </section>
      )}

      <SubAbas
        rotulo={t("Partes das finanças")}
        atual={parte}
        onMudar={setParte}
        abas={[
          { id: "resumo", nome: t("Resumo do mês") },
          { id: "estadio", nome: t("Estádio e ingressos") },
          { id: "banco", nome: t("Banco"), marca: (c.emprestimosBancarios ?? []).length },
          { id: "extrato", nome: t("Extrato") },
        ]}
      />

      {parte === "resumo" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Painel
            titulo={t("Todo mês")}
            descricao={t(
              "Entra e sai todo dia 1. A bilheteria entra a cada jogo em casa; título e vice dão premiação.",
            )}
          >
            <table className={TABELA.tabela}>
              <tbody>
                {[...RECEITAS, ...DESPESAS]
                  .filter((k) => orcamento[k] !== undefined)
                  .map((k) => (
                    <tr key={k} className={TABELA.linha}>
                      <td className={TABELA.celula}>{NOME[k]}</td>
                      <td className={TABELA.celulaNum}>
                        <Valor v={orcamento[k] ?? 0} />
                      </td>
                    </tr>
                  ))}
                <tr className="font-bold">
                  <td className={TABELA.celula}>{t("Saldo fixo do mês")}</td>
                  <td className={TABELA.celulaNum}>
                    <Valor v={saldoFixo} />
                  </td>
                </tr>
              </tbody>
            </table>
          </Painel>
          <Painel titulo={t("Maiores salários")}>
            <table className={TABELA.tabela}>
              <tbody>
                {salarios.map(({ j, salario }) => (
                  <tr key={j.id} className={TABELA.linha}>
                    <td className={`${TABELA.celula} w-12 text-xs font-bold text-suave`}>
                      {NOME_POSICAO[j.posicao]}
                    </td>
                    <td className={TABELA.celula}>{j.nome}</td>
                    <td className={TABELA.celulaNum}>{dinheiro(salario)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Painel>
        </div>
      )}

      {parte === "estadio" && <PainelDoEstadio c={c} montado={montado} mudar={mudar} />}

      {parte === "banco" && (
        <Painel titulo={t("Banco")}>
          {oferta.tipo === "ok" ? (
            <div className="flex flex-col gap-1 text-sm">
              <p>
                {t("Crédito disponível: até {limite}, com juros de {taxa}% ao mês.", {
                  limite: dinheiro(oferta.limite),
                  taxa: Math.round(oferta.taxa * 1000) / 10,
                })}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <CampoDeDinheiro
                  className={`${estiloCampo} w-40!`}
                  valor={valor}
                  min={0}
                  max={oferta.limite}
                  onMudar={setValor}
                />
                <select
                  className={`${estiloCampo} w-36!`}
                  value={prazo}
                  onChange={(e) => setPrazo(Number(e.target.value))}
                >
                  {PRAZOS_DO_EMPRESTIMO.map((p) => (
                    <option key={p} value={p}>
                      {t("{n} meses", { n: p })}
                    </option>
                  ))}
                </select>
                {valor > 0 && valor <= oferta.limite && (
                  <span className="text-xs text-suave">
                    {t("Parcela de {parcela} por mês (total de {total}).", {
                      parcela: dinheiro(parcelaDoEmprestimo(valor, oferta.taxa, prazo)),
                      total: dinheiro(parcelaDoEmprestimo(valor, oferta.taxa, prazo) * prazo),
                    })}
                  </span>
                )}
                <Botao
                  variante="primario"
                  disabled={valor <= 0 || valor > oferta.limite}
                  onClick={() => {
                    mudar((x) => pegarEmprestimoBancario(x, mundo, valor, prazo).carreira);
                    setValor(0);
                  }}
                >
                  {t("Pegar empréstimo")}
                </Botao>
              </div>
              <p className="text-xs text-suave">
                {t(
                  "A parcela sai todo dia 1, depois dos salários. Parcela sem caixa atrasa com multa de 2%; três atrasos e o crédito acaba.",
                )}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#ffc38a]">
              {oferta.motivo === "inadimplente"
                ? t("Crédito negado: o clube atrasou parcelas demais.")
                : oferta.motivo === "divida"
                  ? t("Crédito negado: a dívida já passa da receita de um ano.")
                  : t("Crédito esgotado: o clube já deve ao banco o máximo que ele empresta.")}
            </p>
          )}
          {(c.emprestimosBancarios ?? []).length > 0 && (
            <table className={`mt-3 ${TABELA.tabela}`}>
              <thead>
                <tr>
                  <th className={TABELA.cabeca}>{t("Início")}</th>
                  <th className={TABELA.cabecaNum}>{t("Valor")}</th>
                  <th className={TABELA.cabecaNum}>{t("Saldo")}</th>
                  <th className={TABELA.cabecaNum}>{t("Parcela")}</th>
                  <th className={TABELA.cabecaNum}>{t("Restam")}</th>
                  <th className={TABELA.cabeca} />
                </tr>
              </thead>
              <tbody>
                {(c.emprestimosBancarios ?? []).map((e) => (
                  <tr key={e.id} className={TABELA.linha}>
                    <td className={TABELA.celula}>{e.inicio.split("-").reverse().join("/")}</td>
                    <td className={TABELA.celulaNum}>{dinheiro(e.valor)}</td>
                    <td className={TABELA.celulaNum}>{dinheiro(e.saldo)}</td>
                    <td className={TABELA.celulaNum}>{dinheiro(e.parcela)}</td>
                    <td className={TABELA.celulaNum}>
                      {e.restantes}
                      {e.atrasos ? (
                        <span className="ml-1 text-xs text-[#ff8a7a]">
                          {t("({n} atrasos)", { n: e.atrasos })}
                        </span>
                      ) : null}
                    </td>
                    <td className={TABELA.celulaNum}>
                      <button
                        type="button"
                        className={botao}
                        disabled={caixa < e.saldo}
                        onClick={() => mudar((x) => quitarEmprestimo(x, mundo, e.id))}
                      >
                        {t("Quitar")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Painel>
      )}

      {parte === "extrato" && (
        <Painel
          titulo={t("Extrato")}
          descricao={t(
            "Os últimos 12 meses, do mais recente ao mais antigo. Clique num mês para ver o detalhe.",
          )}
        >
          {meses.length ? (
            <table className={TABELA.tabela}>
              <thead>
                <tr>
                  <th className={TABELA.cabeca}>{t("Mês")}</th>
                  <th className={TABELA.cabecaNum}>{t("Entradas")}</th>
                  <th className={TABELA.cabecaNum}>{t("Saídas")}</th>
                  <th className={TABELA.cabecaNum}>{t("Vendas")}</th>
                  <th className={TABELA.cabecaNum}>{t("Compras")}</th>
                  <th className={TABELA.cabecaNum}>{t("Saldo")}</th>
                </tr>
              </thead>
              <tbody>
                {meses.map((m) => {
                  const tr = transferenciasDoMes(m.mes);
                  const valores = Object.values(m.valores).map((v) => v ?? 0);
                  const entradas = valores.filter((v) => v > 0).reduce((x, v) => x + v, 0);
                  const saidas = valores.filter((v) => v < 0).reduce((x, v) => x + v, 0);
                  const saldo = entradas + saidas + tr.vendas - tr.compras;
                  const aberto = mesAberto === m.mes;
                  const itens = [...RECEITAS, ...DESPESAS].filter((k) => m.valores[k]);
                  return (
                    <Fragment key={m.mes}>
                      <tr
                        className={`${TABELA.linha} cursor-pointer ${aberto ? "bg-white/[0.04]" : ""}`}
                        onClick={() => setMesAberto(aberto ? "" : m.mes)}
                      >
                        <td className={`${TABELA.celula} whitespace-nowrap`}>
                          <span className="mr-1.5 inline-block w-3 text-suave">
                            {aberto ? "▾" : "▸"}
                          </span>
                          <b>
                            {m.mes.slice(5)}/{m.mes.slice(0, 4)}
                          </b>
                          {m.jogosEmCasa ? (
                            <span className="ml-2 text-xs text-suave">
                              {t("({n} em casa, {publico} pagantes)", {
                                n: m.jogosEmCasa,
                                publico: Math.round(m.publico ?? 0).toLocaleString(locale()),
                              })}
                            </span>
                          ) : null}
                        </td>
                        <td className={TABELA.celulaNum}>
                          {entradas ? <Valor v={entradas} /> : "—"}
                        </td>
                        <td className={TABELA.celulaNum}>{saidas ? <Valor v={saidas} /> : "—"}</td>
                        <td className={TABELA.celulaNum}>
                          {tr.vendas ? <Valor v={tr.vendas} /> : "—"}
                        </td>
                        <td className={TABELA.celulaNum}>
                          {tr.compras ? <Valor v={-tr.compras} /> : "—"}
                        </td>
                        <td className={`${TABELA.celulaNum} font-bold`}>
                          <Valor v={saldo} />
                        </td>
                      </tr>
                      {aberto && (
                        <tr>
                          <td colSpan={6} className="px-2 pb-3">
                            <div
                              className={`grid gap-x-6 gap-y-1 p-3 text-sm sm:grid-cols-2 lg:grid-cols-3 ${BLOCO}`}
                            >
                              {itens.map((k) => (
                                <div key={k} className="flex justify-between gap-3 py-0.5">
                                  <span className="text-suave">{NOME[k]}</span>
                                  <Valor v={m.valores[k] ?? 0} />
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-suave">
              {t("O extrato começa no primeiro jogo em casa ou no primeiro dia do mês.")}
            </p>
          )}
        </Painel>
      )}
    </div>
  );
}
