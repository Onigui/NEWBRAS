/**
 * Matéria aberta (16c): ao clicar num cartão do jornal, a notícia inteira, com o corpo escrito a
 * partir dos dados do jogo ou da transferência, a ficha ao lado e as matérias relacionadas.
 */
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  clubeOuSelecao,
  corpoDaMateria,
  dataCurta,
  type Carreira,
  type Editoria,
  type Materia,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { textoDoMotor } from "../moeda";
import type { MundoMontado } from "./useCarreira";

export function MateriaAberta({
  c,
  montado,
  m,
  todas,
  editorias,
  onAbrir,
  onFechar,
}: {
  c: Carreira;
  montado: MundoMontado;
  m: Materia;
  todas: readonly Materia[];
  editorias: Record<Editoria, { nome: string; cor: string }>;
  onAbrir: (m: Materia) => void;
  onFechar: () => void;
}) {
  const { mundo } = montado;
  const fechar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    fechar.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar, m]);
  const corpo = useMemo(() => corpoDaMateria(c, mundo, m.noticia), [c, mundo, m]);
  const [abertura, ...resto] = corpo.paragrafos;
  const relacionadas = todas
    .filter((o) => o !== m && ((m.clube && o.clube === m.clube) || o.editoria === m.editoria))
    .slice(0, 4);
  const editoria = editorias[m.editoria];
  const jogo = corpo.jogo;
  const nos = jogo
    ? jogo.selecao
      ? clubeOuSelecao(mundo, jogo.selecao)
      : mundo.clube(c.clube)
    : undefined;
  const eles = jogo ? clubeOuSelecao(mundo, jogo.adversario) : undefined;
  const casa = jogo?.mando === "casa" ? nos : eles;
  const fora = jogo?.mando === "casa" ? eles : nos;
  const tr = corpo.transferencia;
  const de = tr?.de ? mundo.clube(tr.de) : undefined;
  const para = tr?.para ? mundo.clube(tr.para) : undefined;
  const nomeJogador = (id: string) => mundo.jogador(id)?.nome ?? id;
  const titulo = textoDoMotor(m.noticia.texto, m.noticia.params);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 sm:p-8"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="w-full max-w-5xl rounded-2xl border border-placar-borda bg-fundo p-5 shadow-[0_30px_60px_rgba(0,0,0,0.6)] sm:p-8"
      >
        <button
          ref={fechar}
          type="button"
          onClick={onFechar}
          className="mb-4 text-sm font-bold text-canarinho hover:text-[#ffd95e]"
        >
          {t("Voltar às notícias (Esc)")}
        </button>
        <div className="flex flex-wrap gap-8">
          <article className="flex max-w-[760px] min-w-0 flex-[999_1_520px] flex-col gap-4">
            <span className="text-[13px] font-bold" style={{ color: editoria.cor }}>
              {editoria.nome}
              {jogo?.competicao ? ` · ${mundo.competicao(jogo.competicao)?.nome ?? ""}` : ""}
            </span>
            <h1 className="font-placar text-4xl leading-[1.02] font-black sm:text-5xl">{titulo}</h1>
            {abertura && (
              <p className="text-lg leading-relaxed text-[#c9d4dc]">
                {textoDoMotor(abertura.texto, abertura.params)}
              </p>
            )}
            <p className="flex items-center gap-2.5 text-[13px] text-suave">
              <b className="text-cal">{m.veiculo}</b>
              {dataCurta(m.noticia.data)} {t("às {hora}", { hora: m.hora })}
            </p>

            {jogo?.resultado && casa && fora && (
              <figure
                className="relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl p-6"
                style={{ background: nos?.cores.primaria ?? "#0b6b3a" }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(110% 120% at 50% -20%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 60%), rgba(0,0,0,0.25)",
                  }}
                />
                <div className="relative flex flex-col items-center gap-2 text-white">
                  <Escudo clube={casa} tamanho={72} relevo />
                  <span className="font-bold">{casa.nomeCurto}</span>
                </div>
                <div className="relative text-center text-white">
                  <span className="font-placar text-7xl leading-none font-black">
                    {jogo.resultado.placar[0]} x {jogo.resultado.placar[1]}
                  </span>
                  {jogo.resultado.penaltis && (
                    <figcaption className="text-sm">
                      {t("Pênaltis: {a} x {b}", {
                        a: jogo.resultado.penaltis[0],
                        b: jogo.resultado.penaltis[1],
                      })}
                    </figcaption>
                  )}
                </div>
                <div className="relative flex flex-col items-center gap-2 text-white">
                  <Escudo clube={fora} tamanho={72} relevo />
                  <span className="font-bold">{fora.nomeCurto}</span>
                </div>
              </figure>
            )}

            {tr && (de || para) && (
              <figure className="flex items-center justify-center gap-6 rounded-2xl border border-placar-borda bg-placar p-6">
                {de ? (
                  <div className="flex flex-col items-center gap-2">
                    <Escudo clube={de} tamanho={64} relevo />
                    <span className="font-bold">{de.nomeCurto}</span>
                  </div>
                ) : (
                  <span className="text-suave">{t("Sem clube")}</span>
                )}
                <svg viewBox="0 0 48 24" width="64" height="32" aria-hidden="true">
                  <path
                    d="M2 12 H40 M30 3 L42 12 L30 21"
                    fill="none"
                    stroke="#f4c430"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {para ? (
                  <div className="flex flex-col items-center gap-2">
                    <Escudo clube={para} tamanho={64} relevo />
                    <span className="font-bold">{para.nomeCurto}</span>
                  </div>
                ) : (
                  <span className="text-suave">{t("Sem clube")}</span>
                )}
              </figure>
            )}

            {resto.length > 0 && (
              <div className="flex flex-col gap-3.5 text-[17px] leading-relaxed text-[#dfe6ea]">
                {resto.map((p, i) => (
                  <p key={i}>{textoDoMotor(p.texto, p.params)}</p>
                ))}
              </div>
            )}
          </article>

          <aside className="flex flex-[1_1_280px] flex-col gap-4">
            {jogo?.resultado && casa && fora && (
              <section className="flex flex-col gap-2 rounded-xl border border-placar-borda bg-placar p-4 text-sm">
                <h2 className="font-placar text-xl font-extrabold">{t("Ficha do jogo")}</h2>
                {jogo.competicao && (
                  <Linha rotulo={t("Competição")}>{mundo.competicao(jogo.competicao)?.nome}</Linha>
                )}
                {casa.estadio?.nome && !jogo.neutro && (
                  <Linha rotulo={t("Estádio")}>{casa.estadio.nome}</Linha>
                )}
                {(["casa", "fora"] as const).map((lado) => {
                  const gols = jogo.resultado!.gols.filter((g) => g.time === lado);
                  const clube = lado === "casa" ? casa : fora;
                  return (
                    <Linha key={lado} rotulo={t("Gols: {clube}", { clube: clube.nomeCurto })}>
                      {gols.length
                        ? gols
                            .map(
                              (g) =>
                                `${nomeJogador(g.jogador)} ${g.minuto}${g.contra ? ` (${t("contra")})` : ""}`,
                            )
                            .join(", ")
                        : "—"}
                    </Linha>
                  );
                })}
              </section>
            )}
            {tr && (
              <section className="flex flex-col gap-2 rounded-xl border border-placar-borda bg-placar p-4 text-sm">
                <h2 className="font-placar text-xl font-extrabold">{t("Ficha do negócio")}</h2>
                <Linha rotulo={t("Jogador")}>{nomeJogador(tr.jogador)}</Linha>
                {mundo.jogador(tr.jogador) && (
                  <Linha rotulo={t("Força e potencial")}>
                    {mundo.jogador(tr.jogador)!.forca} / {mundo.jogador(tr.jogador)!.potencial}
                  </Linha>
                )}
                {tr.valor > 0 && (
                  <Linha rotulo={t("Valor")}>{textoDoMotor("{valor}", { valor: tr.valor })}</Linha>
                )}
              </section>
            )}
            {relacionadas.length > 0 && (
              <section className="flex flex-col gap-2 rounded-xl border border-placar-borda bg-placar p-4">
                <h2 className="font-placar text-xl font-extrabold">{t("Relacionadas")}</h2>
                <ul className="flex flex-col">
                  {relacionadas.map((o, i) => (
                    <li key={i} className="border-b border-placar-borda/60 last:border-0">
                      <button
                        type="button"
                        onClick={() => onAbrir(o)}
                        className="w-full py-2 text-left text-sm leading-snug hover:text-canarinho"
                      >
                        <span
                          className="mr-1.5 text-xs font-bold"
                          style={{ color: editorias[o.editoria].cor }}
                        >
                          {editorias[o.editoria].nome}
                        </span>
                        {textoDoMotor(o.noticia.texto, o.noticia.params)}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-suave">{rotulo}</span>
      <b className="text-right">{children}</b>
    </div>
  );
}
