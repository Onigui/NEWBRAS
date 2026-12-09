/**
 * Cenas do calendário (17k): a convocação (os jogadores do clube chamados pelas seleções, com a
 * bandeira e a data da volta) e a janela de transferências, na abertura (quanto há em caixa, as
 * propostas e os boatos do clube) e no último dia (as maiores contratações da janela no mundo e o
 * relógio do fechamento). No palco da cena do sorteio (16c). Sempre com "Continuar" (Esc); com
 * menos movimento, sem animação.
 */
import { useEffect, type ReactNode } from "react";
import { caixaDe, clubeOuSelecao, somarDias, type Carreira, type Mundo } from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { dinheiro } from "../moeda";
import type { Cena } from "./useComemoracoes";
import { Palco } from "./CenaDoSorteio";

/** Painel de vidro do palco (16c). */
const PAINEL =
  "rounded-2xl bg-[#09122ae0] p-4 shadow-[0_0_0_1px_rgba(159,194,255,0.18),0_22px_40px_rgba(0,0,0,0.5)]";
/** Botão secundário do palco. */
const SECUNDARIO =
  "rounded-full border border-white/30 bg-[#09122ae0] px-5 py-2.5 font-bold text-white hover:border-canarinho";

function Moldura({
  titulo,
  subtitulo,
  children,
  onFechar,
  extra,
}: {
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
  onFechar: () => void;
  extra?: ReactNode;
}) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") onFechar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-[#050a18] p-4"
    >
      <Palco />
      <div className="comemoracao-conteudo relative flex w-full max-w-4xl flex-col gap-5">
        <header className="flex flex-col gap-1 text-center">
          {subtitulo && <p className="text-sm font-bold text-[#9fc2ff]">{subtitulo}</p>}
          <h2 className="font-placar text-5xl leading-none font-black">{titulo}</h2>
        </header>
        {children}
        <div className="flex flex-wrap justify-center gap-3">
          {extra}
          <button
            type="button"
            autoFocus
            className="rounded-[10px] bg-gradient-to-b from-[#ffd95e] to-[#e0ac17] px-6 py-3 font-bold text-[#0c1620] shadow-[0_5px_0_-1px_#9c7a0e]"
            onClick={onFechar}
          >
            {t("Continuar")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CenaDoCalendario({
  cena,
  c,
  mundo,
  onFechar,
  irAoMercado,
}: {
  cena: Exclude<Cena, { tipo: "sorteio" }>;
  c: Carreira;
  mundo: Mundo;
  onFechar: () => void;
  irAoMercado: () => void;
}) {
  if (cena.tipo === "convocacao") {
    // Os convocados do clube, agrupados pela seleção.
    const porPais = new Map<string, string[]>();
    for (const [id, pais] of cena.convocados) porPais.set(pais, [...(porPais.get(pais) ?? []), id]);
    return (
      <Moldura
        titulo={t("Convocação")}
        subtitulo={t("As seleções chamaram jogadores do seu elenco")}
        onFechar={onFechar}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {[...porPais].map(([pais, ids], i) => {
            const selecao = clubeOuSelecao(mundo, pais);
            return (
              <section
                key={pais}
                className={`sorteio-sai overflow-hidden !p-0 ${PAINEL}`}
                style={{ animationDelay: `${i * 0.15}s` }}
              >
                <span
                  aria-hidden="true"
                  className="block h-1.5"
                  style={{
                    background: `linear-gradient(90deg, ${selecao?.cores.primaria ?? "#f4c430"} 50%, ${selecao?.cores.secundaria ?? "#ffffff"} 50%)`,
                  }}
                />
                <div className="p-4">
                  <h3 className="mb-2 flex items-center gap-2.5 font-placar text-2xl font-extrabold">
                    {selecao && <Escudo clube={selecao} tamanho={34} relevo />}
                    {mundo.pais(pais)?.nome ?? pais}
                  </h3>
                  <ul className="text-sm">
                    {ids.map((id) => (
                      <li key={id} className="border-b border-white/10 py-1 last:border-0">
                        {mundo.jogador(id)?.nome ?? id}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            );
          })}
        </div>
        <p className="text-center text-sm text-[#c9d4dc]">
          {t("Eles desfalcam o time enquanto estiverem com a seleção.")}
        </p>
      </Moldura>
    );
  }
  const caixa = caixaDe(c, mundo);
  if (cena.tipo === "janela-abre") {
    const propostas = (c.propostas ?? []).length;
    const boatos = (c.boatos ?? []).length;
    return (
      <Moldura
        titulo={t("A janela abriu")}
        subtitulo={t("Janela de transferências ({pais})", { pais: cena.pais })}
        onFechar={onFechar}
        extra={
          <button
            type="button"
            className={SECUNDARIO}
            onClick={() => {
              irAoMercado();
              onFechar();
            }}
          >
            {t("Ir ao mercado")}
          </button>
        }
      >
        <div className="grid gap-3 text-center sm:grid-cols-3">
          {[
            [t("Fecha em"), cena.fim],
            [t("Em caixa"), dinheiro(caixa)],
            [t("Propostas e boatos"), t("{p} propostas, {b} boatos", { p: propostas, b: boatos })],
          ].map(([rotulo, valor]) => (
            <div key={rotulo} className={`sorteio-sai ${PAINEL}`}>
              <p className="text-sm text-[#9fc2ff]">{rotulo}</p>
              <p className="font-placar text-3xl font-extrabold">{valor}</p>
            </div>
          ))}
        </div>
      </Moldura>
    );
  }
  // Último dia: as maiores contratações da janela no mundo (os últimos 3 meses).
  const desde = somarDias(c.data, -92);
  const maiores = (c.transferencias ?? [])
    .filter((x) => x.data >= desde && x.valor > 0 && x.para)
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 6);
  return (
    <Moldura
      titulo={t("Último dia da janela")}
      subtitulo={t("Janela de transferências ({pais})", { pais: cena.pais })}
      onFechar={onFechar}
      extra={
        <button
          type="button"
          className={SECUNDARIO}
          onClick={() => {
            irAoMercado();
            onFechar();
          }}
        >
          {t("Ir ao mercado")}
        </button>
      }
    >
      <p className="text-center font-placar text-8xl leading-none font-black tabular-nums text-[#ff8a7a] [text-shadow:0_0_28px_rgba(255,107,92,0.55)]">
        23:59
      </p>
      <p className="text-center text-sm text-[#c9d4dc]">
        {t("Hoje é o último dia para contratar e vender. Em caixa: {valor}.", {
          valor: dinheiro(caixa),
        })}
      </p>
      {maiores.length > 0 && (
        <section className={PAINEL}>
          <h3 className="mb-2 font-placar text-2xl font-extrabold">
            {t("As maiores contratações da janela")}
          </h3>
          <ol className="flex flex-col gap-1 text-sm">
            {maiores.map((x, i) => {
              const para = x.para ? clubeOuSelecao(mundo, x.para) : undefined;
              return (
                <li
                  key={`${x.jogador}-${x.data}`}
                  className="sorteio-sai flex items-center gap-2"
                  style={{ animationDelay: `${i * 0.12}s` }}
                >
                  {para && <Escudo clube={para} tamanho={24} relevo />}
                  <span className="flex-1">
                    {mundo.jogador(x.jogador)?.nome ?? x.jogador}
                    <span className="text-suave">
                      {" "}
                      {t("para o {clube}", { clube: para?.nomeCurto ?? "" })}
                    </span>
                  </span>
                  <b>{dinheiro(x.valor)}</b>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </Moldura>
  );
}
