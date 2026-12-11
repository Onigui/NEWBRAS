/**
 * Prêmios e rankings (etapa 15c): ranking mundial e por país de técnicos e clubes, os prêmios de
 * cada liga (Bola de Ouro, Bola de Prata, artilheiro, revelação e técnico da temporada) e o melhor
 * do mundo de cada ano. Na 17j, os recordes do técnico e dos times dele.
 */
import { useMemo, useState } from "react";
import type { Posicao } from "@newbras/data";
import {
  faixaDaReputacao,
  nomearTecnicos,
  rankingDeClubes,
  rankingDeTecnicos,
  recordesDe,
  dataCurta,
  type Carreira,
  type JogoMarcante,
  type RecordesDoTime,
  type FaixaDeReputacao,
  type Premiado,
  type PremiosDaLiga,
  votarNoMelhorDoMundo,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { BLOCO, BOTAO_PEQUENO, Painel, SubAbas, TABELA } from "../components/Painel";
import { dinheiro } from "../moeda";
import { Campo, estiloCampo } from "../editor/ui";
import { EdicaoDoMelhorDoMundo, VotosDoMundo } from "./MelhorDoMundo";
import type { MundoMontado } from "./useCarreira";

const MOSTRAR = 30;

const NOME_DA_FAIXA: Record<FaixaDeReputacao, string> = {
  municipal: t("municipal"),
  estadual: t("estadual"),
  nacional: t("nacional"),
  continental: t("continental"),
  mundial: t("mundial"),
  lenda: t("lenda"),
};

const NOME_POSICAO: Record<Posicao, string> = {
  G: t("Goleiro"),
  L: t("Lateral"),
  Z: t("Zagueiro"),
  M: t("Meio-campo"),
  A: t("Atacante"),
};

type Parte = "temporada" | "mundo" | "rankings" | "fifa" | "recordes";

export function Premios({
  c,
  montado,
  mudar,
  onVerCerimonia,
}: {
  c: Carreira;
  montado: MundoMontado;
  mudar: (f: (c: Carreira) => Carreira) => void;
  onVerCerimonia: () => void;
}) {
  const edicao = c.premios?.edicao;
  const [parte, setParte] = useState<Parte>("temporada");
  const temFifa = Object.keys(c.rankingFifa?.pontos ?? {}).length > 0;
  return (
    <div className="flex flex-col gap-4">
      {edicao && (
        <EdicaoDoMelhorDoMundo
          c={c}
          montado={montado}
          edicao={edicao}
          mudar={mudar}
          onVerCerimonia={onVerCerimonia}
          votar={votarNoMelhorDoMundo}
        />
      )}
      <SubAbas
        rotulo={t("Partes dos prêmios")}
        atual={parte}
        onMudar={setParte}
        abas={[
          { id: "temporada", nome: t("Prêmios da temporada") },
          { id: "mundo", nome: t("Melhor do mundo") },
          { id: "rankings", nome: t("Rankings") },
          ...(temFifa ? [{ id: "fifa" as const, nome: t("Ranking da Fifa") }] : []),
          { id: "recordes", nome: t("Recordes") },
        ]}
      />
      {parte === "temporada" && <PremiosDasLigas c={c} montado={montado} />}
      {parte === "mundo" && <MelhoresDoMundo c={c} montado={montado} />}
      {parte === "rankings" && <Rankings c={c} montado={montado} />}
      {parte === "fifa" && <RankingDaFifa c={c} montado={montado} />}
      {parte === "recordes" && <RecordesDaCarreira c={c} montado={montado} />}
    </div>
  );
}

function Rankings({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const { mundo } = montado;
  const [tipo, setTipo] = useState<"tecnicos" | "clubes">("tecnicos");
  const paisDoClube = mundo.clube(c.clube)?.pais ?? "";
  const [pais, setPais] = useState<string>("");
  const todos = montado.banco.clubes;
  const tecnicos = useMemo(() => rankingDeTecnicos(c, mundo, todos, c.data), [c, mundo, todos]);
  const clubes = useMemo(() => rankingDeClubes(c, mundo, todos, c.data), [c, mundo, todos]);
  const paises = useMemo(
    () =>
      [...new Set(todos.map((x) => x.pais))]
        .map((p) => ({ p, nome: mundo.pais(p)?.nome ?? p }))
        .sort((a, b) => a.nome.localeCompare(b.nome)),
    [todos, mundo],
  );
  const doPais = (id: string) => !pais || mundo.clube(id)?.pais === pais;
  const listaTec = tecnicos.filter((x) => doPais(x.clube));
  const listaClu = clubes.filter((x) => doPais(x.id));
  const posTec = listaTec.findIndex((x) => x.humano);
  const posClu = listaClu.findIndex((x) => x.id === c.clube);
  const comPosicao = <T,>(lista: readonly T[], minha: number) => [
    ...lista.slice(0, MOSTRAR).map((x, i) => ({ x, pos: i + 1 })),
    ...(minha >= MOSTRAR ? [{ x: lista[minha]!, pos: minha + 1 }] : []),
  ];
  const linhasTec = comPosicao(listaTec, posTec);
  const nomes = nomearTecnicos(
    linhasTec.map((l) => l.x),
    mundo,
    c.semente,
  );
  const visiveisTec = linhasTec.map((l, i) => ({ ...nomes[i]!, pos: l.pos }));
  const visiveisClu = comPosicao(listaClu, posClu).map((l) => ({ ...l.x, pos: l.pos }));
  return (
    <Painel
      titulo={t("Rankings")}
      descricao={
        tipo === "tecnicos"
          ? t(
              "Pela reputação: o tamanho do clube, os títulos e as campanhas. Você está em {n}º lugar.",
              { n: posTec + 1 },
            )
          : t(
              "Pontos das últimas 5 temporadas: liga (pela força dela), copas, continentais e mundiais. Antes da carreira, vale o tamanho do clube. O seu está em {n}º lugar.",
              { n: posClu + 1 },
            )
      }
    >
      <div className="flex flex-wrap items-end gap-3">
        <SubAbas
          rotulo={t("Ranking de")}
          atual={tipo}
          onMudar={setTipo}
          abas={[
            { id: "tecnicos", nome: t("Técnicos") },
            { id: "clubes", nome: t("Clubes") },
          ]}
        />
        <Campo rotulo={t("Onde")}>
          <select className={estiloCampo} value={pais} onChange={(e) => setPais(e.target.value)}>
            <option value="">{t("Mundo")}</option>
            {paisDoClube && (
              <option value={paisDoClube}>{mundo.pais(paisDoClube)?.nome ?? paisDoClube}</option>
            )}
            {paises
              .filter((x) => x.p !== paisDoClube)
              .map((x) => (
                <option key={x.p} value={x.p}>
                  {x.nome}
                </option>
              ))}
          </select>
        </Campo>
      </div>
      <table className={TABELA.tabela}>
        <thead>
          <tr>
            <th className={`${TABELA.cabeca} w-12`}>#</th>
            <th className={TABELA.cabeca}>{tipo === "tecnicos" ? t("Técnico") : t("Clube")}</th>
            {tipo === "tecnicos" && <th className={TABELA.cabeca}>{t("Clube")}</th>}
            <th className={TABELA.cabecaNum}>
              {tipo === "tecnicos" ? t("Reputação") : t("Pontos")}
            </th>
          </tr>
        </thead>
        <tbody>
          {tipo === "tecnicos"
            ? visiveisTec.map((x) => {
                const clube = mundo.clube(x.clube);
                return (
                  <tr
                    key={`${x.clube}:${x.humano}`}
                    className={`${TABELA.linha} ${x.humano ? `${TABELA.destaque} text-canarinho` : ""}`}
                  >
                    <td className={`${TABELA.celula} tabular-nums`}>{x.pos}º</td>
                    <td className={TABELA.celula}>
                      {x.humano ? t("{nome} (você)", { nome: x.nome }) : x.nome}
                    </td>
                    <td className={TABELA.celula}>
                      <span className="flex items-center gap-1.5">
                        {clube && <Escudo clube={clube} tamanho={16} />}
                        {clube?.nomeCurto ?? x.clube}
                      </span>
                    </td>
                    <td className={TABELA.celulaNum}>
                      {x.reputacao.toFixed(0)}{" "}
                      <span className="text-xs font-normal text-suave">
                        {NOME_DA_FAIXA[faixaDaReputacao(x.reputacao)]}
                      </span>
                    </td>
                  </tr>
                );
              })
            : visiveisClu.map((x) => {
                const clube = mundo.clube(x.id);
                return (
                  <tr
                    key={x.id}
                    className={`${TABELA.linha} ${x.id === c.clube ? `${TABELA.destaque} text-canarinho` : ""}`}
                  >
                    <td className={`${TABELA.celula} tabular-nums`}>{x.pos}º</td>
                    <td className={TABELA.celula}>
                      <span className="flex items-center gap-1.5">
                        {clube && <Escudo clube={clube} tamanho={16} />}
                        {clube?.nome ?? x.id}
                      </span>
                    </td>
                    <td className={TABELA.celulaNum}>{x.pontos.toFixed(1)}</td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </Painel>
  );
}

function PremiosDasLigas({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const { mundo } = montado;
  const ligas = c.premios?.ligas ?? [];
  const minhaLiga = ligas.find((p) =>
    c.competicoes.competicoes[p.competicao]?.participantes.includes(c.clube),
  )?.competicao;
  const opcoes = [...new Set(ligas.map((p) => p.competicao))]
    .map((id) => {
      const comp = mundo.competicao(id);
      const pais = comp?.escopo.tipo === "pais" ? mundo.pais(comp.escopo.pais)?.nome : "";
      return { id, nome: `${pais ? `${pais}: ` : ""}${comp?.nome ?? id}` };
    })
    .sort(
      (a, b) =>
        Number(b.id === minhaLiga) - Number(a.id === minhaLiga) || a.nome.localeCompare(b.nome),
    );
  const [escolha, setEscolha] = useState("");
  // Sem prêmio ainda na liga do técnico, abre na liga mais forte.
  const maisForte = [...ligas].sort((a, b) => b.forcaDaLiga - a.forcaDaLiga)[0]?.competicao;
  const liga = escolha || minhaLiga || maisForte || "";
  const temporadas = ligas.filter((p) => p.competicao === liga);
  const [indice, setIndice] = useState(0);
  const p = temporadas[Math.min(indice, temporadas.length - 1)];
  return (
    <Painel titulo={t("Prêmios da temporada")}>
      <div className="flex flex-wrap items-end gap-3">
        {opcoes.length > 0 && (
          <>
            <Campo rotulo={t("Liga")}>
              <select
                className={estiloCampo}
                value={liga}
                onChange={(e) => {
                  setEscolha(e.target.value);
                  setIndice(0);
                }}
              >
                {opcoes.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </select>
            </Campo>
            {temporadas.length > 1 && (
              <Campo rotulo={t("Temporada")}>
                <select
                  className={estiloCampo}
                  value={indice}
                  onChange={(e) => setIndice(Number(e.target.value))}
                >
                  {temporadas.map((x, i) => (
                    <option key={x.temporada} value={i}>
                      {x.temporada}
                    </option>
                  ))}
                </select>
              </Campo>
            )}
          </>
        )}
      </div>
      {!p ? (
        <p className="text-sm text-suave">
          {t(
            "Os prêmios saem quando a temporada de cada liga termina: Bola de Ouro, Bola de Prata, artilheiro, revelação e técnico da temporada.",
          )}
        </p>
      ) : (
        <PremiosDeUmaLiga c={c} montado={montado} p={p} />
      )}
    </Painel>
  );
}

function Nome({ c, montado, x }: { c: Carreira; montado: MundoMontado; x: Premiado }) {
  const clube = montado.mundo.clube(x.clube);
  return (
    <span className={`flex items-center gap-1.5 ${x.clube === c.clube ? "text-canarinho" : ""}`}>
      {clube && <Escudo clube={clube} tamanho={16} />}
      <span className="font-bold">{x.nome}</span>
      <span className="text-xs text-suave">{clube?.nomeCurto ?? x.clube}</span>
    </span>
  );
}

function PremiosDeUmaLiga({
  c,
  montado,
  p,
}: {
  c: Carreira;
  montado: MundoMontado;
  p: PremiosDaLiga;
}) {
  const linhas: Posicao[] = ["A", "M", "Z", "L", "G"];
  const tecnico = p.tecnico ? montado.mundo.clube(p.tecnico.clube) : undefined;
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <dl className={`flex flex-col gap-3 p-4 text-sm ${BLOCO}`}>
        {montado.mundo.clube(p.tabela[0] ?? "") && (
          <div>
            <dt className="text-xs text-canarinho">{t("Campeão")}</dt>
            <dd className="flex items-center gap-1.5">
              <Escudo clube={montado.mundo.clube(p.tabela[0]!)!} tamanho={16} />
              <span className="font-bold">{montado.mundo.clube(p.tabela[0]!)!.nome}</span>
              {p.tabela.length > 1 && (
                <span className="text-xs text-suave">
                  {t("à frente de {clubes}", {
                    clubes: p.tabela
                      .slice(1, 4)
                      .map((id) => montado.mundo.clube(id)?.nomeCurto ?? id)
                      .join(", "),
                  })}
                </span>
              )}
            </dd>
          </div>
        )}
        {p.craque && (
          <div>
            <dt className="text-xs text-canarinho">{t("Bola de Ouro")}</dt>
            <dd>
              <Nome c={c} montado={montado} x={p.craque} />
            </dd>
          </div>
        )}
        {p.artilheiro && (
          <div>
            <dt className="text-xs text-suave">{t("Artilheiro")}</dt>
            <dd className="flex items-center gap-2">
              <Nome c={c} montado={montado} x={p.artilheiro} />
              <span className="tabular-nums">{t("{n} gols", { n: p.artilheiro.gols ?? 0 })}</span>
            </dd>
          </div>
        )}
        {p.revelacao && (
          <div>
            <dt className="text-xs text-suave">{t("Revelação (até 21 anos)")}</dt>
            <dd>
              <Nome c={c} montado={montado} x={p.revelacao} />
            </dd>
          </div>
        )}
        {p.tecnico && (
          <div>
            <dt className="text-xs text-suave">{t("Técnico da temporada")}</dt>
            <dd className={`flex items-center gap-1.5 ${p.tecnico.humano ? "text-canarinho" : ""}`}>
              {tecnico && <Escudo clube={tecnico} tamanho={16} />}
              <span className="font-bold">
                {p.tecnico.humano ? t("{nome} (você)", { nome: p.tecnico.nome }) : p.tecnico.nome}
              </span>
              <span className="text-xs text-suave">{tecnico?.nomeCurto ?? p.tecnico.clube}</span>
            </dd>
          </div>
        )}
      </dl>
      <div className={`p-4 text-sm ${BLOCO}`}>
        <h3 className="mb-2 font-placar text-lg font-bold">
          {t("Bola de Prata: a seleção da temporada")}
        </h3>
        {!p.selecao.length && (
          <p className="text-xs text-suave">
            {t("Temporada antes da carreira: ficam o campeão, a tabela e o artilheiro de verdade.")}
          </p>
        )}
        <div className="flex flex-col gap-2">
          {linhas.map((pos) => {
            const daLinha = p.selecao.filter((x) => x.posicao === pos);
            if (!daLinha.length) return null;
            return (
              <div key={pos} className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-2">
                <span className="pt-0.5 text-xs text-suave">{NOME_POSICAO[pos]}</span>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {daLinha.map((x) => (
                    <Nome key={x.jogador} c={c} montado={montado} x={x} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MelhoresDoMundo({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const anos = c.premios?.mundo ?? [];
  const [indice, setIndice] = useState(0);
  const ano = anos[Math.min(indice, anos.length - 1)];
  return (
    <Painel
      titulo={t("Melhor do mundo")}
      acao={
        anos.length > 1 && (
          <Campo rotulo={t("Ano")}>
            <select
              className={estiloCampo}
              value={indice}
              onChange={(e) => setIndice(Number(e.target.value))}
            >
              {anos.map((x, i) => (
                <option key={x.ano} value={i}>
                  {x.ano}
                </option>
              ))}
            </select>
          </Campo>
        )
      }
    >
      {!ano ? (
        <p className="text-sm text-suave">
          {t(
            "O melhor do mundo vale pela temporada de agosto a julho, entre os premiados das ligas, pela força da liga e pelos títulos e finais do clube e da seleção (Champions e Copa do Mundo pesam mais): os 100 indicados em 10 de agosto, os 50 em 24, os 30 em 7 de setembro (com a votação de técnicos e capitães, e o seu voto), os finalistas em 5 de outubro e a cerimônia em 26 de outubro.",
          )}
        </p>
      ) : (
        <>
          {(ano.tecnico || ano.revelacao) && (
            <p className="text-sm">
              {ano.tecnico &&
                t("Técnico do ano: {nome}. ", {
                  nome: ano.tecnico.humano ? t("você") : ano.tecnico.nome,
                })}
              {ano.revelacao && t("Revelação do ano: {nome}.", { nome: ano.revelacao.nome })}
            </p>
          )}
          <ol className={`grid gap-x-6 gap-y-1 p-3 text-sm sm:grid-cols-2 ${BLOCO}`}>
            {ano.ranking.map((x, i) => (
              <li key={x.jogador} className="flex items-center gap-2 py-0.5">
                <span className={`w-8 tabular-nums ${i === 0 ? "font-bold text-canarinho" : ""}`}>
                  {i + 1}º
                </span>
                <Nome c={c} montado={montado} x={x} />
                {ano.pontos?.[x.jogador] !== undefined && (
                  <span className="text-xs text-suave">
                    {t("{n} pts", { n: ano.pontos[x.jogador]! })}
                  </span>
                )}
              </li>
            ))}
          </ol>
          <VotosDoMundo ano={ano} montado={montado} />
        </>
      )}
    </Painel>
  );
}

/** Ranking da Fifa das seleções (17e): pontos oficiais no começo e a fórmula da Fifa a cada jogo. */
function RankingDaFifa({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const { mundo } = montado;
  const [todas, setTodas] = useState(false);
  const r = c.rankingFifa;
  const lista = useMemo(
    () =>
      Object.entries(r?.pontos ?? {})
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([pais, pontos], i) => ({ pais, pontos, pos: i + 1 })),
    [r],
  );
  if (!lista.length) return null;
  const minhas = new Set(
    [c.selecao?.pais, mundo.clube(c.clube)?.pais].filter((x): x is string => !!x),
  );
  const visiveis = todas
    ? lista
    : [...lista.slice(0, MOSTRAR), ...lista.slice(MOSTRAR).filter((x) => minhas.has(x.pais))];
  return (
    <Painel
      titulo={t("Ranking da Fifa")}
      descricao={t(
        "Começa com os pontos oficiais e anda a cada jogo de seleção, pela fórmula da Fifa: amistoso pesa pouco, Copa do Mundo pesa muito, e ganhar de quem está acima vale mais. A seta compara com o começo do mês.",
      )}
      acao={
        <button type="button" className={BOTAO_PEQUENO} onClick={() => setTodas((x) => !x)}>
          {todas ? t("Só as primeiras") : t("Todas as seleções")}
        </button>
      }
    >
      <table className={TABELA.tabela}>
        <thead>
          <tr>
            <th className={`${TABELA.cabeca} w-12`}>#</th>
            <th className={`${TABELA.cabeca} w-12`} />
            <th className={TABELA.cabeca}>{t("Seleção")}</th>
            <th className={TABELA.cabecaNum}>{t("Pontos")}</th>
          </tr>
        </thead>
        <tbody>
          {visiveis.map((x) => {
            const antes = r?.posicoesDoMes?.[x.pais];
            const mudou = antes ? antes - x.pos : 0;
            return (
              <tr
                key={x.pais}
                className={`${TABELA.linha} ${minhas.has(x.pais) ? `${TABELA.destaque} text-canarinho` : ""}`}
              >
                <td className={`${TABELA.celula} tabular-nums`}>{x.pos}º</td>
                <td className={`${TABELA.celula} text-xs tabular-nums`}>
                  {mudou > 0 ? (
                    <span className="text-[#5fd38a]">▲{mudou}</span>
                  ) : mudou < 0 ? (
                    <span className="text-[#ff7b7b]">▼{-mudou}</span>
                  ) : (
                    <span className="text-suave">=</span>
                  )}
                </td>
                <td className={TABELA.celula}>{mundo.pais(x.pais)?.nome ?? x.pais}</td>
                <td className={TABELA.celulaNum}>{x.pontos.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Painel>
  );
}

/** Recordes da carreira (17j): o técnico em geral e cada clube ou seleção que ele treinou. */
function RecordesDaCarreira({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const { mundo } = montado;
  const rec = recordesDe(c);
  const chaves = Object.keys(rec.times);
  const [qual, setQual] = useState<string>("tecnico");
  const time: RecordesDoTime = qual === "tecnico" ? rec.tecnico : (rec.times[qual] ?? rec.tecnico);
  const nome = (id: string) => mundo.clube(id)?.nomeCurto ?? mundo.pais(id)?.nome ?? id;
  const jogo = (j: JogoMarcante | undefined) =>
    j
      ? t("{placar} contra o {adversario}, {data}", {
          placar: `${j.placar[0]} x ${j.placar[1]}`,
          adversario: nome(j.adversario),
          data: dataCurta(j.data),
        })
      : "—";
  const aproveitamento = time.jogos
    ? Math.round(((time.vitorias * 3 + time.empates) / (time.jogos * 3)) * 100)
    : 0;
  const linha = (rotulo: string, valor: string) => (
    <div className="flex justify-between gap-4 border-t border-white/5 py-1.5 first:border-t-0">
      <span className="text-suave">{rotulo}</span>
      <span className="text-right">{valor}</span>
    </div>
  );
  const serie = (n: number, atual: number) =>
    n === 1
      ? t("1 jogo (agora: {atual})", { atual })
      : t("{n} jogos (agora: {atual})", { n, atual });
  const jogadores = Object.entries(time.jogadores ?? {});
  const artilheiros = [...jogadores].sort((a, b) => b[1].gols - a[1].gols).slice(0, 5);
  const maisJogos = [...jogadores].sort((a, b) => b[1].jogos - a[1].jogos).slice(0, 5);
  return (
    <Painel titulo={t("Recordes")}>
      {chaves.length > 0 && (
        <SubAbas
          rotulo={t("Recordes de")}
          atual={qual}
          onMudar={setQual}
          abas={[
            { id: "tecnico", nome: t("Técnico") },
            ...chaves.map((k) => ({ id: k, nome: nome(k) })),
          ]}
        />
      )}
      {!time.jogos ? (
        <p className="text-sm text-suave">
          {t("Os recordes começam a contar no primeiro jogo oficial.")}
        </p>
      ) : (
        <div className="grid items-start gap-4 text-sm md:grid-cols-2">
          <div className={`px-4 py-2 ${BLOCO}`}>
            {linha(
              t("Jogos"),
              t("{j} ({v} V, {e} E, {d} D)", {
                j: time.jogos,
                v: time.vitorias,
                e: time.empates,
                d: time.derrotas,
              }),
            )}
            {linha(t("Aproveitamento"), `${aproveitamento}%`)}
            {linha(
              t("Gols"),
              t("{pro} marcados, {contra} sofridos", {
                pro: time.golsPro,
                contra: time.golsContra,
              }),
            )}
            {linha(t("Maior vitória"), jogo(time.maiorVitoria))}
            {linha(t("Pior derrota"), jogo(time.piorDerrota))}
            {linha(t("Mais gols num jogo"), jogo(time.maisGols))}
            {linha(t("Maior série invicta"), serie(time.invicto.maior, time.invicto.atual))}
            {linha(
              t("Mais vitórias seguidas"),
              serie(time.vitoriasSeguidas.maior, time.vitoriasSeguidas.atual),
            )}
            {time.maiorContratacao &&
              linha(
                t("Contratação mais cara"),
                t("{jogador}, {valor}", {
                  jogador: time.maiorContratacao.nome,
                  valor: dinheiro(time.maiorContratacao.valor),
                }),
              )}
            {time.maiorVenda &&
              linha(
                t("Maior venda"),
                t("{jogador}, {valor}", {
                  jogador: time.maiorVenda.nome,
                  valor: dinheiro(time.maiorVenda.valor),
                }),
              )}
          </div>
          {jogadores.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              <div className={`p-4 ${BLOCO}`}>
                <h3 className="mb-1 font-placar text-lg font-bold">{t("Artilheiros")}</h3>
                <ol className="list-decimal pl-5">
                  {artilheiros.map(([id, j]) => (
                    <li key={id}>
                      {j.nome} <b>{j.gols}</b>
                    </li>
                  ))}
                </ol>
              </div>
              <div className={`p-4 ${BLOCO}`}>
                <h3 className="mb-1 font-placar text-lg font-bold">{t("Mais jogos")}</h3>
                <ol className="list-decimal pl-5">
                  {maisJogos.map(([id, j]) => (
                    <li key={id}>
                      {j.nome} <b>{j.jogos}</b>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      )}
    </Painel>
  );
}
