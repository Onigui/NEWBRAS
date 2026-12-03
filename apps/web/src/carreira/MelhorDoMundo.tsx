/**
 * Melhor do mundo (17e): a edição em andamento na aba Prêmios (as listas que encolhem, a votação
 * do técnico e a lista vazada) e a cerimônia, uma cena por cima da tela que revela do 10º ao 1º,
 * com a revelação e o técnico do ano. Sempre com "Pular"; com menos movimento, sem animação.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  dataCurta,
  datasDoMelhorDoMundo,
  type Carreira,
  type EdicaoDoMundo,
  type MelhorDoMundo,
  type Premiado,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { usePreferencias } from "../opcoes/preferencias";
import type { MundoMontado } from "./useCarreira";

const chip = (ativa: boolean) =>
  `rounded px-2 py-0.5 text-xs ${ativa ? "bg-canarinho font-bold text-black" : "border border-placar-borda hover:border-canarinho"}`;

const emOrdemAlfabetica = (lista: readonly Premiado[]) =>
  [...lista].sort((a, b) => a.nome.localeCompare(b.nome));

function NomeDoPremiado({
  c,
  montado,
  x,
  grande = false,
}: {
  c: Carreira;
  montado: MundoMontado;
  x: Premiado;
  grande?: boolean;
}) {
  const clube = montado.mundo.clube(x.clube);
  const meu = montado.mundo.jogador(x.jogador)?.clube === c.clube;
  return (
    <span className={`flex min-w-0 items-center gap-1.5 ${meu ? "text-canarinho" : ""}`}>
      {clube && <Escudo clube={clube} tamanho={grande ? 22 : 16} />}
      <span className="truncate font-bold">{x.nome}</span>
      <span className="shrink-0 text-xs text-suave">{clube?.nomeCurto ?? x.clube}</span>
    </span>
  );
}

/** A edição do ano: linha do tempo, a lista escolhida, a votação e o boato. */
export function EdicaoDoMelhorDoMundo({
  c,
  montado,
  edicao,
  mudar,
  onVerCerimonia,
  votar,
}: {
  c: Carreira;
  montado: MundoMontado;
  edicao: EdicaoDoMundo;
  mudar: (f: (c: Carreira) => Carreira) => void;
  onVerCerimonia: () => void;
  votar: (c: Carreira, ids: readonly string[]) => Carreira;
}) {
  const [indice, setIndice] = useState(edicao.listas.length - 1);
  const lista = edicao.listas[Math.min(indice, edicao.listas.length - 1)];
  const votacaoAberta = edicao.listas.length >= 3 && !edicao.apuracao;
  const nome = (id: string) => montado.mundo.jogador(id)?.nome ?? id;
  const etapas: { rotulo: string; data: string | undefined; feita: boolean }[] = [
    { rotulo: t("100 indicados"), data: edicao.listas[0]?.data, feita: !!edicao.listas[0] },
    { rotulo: t("50"), data: edicao.listas[1]?.data, feita: !!edicao.listas[1] },
    { rotulo: t("30 e votação"), data: edicao.listas[2]?.data, feita: !!edicao.listas[2] },
    { rotulo: t("Finalistas"), data: edicao.listas[3]?.data, feita: !!edicao.listas[3] },
    { rotulo: t("Lista vazada"), data: edicao.vazada?.data, feita: !!edicao.vazada },
    { rotulo: t("Cerimônia"), data: edicao.cerimonia?.data, feita: !!edicao.cerimonia },
  ];
  return (
    <section className="flex flex-col gap-3 rounded-md border border-placar-borda bg-black/15 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-placar text-2xl font-bold">
          {t("Melhor do mundo {ano}", { ano: edicao.ano })}
        </h2>
        {edicao.cerimonia && (
          <button
            type="button"
            className="rounded bg-canarinho px-3 py-1 text-sm font-bold text-black"
            onClick={onVerCerimonia}
          >
            {edicao.cerimonia.vista ? t("Rever a cerimônia") : t("Assistir à cerimônia")}
          </button>
        )}
      </div>
      <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label={t("Etapas")}>
        {etapas.map((e) => (
          <li key={e.rotulo} className={e.feita ? "text-cal" : "text-suave/60"}>
            <span className={e.feita ? "text-canarinho" : ""}>{e.feita ? "●" : "○"}</span>{" "}
            {e.rotulo}
            {e.data ? ` (${dataCurta(e.data)})` : ""}
          </li>
        ))}
      </ol>

      {votacaoAberta && (
        <Votacao
          c={c}
          montado={montado}
          trinta={edicao.listas[2]!.jogadores}
          voto={edicao.voto}
          onVotar={(ids) => mudar((x) => votar(x, ids))}
        />
      )}
      {!votacaoAberta && edicao.voto && (
        <p className="text-sm">
          {t("Seu voto: 1º {a}, 2º {b}, 3º {c}.", {
            a: nome(edicao.voto[0] ?? ""),
            b: nome(edicao.voto[1] ?? ""),
            c: nome(edicao.voto[2] ?? ""),
          })}
        </p>
      )}

      {edicao.vazada && !edicao.cerimonia && (
        <div className="rounded border border-dashed border-[#7cc4f5]/60 p-2">
          <p className="mb-1 text-sm font-bold text-[#7cc4f5]">
            {t("Boato: a ordem que o {veiculo} diz ter ({data})", {
              veiculo: edicao.vazada.veiculo,
              data: dataCurta(edicao.vazada.data),
            })}
          </p>
          <p className="mb-1 text-xs text-suave">
            {t("Pode estar certa, meio certa ou toda errada: só a cerimônia confirma.")}
          </p>
          <ol className="grid gap-x-4 text-sm sm:grid-cols-2">
            {edicao.vazada.jogadores.map((id, i) => (
              <li key={id} className="flex gap-2">
                <span className="w-7 tabular-nums text-suave">{i + 1}º</span>
                {nome(id)}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="flex flex-wrap gap-1">
        {edicao.listas.map((l, i) => (
          <button
            key={l.tamanho}
            type="button"
            className={chip(i === indice)}
            onClick={() => setIndice(i)}
          >
            {l.tamanho === 3 ? t("Finalistas") : t("Os {n}", { n: l.jogadores.length })}
          </button>
        ))}
      </div>
      {lista && (
        <>
          <p className="text-xs text-suave">
            {t("Em ordem alfabética: a ordem só sai na cerimônia. Do seu elenco, em amarelo.")}
          </p>
          <ul className="grid gap-x-4 gap-y-0.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {emOrdemAlfabetica(lista.jogadores).map((x) => (
              <li key={x.jogador} className="min-w-0">
                <NomeDoPremiado c={c} montado={montado} x={x} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** O técnico escolhe o top 3 entre os 30: clica na ordem (1º, 2º, 3º); clicar de novo tira. */
function Votacao({
  c,
  montado,
  trinta,
  voto,
  onVotar,
}: {
  c: Carreira;
  montado: MundoMontado;
  trinta: readonly Premiado[];
  voto: readonly string[] | undefined;
  onVotar: (ids: readonly string[]) => void;
}) {
  const [editando, setEditando] = useState(!voto);
  const [escolha, setEscolha] = useState<string[]>(voto ? [...voto] : []);
  const nome = (id: string) => montado.mundo.jogador(id)?.nome ?? id;
  if (!editando && voto)
    return (
      <div className="flex flex-wrap items-center gap-2 rounded bg-white/5 p-2 text-sm">
        <span>
          {t("Seu voto: 1º {a}, 2º {b}, 3º {c}.", {
            a: nome(voto[0] ?? ""),
            b: nome(voto[1] ?? ""),
            c: nome(voto[2] ?? ""),
          })}
        </span>
        <button
          type="button"
          className="rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-canarinho"
          onClick={() => setEditando(true)}
        >
          {t("Trocar o voto")}
        </button>
      </div>
    );
  const alternar = (id: string) =>
    setEscolha((e) => (e.includes(id) ? e.filter((x) => x !== id) : e.length < 3 ? [...e, id] : e));
  return (
    <div className="flex flex-col gap-2 rounded border border-canarinho/50 bg-canarinho/5 p-2">
      <p className="text-sm font-bold">{t("Seu voto no melhor do mundo")}</p>
      <p className="text-xs text-suave">
        {t(
          "Técnicos e capitães das seleções votam, e você também: escolha seu 1º, 2º e 3º lugar entre os 30 (5, 3 e 1 ponto). O capitão do seu time vota sozinho. O voto pesa pouco: ganha quem foi melhor de verdade.",
        )}
      </p>
      <div className="flex flex-wrap gap-2 text-sm">
        {[0, 1, 2].map((k) => (
          <span
            key={k}
            className={`min-w-40 rounded border px-2 py-1 ${escolha[k] ? "border-canarinho" : "border-dashed border-placar-borda text-suave"}`}
          >
            {k + 1}º {escolha[k] ? nome(escolha[k]!) : t("(escolha)")}
          </span>
        ))}
      </div>
      <ul className="grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {emOrdemAlfabetica(trinta).map((x) => {
          const pos = escolha.indexOf(x.jogador);
          return (
            <li key={x.jogador}>
              <button
                type="button"
                aria-pressed={pos >= 0}
                onClick={() => alternar(x.jogador)}
                className={`flex w-full items-center gap-2 rounded px-1.5 py-0.5 text-left ${pos >= 0 ? "bg-canarinho/20 ring-1 ring-inset ring-canarinho" : "hover:bg-white/5"}`}
              >
                <span className="w-6 shrink-0 text-xs font-bold text-canarinho">
                  {pos >= 0 ? `${pos + 1}º` : ""}
                </span>
                <NomeDoPremiado c={c} montado={montado} x={x} />
              </button>
            </li>
          );
        })}
      </ul>
      <div>
        <button
          type="button"
          disabled={escolha.length !== 3}
          className="rounded bg-canarinho px-3 py-1 text-sm font-bold text-black disabled:opacity-40"
          onClick={() => {
            onVotar(escolha);
            setEditando(false);
          }}
        >
          {t("Confirmar o voto")}
        </button>
      </div>
    </div>
  );
}

/** Quem votou em quem (depois da cerimônia). */
export function VotosDoMundo({ ano, montado }: { ano: MelhorDoMundo; montado: MundoMontado }) {
  if (!ano.votos?.length) return null;
  const nome = (id: string) => montado.mundo.jogador(id)?.nome ?? id;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-suave hover:text-cal">
        {t("Quem votou em quem ({n} votos)", { n: ano.votos.length })}
      </summary>
      <table className="mt-1 w-full max-w-3xl text-xs">
        <thead className="text-left text-suave">
          <tr>
            <th className="py-0.5 pr-2">{t("Quem votou")}</th>
            <th className="py-0.5 pr-2">{t("Seleção")}</th>
            <th className="py-0.5 pr-2">1º</th>
            <th className="py-0.5 pr-2">2º</th>
            <th className="py-0.5 pr-2">3º</th>
          </tr>
        </thead>
        <tbody>
          {ano.votos.map((v, i) => (
            <tr key={i} className={`border-b border-white/5 ${v.humano ? "text-canarinho" : ""}`}>
              <td className="py-0.5 pr-2">
                {v.nome}{" "}
                <span className="text-suave">
                  ({v.papel === "tecnico" ? t("técnico") : t("capitão")})
                </span>
              </td>
              <td className="py-0.5 pr-2 text-suave">
                {v.pais ? (montado.mundo.pais(v.pais)?.nome ?? v.pais) : t("seu clube")}
              </td>
              {[0, 1, 2].map((k) => (
                <td key={k} className="py-0.5 pr-2">
                  {nome(v.votos[k] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

type Passo =
  | { tipo: "abertura" }
  | { tipo: "revelacao" }
  | { tipo: "tecnico" }
  | { tipo: "posicao"; i: number }
  | { tipo: "finalistas" }
  | { tipo: "fim" };

/** Quanto cada passo fica na tela antes de seguir sozinho (ms). */
function duracao(p: Passo): number {
  if (p.tipo === "posicao") return p.i === 0 ? 5200 : p.i <= 2 ? 3000 : 1900;
  if (p.tipo === "abertura") return 2600;
  if (p.tipo === "finalistas") return 3400;
  return 3000;
}

/** A cerimônia: do 10º ao 1º, com a revelação e o técnico do ano antes. */
export function CerimoniaDoMundo({
  c,
  montado,
  ano,
  onFechar,
}: {
  c: Carreira;
  montado: MundoMontado;
  ano: MelhorDoMundo;
  onFechar: () => void;
}) {
  const parado = usePreferencias().menosMovimento;
  const passos = useMemo<Passo[]>(() => {
    const dez = Math.min(10, ano.ranking.length);
    return [
      { tipo: "abertura" },
      ...(ano.revelacao ? [{ tipo: "revelacao" } as const] : []),
      ...(ano.tecnico ? [{ tipo: "tecnico" } as const] : []),
      ...Array.from({ length: Math.max(0, dez - 3) }, (_, k) => ({
        tipo: "posicao" as const,
        i: dez - 1 - k,
      })),
      { tipo: "finalistas" },
      ...[2, 1, 0]
        .filter((i) => i < ano.ranking.length)
        .map((i) => ({ tipo: "posicao" as const, i })),
      { tipo: "fim" },
    ];
  }, [ano]);
  const [k, setK] = useState(0);
  const passo = passos[Math.min(k, passos.length - 1)]!;
  const seguir = useCallback(() => setK((x) => Math.min(x + 1, passos.length - 1)), [passos]);
  const pular = useCallback(() => setK(passos.length - 1), [passos]);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    botao.current?.focus();
  }, [k]);
  useEffect(() => {
    if (passo.tipo === "fim") return;
    const id = window.setTimeout(seguir, duracao(passo));
    return () => window.clearTimeout(id);
  }, [passo, seguir]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") (passo.tipo === "fim" ? onFechar : pular)();
      else if (e.key === "ArrowRight") seguir();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [passo, pular, seguir, onFechar]);

  const meu = (x: Premiado) => montado.mundo.jogador(x.jogador)?.clube === c.clube;
  const anima = parado ? "" : "comemoracao-sobe";
  return (
    <div
      className="comemoracao fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden p-6"
      style={{
        background:
          "radial-gradient(ellipse at 50% 18%, #f4c43033, transparent 55%), radial-gradient(circle at 50% 110%, #1b3a5a, #070d14 70%)",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t("Cerimônia do melhor do mundo {ano}", { ano: ano.ano })}
    >
      <p className="absolute top-5 font-placar text-sm tracking-wide text-canarinho/80">
        {t("Melhor do mundo {ano}", { ano: ano.ano })}
      </p>
      <div
        key={k}
        className={`flex w-full max-w-3xl flex-col items-center gap-4 text-center ${anima}`}
      >
        {passo.tipo === "abertura" && (
          <>
            <BolaDeOuro />
            <h2 className="font-placar text-5xl font-black">
              {t("Melhor do mundo {ano}", { ano: ano.ano })}
            </h2>
            <p className="text-lg text-suave">
              {t("Técnicos e capitães votaram. Do 10º ao 1º, quem foi o melhor do ano.")}
            </p>
          </>
        )}
        {passo.tipo === "revelacao" && ano.revelacao && (
          <Destaque
            rotulo={t("Revelação do ano")}
            x={ano.revelacao}
            montado={montado}
            meu={meu(ano.revelacao)}
          />
        )}
        {passo.tipo === "tecnico" && ano.tecnico && (
          <>
            <p className="font-placar text-2xl text-canarinho">{t("Técnico do ano")}</p>
            {montado.mundo.clube(ano.tecnico.clube) && (
              <Escudo clube={montado.mundo.clube(ano.tecnico.clube)!} tamanho={84} />
            )}
            <p
              className={`font-placar text-5xl font-black ${ano.tecnico.humano ? "text-canarinho" : ""}`}
            >
              {ano.tecnico.humano ? t("Você!") : ano.tecnico.nome}
            </p>
            <p className="text-lg text-suave">
              {montado.mundo.clube(ano.tecnico.clube)?.nome ?? ano.tecnico.clube}
            </p>
          </>
        )}
        {passo.tipo === "posicao" && ano.ranking[passo.i] && (
          <Destaque
            rotulo={passo.i === 0 ? t("O melhor do mundo") : t("{n}º lugar", { n: passo.i + 1 })}
            x={ano.ranking[passo.i]!}
            montado={montado}
            meu={meu(ano.ranking[passo.i]!)}
            pontos={ano.pontos?.[ano.ranking[passo.i]!.jogador]}
            vencedor={passo.i === 0}
          />
        )}
        {passo.tipo === "finalistas" && (
          <>
            <p className="font-placar text-2xl text-canarinho">{t("Os finalistas")}</p>
            <div className="flex flex-wrap justify-center gap-4">
              {emOrdemAlfabetica(ano.ranking.slice(0, 3)).map((x) => {
                const clube = montado.mundo.clube(x.clube);
                return (
                  <div
                    key={x.jogador}
                    className={`flex w-44 flex-col items-center gap-2 rounded-md border-2 bg-black/30 p-3 ${meu(x) ? "border-canarinho" : "border-placar-borda"}`}
                  >
                    {clube && <Escudo clube={clube} tamanho={56} />}
                    <span className="font-placar text-xl font-bold">{x.nome}</span>
                    <span className="text-xs text-suave">{clube?.nomeCurto}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-lg text-suave">{t("E o melhor do mundo é...")}</p>
          </>
        )}
        {passo.tipo === "fim" && (
          <>
            <p className="font-placar text-3xl font-black text-canarinho">
              {t("Os 10 melhores do mundo de {ano}", { ano: ano.ano })}
            </p>
            <ol className="grid w-full gap-x-6 gap-y-1 text-left sm:grid-cols-2">
              {ano.ranking.slice(0, 10).map((x, i) => (
                <li key={x.jogador} className="flex items-center gap-2">
                  <span
                    className={`w-8 shrink-0 tabular-nums ${i === 0 ? "font-bold text-canarinho" : "text-suave"}`}
                  >
                    {i + 1}º
                  </span>
                  <NomeDoPremiado c={c} montado={montado} x={x} grande />
                </li>
              ))}
            </ol>
            <p className="text-sm text-suave">
              {[
                ano.revelacao && t("Revelação do ano: {nome}.", { nome: ano.revelacao.nome }),
                ano.tecnico &&
                  t("Técnico do ano: {nome}.", {
                    nome: ano.tecnico.humano ? t("você") : ano.tecnico.nome,
                  }),
              ]
                .filter(Boolean)
                .join(" ")}
            </p>
          </>
        )}
      </div>
      <div className="absolute bottom-6 flex gap-2">
        {passo.tipo === "fim" ? (
          <button
            ref={botao}
            type="button"
            className="rounded bg-canarinho px-4 py-1.5 font-bold text-black"
            onClick={onFechar}
          >
            {t("Fechar")}
          </button>
        ) : (
          <>
            <button
              ref={botao}
              type="button"
              className="rounded border border-placar-borda bg-black/30 px-4 py-1.5 font-bold hover:border-canarinho"
              onClick={seguir}
            >
              {t("Próximo")}
            </button>
            <button
              type="button"
              className="rounded border border-placar-borda bg-black/30 px-4 py-1.5 text-suave hover:text-cal"
              onClick={pular}
            >
              {t("Pular (Esc)")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Destaque({
  rotulo,
  x,
  montado,
  meu,
  pontos,
  vencedor = false,
}: {
  rotulo: string;
  x: Premiado;
  montado: MundoMontado;
  meu: boolean;
  pontos?: number | undefined;
  vencedor?: boolean;
}) {
  const clube = montado.mundo.clube(x.clube);
  const j = montado.mundo.jogador(x.jogador);
  const pais = j ? montado.mundo.pais(j.nacionalidade)?.nome : undefined;
  return (
    <>
      <p className={`font-placar ${vencedor ? "text-3xl" : "text-2xl"} text-canarinho`}>{rotulo}</p>
      {vencedor && <BolaDeOuro />}
      {clube && <Escudo clube={clube} tamanho={vencedor ? 72 : 84} />}
      <p
        className={`font-placar font-black ${vencedor ? "text-6xl text-canarinho" : "text-5xl"} ${meu && !vencedor ? "text-canarinho" : ""}`}
      >
        {x.nome}
      </p>
      <p className="text-lg text-suave">
        {pais ? `${clube?.nome ?? x.clube} (${pais})` : (clube?.nome ?? x.clube)}
      </p>
      {meu && (
        <p className="rounded bg-canarinho px-2 py-0.5 text-sm font-bold text-black">
          {t("Do seu elenco")}
        </p>
      )}
      {pontos !== undefined && (
        <p className="text-sm text-suave">{t("{n} pontos na votação", { n: pontos })}</p>
      )}
    </>
  );
}

/** A bola dourada do prêmio (desenho nosso). */
function BolaDeOuro() {
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 drop-shadow-[0_0_24px_#f4c43088]" aria-hidden>
      <defs>
        <radialGradient id="bola-ouro" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff6c8" />
          <stop offset="0.45" stopColor="#f4c430" />
          <stop offset="1" stopColor="#8a5a12" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill="url(#bola-ouro)" />
      <path
        d="M50 28l14 10-5 17H41l-5-17zM50 28V12M64 38l15-6M59 55l10 13M41 55L31 68M36 38l-15-6"
        fill="none"
        stroke="#8a5a12"
        strokeWidth="2.4"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  );
}

/** O que saiu hoje no melhor do mundo (uma lista, os finalistas ou o boato), para a tela de anúncio. */
export function anuncioDeHoje(c: Carreira): { chave: string; edicao: EdicaoDoMundo } | null {
  const e = c.premios?.edicao;
  if (!e || e.cerimonia) return null;
  const lista = e.listas[e.listas.length - 1];
  if (e.vazada?.data === c.data) return { chave: `${e.ano}:vazada`, edicao: e };
  if (lista?.data === c.data) return { chave: `${e.ano}:${lista.tamanho}`, edicao: e };
  return null;
}

/** Tela de anúncio de cada etapa: quantos seguem, os do elenco do técnico e o que vem depois. */
export function AnuncioDoMundo({
  c,
  montado,
  edicao,
  onFechar,
  onVer,
}: {
  c: Carreira;
  montado: MundoMontado;
  edicao: EdicaoDoMundo;
  onFechar: () => void;
  onVer: () => void;
}) {
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    botao.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);
  const vazada = edicao.vazada?.data === c.data ? edicao.vazada : undefined;
  const lista = edicao.listas[edicao.listas.length - 1]!;
  const meus = lista.jogadores.filter((x) => montado.mundo.jogador(x.jogador)?.clube === c.clube);
  const nome = (id: string) => montado.mundo.jogador(id)?.nome ?? id;
  const finalistas = lista.tamanho === 3;
  const titulo = vazada
    ? t("Boato: vazou a ordem?")
    : finalistas
      ? t("Os finalistas")
      : lista.tamanho === 100
        ? t("Os {n} indicados", { n: lista.jogadores.length })
        : t("A lista caiu para {n}", { n: lista.jogadores.length });
  const datas = datasDoMelhorDoMundo(edicao.ano);
  const proximo = vazada
    ? t("A cerimônia é em {data}.", { data: dataCurta(datas.cerimonia) })
    : finalistas
      ? t("A votação fechou. A ordem sai na cerimônia, em {data}.", {
          data: dataCurta(datas.cerimonia),
        })
      : lista.tamanho === 30
        ? t("A votação está aberta até {data}: seu voto fica em Prêmios.", {
            data: dataCurta(datas.fecha),
          })
        : t("A próxima lista sai em duas semanas.");
  return (
    <div
      className="comemoracao fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-6"
      style={{
        background: "radial-gradient(ellipse at 50% 20%, #f4c43026, transparent 55%), #070d14f2",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t("Melhor do mundo {ano}", { ano: edicao.ano })}
    >
      <div className="comemoracao-conteudo flex w-full max-w-2xl flex-col items-center gap-4 text-center">
        <p className="font-placar text-sm text-canarinho/80">
          {t("Melhor do mundo {ano}", { ano: edicao.ano })}
        </p>
        <BolaDeOuro />
        <h2 className="font-placar text-5xl font-black">{titulo}</h2>
        {vazada ? (
          <>
            <p className="text-suave">
              {t("O {veiculo} diz ter a ordem. Pode estar certa, meio certa ou toda errada.", {
                veiculo: vazada.veiculo,
              })}
            </p>
            <ol className="flex flex-col gap-1 text-lg">
              {vazada.jogadores.slice(0, 3).map((id, i) => (
                <li key={id}>
                  <span className="mr-2 text-canarinho">{i + 1}º</span>
                  {nome(id)}
                </li>
              ))}
            </ol>
          </>
        ) : finalistas ? (
          <div className="flex flex-wrap justify-center gap-4">
            {lista.jogadores.map((x) => {
              const clube = montado.mundo.clube(x.clube);
              const meu = montado.mundo.jogador(x.jogador)?.clube === c.clube;
              return (
                <div
                  key={x.jogador}
                  className={`flex w-44 flex-col items-center gap-2 rounded-md border-2 bg-black/30 p-3 ${meu ? "border-canarinho" : "border-placar-borda"}`}
                >
                  {clube && <Escudo clube={clube} tamanho={56} />}
                  <span className="font-placar text-xl font-bold">{x.nome}</span>
                  <span className="text-xs text-suave">{clube?.nomeCurto}</span>
                </div>
              );
            })}
          </div>
        ) : meus.length ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-lg">{t("Do seu elenco:")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {meus.map((x) => (
                <span
                  key={x.jogador}
                  className="rounded bg-canarinho px-2 py-0.5 font-bold text-black"
                >
                  {x.nome}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-suave">{t("Ninguém do seu elenco nesta lista.")}</p>
        )}
        <p className="text-sm text-suave">{proximo}</p>
        <div className="flex gap-2">
          <button
            ref={botao}
            type="button"
            className="rounded bg-canarinho px-4 py-1.5 font-bold text-black"
            onClick={onVer}
          >
            {lista.tamanho === 30 && !vazada && !edicao.voto ? t("Votar") : t("Ver em Prêmios")}
          </button>
          <button
            type="button"
            className="rounded border border-placar-borda bg-black/30 px-4 py-1.5 hover:border-canarinho"
            onClick={onFechar}
          >
            {t("Fechar")}
          </button>
        </div>
      </div>
    </div>
  );
}
