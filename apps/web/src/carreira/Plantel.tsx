/**
 * Plantel: o elenco com idade, força, potencial, condição física, humor, números da carreira e
 * contrato. Clicar num jogador abre a ficha, com as 6 notas do cartão, os sub-atributos e a nota
 * dele em cada posição.
 */
import { entrosamentoDe } from "@newbras/engine";
import { useCallback, useMemo, useState } from "react";
import {
  melhorPapel,
  NOME_POSICAO,
  NOME_POSICAO_CAMPO,
  notaNoPapel,
  POSICOES_CAMPO,
  posicoesNaturais,
  type Contrato,
  type Jogador,
  rotuloDoJogador,
} from "@newbras/data";
import {
  capitaoDe,
  escolherCapitao,
  liderancaNoClube,
  avisoPoupar,
  contratoDe,
  convocadosDoClube,
  custoDaDispensa,
  dispensarJogador,
  emprestimoDe,
  exercerOpcao,
  leiloar,
  porAVenda,
  porParaEmprestimo,
  sondagemDe,
  valorDeMercado,
  diasEntre,
  faixaDaMoral,
  fatorDeRecaida,
  fragilidade,
  somarDias,
  moralDe,
  propostaDeRenovacao,
  renovarContrato,
  dataCurta,
  foraPelaSelecao,
  forcasDaTemporadaAnterior,
  estadoDe,
  idadeEm,
  especialidadesDoJogador,
  type Carreira,
  type EstadoJogador,
  estaEmAlta,
} from "@newbras/engine";
import { Folego } from "../components/EditorEscalacao";
import { Janela } from "../opcoes/Janela";
import { alturaCurta, AtributosDaFicha, peCurto, textoDaAltura, textoDoPe } from "./Detalhes";
import { estiloCampo } from "../editor/ui";
import { corDaNotaNaVaga } from "../components/EditorFormacao";
import { HUMOR, IconeHumor } from "../partida/Resumo";
import type { MundoMontado } from "./useCarreira";
import { t } from "@newbras/textos";
import { CampoDeDinheiro } from "../components/CampoDeDinheiro";
import { dinheiro } from "../moeda";
import { Rotulo } from "../components/Rotulo";
import { PersonalidadeDoJogador, resumoDaPersonalidade } from "./PersonalidadeDoJogador";
import { CartaDoJogador, type SeloDaCarta, type VersoDaCarta } from "./CartaDoJogador";
import type { EscalacaoEditavel } from "../components/EditorEscalacao";

type Coluna =
  | "numero"
  | "nome"
  | "posicao"
  | "idade"
  | "forca"
  | "potencial"
  | "condicao"
  | "jogos"
  | "gols"
  | "assistencias"
  | "media"
  | "moral"
  | "entrosamento"
  | "contrato";
const ORDEM_POSICAO = { G: 0, L: 1, Z: 2, M: 3, A: 4 } as const;

/** Filtro por setor (16c): goleiros, defesa (laterais e zagueiros), meio e ataque. */
type Setor = "todos" | "G" | "defesa" | "M" | "A";
const NO_SETOR: Record<Setor, (p: Jogador["posicao"]) => boolean> = {
  todos: () => true,
  G: (p) => p === "G",
  defesa: (p) => p === "L" || p === "Z",
  M: (p) => p === "M",
  A: (p) => p === "A",
};
const NOME_DO_SETOR: Record<Setor, string> = {
  todos: t("Todos"),
  G: t("Goleiros"),
  defesa: t("Defesa"),
  M: t("Meio"),
  A: t("Ataque"),
};

interface Linha {
  j: Jogador;
  e: EstadoJogador;
  contrato?: Contrato;
  idade: number;
  media: number | null;
  /** Força na temporada anterior (para mostrar quanto evoluiu). */
  antes?: number;
  /** Seleção que o convocou (nome) e se está com ela agora. */
  selecao?: string;
  comASelecao?: boolean;
}

export const COR_DA_MORAL = {
  insatisfeito: "text-[#ff8a7a]",
  abatido: "text-[#ffc38a]",
  normal: "text-suave",
  motivado: "text-[#7ed37a]",
} as const;
export const NOME_DA_MORAL = {
  insatisfeito: t("insatisfeito"),
  abatido: t("abatido"),
  normal: t("normal"),
  motivado: t("motivado"),
} as const;

/**
 * Escala `entra` no lugar do titular da vaga `vaga` (16c, arrastar a carta): se ele já é titular,
 * os dois trocam de vaga; se está no banco, o que sai vai para o lugar dele no banco; se está fora,
 * o que sai fica fora.
 */
