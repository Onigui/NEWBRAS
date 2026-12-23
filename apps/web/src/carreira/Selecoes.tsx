/**
 * Seleções (etapa 11e): os convocados do clube, e de cada seleção os próximos jogos, os resultados
 * (oficiais e amistosos nas datas FIFA) e a convocação de 26.
 */
import { useMemo, useState } from "react";
import { NOME_POSICAO } from "@newbras/data";
import {
  convocadosDoClube,
  dataCurta,
  estadoDe,
  foraPelaSelecao,
  idadeEm,
  jogosDaSelecao,
  nomeCurtoDaCompeticao,
  selecoesDoMundo,
  type Carreira,
  type JogoDeSelecao,
} from "@newbras/engine";
import { Campo, estiloCampo } from "../editor/ui";
import { Painel, SubAbas, TABELA } from "../components/Painel";
import { MinhaSelecao } from "./MinhaSelecao";
import type { MundoMontado } from "./useCarreira";
import { t } from "@newbras/textos";

const PROXIMOS = 6;
const RESULTADOS = 12;

type ParteDasSelecoes = "minha" | "convocados" | "mundo";

export function Selecoes({
  c,
  montado,
  mudar,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (c: Carreira) => Carreira) => void;
}) {
  const { mundo } = montado;
  const clube = mundo.clube(c.clube);
  const convocados = useMemo(() => convocadosDoClube(mundo, c.clube), [mundo, c.clube]);
  const fora = foraPelaSelecao(c, mundo, c.data);
  const nome = (pais: string) => mundo.pais(pais)?.nome ?? pais;
  const selecoes = useMemo(() => {
    const nomeDe = (pais: string) => mundo.pais(pais)?.nome ?? pais;
    return selecoesDoMundo(mundo)
      .filter((p) => mundo.pais(p))
      .sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), "pt-BR"));
  }, [mundo]);
  const [selecao, setSelecao] = useState(
    clube && mundo.pais(clube.pais) ? clube.pais : (selecoes[0] ?? "BRA"),
  );
  const [parte, setParte] = useState<ParteDasSelecoes>(c.selecao ? "minha" : "convocados");
  const jogos = useMemo(() => jogosDaSelecao(c, mundo, selecao), [c, mundo, selecao]);
  const proximos = jogos.filter((j) => !j.placar && j.data >= c.data).slice(0, PROXIMOS);
  const resultados = jogos
    .filter((j) => j.placar)
    .slice(-RESULTADOS)
    .reverse();
  const convocacao = mundo.elenco(selecao);
  const abas = [
    ...(c.selecao ? [{ id: "minha" as const, nome: t("Minha seleção") }] : []),
    { id: "convocados" as const, nome: t("Convocados do clube"), marca: convocados.size },
    { id: "mundo" as const, nome: t("Seleções do mundo") },
  ];
  const atual = parte === "minha" && !c.selecao ? "convocados" : parte;

  return (
    <div className="flex flex-col gap-4">
      <SubAbas rotulo={t("Seleções")} atual={atual} onMudar={setParte} abas={abas} />

      {atual === "minha" && <MinhaSelecao c={c} montado={montado} mudar={mudar} />}

      {atual === "convocados" && (
        <Painel
          titulo={t("Convocados do {clube}", { clube: clube?.nomeCurto ?? c.clube })}
          descricao={t(
            "Nas datas de seleções os convocados se apresentam à seleção; fora delas, saem 3 dias antes de cada jogo e ficam durante os torneios. Quem joga pela seleção volta cansado.",
          )}
        >
          {convocados.size ? (
            <table className={`${TABELA.tabela} max-w-4xl`}>
              <thead>
                <tr>
                  <th className={TABELA.cabeca}>{t("Jogador")}</th>
                  <th className={TABELA.cabeca}>{t("Seleção")}</th>
                  <th className={TABELA.cabeca}>{t("Agora")}</th>
                  <th className={TABELA.cabecaNum}>{t("Jogos")}</th>
                  <th className={TABELA.cabecaNum}>{t("Gols")}</th>
                </tr>
              </thead>
              <tbody>
                {[...convocados].map(([id, pais]) => {
                  const e = estadoDe(c, id);
                  const comSelecao = fora.has(id);
                  return (
                    <tr key={id} className={TABELA.linha}>
                      <td className={`${TABELA.celula} font-bold`}>
                        {mundo.jogador(id)?.nome ?? id}
                      </td>
                      <td className={TABELA.celula}>
                        <button
                          type="button"
                          className="underline decoration-white/30 hover:text-canarinho"
                          onClick={() => {
                            setSelecao(pais);
                            setParte("mundo");
                          }}
                        >
                          {nome(pais)}
                        </button>
                      </td>
                      <td className={TABELA.celula}>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${comSelecao ? "bg-[#9b8cff]/25 text-[#cfc6ff]" : "bg-white/5 text-suave"}`}
                        >
                          {comSelecao ? t("com a seleção") : t("no clube")}
                        </span>
                      </td>
                      <td className={TABELA.celulaNum}>{e.selecao?.jogos ?? 0}</td>
                      <td className={TABELA.celulaNum}>{e.selecao?.gols ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-suave">
              {t("Nenhum jogador do clube está numa convocação.")}
            </p>
          )}
        </Painel>
      )}

      {atual === "mundo" && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-placar text-4xl leading-none font-bold">{nome(selecao)}</h2>
            <Campo rotulo={t("Seleção")} className="w-64">
              <select
                className={estiloCampo}
                value={selecao}
                onChange={(e) => setSelecao(e.target.value)}
              >
                {selecoes.map((p) => (
                  <option key={p} value={p}>
                    {nome(p)}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <ListaDeJogos
                titulo={t("Próximos jogos")}
                vazio={t(
                  "Nenhum jogo marcado. Os amistosos saem na véspera de cada data de seleções.",
                )}
                jogos={proximos}
                selecao={selecao}
                montado={montado}
              />
              <ListaDeJogos
                titulo={t("Resultados")}
                vazio={t("Ainda sem jogos nesta carreira.")}
                jogos={resultados}
                selecao={selecao}
                montado={montado}
              />
            </div>
            <Painel
              titulo={t("Convocação ({n})", { n: convocacao.length })}
              descricao={t(
                "Os 26 melhores do país, em qualquer clube do mundo: 3 goleiros, 5 zagueiros, 4 laterais, 8 meias e 6 atacantes.",
              )}
            >
              <table className={TABELA.tabela}>
                <thead>
                  <tr>
                    <th className={TABELA.cabeca}>{t("Pos.")}</th>
                    <th className={TABELA.cabeca}>{t("Jogador")}</th>
                    <th className={TABELA.cabecaNum}>{t("Idade")}</th>
                    <th className={TABELA.cabecaNum}>{t("Força")}</th>
                    <th className={TABELA.cabeca}>{t("Clube")}</th>
                  </tr>
                </thead>
                <tbody>
                  {convocacao.map((j) => {
                    const nosso = j.clube === c.clube;
                    return (
                      <tr key={j.id} className={`${TABELA.linha} ${nosso ? TABELA.destaque : ""}`}>
                        <td className={`${TABELA.celula} text-xs font-bold text-suave`}>
                          {NOME_POSICAO[j.posicao]}
                        </td>
                        <td className={TABELA.celula}>{j.nome}</td>
                        <td className={TABELA.celulaNum}>{idadeEm(j.nascimento, c.data)}</td>
                        <td className={`${TABELA.celulaNum} font-placar text-base font-bold`}>
                          {j.forca}
                        </td>
                        <td className={`${TABELA.celula} text-suave`}>
                          {j.clube ? (mundo.clube(j.clube)?.nomeCurto ?? j.clube) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Painel>
          </div>
        </>
      )}
    </div>
  );
}

function ListaDeJogos({
  titulo,
  vazio,
  jogos,
  selecao,
  montado,
}: {
  titulo: string;
  vazio: string;
  jogos: readonly JogoDeSelecao[];
  selecao: string;
  montado: MundoMontado;
}) {
  const { mundo } = montado;
  const nome = (pais: string) => mundo.pais(pais)?.nome ?? pais;
  return (
    <Painel titulo={titulo}>
      {jogos.length ? (
        <ul className="flex flex-col text-sm">
          {jogos.map((j, i) => {
            const comp = j.competicao ? mundo.competicao(j.competicao) : undefined;
            const nossoLado = j.casa === selecao ? 0 : 1;
            const [nos, eles] = j.placar
              ? [j.placar[nossoLado] ?? 0, j.placar[1 - nossoLado] ?? 0]
              : [0, 0];
            const [pn, pe] = j.penaltis
              ? [j.penaltis[nossoLado] ?? 0, j.penaltis[1 - nossoLado] ?? 0]
              : [0, 0];
            const resultado = j.placar
              ? nos > eles || (j.penaltis && pn > pe)
                ? "V"
                : nos === eles && !j.penaltis
                  ? "E"
                  : "D"
              : null;
            return (
              <li
                key={`${j.data}-${j.casa}-${j.fora}-${i}`}
                className="flex items-center gap-2 border-t border-white/5 py-1.5 first:border-t-0"
              >
                <span className="w-20 shrink-0 text-xs text-suave tabular-nums">
                  {dataCurta(j.data)}
                </span>
                <span className="w-36 shrink-0 truncate text-xs text-suave">
                  {comp ? nomeCurtoDaCompeticao(comp) : t("Amistoso")}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  <span className={j.casa === selecao ? "font-bold" : ""}>{nome(j.casa)}</span>{" "}
                  {j.placar ? (
                    <span className="font-placar font-bold">
                      {j.placar[0]} x {j.placar[1]}
                      {j.penaltis ? ` (${j.penaltis[0]} x ${j.penaltis[1]} ${t("pên.")})` : ""}
                    </span>
                  ) : (
                    "x"
                  )}{" "}
                  <span className={j.fora === selecao ? "font-bold" : ""}>{nome(j.fora)}</span>
                  {j.neutro && <span className="ml-1 text-xs text-suave">{t("(neutro)")}</span>}
                </span>
                {resultado && (
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${resultado === "V" ? "bg-[#1f4a2a] text-[#9be59a]" : resultado === "D" ? "bg-[#4a1f1f] text-[#ffaaa0]" : "bg-white/10"}`}
                  >
                    {resultado === "V" ? t("V") : resultado === "D" ? t("D") : t("E")}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-suave">{vazio}</p>
      )}
    </Painel>
  );
}
