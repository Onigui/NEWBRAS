/**
 * Início da carreira (16c): o próximo jogo em clima de transmissão (os nomes grandes e o corte
 * diagonal nas cores dos dois clubes), o resumo antes do jogo, as notícias em grade e os quadros do
 * técnico e da diretoria.
 */
import type { ReactNode } from "react";
import {
  agendaCompleta,
  proximoCompromisso,
  clubeOuSelecao,
  dataCurta,
  diasEntre,
  ENTROSAMENTO_SEM_DESCONTO,
  nomeDoCompromisso,
  situacaoNaLiga,
  type Carreira,
  type Compromisso,
} from "@newbras/engine";
import { corDeTexto, type Clube } from "@newbras/data";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { Botao } from "../editor/ui";
import { Jornal } from "./Jornal";
import { QuadroDaDiretoria } from "./Conversas";
import { QuadroDoTecnico } from "./Tecnico";
import type { MundoMontado } from "./useCarreira";

export interface AcaoDoInicio {
  rotulo: string;
  onClick: () => void;
  disabled?: boolean;
}

/** Resultado de um jogo do técnico, do ponto de vista dele. */
function letraDo(x: Compromisso): "V" | "E" | "D" | null {
  const r = x.resultado;
  if (!r) return null;
  const pro = x.mando === "casa" ? r.placar[0] : r.placar[1];
  const contra = x.mando === "casa" ? r.placar[1] : r.placar[0];
  return pro > contra ? "V" : pro < contra ? "D" : "E";
}

const COR_DA_LETRA = { V: "#7ed37a", E: "#c9d4dc", D: "#ff6b5c" } as const;