export function escalarNaVaga(
  e: EscalacaoEditavel,
  entra: string,
  vaga: number,
): EscalacaoEditavel {
  const titulares = [...e.titulares];
  const reservas = [...e.reservas];
  const sai = titulares[vaga] ?? "";
  if (sai === entra) return e;
  const comoTitular = titulares.indexOf(entra);
  const noBanco = reservas.indexOf(entra);
  if (comoTitular >= 0) titulares[comoTitular] = sai;
  else if (noBanco >= 0) {
    if (sai) reservas[noBanco] = sai;
    else reservas.splice(noBanco, 1);
  }
  titulares[vaga] = entra;
  return { ...e, titulares, reservas };
}

export function Plantel({
  c,
  montado,
  mudar,
  escalacao,
  onEscalacao,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar?: (f: (c: Carreira) => Carreira) => void;
  /** A escalação do próximo jogo, para escalar arrastando a carta (16c). */
  escalacao?: EscalacaoEditavel;
  onEscalacao?: (e: EscalacaoEditavel) => void;
}) {
  const { mundo } = montado;
  const [ordem, setOrdem] = useState<{ col: Coluna; desc: boolean }>({
    col: "posicao",
    desc: false,
  });
  const [aberto, setAberto] = useState<string | null>(null);
  const [vista, setVista] = useState<"cartas" | "lista">("cartas");
  const [setor, setSetor] = useState<Setor>("todos");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<number | null>(null);
  const capitao = capitaoDe(c, mundo);
  const clube = mundo.clube(c.clube);

  const linhas: Linha[] = useMemo(() => {
    const convocados = convocadosDoClube(mundo, c.clube);
    const fora = foraPelaSelecao(c, mundo, c.data);
    const anterior = forcasDaTemporadaAnterior(mundo, c, c.clube);
    return mundo.elenco(c.clube).map((j) => {
      const e = estadoDe(c, j.id);
      const pais = convocados.get(j.id);
      const contrato = contratoDe(c, mundo, j.id);
      return {
        j,
        e,
        ...(contrato ? { contrato } : {}),
        idade: idadeEm(j.nascimento, c.data),
        media: e.jogos ? e.somaNotas / e.jogos : null,
        ...(anterior.has(j.id) ? { antes: anterior.get(j.id) as number } : {}),
        ...(pais ? { selecao: mundo.pais(pais)?.nome ?? pais, comASelecao: fora.has(j.id) } : {}),
      };
    });
  }, [c, mundo]);
  const valor = (l: Linha): number | string => {
    switch (ordem.col) {
      case "numero":
        return l.j.numero ?? 99;
      case "nome":
        return l.j.nome;
      case "posicao":
        return ORDEM_POSICAO[l.j.posicao] * 1000 - l.j.forca;
      case "idade":
        return l.idade;
      case "forca":
        return l.j.forca;
      case "potencial":
        return l.j.potencial;
      case "condicao":
        return l.e.condicao;
      case "jogos":
        return l.e.jogos;
      case "gols":
        return l.e.gols;
      case "assistencias":
        return l.e.assistencias;
      case "media":
        return l.media ?? -1;
      case "moral":
        return moralDe(l.e);
      case "entrosamento":
        return entrosamentoDe(l.e);
      case "contrato":
        return l.contrato?.fim ?? "9999";
    }
  };
  const ordenadas = linhas
    .filter((l) => NO_SETOR[setor](l.j.posicao))
    .sort((a, b) => {
      const va = valor(a);
      const vb = valor(b);
      const d =
        typeof va === "string" ? va.localeCompare(String(vb), "pt-BR") : va - (vb as number);
      return ordem.desc ? -d : d;
    });
  const cab = (col: Coluna, nome: string, titulo?: string, direita = true) => (
    <th
      className={`py-1 pr-2 ${direita ? "text-right" : ""}`}
      aria-sort={ordem.col === col ? (ordem.desc ? "descending" : "ascending") : undefined}
    >
      <button
        type="button"
        title={titulo}
        className="font-bold hover:text-cal"
        onClick={() =>
          setOrdem((o) => ({
            col,
            desc:
              o.col === col
                ? !o.desc
                : col !== "nome" && col !== "posicao" && col !== "numero" && col !== "contrato",
          }))
        }
      >
        {nome}
        {ordem.col === col ? (ordem.desc ? " ▼" : " ▲") : ""}
      </button>
    </th>
  );
  const ficha = aberto ? linhas.find((l) => l.j.id === aberto) : undefined;
  const media = linhas.length
    ? Math.round(linhas.reduce((s, l) => s + l.j.forca, 0) / linhas.length)
    : 0;
  const versoDe = (l: Linha): VersoDaCarta => ({
    linhas: [
      [t("Idade"), t("{n} anos", { n: l.idade })],
      [t("País"), mundo.pais(l.j.nacionalidade)?.nome ?? l.j.nacionalidade],
      [t("Altura"), alturaCurta(l.j)],
      ...(l.j.pe ? [[t("Pé"), peCurto(l.j)] as const] : []),
      [
        t("Contrato"),
        l.contrato ? t("até {data}", { data: dataCurta(l.contrato.fim) }) : t("sem contrato"),
      ],
      ...(l.contrato
        ? [[t("Salário"), t("{valor}/mês", { valor: dinheiro(l.contrato.salario) })] as const]
        : []),
      [t("Valor"), dinheiro(valorDeMercado(l.j, c.data, l.contrato))],
      [t("Moral"), NOME_DA_MORAL[faixaDaMoral(moralDe(l.e))]],
      [t("Jeito"), resumoDaPersonalidade(l.j)],
    ],
    numeros: [
      [t("Jogos"), String(l.e.jogos)],
      [t("Gols"), String(l.e.gols)],
      [t("Assist."), String(l.e.assistencias)],
      [t("Média"), l.media !== null ? l.media.toFixed(1) : "–"],
    ],
  });
  const selosDe = (l: Linha): SeloDaCarta[] => {
    const selos: SeloDaCarta[] = [];
    if (l.e.lesao && l.e.lesao.ate > c.data)
      selos.push({
        texto: t("Lesionado"),
        tipo: "alerta",
        dica: t("{lesao}, até {data}", {
          lesao: t(l.e.lesao.nome),
          data: dataCurta(l.e.lesao.ate),
        }),
      });
    if (l.comASelecao) selos.push({ texto: t("Na seleção"), tipo: "aviso" });
    if (l.j.base) selos.push({ texto: t("Da base"), tipo: "info" });
    if (l.j.id === capitao) selos.push({ texto: t("Capitão"), tipo: "info" });
    if (avisoPoupar(l.e)) selos.push({ texto: t("Poupar"), tipo: "aviso" });
    if (sondagemDe(c, l.j.id)) selos.push({ texto: t("Sondado"), tipo: "aviso" });
    return selos;
  };

  // Escalar pela carta (16c): a lista dos titulares para trocar, ao arrastar ou na ficha.
  const painelDeEscalar = (quem: string) => {
    if (!escalacao || !onEscalacao) return null;
    const nomeDele = mundo.jogador(quem)?.nome ?? quem;
    const titular = escalacao.titulares.indexOf(quem);
    return (
      <section
        aria-label={t("Escalar {nome}", { nome: nomeDele })}
        className={`flex flex-col gap-2 rounded-xl border p-3 ${arrastando ? "border-canarinho bg-canarinho/10" : "border-placar-borda bg-fundo"}`}
      >
        <p className="text-sm">
          {titular >= 0
            ? t("{nome} é titular. Para trocar de vaga, escolha com quem:", {
                nome: nomeDele,
              })
            : arrastando
              ? t("Solte {nome} em cima de quem sai do time titular:", {
                  nome: nomeDele,
                })
              : t("Escalar {nome} no lugar de:", { nome: nomeDele })}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {escalacao.titulares.map((id, k) => {
            if (id === quem) return null;
            const j = id ? mundo.jogador(id) : undefined;
            const pos = escalacao.papeis[k]?.posicao ?? j?.posicoesCampo?.[0] ?? "";
            return (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => {
                    onEscalacao(escalarNaVaga(escalacao, quem, k));
                    setArrastando(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setAlvo(k);
                  }}
                  onDragLeave={() => setAlvo((a) => (a === k ? null : a))}
                  onDrop={(e) => {
                    e.preventDefault();
                    onEscalacao(escalarNaVaga(escalacao, quem, k));
                    setArrastando(null);
                    setAlvo(null);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm ${alvo === k ? "border-canarinho bg-canarinho text-placar" : "border-placar-borda bg-placar hover:border-canarinho"}`}
                >
                  <b className="font-placar text-base">{pos}</b>
                  {j?.nome ?? t("Vaga vazia")}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };
  const fecharFicha = useCallback(() => setAberto(null), []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <h2 className="font-placar text-5xl leading-[0.9] font-black">{t("Plantel")}</h2>
        <span className="pb-1 text-sm text-suave">
          {t("{n} profissionais · média {media} · clique num jogador para ver a ficha", {
            n: linhas.length,
            media,
          })}
        </span>
        <div role="group" aria-label={t("Filtrar por setor")} className="flex flex-wrap gap-1.5">
          {(Object.keys(NOME_DO_SETOR) as Setor[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={setor === s}
              onClick={() => setSetor(s)}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${
                setor === s
                  ? "border-canarinho bg-canarinho font-bold text-placar"
                  : "border-placar-borda bg-fundo text-[#c9d4dc] hover:text-white"
              }`}
            >
              {NOME_DO_SETOR[s]}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {vista === "cartas" && (
            <select
              aria-label={t("Ordenar por")}
              className="rounded-md border border-placar-borda bg-fundo px-2 py-1.5 text-sm"
              value={ordem.col}
              onChange={(e) => {
                const col = e.target.value as Coluna;
                setOrdem({ col, desc: col !== "posicao" && col !== "nome" && col !== "numero" });
              }}
            >
              <option value="posicao">{t("Por posição")}</option>
              <option value="forca">{t("Por força")}</option>
              <option value="potencial">{t("Por potencial")}</option>
              <option value="idade">{t("Por idade")}</option>
              <option value="condicao">{t("Por condição")}</option>
              <option value="media">{t("Por média")}</option>
            </select>
          )}
          <div
            role="group"
            aria-label={t("Modo de ver")}
            className="flex rounded-lg bg-fundo p-0.5"
          >
            {(
              [
                ["cartas", t("Cartas")],
                ["lista", t("Lista")],
              ] as const
            ).map(([id, nome]) => (
              <button
                key={id}
                type="button"
                aria-pressed={vista === id}
                onClick={() => setVista(id)}
                className={`rounded-md px-3 py-1.5 text-sm font-bold ${vista === id ? "bg-aba text-white" : "text-suave hover:text-white"}`}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-4">
        {vista === "cartas" ? (
          <div className="flex flex-col gap-4">
            {arrastando && painelDeEscalar(arrastando)}
            <div className="grid content-start gap-[18px] [grid-template-columns:repeat(auto-fill,minmax(224px,248px))]">
              {ordenadas.map((l) => (
                <CartaDoJogador
                  key={l.j.id}
                  j={l.j}
                  clube={clube}
                  idade={l.idade}
                  condicao={l.e.condicao}
                  rotulo={rotuloDoJogador(l.j, l.idade)}
                  especialidades={especialidadesDoJogador(l.j, c.data)}
                  selos={selosDe(l)}
                  evolucao={l.antes !== undefined ? l.j.forca - l.antes : 0}
                  data={c.data}
                  verso={versoDe(l)}
                  emAlta={estaEmAlta(c, l.j.id)}
                  aberta={aberto === l.j.id}
                  onAbrir={() => setAberto(aberto === l.j.id ? null : l.j.id)}
                  {...(escalacao && onEscalacao
                    ? {
                        onArrastar: (ativo: boolean) => {
                          setArrastando(ativo ? l.j.id : null);
                          if (!ativo) setAlvo(null);
                        },
                      }
                    : {})}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead className="text-left text-xs text-suave">
                <tr className="border-b border-placar-borda">
                  {cab("numero", "Nº", t("Número da camisa"))}
                  {cab("nome", t("Jogador"), undefined, false)}
                  {cab("posicao", t("Posição"), undefined, false)}
                  {cab("idade", t("Idade"))}
                  {cab("forca", t("Força"))}
                  {cab("potencial", t("Pot."), t("Potencial: a maior força que ele pode atingir"))}
                  {cab("condicao", t("Condição"))}
                  {cab("jogos", "J", t("Jogos na carreira"))}
                  {cab("gols", "G", t("Gols"))}
                  {cab("assistencias", "A", t("Assistências"))}
                  {cab("media", t("Média"), t("Média das notas"))}
                  {cab("moral", t("Moral"), t("Moral do jogador"))}
                  {cab("entrosamento", t("Entr."), t("Entrosamento com o time (de 0 a 100)"))}
                  {cab("contrato", t("Contrato"), t("Fim do contrato"))}
                </tr>
              </thead>
              <tbody>
                {ordenadas.map((l) => {
                  const aviso = avisoPoupar(l.e);
                  return (
                    <tr
                      key={l.j.id}
                      className={`cursor-pointer border-b border-white/5 hover:bg-white/5 ${aberto === l.j.id ? "bg-canarinho/10" : ""}`}
                      onClick={() => setAberto(aberto === l.j.id ? null : l.j.id)}
                    >
                      <td className="py-1 pr-2 text-right text-suave">{l.j.numero ?? ""}</td>
                      <td className="py-1 pr-2">
                        <IconeHumor humor={l.e.humor} />
                        {l.j.nome}
                        {l.j.id === capitao && (
                          <span
                            className="ml-1 rounded-sm bg-canarinho px-1 text-[10px] font-bold text-placar"
                            title={t("Capitão")}
                          >
                            C
                          </span>
                        )}
                        <Rotulo rotulo={rotuloDoJogador(l.j, l.idade)} />
                        {l.j.base && (
                          <span
                            className="ml-1 rounded-sm bg-[#7ed37a]/20 px-1 text-xs text-[#b9eab6]"
                            title={t(
                              "Chamado da base por um tempo, sem contrato. Devolva ou promova na aba Base.",
                            )}
                          >
                            {t("da base")}
                          </span>
                        )}
                        {l.e.lesao && l.e.lesao.ate > c.data && (
                          <span
                            className="ml-1 rounded-sm bg-[#ff6b5c]/25 px-1 text-xs text-[#ffb3a8]"
                            title={t("{lesao}, até {data}", {
                              lesao: t(l.e.lesao.nome),
                              data: dataCurta(l.e.lesao.ate),
                            })}
                          >
                            {t("lesionado")}
                          </span>
                        )}
                        {l.selecao && (
                          <span
                            className={`ml-1 rounded-sm px-1 text-xs ${l.comASelecao ? "bg-[#7cc4f5]/25 text-[#bfe3fb]" : "bg-white/10 text-suave"}`}
                            title={
                              l.comASelecao
                                ? t("Com a seleção ({selecao}) agora", { selecao: l.selecao })
                                : t("Convocado para a seleção ({selecao})", { selecao: l.selecao })
                            }
                          >
                            {l.comASelecao ? t("na seleção") : t("seleção")}
                          </span>
                        )}
                        {aviso && (
                          <span className="ml-1 text-xs text-[#ffc38a]">{t("poupar")}</span>
                        )}
                        {(() => {
                          const s = sondagemDe(c, l.j.id);
                          return s ? (
                            <span
                              className="ml-1 rounded-sm bg-[#ffa64d]/20 px-1 text-xs text-[#ffc38a]"
                              title={t("Sondado pelo {clube}; espera a renovação até {prazo}", {
                                clube: mundo.clube(s.clube)?.nomeCurto ?? s.clube,
                                prazo: dataCurta(s.prazo),
                              })}
                            >
                              {t("sondado")}
                            </span>
                          ) : null;
                        })()}
                      </td>
                      <td className="py-1 pr-2 text-suave">
                        {l.j.posicoesCampo?.slice(0, 2).join(", ") ?? NOME_POSICAO[l.j.posicao]}
                      </td>
                      <td className="py-1 pr-2 text-right">{l.idade}</td>
                      <td className="py-1 pr-2 text-right font-bold">
                        {l.j.forca}
                        <Evolucao antes={l.antes} agora={l.j.forca} />
                      </td>
                      <td className="py-1 pr-2 text-right text-suave">{l.j.potencial}</td>
                      <td className="w-28 py-1 pr-2">
                        <Folego valor={l.e.condicao} />
                      </td>
                      <td className="py-1 pr-2 text-right">{l.e.jogos}</td>
                      <td className="py-1 pr-2 text-right">{l.e.gols}</td>
                      <td className="py-1 pr-2 text-right">{l.e.assistencias}</td>
                      <td className="py-1 pr-2 text-right">
                        {l.media !== null ? l.media.toFixed(1) : ""}
                      </td>
                      <td
                        className={`py-1 pr-2 text-xs ${COR_DA_MORAL[faixaDaMoral(moralDe(l.e))]}`}
                      >
                        {NOME_DA_MORAL[faixaDaMoral(moralDe(l.e))]}
                      </td>
                      <td
                        className={`py-1 pr-2 text-right tabular-nums ${entrosamentoDe(l.e) < 60 ? "text-[#ffc38a]" : ""}`}
                      >
                        {Math.round(entrosamentoDe(l.e))}
                      </td>
                      <td
                        className={`py-1 pr-2 text-right ${l.contrato && diasEntre(c.data, l.contrato.fim) <= 180 ? "text-[#ffc38a]" : "text-suave"}`}
                      >
                        {l.contrato ? dataCurta(l.contrato.fim) : t("sem contrato")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-suave">
              {t(
                "{linhas} jogadores profissionais. Clique num jogador para ver a ficha. A condição se recupera a cada dia; o humor muda aos poucos, puxado pela moral, pelo cansaço e pelos jogos.",
                { linhas: linhas.length },
              )}
            </p>
          </div>
        )}
        {ficha && (
          <Janela titulo={ficha.j.nome} onFechar={fecharFicha}>
            <div className="flex flex-col gap-4">
              {painelDeEscalar(ficha.j.id)}
              <Ficha l={ficha} c={c} montado={montado} {...(mudar ? { mudar } : {})} />
            </div>
          </Janela>
        )}
      </div>
    </div>
  );
}

function Ficha({
  l,
  c,
  montado,
  mudar,
}: {
  l: Linha;
  c: Carreira;
  montado: MundoMontado;
  mudar?: (f: (c: Carreira) => Carreira) => void;
}) {
  const { j, e } = l;
  const naturais = posicoesNaturais(j);
  return (
    <aside className="flex flex-col gap-3 rounded border border-placar-borda p-3">
      <div>
        <p className="font-placar text-3xl font-bold">{j.nome}</p>
        <p className="text-sm text-suave">
          {t("{nomePosicao}, {idade} anos, {altura}, força {forca} (potencial {potencial})", {
            nomePosicao: NOME_POSICAO[j.posicao],
            idade: l.idade,
            altura: textoDaAltura(j),
            pe: textoDoPe(j),
            forca: j.forca,
            potencial: j.potencial,
          })}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <p className="text-xs text-suave">{t("Condição física")}</p>
          <Folego valor={e.condicao} />
        </div>
        <div>
          <p className="text-xs text-suave">{t("Humor")}</p>
          <p>
            <IconeHumor humor={e.humor} />
            {HUMOR[e.humor].nome}
          </p>
        </div>
      </div>
      <AtributosDaFicha j={j} data={c.data} />
      <PersonalidadeDoJogador j={j} />
      <div>
        <p className="mb-1 text-xs font-bold text-suave">
          {t("Nota em cada posição {naturais}", {
            naturais: naturais.length
              ? t("(onde rende: {map})", { map: naturais.map((p) => p).join(", ") })
              : "",
          })}
        </p>
        <ul className="grid grid-cols-3 gap-1 text-sm sm:grid-cols-4">
          {POSICOES_CAMPO.map((p) => {
            const nota = notaNoPapel(j, melhorPapel(j, p));
            return (
              <li
                key={p}
                className="flex justify-between rounded bg-white/5 px-2 py-0.5"
                title={NOME_POSICAO_CAMPO[p]}
              >
                <span className="text-suave">{p}</span>
                <span className="font-bold" style={{ color: corDaNotaNaVaga(nota, j.forca) }}>
                  {nota}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="text-sm">
        <p className="mb-1 text-xs font-bold text-suave">{t("Na carreira")}</p>
        <p>
          {t(
            "{jogos} jogos, {minutos} minutos, {gols} gols, {assistencias} assistências{jogos2}{amarelos}{vermelhos}.",
            {
              jogos: e.jogos,
              minutos: e.minutos,
              gols: e.gols,
              assistencias: e.assistencias,
              jogos2: e.jogos
                ? t(", média {somaNotas}", { somaNotas: (e.somaNotas / e.jogos).toFixed(1) })
                : "",
              amarelos: e.amarelos ? t(", {amarelos} amarelos", { amarelos: e.amarelos }) : "",
              vermelhos: e.vermelhos
                ? t(", {vermelhos} vermelhos", { vermelhos: e.vermelhos })
                : "",
            },
          )}
        </p>
        {(l.selecao || e.selecao) && (
          <p>
            {t("Pela seleção{selecao}: {jogos} jogos e {gols} gols na carreira.", {
              selecao: l.selecao ? ` (${l.selecao})` : "",
              jogos: e.selecao?.jogos ?? 0,
              gols: e.selecao?.gols ?? 0,
            })}
          </p>
        )}
        <p className={COR_DA_MORAL[faixaDaMoral(moralDe(e))]}>
          {t("Moral: {faixa} ({moral}).", {
            faixa: NOME_DA_MORAL[faixaDaMoral(moralDe(e))],
            moral: Math.round(moralDe(e)),
          })}
        </p>
        {fragilidade(c.semente, j.id) >= 1.5 && (
          <p className="text-[#ffc38a]">{t("Propenso a lesões.")}</p>
        )}
        {fragilidade(c.semente, j.id) <= 0.7 && (
          <p className="text-suave">{t("Raramente se machuca.")}</p>
        )}
        {fatorDeRecaida(e.lesao, c.data) > 1 && (
          <p className="text-[#ffc38a]">
            {t("Voltou de lesão há pouco: risco maior de recaída até {data}.", {
              data: dataCurta(somarDias(e.lesao!.ate, 28)),
            })}
          </p>
        )}
        {e.lesao && e.lesao.ate > c.data && (
          <p className="text-[#ffb3a8]">
            {t("Lesionado: {lesao}, volta em {data}.", {
              lesao: t(e.lesao.nome),
              data: dataCurta(e.lesao.ate),
            })}
          </p>
        )}
      </div>
      <Vestiario l={l} c={c} montado={montado} {...(mudar ? { mudar } : {})} />
      {l.contrato && <Renovacao l={l} c={c} montado={montado} {...(mudar ? { mudar } : {})} />}
      {mudar && <AcoesDeMercado l={l} c={c} montado={montado} mudar={mudar} />}
    </aside>
  );
}

/** Quanto a força mudou desde a temporada anterior. */
/** Liderança e braçadeira: o técnico escolhe o capitão. */
function Vestiario({
  l,
  c,
  montado,
  mudar,
}: {
  l: Linha;
  c: Carreira;
  montado: MundoMontado;
  mudar?: (f: (c: Carreira) => Carreira) => void;
}) {
  const { mundo } = montado;
  const capitao = capitaoDe(c, mundo) === l.j.id;
  const fora = c.foraDaPosicao?.[l.j.id] ?? 0;
  return (
    <div className="text-sm">
      <p className="mb-1 text-xs font-bold text-suave">{t("Vestiário")}</p>
      <p>
        {t("Liderança: {valor}.", { valor: liderancaNoClube(c, l.j) })}{" "}
        {capitao && <span className="font-bold text-canarinho">{t("É o capitão.")}</span>}
      </p>
      {fora > 0 && (
        <p className="text-xs text-[#ffc38a]">
          {t("{n} jogo(s) seguido(s) fora da posição dele.", { n: fora })}
        </p>
      )}
      {mudar && !capitao && (
        <button
          type="button"
          className="mt-1 rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-canarinho hover:text-canarinho"
          title={t("Ele ganha moral; o capitão atual perde.")}
          onClick={() => mudar((x) => escolherCapitao(x, mundo, l.j.id))}
        >
          {t("Fazer capitão")}
        </button>
      )}
    </div>
  );
}

function Evolucao({ antes, agora }: { antes: number | undefined; agora: number }) {
  if (antes === undefined || antes === agora) return null;
  const sobe = agora > antes;
  return (
    <span
      className={`ml-1 text-xs font-normal ${sobe ? "text-[#7ed37a]" : "text-[#ff8a7a]"}`}
      title={t("Na temporada anterior: {antes}", { antes })}
    >
      {sobe ? "▲" : "▼"}
      {Math.abs(agora - antes)}
    </span>
  );
}

/** Contrato e renovação: o jogador pede um salário e aceita algumas durações. */
function Renovacao({
  l,
  c,
  montado,
  mudar,
}: {
  l: Linha;
  c: Carreira;
  montado: MundoMontado;
  mudar?: (f: (c: Carreira) => Carreira) => void;
}) {
  const contrato = l.contrato;
  if (!contrato) return null;
  const p = propostaDeRenovacao(c, montado.mundo, l.j.id);
  const faltam = diasEntre(c.data, contrato.fim);
  const duracao = (m: number) =>
    m < 12 ? t("{n} meses", { n: m }) : m === 12 ? t("1 ano") : t("{n} anos", { n: m / 12 });
  return (
    <div className="text-sm">
      <p className="mb-1 text-xs font-bold text-suave">{t("Contrato")}</p>
      <p>
        {t("Até {fim} ({dias} dias), salário de {salario} por mês.", {
          fim: dataCurta(contrato.fim),
          dias: faltam,
          salario: dinheiro(contrato.salario),
        })}
      </p>
      {p.recusa ? (
        <p className={p.recusa === "contrato-longo" ? "text-suave" : "text-[#ffc38a]"}>
          {p.recusa === "insatisfeito"
            ? t("Insatisfeito, ele não quer conversar sobre renovação agora.")
            : p.recusa === "contrato-longo"
              ? t("A renovação abre quando faltarem 2 anos de contrato.")
              : p.recusa === "emprestado"
                ? t("Emprestado: o contrato é com o clube dono do passe.")
                : p.recusa === "pre-contrato"
                  ? t("Já assinou pré-contrato com outro clube e sai no fim do contrato.")
                  : p.recusa === "salarios-atrasados"
                    ? t("Com salários atrasados, ninguém conversa sobre renovação.")
                    : t("Ele pensa em parar e não quer renovar.")}
        </p>
      ) : (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span className="text-xs text-suave">
            {t("Renovar pedindo {salario} por mês:", {
              salario: dinheiro(p.salario),
            })}
          </span>
          {p.meses.map((m) => (
            <button
              key={m}
              type="button"
              disabled={!mudar}
              className="rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-canarinho hover:text-canarinho disabled:opacity-50"
              onClick={() => mudar?.((x) => renovarContrato(x, montado.mundo, l.j.id, m))}
            >
              {duracao(m)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Valor de mercado, pôr à venda, oferecer por empréstimo, leiloar e dispensar (com o custo da
 * rescisão). O emprestado ao clube só mostra o empréstimo e a opção de compra.
 */
function AcoesDeMercado({
  l,
  c,
  montado,
  mudar,
}: {
  l: Linha;
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (c: Carreira) => Carreira) => void;
}) {
  const { mundo } = montado;
  const [minimo, setMinimo] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  const botao =
    "rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-canarinho hover:text-canarinho";
  const valor = valorDeMercado(l.j, c.data, l.contrato);
  const emprestimo = emprestimoDe(c, l.j.id);
  if (emprestimo?.para === c.clube)
    return (
      <div className="text-sm">
        <p className="mb-1 text-xs font-bold text-suave">{t("Mercado")}</p>
        <p>
          {t("Emprestado pelo {clube} até {fim}.", {
            clube: mundo.clube(emprestimo.de)?.nomeCurto ?? emprestimo.de,
            fim: dataCurta(emprestimo.fim),
          })}
        </p>
        {emprestimo.opcao ? (
          <>
            <button
              type="button"
              className="mt-1 rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-canarinho hover:text-canarinho"
              onClick={() => {
                const r = exercerOpcao(c, mundo, l.j.id);
                setAviso(
                  r.resultado === "caixa"
                    ? t("Não há dinheiro em caixa para a opção.")
                    : r.resultado === "janela-fechada"
                      ? t("A opção só pode ser exercida com a janela aberta.")
                      : "",
                );
                mudar(() => r.carreira);
              }}
            >
              {t("Comprar pela opção ({valor})", {
                valor: dinheiro(emprestimo.opcao),
              })}
            </button>
            {aviso && <p className="text-xs text-[#ffc38a]">{aviso}</p>}
          </>
        ) : (
          <p className="text-xs text-suave">{t("Sem opção de compra.")}</p>
        )}
      </div>
    );
  const aVenda = (c.aVenda ?? []).includes(l.j.id);
  const aEmprestimo = (c.aEmprestimo ?? []).includes(l.j.id);
  const emLeilao = (c.leiloes ?? []).some((x) => x.jogador === l.j.id);
  const custo = custoDaDispensa(c, mundo, l.j.id);
  return (
    <div className="text-sm">
      <p className="mb-1 text-xs font-bold text-suave">{t("Mercado")}</p>
      <p>{t("Valor de mercado: {valor}.", { valor: dinheiro(valor) })}</p>
      {emLeilao && (
        <p className="text-xs text-canarinho">{t("Em leilão (veja na aba Mercado).")}</p>
      )}
      <div className="mt-1 flex flex-wrap gap-1">
        <button
          type="button"
          className={botao}
          onClick={() => mudar((x) => porAVenda(x, l.j.id, !aVenda))}
        >
          {aVenda ? t("Tirar da venda") : t("Pôr à venda")}
        </button>
        <button
          type="button"
          className={botao}
          onClick={() => mudar((x) => porParaEmprestimo(x, l.j.id, !aEmprestimo))}
        >
          {aEmprestimo ? t("Tirar do empréstimo") : t("Oferecer por empréstimo")}
        </button>
        {!emLeilao && (
          <button
            type="button"
            className={botao}
            onClick={() => setMinimo(minimo === null ? Math.round(valor * 0.8) : null)}
          >
            {t("Leiloar")}
          </button>
        )}
        <button
          type="button"
          className="rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-[#ff8a7a] hover:text-[#ff8a7a]"
          title={t("Rescisão: metade dos salários que faltam do contrato")}
          onClick={() => {
            if (
              window.confirm(
                t("Dispensar {jogador}? A rescisão custa {valor}.", {
                  jogador: l.j.nome,
                  valor: dinheiro(custo),
                }),
              )
            )
              mudar((x) => dispensarJogador(x, mundo, l.j.id));
          }}
        >
          {t("Dispensar ({valor})", { valor: dinheiro(custo) })}
        </button>
      </div>
      {minimo !== null && !emLeilao && (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span className="text-xs text-suave">{t("Lance mínimo:")}</span>
          <CampoDeDinheiro className={`${estiloCampo} w-32!`} valor={minimo} onMudar={setMinimo} />
          <button
            type="button"
            className={botao}
            onClick={() => {
              const r = leiloar(c, mundo, l.j.id, minimo);
              setAviso(
                r.resultado === "janela-fechada"
                  ? t("Leilão só com a janela de transferências aberta.")
                  : r.resultado === "ok"
                    ? ""
                    : t("Não dá para leiloar esse jogador agora."),
              );
              if (r.resultado === "ok") setMinimo(null);
              mudar(() => r.carreira);
            }}
          >
            {t("Abrir leilão de {n} dias", { n: 4 })}
          </button>
        </div>
      )}
      {aviso && <p className="text-xs text-[#ffc38a]">{aviso}</p>}
    </div>
  );
}
