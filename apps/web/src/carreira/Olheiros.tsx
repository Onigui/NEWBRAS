/**
 * Olheiros vivos na aba Base (17n): os relatórios em cartões, que crescem com os jogos vistos,
 * e os olheiros como pessoas (idade, especialidade, região, jeito de avaliar), com as missões
 * por país, por perfil ou acompanhando um garoto.
 */
import { useState } from "react";
import { NOME_POSICAO, type Confederacao, type Pais, type Posicao } from "@newbras/data";
import {
  baseDe,
  contextoDoOlheiro,
  contratarOlheiro,
  aprovarProspecto,
  convidarParaTeste,
  custoDeFormacao,
  DIAS_DE_TESTE,
  emTeste,
  impedimentoDaAprovacao,
  mediaDoTeste,
  TESTES_MAXIMO,
  demitirOlheiro,
  descartarRelatorio,
  enviarOlheiro,
  especialidadesDoJogador,
  FEITOS_PARA_CONHECER,
  idadeEm,
  MESES_DE_MISSAO,
  OBSERVACOES_MAXIMAS,
  OLHEIROS_MAXIMO,
  perfilDoOlheiro,
  quemLembra,
  vistaDoRelatorio,
  type Carreira,
  type ConfiancaDoOlheiro,
  type EspecialidadeDoOlheiro,
  type ImpressaoDoOlheiro,
  type JeitoDoOlheiro,
  type Mundo,
  type Olheiro,
  type PerfilDaMissao,
  type Relatorio,
} from "@newbras/engine";
import { locale, t } from "@newbras/textos";
import { dinheiro } from "../moeda";
import { Botao, estiloCampo } from "../editor/ui";
import { materialDaCarta } from "./CartaDoJogador";
import { especialidadesEmOrdem, SeloDeEspecialidades } from "../components/SeloDeEspecialidades";
import { alturaCurta, NOTA, peCurto } from "./Detalhes";
import { NOME_DO_DESTAQUE } from "./PersonalidadeDoJogador";

const PEQUENO = "px-2.5 py-1 text-xs";
const CARTAO =
  "rounded-2xl border border-placar-borda bg-gradient-to-b from-topo to-placar shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_28px_-14px_rgba(0,0,0,0.7)]";
const estrelas = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

/** As 5 estrelas do nível: as cheias em ouro, as vazias apagadas. */
export function Estrelas({ n }: { n: number }) {
  return (
    <span role="img" aria-label={t("Nível {n} de 5", { n })} className="tracking-tight">
      <span className="text-canarinho">{"★".repeat(n)}</span>
      <span className="text-white/20">{"★".repeat(5 - n)}</span>
    </span>
  );
}
const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export const NOME_DA_ESPECIALIDADE: Record<EspecialidadeDoOlheiro, string> = {
  goleiros: t("goleiros"),
  defensores: t("defensores"),
  meias: t("meio-campistas"),
  atacantes: t("atacantes"),
};
export const NOME_DA_REGIAO: Record<Confederacao, string> = {
  CONMEBOL: t("América do Sul"),
  UEFA: t("Europa"),
  CONCACAF: t("América do Norte e Central"),
  AFC: t("Ásia"),
  CAF: t("África"),
  OFC: t("Oceania"),
};
const JEITO_CONHECIDO: Record<JeitoDoOlheiro, string> = {
  otimista: t("Costuma exagerar: desconte um pouco"),
  realista: t("Costuma acertar a mão"),
  exigente: t("Costuma ser duro: o garoto pode ser melhor"),
};
const IMPRESSAO: Record<ImpressaoDoOlheiro, string> = {
  "fora-de-serie": t("Fora de série. Pode chegar à seleção."),
  "muito-promissor": t("Muito promissor."),
  promissor: t("Promissor."),
  elenco: t("Pode virar jogador de elenco."),
  comum: t("Garoto comum, por enquanto."),
};
const CONFIANCA: Record<ConfiancaDoOlheiro, string> = {
  pouca: t("Vi pouco ainda."),
  media: t("Já dá para ter uma ideia."),
  alta: t("Tenho certeza do que vi."),
};
const POSICOES: Posicao[] = ["G", "Z", "L", "M", "A"];

/** O olheiro do relatório; se já saiu do clube, um de nível 3 no lugar (o relatório fica). */
const olheiroDoRelatorio = (base: { olheiros: Olheiro[] }, r: Relatorio): Olheiro =>
  base.olheiros.find((o) => o.id === r.olheiro) ?? {
    id: r.olheiro,
    nome: t("ex-olheiro"),
    nivel: 3,
    salario: 0,
  };

