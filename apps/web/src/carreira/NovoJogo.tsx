/**
 * Novo jogo: o nome do técnico e o clube. A carreira começa na pré-temporada do país do clube,
 * com o banco oficial e as edições do editor que valem agora.
 */
import { useMemo, useRef, useState } from "react";
import {
  conferirNome,
  DIAS_PRE_TEMPORADA,
  NOME_MAXIMO,
  dataPorExtenso,
  inicioDaCarreira,
  mundoDoBanco,
  nomeTemporada,
  novaCarreira,
  type Carreira,
  type ProblemaNoNome,
} from "@newbras/engine";
import type { Clube } from "@newbras/data";
import { Escudo } from "../components/Escudo";
import { BLOCO, Numero, PAINEL } from "../components/Painel";
import { materialDaCarta } from "./CartaDoJogador";
import { gruposDoPais, procurar } from "../editor/indices";
import { Botao, Campo, estiloCampo } from "../editor/ui";
import { useEditor } from "../editor/useEditor";
import { novoId } from "./salvamentos";
import { TelaDeEspera } from "./TelaDeEspera";
import { t, locale } from "@newbras/textos";

const ESTRELAS = ["", t("Municipal"), t("Estadual"), t("Nacional"), t("Continental"), t("Mundial")];

const AVISO_DO_NOME: Readonly<Record<ProblemaNoNome, string>> = {
  vazio: t("Escreva seu nome para começar."),
  curto: t("O nome precisa de pelo menos 2 letras."),
  longo: t("O nome é longo demais."),
  caracteres: t("Use só letras, espaços, hífen e apóstrofo."),
  ofensivo: t("Esse nome não pode ser usado. Escolha outro, sem ofensas nem palavrões."),
};

