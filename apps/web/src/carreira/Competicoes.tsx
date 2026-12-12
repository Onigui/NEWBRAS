/**
 * Competições: tabela (com zonas de classificação, acesso e rebaixamento), mata-mata, jogos de
 * cada rodada, artilharia, assistências e campeões das temporadas anteriores.
 */
import { useMemo, useState } from "react";
import type { Competicao } from "@newbras/data";
import {
  dataCurta,
  nomeCurtoDaCompeticao,
  nomeDaRodada,
  CHAVE_MUNDIAL,
  chaveDaCompeticao,
  saldo,
  tabelaDoGrupo,
  type Carreira,
  type EstadoCompeticao,
} from "@newbras/engine";
import { Escudo } from "../components/Escudo";
import { BLOCO, Painel, SubAbas, TABELA } from "../components/Painel";
import { Campo, estiloCampo } from "../editor/ui";
import type { MundoMontado } from "./useCarreira";
import { locale, t } from "@newbras/textos";
import { FichaDoJogador, MarcacoesCampo } from "../components/Pitch";

/** Nome das confederações no seletor de países (as continentais de cada uma). */
const NOME_CONFEDERACAO: Record<string, string> = {
  CONMEBOL: t("América do Sul (CONMEBOL)"),
  UEFA: t("Europa (UEFA)"),
  CONCACAF: t("Américas do Norte e Central (CONCACAF)"),
  AFC: t("Ásia (AFC)"),
  CAF: t("África (CAF)"),
  OFC: t("Oceania (OFC)"),
};

/** Seleções de cada confederação ficam juntas na lista de países ("sel-conf:UEFA"). */
const grupoDaCompeticao = (c: Competicao) =>
  c.categoria === "selecoes"
    ? `sel-conf:${c.escopo.tipo === "confederacao" ? c.escopo.confederacao : "FIFA"}`
    : chaveDaCompeticao(c);

const NOME_SELECOES: Record<string, string> = {
  CONMEBOL: t("Seleções da América do Sul"),
  UEFA: t("Seleções da Europa"),
  CONCACAF: t("Seleções das Américas do Norte e Central"),
  AFC: t("Seleções da Ásia"),
  CAF: t("Seleções da África"),
  OFC: t("Seleções da Oceania"),
  FIFA: t("Seleções (FIFA)"),
};

/** Cor da zona da posição: classificação para a próxima fase; na fase única, acesso, playoff e rebaixamento. */
export function zonaDaPosicao(
  comp: Competicao,
  e: EstadoCompeticao,
  fase: number,
  pos: number,
): string | null {
  const f = comp.fases[fase];
  const grupos = e.fases[fase]?.grupos?.length ?? 1;
  if (f?.tipo === "grupos") {
    if (f.faixaClassificada && pos >= f.faixaClassificada.de && pos <= f.faixaClassificada.ate)
      return "#7cc4f5";
    if (f.classificamPorGrupo && pos <= f.classificamPorGrupo) return "#7ed37a";
  }
  if (f?.tipo === "fase-de-liga") {
    if (pos <= f.classificamDireto) return "#7ed37a";
    if (f.playoff && pos >= f.playoff.de && pos <= f.playoff.ate) return "#7cc4f5";
  }
  if (fase === 0 && grupos === 1)
    for (const m of comp.movimentos) {
      if (!m.posicoes.includes(pos)) continue;
      if (m.tipo === "acesso") return "#7ed37a";
      if (m.tipo === "rebaixamento") return "#ff6b5c";
      if (m.tipo === "playoff-acesso" && !(f?.tipo === "grupos" && f.faixaClassificada))
        return "#7cc4f5";
    }
  return null;
}

/** Ligas primeiro, depois as copas e as supercopas; estaduais e regionais no fim. */
const ORDEM_TIPO: Record<Competicao["tipo"], number> = {
  liga: 0,
  copa: 1,
  supercopa: 2,
  regional: 3,
  estadual: 4,
  continental: 5,
  intercontinental: 6,
  selecoes: 7,
  eliminatorias: 8,
};

/** Na lista de uma confederação, a supercopa (Recopa) vem depois das copas continentais. */
const ordemDoTipo = (c: Competicao) =>
  c.tipo === "supercopa" && c.escopo.tipo === "confederacao" ? 5.5 : ORDEM_TIPO[c.tipo];