function jeitoNaTela(o: Olheiro): string {
  const feitos = o.feitos ?? 0;
  return feitos >= FEITOS_PARA_CONHECER
    ? JEITO_CONHECIDO[perfilDoOlheiro(o).jeito]
    : t("Jeito de avaliar: ainda não dá para saber ({n} de {total} garotos aprovados)", {
        n: feitos,
        total: FEITOS_PARA_CONHECER,
      });
}

const ROTULO_DA_IMPRESSAO: Record<ImpressaoDoOlheiro, string> = {
  "fora-de-serie": t("Fora de série"),
  "muito-promissor": t("Muito promissor"),
  promissor: t("Promissor"),
  elenco: t("Jogador de elenco"),
  comum: t("Comum"),
};
const CAMADA: Record<1 | 2 | 3, string> = {
  1: t("Primeira impressão"),
  2: t("Notas e físico"),
  3: t("Relatório completo"),
};

/** Medalha no material das cartas (bronze, prata, ouro) pela força que ela representa. */
function Medalha({ forca, children }: { forca: number; children: React.ReactNode }) {
  const m = materialDaCarta(forca);
  return (
    <span
      className="relative inline-flex shrink-0 flex-col items-center overflow-hidden rounded-xl px-3 py-1.5"
      style={{
        background: m.fundo,
        color: m.tinta,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -2px 0 rgba(0,0,0,0.25), 0 0 0 1px ${m.borda}, 0 8px 14px -8px rgba(0,0,0,0.8)`,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: m.brilho }}
      />
      <span className="relative flex flex-col items-center">{children}</span>
    </span>
  );
}

/** Avatar do olheiro: as iniciais numa ficha no material do nível dele. */
export function AvatarDoOlheiro({ o }: { o: Pick<Olheiro, "nome" | "nivel"> }) {
  const m = materialDaCarta([58, 66, 74, 82, 88][o.nivel - 1] ?? 70);
  const iniciais = o.nome
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      aria-hidden="true"
      className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full font-placar text-lg font-black"
      style={{
        background: m.fundo,
        color: m.tinta,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.5), 0 0 0 2px ${m.borda}, 0 6px 10px -6px rgba(0,0,0,0.8)`,
      }}
    >
      <span className="pointer-events-none absolute inset-0" style={{ background: m.brilho }} />
      <span className="relative">{iniciais}</span>
    </span>
  );
}

/** Quantos jogos o olheiro já viu, em 10 marcas, com as camadas em 3 e 5. */
function BarraDeObservacao({ n }: { n: number }) {
  return (
    <span className="flex items-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: OBSERVACOES_MAXIMAS }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full ${i < n ? "bg-canarinho" : "bg-white/10"} ${i === 2 || i === 4 ? "mr-1" : ""}`}
        />
      ))}
    </span>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-bold text-cal">
      {children}
    </span>
  );
}