export function NovoJogo({
  onBack,
  onComecar,
}: {
  onBack: () => void;
  onComecar: (c: Carreira) => void;
}) {
  const ed = useEditor();
  const [tecnico, setTecnico] = useState("");
  // Tentou começar sem nome: o aviso aparece no campo (o de nome ofensivo aparece ao digitar).
  const [tentou, setTentou] = useState(false);
  const campoDoNome = useRef<HTMLInputElement>(null);
  const [pais, setPais] = useState("BRA");
  // Liga escolhida no país ("" = todas); começa na 1ª divisão.
  const [liga, setLiga] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [clubeId, setClubeId] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);

  const indices = ed.indices;
  const banco = ed.banco;
  // Só clubes com elenco para jogar, agrupados por liga (da 1ª divisão para baixo).
  const grupos = useMemo(
    () =>
      banco && indices
        ? gruposDoPais(banco, indices, pais)
            .map((g) => ({
              ...g,
              clubes: g.clubes.filter(
                (c) =>
                  (indices.jogadoresDoClube.get(c.id) ?? []).filter((j) => !j.base).length >= 11,
              ),
            }))
            .filter((g) => g.clubes.length)
        : [],
    [banco, indices, pais],
  );
  const ligaAtual = liga ?? grupos[0]?.id ?? "";
  const clubesDoPais = useMemo(
    () =>
      (ligaAtual ? grupos.filter((g) => g.id === ligaAtual) : grupos)
        .flatMap((g) => g.clubes)
        .sort((a, b) => b.nivel - a.nivel || a.nome.localeCompare(b.nome, "pt-BR")),
    [grupos, ligaAtual],
  );
  const achados = useMemo(
    () => (banco && busca.trim() ? procurar(banco, busca, 10).clubes : []),
    [banco, busca],
  );

  if (!banco || !indices)
    return <TelaDeEspera titulo={t("Novo jogo")} carga={ed.carga} onBack={onBack} />;

  const clube = clubeId ? indices.clubePorId.get(clubeId) : undefined;
  const paisDoClube = clube ? banco.paises.find((p) => p.codigo === clube.pais) : undefined;
  const inicio = paisDoClube ? inicioDaCarreira(paisDoClube, ed.dataReferencia) : null;
  const elenco = clube ? (indices.jogadoresDoClube.get(clube.id) ?? []).filter((j) => !j.base) : [];
  const craques = [...elenco].sort((a, b) => b.forca - a.forca).slice(0, 5);
  const media = elenco.length
    ? Math.round(
        [...elenco]
          .sort((a, b) => b.forca - a.forca)
          .slice(0, 11)
          .reduce((s, j) => s + j.forca, 0) / Math.min(11, elenco.length),
      )
    : 0;

  const problema = conferirNome(tecnico);
  const aviso =
    problema && (tentou || problema === "ofensivo" || problema === "caracteres")
      ? AVISO_DO_NOME[problema]
      : null;

  const comecar = () => {
    if (!clube || preparando) return;
    if (problema) {
      setTentou(true);
      campoDoNome.current?.focus();
      campoDoNome.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    setPreparando(true);
    // Montar as competições do mundo inteiro leva um ou dois segundos: a tela avisa antes.
    setTimeout(() => {
      const id = novoId();
      onComecar(
        novaCarreira(mundoDoBanco(banco), {
          id,
          semente: id,
          tecnico: tecnico.trim(),
          clube: clube.id,
          referencia: ed.dataReferencia,
          versaoBanco: banco.meta.versao,
          ...(ed.edicoes > 0 && ed.patch ? { patch: ed.patch } : {}),
        }),
      );
    }, 30);
  };

  const escolher = (c: Clube) => {
    setClubeId(c.id);
    setBusca("");
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-4 p-4 lg:p-6">
      <header className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${PAINEL}`}>
        <div>
          <h1 className="font-placar text-5xl leading-none font-extrabold">{t("Novo jogo")}</h1>
          <p className="mt-1 text-sm text-suave">
            {t(
              "Escolha seu nome e o clube. A carreira começa na pré-temporada do país do clube, {diasPreTemporada} dias antes da estreia.",
              { diasPreTemporada: DIAS_PRE_TEMPORADA },
            )}
          </p>
        </div>
        <Botao onClick={onBack}>{t("Voltar ao menu")}</Botao>
      </header>

      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <section className={`flex flex-col gap-4 p-4 md:p-5 ${PAINEL}`}>
          <div className="flex flex-col gap-1.5">
            <h2 className="font-placar text-2xl font-bold">{t("Seu nome")}</h2>
            <input
              ref={campoDoNome}
              className={`${estiloCampo} ${aviso ? "border-red-400!" : ""}`}
              value={tecnico}
              maxLength={NOME_MAXIMO}
              required
              aria-invalid={!!aviso}
              aria-describedby="aviso-do-nome"
              aria-label={t("Seu nome (técnico)")}
              placeholder={t("Ex.: Guilherme")}
              onChange={(e) => setTecnico(e.target.value)}
            />
            <p id="aviso-do-nome" role="alert" className="text-sm text-red-300 empty:hidden">
              {aviso}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="font-placar text-2xl font-bold">{t("Seu clube")}</h2>
            <input
              className={estiloCampo}
              value={busca}
              aria-label={t("Procurar clube")}
              placeholder={t("Procurar: São Paulo, Barcelona, Ribeirão Preto…")}
              onChange={(e) => setBusca(e.target.value)}
            />
            {achados.length > 0 ? (
              <ListaClubes clubes={achados} onEscolher={escolher} selecionado={clubeId} />
            ) : (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Campo rotulo={t("País")}>
                    <select
                      className={estiloCampo}
                      value={pais}
                      onChange={(e) => {
                        setPais(e.target.value);
                        setLiga(null);
                      }}
                    >
                      {indices.paises.map((p) => (
                        <option key={p.codigo} value={p.codigo}>
                          {p.nome} ({p.clubes})
                        </option>
                      ))}
                    </select>
                  </Campo>
                  {grupos.length > 1 && (
                    <Campo rotulo={t("Liga")}>
                      <select
                        className={estiloCampo}
                        value={ligaAtual}
                        onChange={(e) => setLiga(e.target.value)}
                      >
                        {grupos.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.nome} ({g.clubes.length})
                          </option>
                        ))}
                        <option value="">
                          {t("Todas as ligas ({grupos})", {
                            grupos: grupos.reduce((s, g) => s + g.clubes.length, 0),
                          })}
                        </option>
                      </select>
                    </Campo>
                  )}
                </div>
                <ListaClubes clubes={clubesDoPais} onEscolher={escolher} selecionado={clubeId} />
              </>
            )}
          </div>
        </section>

        <section
          className={`relative flex min-h-[32rem] flex-col gap-4 overflow-hidden p-4 md:sticky md:top-6 md:p-6 ${PAINEL}`}
        >
          {clube && inicio && paisDoClube ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-35"
                style={{
                  background: `radial-gradient(ellipse at 20% 0%, ${clube.cores.primaria}, transparent 70%)`,
                }}
              />
              <div className="relative flex items-center gap-4">
                <Escudo clube={clube} tamanho={92} relevo />
                <div className="min-w-0">
                  <p className="truncate font-placar text-4xl leading-none font-bold">
                    {clube.nome}
                  </p>
                  <p className="mt-1.5 text-sm text-suave">
                    {paisDoClube.nome} · {ESTRELAS[clube.reputacao]}{" "}
                    <span className="text-canarinho" aria-hidden="true">
                      {"★".repeat(clube.reputacao)}
                    </span>
                    <span className="text-white/20" aria-hidden="true">
                      {"★".repeat(5 - clube.reputacao)}
                    </span>
                  </p>
                </div>
              </div>
              <div className="relative grid grid-cols-2 gap-2 lg:grid-cols-4">
                <Numero rotulo={t("Média dos 11 melhores")} valor={String(media)} />
                <Numero rotulo={t("Jogadores")} valor={String(elenco.length)} />
                <Numero
                  rotulo={t("Estádio")}
                  valor={clube.estadio.capacidade.toLocaleString(locale())}
                />
                <Numero rotulo={t("Temporada")} valor={nomeTemporada(paisDoClube, inicio)} />
              </div>
              <p className="relative text-sm text-suave">
                {t("Começa em {data}, no {estadio}.", {
                  data: dataPorExtenso(inicio),
                  estadio: clube.estadio.nome,
                })}
              </p>
              <div className={`relative p-3 ${BLOCO}`}>
                <h3 className="mb-1 font-placar text-xl font-bold">{t("Destaques do elenco")}</h3>
                <ul className="text-sm">
                  {craques.map((j) => {
                    const m = materialDaCarta(j.forca);
                    return (
                      <li
                        key={j.id}
                        className="flex items-center gap-3 border-t border-white/5 py-1.5 first:border-t-0"
                      >
                        <span
                          className="grid h-8 w-10 shrink-0 place-items-center rounded-md font-placar text-lg font-black"
                          style={{ background: m.fundo, color: m.tinta }}
                        >
                          {j.forca}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-bold">{j.nome}</span>
                        <span className="text-xs text-suave">
                          {j.posicoesCampo?.join(", ") ?? j.posicao}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              {ed.edicoes > 0 && (
                <p className="relative text-xs text-suave">
                  {t(
                    "As {edicoes} edições do Editor de Equipes entram nesta carreira (e ficam guardadas nela).",
                    { edicoes: ed.edicoes },
                  )}
                </p>
              )}
              <Botao
                variante={problema ? "secundario" : "primario"}
                className="relative mt-auto py-3! text-lg!"
                onClick={comecar}
              >
                {preparando
                  ? t("Preparando as ligas do mundo inteiro…")
                  : problema
                    ? t("Escreva seu nome para começar")
                    : t("Começar a carreira no {nomeCurto}", { nomeCurto: clube.nomeCurto })}
              </Botao>
            </>
          ) : (
            <div className="m-auto flex flex-col items-center gap-3 text-center">
              <span
                aria-hidden="true"
                className="grid h-20 w-20 place-items-center rounded-full border-2 border-dashed border-white/15 font-placar text-3xl text-white/25"
              >
                ?
              </span>
              <p className="font-placar text-2xl font-bold">{t("Qual vai ser o seu clube?")}</p>
              <p className="max-w-xs text-sm text-suave">
                {t("Escolha um clube na lista ao lado.")}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ListaClubes({
  clubes,
  selecionado,
  onEscolher,
}: {
  clubes: readonly Clube[];
  selecionado: string | null;
  onEscolher: (c: Clube) => void;
}) {
  return (
    <ul className="flex max-h-[30rem] flex-col gap-1 overflow-y-auto rounded-xl border border-white/5 bg-fundo/50 p-1.5">
      {clubes.map((c) => {
        const ativo = selecionado === c.id;
        return (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={ativo}
              className={`flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-left text-sm ${
                ativo
                  ? "border-canarinho/70 bg-canarinho/10"
                  : "border-transparent hover:border-white/10 hover:bg-white/[0.04]"
              }`}
              onClick={() => onEscolher(c)}
            >
              <Escudo clube={c} tamanho={28} />
              <span className={`min-w-0 flex-1 truncate ${ativo ? "font-bold" : ""}`}>
                {c.nome}
              </span>
              <span className="flex w-24 items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-canarinho/60 to-canarinho"
                    style={{ width: `${Math.max(5, Math.min(100, (c.nivel - 40) * 1.8))}%` }}
                  />
                </span>
                <span className="w-6 text-right font-placar text-base font-bold tabular-nums">
                  {c.nivel}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