export function Competicoes({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const { mundo, banco } = montado;
  const clube = mundo.clube(c.clube);
  const estados = c.competicoes.competicoes;
  const minhas = useMemo(
    () =>
      Object.values(estados)
        .filter((e) => e.participantes.includes(c.clube))
        .map((e) => e.id)
        .sort((a, b) => {
          const x = mundo.competicao(a);
          const y = mundo.competicao(b);
          return (
            (x ? ORDEM_TIPO[x.tipo] : 9) - (y ? ORDEM_TIPO[y.tipo] : 9) ||
            (x?.divisao ?? 9) - (y?.divisao ?? 9)
          );
        }),
    [estados, c.clube, mundo],
  );
  const [pais, setPais] = useState(clube?.pais ?? "BRA");
  const [id, setId] = useState<string>(minhas[0] ?? Object.keys(estados)[0] ?? "");
  const doPais = useMemo(
    () =>
      Object.values(estados)
        .map((e) => mundo.competicao(e.id))
        .filter((x): x is Competicao => !!x && grupoDaCompeticao(x) === pais)
        .sort(
          (a, b) =>
            ordemDoTipo(a) - ordemDoTipo(b) ||
            (a.divisao ?? 9) - (b.divisao ?? 9) ||
            a.nome.localeCompare(b.nome, "pt-BR"),
        ),
    [estados, mundo, pais],
  );
  // Países em ordem alfabética, com as continentais de cada confederação no topo.
  const paises = useMemo(
    () =>
      [
        ...new Set(
          Object.values(estados).map((e) => grupoDaCompeticao(mundo.competicao(e.id)!) ?? ""),
        ),
      ]
        .filter(Boolean)
        .map((p) => ({
          codigo: p,
          nome:
            p === CHAVE_MUNDIAL
              ? t("Mundial (FIFA)")
              : p.startsWith("sel-conf:")
                ? (NOME_SELECOES[p.slice(9)] ?? p.slice(9))
                : p.startsWith("conf:")
                  ? (NOME_CONFEDERACAO[p.slice(5)] ?? p.slice(5))
                  : (banco.paises.find((x) => x.codigo === p)?.nome ?? p),
        }))
        .sort(
          (a, b) =>
            Number(b.codigo === CHAVE_MUNDIAL) - Number(a.codigo === CHAVE_MUNDIAL) ||
            Number(!a.codigo.startsWith("sel-conf:")) - Number(!b.codigo.startsWith("sel-conf:")) ||
            Number(!a.codigo.startsWith("conf:")) - Number(!b.codigo.startsWith("conf:")) ||
            a.nome.localeCompare(b.nome, "pt-BR"),
        ),
    [estados, mundo, banco],
  );
  const comp = mundo.competicao(id);
  const e = estados[id];

  return (
    <div className="flex flex-col gap-4">
      <div className={`flex flex-wrap items-end justify-between gap-3 p-3 ${PAINEL_FINO}`}>
        {minhas.length > 0 ? (
          <SubAbas
            rotulo={t("Suas competições")}
            atual={minhas.includes(id) ? id : ""}
            onMudar={setId}
            abas={minhas.map((m) => {
              const x = mundo.competicao(m);
              return { id: m, nome: x ? nomeCurtoDaCompeticao(x) : m };
            })}
          />
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-end gap-2">
          <Campo rotulo={t("País")} className="w-44">
            <select
              className={estiloCampo}
              value={pais}
              onChange={(ev) => setPais(ev.target.value)}
            >
              {paises.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo={t("Competição")} className="w-64">
            <select
              className={estiloCampo}
              value={doPais.some((x) => x.id === id) ? id : ""}
              onChange={(ev) => setId(ev.target.value)}
            >
              <option value="" disabled>
                {t("Escolha")}
              </option>
              {doPais.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
            </select>
          </Campo>
        </div>
      </div>
      {comp && e ? (
        <PainelDaCompeticao c={c} comp={comp} e={e} montado={montado} />
      ) : (
        <p className="text-suave">{t("Escolha uma competição.")}</p>
      )}
    </div>
  );
}

const PAINEL_FINO = "rounded-2xl border border-placar-borda bg-placar/70";

/** Onde cada um fica no 4-3-3 da seleção da rodada (metros, atacando para a direita). */
const LUGARES_DA_RODADA: readonly (readonly [number, number])[] = [
  [7, 34],
  [26, 9],
  [26, 59],
  [20, 25],
  [20, 43],
  [44, 16],
  [41, 34],
  [44, 52],
  [70, 12],
  [74, 34],
  [70, 56],
];

/** Seleção da rodada (17o): os 11 num campo, com a nota de cada um; o craque em destaque. */
function SelecaoDaRodadaPainel({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const s = c.selecaoDaRodada;
  if (!s) return null;
  const { mundo } = montado;
  const decimal = (n: number) =>
    n.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const craque = s.jogadores.find((x) => x.jogador === s.craque);
  return (
    <section className={`flex flex-col gap-2 p-4 ${PAINEL_FINO}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-placar text-2xl font-bold">
          {t("Seleção da {rodada}ª rodada", { rodada: s.rodada + 1 })}
        </h3>
        {c.data <= s.ate && (
          <span className="rounded-full bg-canarinho/15 px-2 py-0.5 text-[11px] font-bold text-canarinho">
            {t("Em alta até {data}", { data: dataCurta(s.ate) })}
          </span>
        )}
      </div>
      <svg viewBox="-6 -6 117 80" className="w-full rounded-xl" aria-hidden="true">
        <MarcacoesCampo />
        {s.jogadores.map((x, i) => {
          const [px, py] = LUGARES_DA_RODADA[i] ?? [50, 34];
          const clube = mundo.clube(x.clube);
          const ehCraque = x.jogador === s.craque;
          return (
            <g key={x.jogador} transform={`translate(${px} ${py})`}>
              <FichaDoJogador
                r={4.3}
                cor={clube?.cores.primaria ?? "#f4c430"}
                borda={clube?.cores.secundaria ?? "#0c1620"}
                texto={clube?.cores.secundaria ?? "#0c1620"}
                rotulo={decimal(x.nota)}
                tamanhoDoRotulo={3.1}
                realce={ehCraque}
              />
              <text
                y={8}
                textAnchor="middle"
                fontSize={3.2}
                fontWeight={700}
                fill="#ffffff"
                stroke="#0c1620"
                strokeWidth={0.5}
                paintOrder="stroke"
              >
                {x.nome.length > 12 ? `${x.nome.slice(0, 11)}…` : x.nome}
              </text>
            </g>
          );
        })}
      </svg>
      {craque && (
        <p className="text-sm text-suave">
          {t("Craque da rodada: {nome} ({clube}), nota {nota}.", {
            nome: craque.nome,
            clube: mundo.clube(craque.clube)?.nomeCurto ?? craque.clube,
            nota: decimal(craque.nota),
          })}
        </p>
      )}
    </section>
  );
}

function PainelDaCompeticao({
  c,
  comp,
  e,
  montado,
}: {
  c: Carreira;
  comp: Competicao;
  e: EstadoCompeticao;
  montado: MundoMontado;
}) {
  const { mundo } = montado;
  // Clube ou, nas competições de seleções, o país.
  const nome = (clube: string) => mundo.clube(clube)?.nomeCurto ?? mundo.pais(clube)?.nome ?? clube;
  const faseAtual = Math.max(
    0,
    e.fases.findIndex((f) => f && !f.encerrada),
  );
  const historico = c.competicoes.historico
    .filter((h) => h.competicao === comp.id)
    .slice(-8)
    .reverse();
  return (
    <div className="flex flex-col gap-4">
      <div className={`relative overflow-hidden px-5 py-4 ${PAINEL_FINO}`}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-canarinho/10 blur-2xl"
        />
        <h2 className="font-placar text-4xl leading-none font-bold">
          {comp.nome} <span className="text-canarinho">{e.temporada}</span>
        </h2>
        <p className="mt-1 text-sm text-suave">
          {dataCurta(e.inicio)} a {dataCurta(e.fim)}.{" "}
          {e.encerrada
            ? t("Encerrada. Campeão: {campeao}{vencedorPlayoff}.", {
                campeao: e.campeao ? nome(e.campeao) : "?",
                vencedorPlayoff: e.vencedorPlayoff
                  ? t("; playoff de acesso: {nome}", {
                      nome: (e.vencedoresPlayoff ?? [e.vencedorPlayoff]).map(nome).join(", "),
                    })
                  : "",
              })
            : t("Em andamento: {nome}.", { nome: comp.fases[faseAtual]?.nome ?? "" })}
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {comp.fases.map((f, fi) => {
            const ef = e.fases[fi];
            if (!ef) return null;
            if (f.tipo === "mata-mata")
              return (
                <MataMata
                  key={f.id}
                  titulo={f.nome}
                  c={c}
                  comp={comp}
                  e={e}
                  fase={fi}
                  nome={nome}
                  montado={montado}
                />
              );
            return (ef.grupos ?? []).map((_, g) => (
              <Tabela
                key={`${f.id}-${g}`}
                c={c}
                comp={comp}
                e={e}
                fase={fi}
                grupo={g}
                montado={montado}
              />
            ));
          })}
        </div>
        <div className="flex flex-col gap-4">
          {c.selecaoDaRodada?.competicao === comp.id && (
            <SelecaoDaRodadaPainel c={c} montado={montado} />
          )}
          <Rodadas c={c} comp={comp} e={e} nome={nome} montado={montado} />
          <Lideres titulo={t("Artilharia")} e={e} indice={0} montado={montado} />
          <Lideres titulo={t("Assistências")} e={e} indice={1} montado={montado} />
          {historico.length > 0 && (
            <Painel titulo={t("Campeões anteriores")}>
              <ul className="text-sm">
                {historico.map((h) => {
                  const cl = h.campeao ? mundo.clube(h.campeao) : undefined;
                  return (
                    <li
                      key={h.temporada}
                      className="flex items-center justify-between gap-2 border-t border-white/5 py-1.5 first:border-t-0"
                    >
                      <span className="text-suave tabular-nums">{h.temporada}</span>
                      <span className="flex items-center gap-1.5 font-bold">
                        {h.campeao ? nome(h.campeao) : "?"}
                        {cl && <Escudo clube={cl} tamanho={18} />}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Painel>
          )}
        </div>
      </div>
    </div>
  );
}

/** "grupo A" etc.; nas ligas regionais da Ásia, o nome da região ("Oeste", "Leste"). */
function nomeDoGrupo(comp: Competicao, e: EstadoCompeticao, fase: number, g: number) {
  const f = comp.fases[fase];
  const caminho = e.caminhos?.[e.fases[fase]?.grupos?.[g]?.[0] ?? ""];
  if (f?.tipo === "fase-de-liga" && caminho) return caminho[0]!.toUpperCase() + caminho.slice(1);
  // Ligas de seleções (Nations League): grupos A1, A2... B1, B2...
  if (comp.categoria === "selecoes" && comp.divisao)
    return `grupo ${String.fromCharCode(64 + comp.divisao)}${g + 1}`;
  return `grupo ${String.fromCharCode(65 + g)}`;
}

function Tabela({
  c,
  comp,
  e,
  fase,
  grupo,
  montado,
}: {
  c: Carreira;
  comp: Competicao;
  e: EstadoCompeticao;
  fase: number;
  grupo: number;
  montado: MundoMontado;
}) {
  const f = comp.fases[fase];
  const linhas = tabelaDoGrupo(comp, e, fase, grupo);
  const n = linhas.length;
  const grupos = e.fases[fase]?.grupos?.length ?? 1;
  const zona = (pos: number) => zonaDaPosicao(comp, e, fase, pos);
  const legenda = n > 0 && fase === 0 && grupos === 1 && comp.movimentos.length > 0;
  return (
    <Painel
      titulo={`${f?.nome ?? ""}${grupos > 1 ? `, ${nomeDoGrupo(comp, e, fase, grupo)}` : ""}`}
    >
      <div className="overflow-x-auto">
        <table className={`${TABELA.tabela} min-w-[30rem]`}>
          <thead>
            <tr>
              <th className={`${TABELA.cabecaNum} w-8`}>#</th>
              <th className={TABELA.cabeca}>
                {comp.categoria === "selecoes" ? t("Seleção") : t("Clube")}
              </th>
              <th className={TABELA.cabecaNum} title={t("Pontos")}>
                P
              </th>
              <th className={TABELA.cabecaNum} title={t("Jogos")}>
                J
              </th>
              <th className={TABELA.cabecaNum} title={t("Vitórias")}>
                V
              </th>
              <th className={TABELA.cabecaNum} title={t("Empates")}>
                E
              </th>
              <th className={TABELA.cabecaNum} title={t("Derrotas")}>
                D
              </th>
              <th className={TABELA.cabecaNum} title={t("Gols pró")}>
                {t("GP")}
              </th>
              <th className={TABELA.cabecaNum} title={t("Gols contra")}>
                {t("GC")}
              </th>
              <th className={TABELA.cabecaNum} title={t("Saldo")}>
                {t("SG")}
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) => {
              const cl = montado.mundo.clube(l.clube);
              const cor = zona(i + 1);
              const meu = l.clube === c.clube;
              return (
                <tr key={l.clube} className={`${TABELA.linha} ${meu ? TABELA.destaque : ""}`}>
                  <td
                    className={`${TABELA.celulaNum} text-suave`}
                    style={{ boxShadow: cor ? `inset 3px 0 0 ${cor}` : undefined }}
                  >
                    {i + 1}
                  </td>
                  <td className={TABELA.celula}>
                    <span className="flex items-center gap-2">
                      {cl && <Escudo clube={cl} tamanho={18} />}
                      {cl?.nomeCurto ?? montado.mundo.pais(l.clube)?.nome ?? l.clube}
                    </span>
                  </td>
                  <td className={`${TABELA.celulaNum} font-placar text-base font-bold`}>
                    {l.pontos}
                  </td>
                  <td className={TABELA.celulaNum}>{l.jogos}</td>
                  <td className={TABELA.celulaNum}>{l.vitorias}</td>
                  <td className={TABELA.celulaNum}>{l.empates}</td>
                  <td className={TABELA.celulaNum}>{l.derrotas}</td>
                  <td className={TABELA.celulaNum}>{l.golsPro}</td>
                  <td className={TABELA.celulaNum}>{l.golsContra}</td>
                  <td className={TABELA.celulaNum}>{saldo(l)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {legenda && (
        <ul className="flex flex-wrap gap-1.5 text-[11px] text-suave">
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="h-2.5 w-1 rounded-full bg-[#4caf50]" /> {t("Acesso ou classificação")}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="h-2.5 w-1 rounded-full bg-[#42a5f5]" /> {t("Playoff")}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5">
            <span className="h-2.5 w-1 rounded-full bg-[#ef5350]" /> {t("Rebaixamento")}
          </li>
        </ul>
      )}
    </Painel>
  );
}

function MataMata({
  titulo,
  c,
  comp,
  e,
  fase,
  nome,
  montado,
}: {
  titulo: string;
  c: Carreira;
  comp: Competicao;
  e: EstadoCompeticao;
  fase: number;
  nome: (id: string) => string;
  montado: MundoMontado;
}) {
  const chaves = e.fases[fase]?.chaves ?? [];
  return (
    <Painel titulo={titulo}>
      <div className="flex flex-col gap-4">
        {chaves.map((rodada, x) => {
          const primeiro = e.jogos.find((j) => j.fase === fase && j.chave === x);
          return (
            <div key={x} className="flex flex-col gap-2">
              <p className="text-xs font-bold text-suave">
                {primeiro ? nomeDaRodada(comp, e, primeiro).replace(/ \((ida|volta)\)$/, "") : ""}
              </p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {rodada.map((p, ci) => {
                  if (!p.b)
                    return (
                      <li key={ci} className={`px-3 py-2 text-sm text-suave ${BLOCO}`}>
                        {t("{nome} passa direto", { nome: nome(p.a) })}
                      </li>
                    );
                  const jogos = e.jogos.filter(
                    (j) => j.fase === fase && j.chave === x && j.confronto === ci,
                  );
                  const placares = jogos
                    .map((j) =>
                      j.placar
                        ? `${j.placar[0]}x${j.placar[1]}${j.penaltis ? t(" ({penaltis}x{penaltis2} pên.)", { penaltis: j.penaltis[0], penaltis2: j.penaltis[1] }) : ""}`
                        : t("a jogar"),
                    )
                    .join(", ");
                  const meu = p.a === c.clube || p.b === c.clube;
                  return (
                    <li
                      key={ci}
                      className={`flex flex-col gap-1 px-3 py-2 text-sm ${BLOCO} ${meu ? "ring-1 ring-canarinho/60" : ""}`}
                    >
                      {[p.a, p.b].map((lado) => (
                        <span
                          key={lado}
                          className={`flex items-center gap-2 ${p.vencedor === lado ? "font-bold text-canarinho" : p.vencedor ? "text-suave" : ""}`}
                        >
                          {montado.mundo.clube(lado) && (
                            <Escudo clube={montado.mundo.clube(lado)!} tamanho={18} />
                          )}
                          {nome(lado)}
                        </span>
                      ))}
                      <span className="text-xs text-suave">{placares}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </Painel>
  );
}

function Rodadas({
  c,
  comp,
  e,
  nome,
  montado,
}: {
  c: Carreira;
  comp: Competicao;
  e: EstadoCompeticao;
  nome: (id: string) => string;
  montado: MundoMontado;
}) {
  const rodadas = [...new Set(e.jogos.map((j) => j.rodada))].sort((a, b) => a - b);
  const padrao =
    rodadas.find(
      (r) => e.jogos.some((j) => j.rodada === r && !j.placar) && (e.datas[r] ?? "") >= c.data,
    ) ??
    rodadas.at(-1) ??
    0;
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const r = escolhida ?? padrao;
  const jogos = e.jogos.filter((j) => j.rodada === r);
  const i = rodadas.indexOf(r);
  const navegar =
    "grid h-8 w-8 place-items-center rounded-full border border-placar-borda bg-aba text-xs text-cal hover:border-canarinho disabled:opacity-30";
  const escudo = (id: string) => {
    const cl = montado.mundo.clube(id);
    return cl ? <Escudo clube={cl} tamanho={18} /> : null;
  };
  return (
    <Painel>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={navegar}
          disabled={i <= 0}
          onClick={() => setEscolhida(rodadas[i - 1] ?? r)}
          aria-label={t("Rodada anterior")}
        >
          ◀
        </button>
        <h3 className="flex-1 text-center">
          <span className="block font-placar text-lg leading-tight font-bold">
            {jogos[0] ? nomeDaRodada(comp, e, jogos[0]) : t("Rodada")}
          </span>
          <span className="text-xs text-suave">{e.datas[r] ? dataCurta(e.datas[r]) : ""}</span>
        </h3>
        <button
          type="button"
          className={navegar}
          disabled={i >= rodadas.length - 1}
          onClick={() => setEscolhida(rodadas[i + 1] ?? r)}
          aria-label={t("Próxima rodada")}
        >
          ▶
        </button>
      </div>
      <ul className="text-sm">
        {jogos.map((j, k) => {
          const meu = j.casa === c.clube || j.fora === c.clube;
          return (
            <li
              key={k}
              className={`grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] items-center gap-2 border-t border-white/5 py-1.5 first:border-t-0 ${meu ? "font-bold text-canarinho" : ""}`}
            >
              <span className="flex min-w-0 items-center justify-end gap-1.5">
                <span className="truncate">{nome(j.casa)}</span>
                {escudo(j.casa)}
              </span>
              <span className="rounded-md bg-white/5 py-0.5 text-center font-placar font-bold tabular-nums text-cal">
                {j.placar ? `${j.placar[0]} x ${j.placar[1]}` : "x"}
              </span>
              <span className="flex min-w-0 items-center gap-1.5">
                {escudo(j.fora)}
                <span className="truncate">{nome(j.fora)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Painel>
  );
}

function Lideres({
  titulo,
  e,
  indice,
  montado,
}: {
  titulo: string;
  e: EstadoCompeticao;
  indice: 0 | 1;
  montado: MundoMontado;
}) {
  const lista = Object.entries(e.artilharia)
    .filter(([, v]) => v[indice] > 0)
    .sort((a, b) => b[1][indice] - a[1][indice] || b[1][1 - indice]! - a[1][1 - indice]!)
    .slice(0, 10);
  if (!lista.length) return null;
  return (
    <Painel titulo={titulo}>
      <ol className="text-sm">
        {lista.map(([id, v], i) => {
          const j = montado.mundo.jogador(id);
          const cl = j?.clube ? montado.mundo.clube(j.clube) : undefined;
          return (
            <li
              key={id}
              className={`flex items-center gap-2 border-t border-white/5 py-1.5 first:border-t-0 ${i === 0 ? "font-bold" : ""}`}
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${i === 0 ? "bg-canarinho text-placar" : "text-suave"}`}
              >
                {i + 1}
              </span>
              {cl && <Escudo clube={cl} tamanho={18} />}
              <span className="flex-1 truncate">{j?.nome ?? id}</span>
              <span className="font-placar text-lg font-bold">{v[indice]}</span>
            </li>
          );
        })}
      </ol>
    </Painel>
  );
}