export function RelatoriosDosOlheiros({
  c,
  mundo,
  lotada,
  mudar,
}: {
  c: Carreira;
  mundo: Mundo;
  lotada: boolean;
  mudar: (f: (c: Carreira) => Carreira) => void;
}) {
  const base = baseDe(c, mundo);
  const elenco = mundo.elenco(c.clube);
  return (
    <section>
      <h2 className="mb-1 font-placar text-2xl font-bold">
        {t("Relatórios ({n})", { n: base.relatorios.length })}
      </h2>
      <p className="mb-2 max-w-3xl text-xs text-suave">
        {t(
          "Cada relatório cresce com os jogos que o olheiro vê: primeiro a impressão, a partir de 3 jogos as notas e o físico, a partir de 5 as especialidades e o jeito do garoto. Olheiro bom erra pouco; o de 1 ou 2 estrelas às vezes erra feio. Relatório sem novidade some em 45 dias.",
        )}{" "}
        {t(
          "Chame o garoto para uma semana de testes para vê-lo treinar com a base. Se outros clubes estiverem de olho, ele pode acertar com um deles enquanto você decide. Trazer para a base paga o custo de formação ao clube dele.",
        )}
      </p>
      {base.relatorios.length ? (
        <div className="grid max-w-6xl gap-3 [grid-template-columns:repeat(auto-fill,minmax(320px,1fr))]">
          {base.relatorios.map((r) => {
            const o = olheiroDoRelatorio(base, r);
            const ctx = contextoDoOlheiro(mundo, o, r.pais);
            const v = vistaDoRelatorio(r, ctx, c.data);
            const idade = idadeEm(r.jogador.nascimento, c.data);
            const lembra = quemLembra(r.jogador, v.notas, elenco, c.data);
            const livre = base.olheiros.some((x) => x.id === o.id) && !o.missao;
            const custo = custoDeFormacao(mundo, r, c.data);
            const impedimento = impedimentoDaAprovacao(c, mundo, r.id);
            const testando = emTeste(r);
            const testesCheios = base.relatorios.filter(emTeste).length >= TESTES_MAXIMO;
            const media = mediaDoTeste(r);
            const frase = [
              IMPRESSAO[v.impressao],
              v.fortes.length === 2 && v.fraca
                ? t("O forte dele é {a} e {b}; precisa melhorar {c}.", {
                    a: NOTA[v.fortes[0]!].nome.toLowerCase(),
                    b: NOTA[v.fortes[1]!].nome.toLowerCase(),
                    c: NOTA[v.fraca].nome.toLowerCase(),
                  })
                : "",
              lembra ? t("Lembra {nome}, do nosso elenco.", { nome: lembra.nome }) : "",
              CONFIANCA[v.confianca],
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <article
                key={r.id}
                className={`sobe relative flex flex-col gap-3 overflow-hidden p-4 text-sm ${CARTAO}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ background: materialDaCarta((v.faixa[0] + v.faixa[1]) / 2).fundo }}
                />
                <header className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="mb-1 text-[11px] font-bold tracking-wide text-canarinho">
                      {ROTULO_DA_IMPRESSAO[v.impressao]}
                    </p>
                    <p className="truncate font-placar text-2xl leading-none font-black">
                      {r.jogador.nome}
                    </p>
                    <p className="mt-1 text-xs text-suave">
                      {t("{posicao}, {idade} anos, {pais}", {
                        posicao: NOME_POSICAO[r.jogador.posicao],
                        idade,
                        pais: mundo.pais(r.pais)?.nome ?? r.pais,
                      })}
                    </p>
                    {(r.interessados ?? 0) > 0 && !testando && (
                      <p
                        className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#ff8a7a]/40 bg-[#ff8a7a]/10 px-2 py-0.5 text-[11px] font-bold text-[#ffb3a8]"
                        title={t(
                          "Outros clubes estão de olho: quanto mais você demora, maior a chance de ele acertar com um deles.",
                        )}
                      >
                        <span aria-hidden="true">●</span>
                        {r.interessados === 1
                          ? t("1 clube de olho")
                          : t("{n} clubes de olho", { n: r.interessados ?? 0 })}
                      </p>
                    )}
                  </div>
                  <Medalha forca={(v.faixa[0] + v.faixa[1]) / 2}>
                    <span className="font-placar text-2xl leading-none font-black">
                      {v.faixa[0]}–{v.faixa[1]}
                    </span>
                    <span className="text-[10px] font-bold">{t("potencial")}</span>
                  </Medalha>
                </header>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] text-suave">
                    <span>
                      {v.observacoes === 1
                        ? t("{olheiro} {estrelas}, visto em 1 jogo", {
                            olheiro: o.nome,
                            estrelas: estrelas(o.nivel),
                          })
                        : t("{olheiro} {estrelas}, visto em {n} jogos", {
                            olheiro: o.nome,
                            estrelas: estrelas(o.nivel),
                            n: v.observacoes,
                          })}
                    </span>
                    <span className="font-bold text-cal">{CAMADA[v.camada]}</span>
                  </div>
                  <BarraDeObservacao n={v.observacoes} />
                </div>
                {r.teste && <PainelDoTeste notas={r.teste.notas} media={media} />}
                <blockquote className="rounded-xl border-l-2 border-canarinho bg-fundo/60 px-3 py-2 text-[13px] leading-snug italic">
                  “{frase}”
                </blockquote>
                {v.camada >= 2 ? (
                  <>
                    <ul className="grid grid-cols-3 gap-1.5 text-center">
                      {v.notas.map((n) => (
                        <li
                          key={n.nota}
                          className="rounded-lg bg-white/5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                          title={NOTA[n.nota].nome}
                        >
                          <span className="block font-placar text-lg leading-none font-black">
                            {n.min === n.max ? n.min : `${n.min}–${n.max}`}
                          </span>
                          <span className="text-[10px] font-bold text-suave">
                            {NOTA[n.nota].sigla}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-1">
                      <Chip>{alturaCurta(r.jogador)}</Chip>
                      {r.jogador.pe && <Chip>{peCurto(r.jogador)}</Chip>}
                      {v.camada >= 3 &&
                        v.destaques
                          .slice(0, 2)
                          .map((d) => <Chip key={d}>{NOME_DO_DESTAQUE[d]}</Chip>)}
                      {v.camada >= 3 &&
                        especialidadesEmOrdem(especialidadesDoJogador(r.jogador, c.data)).length >
                          0 && (
                          <SeloDeEspecialidades
                            especialidades={especialidadesDoJogador(r.jogador, c.data)}
                          />
                        )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-suave">
                    {t("Para saber das notas e do físico, mande o olheiro acompanhar o garoto.")}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                  <Botao
                    variante="primario"
                    className={PEQUENO}
                    disabled={lotada || !!impedimento}
                    title={
                      lotada || impedimento === "sem-vaga"
                        ? t("A base está cheia")
                        : impedimento === "sem-caixa"
                          ? t("Falta caixa para o custo de formação")
                          : t("Paga {custo} de custo de formação ao clube dele.", {
                              custo: dinheiro(custo),
                            })
                    }
                    onClick={() => mudar((x) => aprovarProspecto(x, mundo, r.id))}
                  >
                    {t("Trazer por {custo}", { custo: dinheiro(custo) })}
                  </Botao>
                  {!r.teste && (
                    <Botao
                      className={PEQUENO}
                      disabled={testesCheios}
                      title={
                        testesCheios
                          ? t("Já há {n} garotos em teste.", { n: TESTES_MAXIMO })
                          : t(
                              "Uma semana treinando com a base, com uma nota por dia. Enquanto isso, nenhum outro clube leva o garoto.",
                            )
                      }
                      onClick={() => mudar((x) => convidarParaTeste(x, mundo, r.id))}
                    >
                      {t("Chamar para testes")}
                    </Botao>
                  )}
                  <Botao
                    className={PEQUENO}
                    disabled={!livre}
                    title={
                      livre
                        ? t("O olheiro passa um mês vendo só este garoto: 2 jogos a cada 10 dias.")
                        : t("O olheiro deste relatório está em outra missão ou saiu do clube.")
                    }
                    onClick={() =>
                      mudar((x) => enviarOlheiro(x, mundo, o.id, r.pais, 1, { alvo: r.id }))
                    }
                  >
                    {t("Acompanhar")}
                  </Botao>
                  <Botao
                    variante="discreto"
                    className={`ml-auto ${PEQUENO}`}
                    onClick={() => mudar((x) => descartarRelatorio(x, mundo, r.id))}
                  >
                    {t("Descartar")}
                  </Botao>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-suave">{t("Nenhum relatório. Mande um olheiro viajar.")}</p>
      )}
    </section>
  );
}

const decimal = (n: number) =>
  n.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** As notas do período de testes: uma casa por dia, colorida pela nota. */
function PainelDoTeste({ notas, media }: { notas: readonly number[]; media: number | undefined }) {
  const fim = notas.length >= DIAS_DE_TESTE;
  const cor = (n: number) =>
    n >= 7.5
      ? "bg-[#7ed37a]/20 text-[#a8e6a4] border-[#7ed37a]/40"
      : n >= 5
        ? "bg-canarinho/15 text-canarinho border-canarinho/40"
        : "bg-[#ff8a7a]/15 text-[#ffb3a8] border-[#ff8a7a]/40";
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-white/5 bg-fundo/50 p-2.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-suave">
          {fim
            ? t("Período de testes")
            : t("Em teste: faltam {n} dias", { n: DIAS_DE_TESTE - notas.length })}
        </span>
        {media !== undefined && (
          <span className="font-bold">{t("média {media}", { media: decimal(media) })}</span>
        )}
      </div>
      <ol className="grid grid-cols-7 gap-1" aria-label={t("Notas dos treinos")}>
        {Array.from({ length: DIAS_DE_TESTE }, (_, i) => {
          const n = notas[i];
          return (
            <li
              key={i}
              className={`rounded-md border py-1 text-center font-placar text-sm leading-none font-black ${
                n === undefined ? "border-white/5 text-white/20" : cor(n)
              }`}
            >
              {n === undefined ? "·" : decimal(n)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

interface Destino {
  pais: string;
  meses: number;
  tipo: "talentos" | "perfil";
  posicao: Posicao | "";
  idadeMaxima: number;
  potencialMinimo: number;
}

function resumoDoPerfil(p: PerfilDaMissao): string {
  return [
    p.posicao ? NOME_POSICAO[p.posicao] : t("qualquer posição"),
    p.idadeMaxima ? t("até {n} anos", { n: p.idadeMaxima }) : "",
    p.potencialMinimo ? t("potencial {n}+", { n: p.potencialMinimo }) : "",
  ]
    .filter(Boolean)
    .join(", ");
}

export function PainelDosOlheiros({
  c,
  mundo,
  paises,
  paisDoClube,
  disponiveis,
  mudar,
}: {
  c: Carreira;
  mundo: Mundo;
  paises: readonly Pais[];
  paisDoClube: string;
  disponiveis: readonly Olheiro[];
  mudar: (f: (c: Carreira) => Carreira) => void;
}) {
  const base = baseDe(c, mundo);
  const [destino, setDestino] = useState<Record<string, Destino>>({});
  const padrao: Destino = {
    pais: paisDoClube,
    meses: 3,
    tipo: "talentos",
    posicao: "",
    idadeMaxima: 17,
    potencialMinimo: 0,
  };
  const chipsDoOlheiro = (o: Olheiro) => {
    const p = perfilDoOlheiro(o);
    return (
      <>
        <Chip>{t("{idade} anos", { idade: p.idade })}</Chip>
        <Chip>
          {t("Especialista em {especialidade}", {
            especialidade: NOME_DA_ESPECIALIDADE[p.especialidade],
          })}
        </Chip>
        <Chip>{t("Conhece: {regiao}", { regiao: NOME_DA_REGIAO[p.regiao] })}</Chip>
      </>
    );
  };
  return (
    <section className="grid gap-5 lg:grid-cols-2">
      <div>
        <h2 className="mb-2 font-placar text-2xl font-bold">
          {t("Seus olheiros ({n} de {max})", { n: base.olheiros.length, max: OLHEIROS_MAXIMO })}
        </h2>
        {base.olheiros.length ? (
          <ul className="flex flex-col gap-3 text-sm">
            {base.olheiros.map((o) => {
              const d = destino[o.id] ?? padrao;
              const mudarDestino = (m: Partial<Destino>) =>
                setDestino({ ...destino, [o.id]: { ...d, ...m } });
              const alvo = o.missao?.alvo
                ? base.relatorios.find((r) => r.id === o.missao?.alvo)
                : undefined;
              return (
                <li key={o.id} className={`flex flex-col gap-2 p-4 ${CARTAO}`}>
                  <div className="flex items-start gap-3">
                    <AvatarDoOlheiro o={o} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-placar text-xl leading-none font-black">
                          {o.nome}{" "}
                          <span className="text-base">
                            <Estrelas n={o.nivel} />
                          </span>
                        </span>
                        <Botao
                          variante="discreto"
                          className={PEQUENO}
                          onClick={() => mudar((x) => demitirOlheiro(x, mundo, o.id))}
                        >
                          {t("Demitir")}
                        </Botao>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">{chipsDoOlheiro(o)}</div>
                      <p className="mt-1.5 text-xs text-suave italic">{jeitoNaTela(o)}</p>
                    </div>
                  </div>
                  {o.missao ? (
                    <p className="flex items-center gap-2 rounded-lg bg-fundo/60 px-3 py-2 text-xs">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-[#7ed37a]"
                      />
                      {alvo
                        ? t("Acompanhando {jogador} em {pais} até {data}.", {
                            jogador: alvo.jogador.nome,
                            pais: mundo.pais(o.missao.pais)?.nome ?? o.missao.pais,
                            data: dataCurta(o.missao.ate),
                          })
                        : o.missao.perfil
                          ? t("Em {pais} até {data}, procurando: {perfil}.", {
                              pais: mundo.pais(o.missao.pais)?.nome ?? o.missao.pais,
                              data: dataCurta(o.missao.ate),
                              perfil: resumoDoPerfil(o.missao.perfil),
                            })
                          : t("Em {pais} até {data}.", {
                              pais: mundo.pais(o.missao.pais)?.nome ?? o.missao.pais,
                              data: dataCurta(o.missao.ate),
                            })}
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-fundo/60 p-2">
                      <select
                        className={estiloCampo}
                        aria-label={t("País da missão")}
                        value={d.pais}
                        onChange={(e) => mudarDestino({ pais: e.target.value })}
                      >
                        {paises.map((p) => (
                          <option key={p.codigo} value={p.codigo}>
                            {p.nome}
                          </option>
                        ))}
                      </select>
                      <select
                        className={estiloCampo}
                        aria-label={t("Duração da missão")}
                        value={d.meses}
                        onChange={(e) => mudarDestino({ meses: Number(e.target.value) })}
                      >
                        {MESES_DE_MISSAO.map((m) => (
                          <option key={m} value={m}>
                            {m === 1 ? t("1 mês") : t("{n} meses", { n: m })}
                          </option>
                        ))}
                      </select>
                      <select
                        className={estiloCampo}
                        aria-label={t("Tipo de missão")}
                        value={d.tipo}
                        onChange={(e) => mudarDestino({ tipo: e.target.value as Destino["tipo"] })}
                      >
                        <option value="talentos">{t("Procurar talentos")}</option>
                        <option value="perfil">{t("Procurar um perfil")}</option>
                      </select>
                      {d.tipo === "perfil" && (
                        <>
                          <select
                            className={estiloCampo}
                            aria-label={t("Posição")}
                            value={d.posicao}
                            onChange={(e) =>
                              mudarDestino({ posicao: e.target.value as Posicao | "" })
                            }
                          >
                            <option value="">{t("Qualquer posição")}</option>
                            {POSICOES.map((p) => (
                              <option key={p} value={p}>
                                {NOME_POSICAO[p]}
                              </option>
                            ))}
                          </select>
                          <select
                            className={estiloCampo}
                            aria-label={t("Idade máxima")}
                            value={d.idadeMaxima}
                            onChange={(e) => mudarDestino({ idadeMaxima: Number(e.target.value) })}
                          >
                            {[15, 16, 17].map((n) => (
                              <option key={n} value={n}>
                                {t("até {n} anos", { n })}
                              </option>
                            ))}
                          </select>
                          <select
                            className={estiloCampo}
                            aria-label={t("Potencial mínimo")}
                            value={d.potencialMinimo}
                            onChange={(e) =>
                              mudarDestino({ potencialMinimo: Number(e.target.value) })
                            }
                          >
                            <option value={0}>{t("Qualquer potencial")}</option>
                            {[65, 70, 75, 80].map((n) => (
                              <option key={n} value={n}>
                                {t("potencial {n}+", { n })}
                              </option>
                            ))}
                          </select>
                        </>
                      )}
                      <Botao
                        variante="primario"
                        className={PEQUENO}
                        onClick={() =>
                          mudar((x) =>
                            enviarOlheiro(
                              x,
                              mundo,
                              o.id,
                              d.pais,
                              d.meses,
                              d.tipo === "perfil"
                                ? {
                                    perfil: {
                                      ...(d.posicao ? { posicao: d.posicao } : {}),
                                      ...(d.idadeMaxima < 17 ? { idadeMaxima: d.idadeMaxima } : {}),
                                      ...(d.potencialMinimo
                                        ? { potencialMinimo: d.potencialMinimo }
                                        : {}),
                                    },
                                  }
                                : {},
                            ),
                          )
                        }
                      >
                        {t("Enviar")}
                      </Botao>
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
            "Mudam todo mês. O nível diz quanto ele erra; na especialidade dele e na região que conhece, ele erra menos e acha garotos melhores. O jeito de avaliar (otimista, realista ou exigente) você descobre com o tempo.",
          )}
        </p>
        <ul className="flex flex-col gap-3 text-sm">
          {disponiveis.map((o) => (
            <li key={o.id} className={`flex items-start gap-3 p-4 ${CARTAO}`}>
              <AvatarDoOlheiro o={o} />
              <div className="min-w-0 flex-1">
                <span className="font-placar text-xl leading-none font-black">
                  {o.nome}{" "}
                  <span className="text-base">
                    <Estrelas n={o.nivel} />
                  </span>
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1">{chipsDoOlheiro(o)}</div>
                <p className="mt-1.5 text-xs text-suave">
                  {t("{salario} por mês", { salario: dinheiro(o.salario) })}
                </p>
              </div>
              <Botao
                variante="primario"
                className={PEQUENO}
                disabled={base.olheiros.length >= OLHEIROS_MAXIMO}
                onClick={() => mudar((x) => contratarOlheiro(x, mundo, o.id))}
              >
                {t("Contratar")}
              </Botao>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
