/**
 * Categoria de base (etapa 12c, 17j): estrutura em níveis, os garotos em sub-20 e sub-17 com a faixa
 * de potencial, joias em foco, promoção e dispensa, os olheiros (contratar, mandar a um país,
 * demitir) e os relatórios com a faixa de potencial.
 */
import { useMemo, useState } from "react";
import { NOME_POSICAO } from "@newbras/data";
import {
  especialidadesDoJogador,
  baseDe,
  categoriaDaBase,
  custoDaObraNaBase,
  custoMensalDaBase,
  ehJoia,
  faixaNaBase,
  FOCO_DA_BASE_MAXIMO,
  focoAutomatico,
  focoDaBase,
  melhorarBase,
  MESES_DE_OBRA_NA_BASE,
  mudarFocoDaBase,
  NIVEL_MAXIMO_DA_BASE,
  nivelDaBase,
  reduzirBase,
  vagasNaBase,
  type JogadorDaBase,
  contratarOlheiro,
  contratarProspecto,
  dataCurta,
  demitirOlheiro,
  descartarRelatorio,
  dispensarDaBase,
  enviarOlheiro,
  IDADE_DISPENSA,
  IDADE_MINIMA_PROMOCAO,
  idadeEm,
  jogadorDaBaseNaData,
  MESES_DE_MISSAO,
  OLHEIROS_MAXIMO,
  olheirosDisponiveis,
  podePromover,
  promover,
  type Carreira,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { dinheiro } from "../moeda";
import { estiloCampo } from "../editor/ui";
import { SeloDeEspecialidades } from "../components/SeloDeEspecialidades";
import type { MundoMontado } from "./useCarreira";

const botao =
  "rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-canarinho hover:text-canarinho disabled:opacity-40 disabled:hover:border-placar-borda disabled:hover:text-inherit";

const estrelas = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export function Base({
  c,
  montado,
  mudar,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (c: Carreira) => Carreira) => void;
}) {
  const { mundo } = montado;
  const base = baseDe(c, mundo);
  const disponiveis = olheirosDisponiveis(c, mundo).filter(
    (o) => !base.olheiros.some((x) => x.id === o.id),
  );
  const paises = useMemo(
    () =>
      [...new Set((mundo.clubes ?? []).map((x) => x.pais))]
        .map((p) => mundo.pais(p))
        .filter((p) => !!p)
        .sort((a, b) => a!.nome.localeCompare(b!.nome, "pt-BR")),
    [mundo],
  );
  const [destino, setDestino] = useState<Record<string, { pais: string; meses: number }>>({});
  const paisDoClube = mundo.clube(c.clube)?.pais ?? "BRA";
  const lotada = base.jogadores.length >= vagasNaBase(nivelDaBase(c, mundo));
  const cheio = mundo.elenco(c.clube).length >= 30;

  const nivel = nivelDaBase(c, mundo);
  const vagas = vagasNaBase(nivel);
  const foco = focoDaBase(c, mundo);
  const [aviso, setAviso] = useState("");
  const porCategoria = (cat: "sub-17" | "sub-20") =>
    base.jogadores
      .filter((b) => categoriaDaBase(idadeEm(b.j.nascimento, c.data)) === cat)
      .sort((a, b) => a.j.nascimento.localeCompare(b.j.nascimento));

  const tabela = (lista: JogadorDaBase[]) => (
    <table className="w-full max-w-5xl text-sm">
      <thead className="text-left text-xs text-suave">
        <tr>
          <th className="py-1 pr-2">{t("Pos.")}</th>
          <th className="py-1 pr-2">{t("Jogador")}</th>
          <th className="py-1 pr-2 text-right">{t("Idade")}</th>
          <th className="py-1 pr-2 text-right">{t("Força")}</th>
          <th className="py-1 pr-2 text-right">{t("Potencial")}</th>
          <th className="py-1 pr-2">{t("Especialidades")}</th>
          <th className="py-1 pr-2">{t("Origem")}</th>
          <th className="py-1 pr-2">{t("Foco")}</th>
          <th className="py-1 pr-2" />
        </tr>
      </thead>
      <tbody>
        {lista.map((b) => {
          const j = jogadorDaBaseNaData(b, c.data);
          const idade = idadeEm(j.nascimento, c.data);
          const faixa = faixaNaBase(c, mundo, b);
          const emFoco = foco.includes(j.id);
          return (
            <tr key={j.id} className="border-b border-white/5">
              <td className="py-1 pr-2 text-xs font-bold text-suave">{NOME_POSICAO[j.posicao]}</td>
              <td className="py-1 pr-2">
                {j.nome}
                {j.estrela && <span className="ml-1 text-canarinho">★</span>}
                {ehJoia(c, mundo, b) && (
                  <span
                    className="ml-2 rounded bg-canarinho/20 px-1 text-[10px] font-bold text-canarinho"
                    title={t("O técnico da base vê potencial de craque")}
                  >
                    {t("joia")}
                  </span>
                )}
              </td>
              <td className="py-1 pr-2 text-right">{idade}</td>
              <td className="py-1 pr-2 text-right font-bold">{j.forca}</td>
              <td className="py-1 pr-2 text-right">
                {faixa[0] === faixa[1] ? faixa[0] : `${faixa[0]}–${faixa[1]}`}
              </td>
              <td className="py-1 pr-2">
                <SeloDeEspecialidades especialidades={especialidadesDoJogador(j, c.data)} />
              </td>
              <td className="py-1 pr-2 text-xs text-suave">
                {b.origem === "olheiro"
                  ? t("olheiro ({pais})", { pais: mundo.pais(j.nacionalidade)?.nome ?? "" })
                  : b.origem === "peneira"
                    ? t("peneira")
                    : b.origem === "renascido"
                      ? t("lenda renascida")
                      : t("já estava")}
              </td>
              <td className="py-1 pr-2">
                <button
                  type="button"
                  className={`${botao} ${emFoco ? "border-canarinho text-canarinho" : ""}`}
                  disabled={!emFoco && foco.length >= FOCO_DA_BASE_MAXIMO}
                  title={t("Treino focado: evolui uns 1,5 ponto a mais por ano. Até {n} garotos.", {
                    n: FOCO_DA_BASE_MAXIMO,
                  })}
                  onClick={() => mudar((x) => mudarFocoDaBase(x, mundo, j.id))}
                >
                  {emFoco ? t("Em foco") : t("Focar")}
                </button>
              </td>
              <td className="flex gap-1 py-1">
                <button
                  type="button"
                  className={botao}
                  disabled={!podePromover(c, mundo, j.id)}
                  title={
                    idade < IDADE_MINIMA_PROMOCAO
                      ? t("Só a partir dos {n} anos", { n: IDADE_MINIMA_PROMOCAO })
                      : cheio
                        ? t(
                            "O elenco profissional está cheio (30): abre vaga quando alguém sai ou se aposenta",
                          )
                        : t("Sobe ao profissional com contrato de 3 anos")
                  }
                  onClick={() => mudar((x) => promover(x, mundo, j.id))}
                >
                  {t("Promover")}
                </button>
                <button
                  type="button"
                  className={botao}
                  onClick={() => mudar((x) => dispensarDaBase(x, mundo, j.id))}
                >
                  {t("Dispensar")}
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="max-w-5xl rounded border border-placar-borda p-3">
        <h2 className="mb-1 font-placar text-2xl font-bold">
          {t("Estrutura da base")}{" "}
          <span className="text-canarinho" title={t("Nível {n} de 5", { n: nivel })}>
            {estrelas(nivel)}
          </span>
        </h2>
        <p className="mb-2 text-xs text-suave">
          {t(
            "Campos, alojamento, comissão técnica e escola. Cada nível dá mais vagas, uma peneira maior e melhor, mais chance de joia, evolução mais rápida e um técnico da base que enxerga melhor o potencial. Níveis 1 e 2 atrasam a evolução; o 3 é neutro.",
          )}
        </p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>{t("{n} vagas", { n: vagas })}</span>
          <span>{t("Custo: {valor} por mês", { valor: dinheiro(custoMensalDaBase(nivel)) })}</span>
          {base.obra ? (
            <span className="text-canarinho">
              {t("Obra para o nível {n}: pronta em {data}", {
                n: base.obra.nivel,
                data: dataCurta(base.obra.fim),
              })}
            </span>
          ) : nivel < NIVEL_MAXIMO_DA_BASE ? (
            <button
              type="button"
              className={botao}
              onClick={() =>
                mudar((x) => {
                  const r = melhorarBase(x, mundo);
                  setAviso(
                    r.resultado === "caixa"
                      ? t("Não há dinheiro em caixa para a obra.")
                      : r.resultado === "ok"
                        ? t("Obra começada: fica pronta em {n} meses.", {
                            n: MESES_DE_OBRA_NA_BASE,
                          })
                        : "",
                  );
                  return r.carreira;
                })
              }
            >
              {t("Melhorar para o nível {n} ({valor}, {meses} meses)", {
                n: nivel + 1,
                valor: dinheiro(custoDaObraNaBase(nivel + 1)),
                meses: MESES_DE_OBRA_NA_BASE,
              })}
            </button>
          ) : null}
          {nivel > 1 && (
            <button
              type="button"
              className={botao}
              title={t("Desce na hora e corta o custo mensal; a obra em andamento é cancelada")}
              onClick={() => mudar((x) => reduzirBase(x, mundo))}
            >
              {t("Reduzir para o nível {n}", { n: nivel - 1 })}
            </button>
          )}
          {aviso && <span className="text-xs text-suave">{aviso}</span>}
        </div>
      </section>

      <section>
        <h2 className="mb-1 font-placar text-2xl font-bold">
          {t("Base ({n} de {max})", { n: base.jogadores.length, max: vagas })}
        </h2>
        <p className="mb-2 max-w-3xl text-xs text-suave">
          {t(
            "Os garotos evoluem pela curva de idade, mais rápido com estrutura boa e treino focado. Sobem ao profissional a partir dos {min} anos (com vaga nos 30) e são dispensados aos {max} se não subirem. A cada temporada chega a peneira.",
            { min: IDADE_MINIMA_PROMOCAO, max: IDADE_DISPENSA },
          )}
        </p>
        <p className="mb-2 max-w-3xl text-xs text-suave">
          {base.focoDoTecnico
            ? t("Você escolhe as joias em foco (até {n}).", { n: FOCO_DA_BASE_MAXIMO })
            : t(
                "O técnico da base escolhe as {n} joias em foco e manda um relatório todo mês. Clique em Focar para escolher você.",
                { n: FOCO_DA_BASE_MAXIMO },
              )}
          {base.focoDoTecnico && (
            <button
              type="button"
              className={`${botao} ml-2`}
              onClick={() => mudar((x) => focoAutomatico(x, mundo))}
            >
              {t("Deixar o técnico da base escolher")}
            </button>
          )}
        </p>
        {base.jogadores.length ? (
          <div className="flex flex-col gap-4">
            {(["sub-20", "sub-17"] as const).map((cat) => {
              const lista = porCategoria(cat);
              return (
                <div key={cat}>
                  <h3 className="mb-1 font-placar text-lg font-bold">
                    {cat === "sub-20"
                      ? t("Sub-20 ({n})", { n: lista.length })
                      : t("Sub-17 ({n})", { n: lista.length })}
                  </h3>
                  {lista.length ? (
                    tabela(lista)
                  ) : (
                    <p className="text-xs text-suave">{t("Ninguém nessa categoria.")}</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-suave">
            {t("A base está vazia. Mande olheiros atrás de talentos ou espere a peneira.")}
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-1 font-placar text-2xl font-bold">
          {t("Relatórios ({n})", { n: base.relatorios.length })}
        </h2>
        <p className="mb-2 max-w-3xl text-xs text-suave">
          {t(
            "O olheiro estima o potencial numa faixa: quanto melhor ele, mais estreita. O potencial de verdade está dentro dela. Relatório sem resposta some em 45 dias.",
          )}
        </p>
        {base.relatorios.length ? (
          <table className="w-full max-w-4xl text-sm">
            <thead className="text-left text-xs text-suave">
              <tr>
                <th className="py-1 pr-2">{t("Pos.")}</th>
                <th className="py-1 pr-2">{t("Jogador")}</th>
                <th className="py-1 pr-2">{t("País")}</th>
                <th className="py-1 pr-2 text-right">{t("Idade")}</th>
                <th className="py-1 pr-2 text-right">{t("Força")}</th>
                <th className="py-1 pr-2 text-right">{t("Potencial")}</th>
                <th className="py-1 pr-2">{t("Especialidades")}</th>
                <th className="py-1 pr-2" />
              </tr>
            </thead>
            <tbody>
              {base.relatorios.map((r) => (
                <tr key={r.id} className="border-b border-white/5">
                  <td className="py-1 pr-2 text-xs font-bold text-suave">
                    {NOME_POSICAO[r.jogador.posicao]}
                  </td>
                  <td className="py-1 pr-2">{r.jogador.nome}</td>
                  <td className="py-1 pr-2 text-suave">{mundo.pais(r.pais)?.nome ?? r.pais}</td>
                  <td className="py-1 pr-2 text-right">{idadeEm(r.jogador.nascimento, c.data)}</td>
                  <td className="py-1 pr-2 text-right">{r.jogador.forca}</td>
                  <td className="py-1 pr-2 text-right font-bold">
                    {r.faixa[0]}–{r.faixa[1]}
                  </td>
                  <td className="py-1 pr-2">
                    <SeloDeEspecialidades
                      especialidades={especialidadesDoJogador(r.jogador, c.data)}
                    />
                  </td>
                  <td className="flex gap-1 py-1">
                    <button
                      type="button"
                      className={botao}
                      disabled={lotada}
                      title={lotada ? t("A base está cheia") : undefined}
                      onClick={() => mudar((x) => contratarProspecto(x, mundo, r.id))}
                    >
                      {t("Trazer para a base")}
                    </button>
                    <button
                      type="button"
                      className={botao}
                      onClick={() => mudar((x) => descartarRelatorio(x, mundo, r.id))}
                    >
                      {t("Descartar")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-suave">{t("Nenhum relatório. Mande um olheiro viajar.")}</p>
        )}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 font-placar text-2xl font-bold">
            {t("Seus olheiros ({n} de {max})", {
              n: base.olheiros.length,
              max: OLHEIROS_MAXIMO,
            })}
          </h2>
          {base.olheiros.length ? (
            <ul className="flex flex-col gap-2 text-sm">
              {base.olheiros.map((o) => {
                const d = destino[o.id] ?? { pais: paisDoClube, meses: 3 };
                return (
                  <li key={o.id} className="rounded border border-white/10 p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        {o.nome}{" "}
                        <span className="text-canarinho" title={t("Nível {n}", { n: o.nivel })}>
                          {estrelas(o.nivel)}
                        </span>
                      </span>
                      <button
                        type="button"
                        className={botao}
                        onClick={() => mudar((x) => demitirOlheiro(x, mundo, o.id))}
                      >
                        {t("Demitir")}
                      </button>
                    </div>
                    {o.missao ? (
                      <p className="mt-1 text-xs text-suave">
                        {t("Em {pais} até {data}.", {
                          pais: mundo.pais(o.missao.pais)?.nome ?? o.missao.pais,
                          data: dataCurta(o.missao.ate),
                        })}
                      </p>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <select
                          className={estiloCampo}
                          value={d.pais}
                          onChange={(e) =>
                            setDestino({ ...destino, [o.id]: { ...d, pais: e.target.value } })
                          }
                        >
                          {paises.map((p) => (
                            <option key={p!.codigo} value={p!.codigo}>
                              {p!.nome}
                            </option>
                          ))}
                        </select>
                        <select
                          className={estiloCampo}
                          value={d.meses}
                          onChange={(e) =>
                            setDestino({
                              ...destino,
                              [o.id]: { ...d, meses: Number(e.target.value) },
                            })
                          }
                        >
                          {MESES_DE_MISSAO.map((m) => (
                            <option key={m} value={m}>
                              {m === 1 ? t("1 mês") : t("{n} meses", { n: m })}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className={botao}
                          onClick={() =>
                            mudar((x) => enviarOlheiro(x, mundo, o.id, d.pais, d.meses))
                          }
                        >
                          {t("Enviar")}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-suave">{t("Nenhum olheiro contratado.")}</p>
          )}
        </div>
        <div>
          <h2 className="mb-2 font-placar text-2xl font-bold">{t("Olheiros disponíveis")}</h2>
          <p className="mb-2 text-xs text-suave">
            {t(
              "Mudam todo mês. Olheiro de nível alto acha talentos melhores e estima o potencial com mais precisão; países fortes no futebol revelam mais.",
            )}
          </p>
          <ul className="flex flex-col gap-2 text-sm">
            {disponiveis.map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between gap-2 rounded border border-white/10 p-2"
              >
                <span>
                  {o.nome} <span className="text-canarinho">{estrelas(o.nivel)}</span>
                  <span className="ml-2 text-xs text-suave">
                    {t("{salario} por mês", { salario: dinheiro(o.salario) })}
                  </span>
                </span>
                <button
                  type="button"
                  className={botao}
                  disabled={base.olheiros.length >= OLHEIROS_MAXIMO}
                  onClick={() => mudar((x) => contratarOlheiro(x, mundo, o.id))}
                >
                  {t("Contratar")}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
