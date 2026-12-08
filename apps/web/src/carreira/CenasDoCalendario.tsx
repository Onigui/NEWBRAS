/**
 * Cenas do calendário (17k): a convocação (os jogadores do clube chamados pelas seleções, com a
 * bandeira e a data da volta) e a janela de transferências, na abertura (quanto há em caixa, as
 * propostas e os boatos do clube) e no último dia (as maiores contratações da janela no mundo e o
 * relógio do fechamento). Sempre com "Continuar" (Esc); com menos movimento, sem animação.
 */
import { useEffect } from "react";
import { caixaDe, clubeOuSelecao, somarDias, type Carreira, type Mundo } from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { dinheiro } from "../moeda";
import type { Cena } from "./useComemoracoes";

function Moldura({
  titulo,
  subtitulo,
  children,
  onFechar,
  extra,
}: {
  titulo: string;
  subtitulo?: string;
  children: React.ReactNode;
  onFechar: () => void;
  extra?: React.ReactNode;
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-[#0e1620f5] p-4"
    >
      <div className="comemoracao-conteudo flex w-full max-w-3xl flex-col gap-4">
        <header className="text-center">
          {subtitulo && <p className="text-sm text-suave">{subtitulo}</p>}
          <h2 className="font-placar text-4xl font-black text-canarinho">{titulo}</h2>
        </header>
        {children}
        <div className="flex justify-center gap-2">
          {extra}
          <button
            type="button"
            autoFocus
            className="rounded-sm bg-canarinho px-6 py-2 font-placar text-2xl font-bold text-placar"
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
                className="sorteio-sai rounded-md border border-placar-borda bg-placar p-3"
                style={{ animationDelay: `${i * 0.15}s` }}
              >
                <h3 className="mb-2 flex items-center gap-2 font-placar text-xl font-bold">
                  {selecao && <Escudo clube={selecao} tamanho={28} />}
                  {mundo.pais(pais)?.nome ?? pais}
                </h3>
                <ul className="text-sm">
                  {ids.map((id) => (
                    <li key={id} className="border-b border-white/5 py-0.5">
                      {mundo.jogador(id)?.nome ?? id}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <p className="text-center text-xs text-suave">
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
            className="rounded-sm bg-white/10 px-4 py-2 font-bold hover:bg-white/20"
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
            <div
              key={rotulo}
              className="sorteio-sai rounded-md border border-placar-borda bg-placar p-3"
            >
              <p className="text-xs text-suave">{rotulo}</p>
              <p className="font-placar text-2xl font-bold">{valor}</p>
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
          className="rounded-sm bg-white/10 px-4 py-2 font-bold hover:bg-white/20"
          onClick={() => {
            irAoMercado();
            onFechar();
          }}
        >
          {t("Ir ao mercado")}
        </button>
      }
    >
      <p className="text-center font-placar text-6xl font-black tabular-nums text-[#ff8a7a]">
        23:59
      </p>
      <p className="text-center text-sm text-suave">
        {t("Hoje é o último dia para contratar e vender. Em caixa: {valor}.", {
          valor: dinheiro(caixa),
        })}
      </p>
      {maiores.length > 0 && (
        <section className="rounded-md border border-placar-borda bg-placar p-3">
          <h3 className="mb-2 font-bold">{t("As maiores contratações da janela")}</h3>
          <ol className="flex flex-col gap-1 text-sm">
            {maiores.map((x, i) => {
              const para = x.para ? clubeOuSelecao(mundo, x.para) : undefined;
              return (
                <li
                  key={`${x.jogador}-${x.data}`}
                  className="sorteio-sai flex items-center gap-2"
                  style={{ animationDelay: `${i * 0.12}s` }}
                >
                  {para && <Escudo clube={para} tamanho={20} />}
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