/** Distância simples entre duas cores (0 a 441), para não pôr dois lados da mesma cor. */
function distancia(a: string, b: string): number {
  const rgb = (h: string) => {
    const n = parseInt(h.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  };
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

/** Tamanho do nome no telão: nomes longos encolhem para caber. */
function tamanhoDoNome(nome: string): string {
  const n = nome.length;
  return n <= 8
    ? "clamp(3rem, 7vw, 6rem)"
    : n <= 11
      ? "clamp(2.5rem, 5.6vw, 4.75rem)"
      : n <= 14
        ? "clamp(2rem, 4.4vw, 3.6rem)"
        : "clamp(1.6rem, 3.3vw, 2.7rem)";
}

export function Inicio({
  c,
  montado,
  avisos,
  entrosamento,
  acao,
  onJogos,
  onEscalacao,
}: {
  c: Carreira;
  montado: MundoMontado;
  avisos: ReadonlyMap<string, string>;
  entrosamento: number | undefined;
  acao: AcaoDoInicio | undefined;
  onJogos: () => void;
  onEscalacao: () => void;
}) {
  const { mundo } = montado;
  const agenda = agendaCompleta(c);
  const proximo = proximoCompromisso(c);
  const ultimos = agenda.filter((x) => x.resultado).slice(-5);
  const liga = c.clube ? situacaoNaLiga(c, mundo, c.clube) : undefined;
  return (
    <div className="flex flex-col gap-5">
      {proximo ? (
        <ProximoJogo c={c} montado={montado} x={proximo} ultimos={ultimos} acao={acao} />
      ) : (
        <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-placar-borda bg-placar p-6">
          <div className="flex-1">
            <h2 className="font-placar text-3xl font-extrabold">{t("Nenhum jogo marcado")}</h2>
            <p className="text-sm text-suave">
              {t("Fora de temporada. Marque um amistoso para o time não perder o ritmo.")}
            </p>
          </div>
          <Botao variante="primario" onClick={onJogos}>
            {t("Marque um amistoso")}
          </Botao>
        </section>
      )}

      <section
        aria-label={t("Resumo antes do jogo")}
        className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]"
      >
        <Cartao titulo={t("Últimos 5 jogos")}>
          {ultimos.length ? (
            <div className="flex gap-1.5">
              {ultimos.map((x) => {
                const l = letraDo(x)!;
                const adv = clubeOuSelecao(mundo, x.adversario)?.nomeCurto ?? x.adversario;
                const r = x.resultado!;
                return (
                  <span
                    key={x.id}
                    title={`${adv}: ${r.placar[0]} x ${r.placar[1]}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[13px] font-bold text-fundo"
                    style={{ background: COR_DA_LETRA[l] }}
                  >
                    {l}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-suave">{t("Nenhum jogo ainda.")}</p>
          )}
        </Cartao>
        {entrosamento !== undefined && (
          <Cartao titulo={t("Entrosamento")}>
            <span className="font-placar text-3xl leading-none font-extrabold">
              {entrosamento}%
            </span>
            <span className="relative mt-1 block h-1.5 rounded bg-placar-borda">
              <span
                className="block h-1.5 rounded"
                style={{
                  width: `${entrosamento}%`,
                  background:
                    entrosamento >= ENTROSAMENTO_SEM_DESCONTO
                      ? "#7ed37a"
                      : entrosamento >= 55
                        ? "#f4c430"
                        : "#ff8a7a",
                }}
              />
              <span
                aria-hidden="true"
                className="absolute -top-[3px] h-3 w-0.5 bg-[#c9d4dc]"
                style={{ left: `${ENTROSAMENTO_SEM_DESCONTO}%` }}
              />
            </span>
          </Cartao>
        )}
        <Cartao titulo={avisos.size ? t("Desfalques e cansados") : t("Elenco")}>
          {avisos.size === 0 ? (
            <p className="text-sm text-suave">{t("Todo mundo descansado e de bem.")}</p>
          ) : (
            <>
              <ul className="text-sm leading-snug">
                {[...avisos].slice(0, 3).map(([id, aviso]) => (
                  <li key={id}>
                    <b>{mundo.jogador(id)?.nome ?? id}</b>{" "}
                    <span className="text-[#ffc38a]">{aviso}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="self-start text-xs text-canarinho underline"
                onClick={onEscalacao}
              >
                {avisos.size > 3
                  ? t("Mais {n} na escalação", { n: avisos.size - 3 })
                  : t("Revisar a escalação")}
              </button>
            </>
          )}
        </Cartao>
        {liga && (
          <Cartao titulo={mundo.competicao(liga.competicao)?.nome ?? t("Liga")}>
            <span className="font-placar text-3xl leading-none font-extrabold">
              {t("{posicao}º", { posicao: liga.posicao })}
            </span>
            <span className="text-sm text-suave">
              {t("{pontos} pontos em {jogos} jogos", { pontos: liga.pontos, jogos: liga.jogos })}
            </span>
          </Cartao>
        )}
      </section>

      <Jornal c={c} montado={montado} />

      <div className="grid gap-4 lg:grid-cols-2">
        <QuadroDoTecnico c={c} montado={montado} />
        <QuadroDaDiretoria c={c} montado={montado} />
      </div>
    </div>
  );
}

function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-placar-borda bg-placar px-4 py-3.5">
      <span className="text-[13px] text-suave">{titulo}</span>
      {children}
    </div>
  );
}

/** O próximo jogo como arte de transmissão, nas cores dos dois clubes. */
function ProximoJogo({
  c,
  montado,
  x,
  ultimos,
  acao,
}: {
  c: Carreira;
  montado: MundoMontado;
  x: Compromisso;
  ultimos: readonly Compromisso[];
  acao: AcaoDoInicio | undefined;
}) {
  const { mundo } = montado;
  const nos = x.selecao ? clubeOuSelecao(mundo, x.selecao) : mundo.clube(c.clube);
  const eles = clubeOuSelecao(mundo, x.adversario);
  if (!nos || !eles) return null;
  const casa = x.mando === "casa" ? nos : eles;
  const fora = x.mando === "casa" ? eles : nos;
  const corCasa = casa.cores.primaria;
  const corFora =
    distancia(corCasa, fora.cores.primaria) < 90 ? fora.cores.secundaria : fora.cores.primaria;
  // Sequência atual do técnico (vitórias ou jogos sem perder), do jogo mais recente para trás.
  let vitorias = 0;
  for (const j of [...ultimos].reverse()) {
    if (letraDo(j) !== "V") break;
    vitorias++;
  }
  const linhaDe = (clube: Clube) => {
    const partes: string[] = [];
    const s = x.selecao ? undefined : situacaoNaLiga(c, mundo, clube.id);
    if (s && s.jogos > 0)
      partes.push(
        s.pontos === 1
          ? t("{posicao}º · 1 ponto", { posicao: s.posicao })
          : t("{posicao}º · {pontos} pontos", { posicao: s.posicao, pontos: s.pontos }),
      );
    if (clube === nos && vitorias >= 2) partes.push(t("{n} vitórias seguidas", { n: vitorias }));
    return partes.join(" · ");
  };
  const quando =
    x.data === c.data
      ? t("Hoje")
      : t("{data}, em {dias} dias", { data: dataCurta(x.data), dias: diasEntre(c.data, x.data) });
  const estadio = casa.estadio?.nome;
  const info = [quando, nomeDoCompromisso(c, mundo, x), estadio].filter(Boolean).join(" · ");
  const lado = (clube: Clube, cor: string, alinhamento: "esquerda" | "direita") => {
    const tinta = corDeTexto(cor);
    const escuro = tinta === "#FFFFFF";
    return (
      <div
        className={`relative flex items-end gap-4 ${alinhamento === "direita" ? "flex-row-reverse text-right" : ""}`}
        style={{ color: tinta }}
      >
        <Escudo clube={clube} tamanho={72} relevo />
        <div className="flex min-w-0 flex-col gap-1">
          <span
            className="font-placar leading-[0.85] font-black break-words uppercase"
            style={{
              fontSize: tamanhoDoNome(clube.nomeCurto),
              textShadow: escuro
                ? "0 3px 0 rgba(0,0,0,0.35), 0 12px 22px rgba(0,0,0,0.45)"
                : "0 3px 0 rgba(0,0,0,0.12), 0 12px 22px rgba(0,0,0,0.15)",
            }}
          >
            {clube.nomeCurto}
          </span>
          {linhaDe(clube) && (
            <span className="text-[15px]" style={{ opacity: 0.85 }}>
              {linhaDe(clube)}
            </span>
          )}
        </div>
      </div>
    );
  };
  return (
    <section
      aria-label={t("Próximo jogo")}
      className="relative flex min-h-[330px] flex-col justify-between gap-6 overflow-hidden rounded-2xl p-6 shadow-[inset_0_2px_0_rgba(255,255,255,0.08),0_24px_40px_-12px_rgba(0,0,0,0.65)] md:p-8"
      style={{ background: corCasa }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 70px, rgba(0,0,0,0.05) 70px 140px)",
        }}
      />
      {/* No celular o corte fica quase deitado (um clube em cima, o outro embaixo); da tela média
          para cima, na diagonal, um de cada lado. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 [clip-path:polygon(0_56%,100%_44%,100%_100%,0_100%)] md:[clip-path:polygon(60%_0,100%_0,100%_100%,44%_100%)]"
        style={{ background: corFora }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 [clip-path:polygon(0_55%,100%_43%,100%_44%,0_56%)] md:[clip-path:polygon(58.6%_0,60%_0,44%_100%,42.6%_100%)]"
        style={{ background: "linear-gradient(100deg, #ffe58a 0%, #f4c430 45%, #b8890f 100%)" }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% -10%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 55%), linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)",
        }}
      />

      <div className="relative flex flex-col gap-2">
        <span
          className="text-sm font-bold"
          style={{ color: corDeTexto(corCasa) === "#FFFFFF" ? "#ffe58a" : "#3a2a00" }}
        >
          {info}
        </span>
        {lado(casa, corCasa, "esquerda")}
      </div>

      <div className="relative flex flex-wrap-reverse items-end justify-between gap-5">
        {acao ? (
          <button
            type="button"
            disabled={acao.disabled}
            onClick={acao.onClick}
            className="rounded-[10px] bg-gradient-to-b from-[#ffd95e] via-canarinho to-[#e0ac17] px-6 py-3.5 text-[17px] font-bold text-placar shadow-[0_6px_0_-2px_#9c7a0e,0_14px_24px_rgba(0,0,0,0.4)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {acao.rotulo}
          </button>
        ) : (
          <span />
        )}
        {lado(fora, corFora, "direita")}
      </div>

      <span
        aria-hidden="true"
        className="absolute top-1/2 left-[51%] hidden h-[92px] w-[92px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-placar text-[42px] font-black text-canarinho md:flex"
        style={{
          background: "radial-gradient(circle at 35% 30%, #3a4f63 0%, #0c1620 70%)",
          boxShadow:
            "0 0 0 4px #f4c430, 0 0 0 7px rgba(12,22,32,0.9), 0 18px 30px rgba(0,0,0,0.55)",
        }}
      >
        x
      </span>
    </section>
  );
}
