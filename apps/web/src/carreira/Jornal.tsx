/**
 * Jornal da carreira (17h; em grade na 16c): as matérias em cartões com miniatura, editoria, veículo e
 * horário, a manchete primeiro, e a rede em cartões de post, com perfis de imprensa de vários países
 * comentando no seu tom. Veículos e perfis fictícios.
 */
import { useMemo, useState } from "react";
import {
  dataCurta,
  manchete,
  materias,
  postsDaRede,
  type Carreira,
  type Editoria,
  type Materia,
} from "@newbras/engine";
import { corDeTexto, type Clube } from "@newbras/data";
import { locale, t } from "@newbras/textos";
import { textoDoMotor } from "../moeda";
import { Escudo } from "../components/Escudo";
import type { MundoMontado } from "./useCarreira";
import { MateriaAberta } from "./MateriaAberta";

const EDITORIA: Record<Editoria, { nome: string; cor: string; fundo: string }> = {
  resultados: { nome: t("Resultados"), cor: "#7ed37a", fundo: "#0b4a2a" },
  mercado: { nome: t("Mercado"), cor: "#ffb34d", fundo: "#4a3212" },
  elenco: { nome: t("Elenco"), cor: "#7cc4f5", fundo: "#17324a" },
  clube: { nome: t("Clube"), cor: "#c49bff", fundo: "#2e2350" },
  premios: { nome: t("Prêmios"), cor: "#f4c430", fundo: "#4a3c12" },
  selecao: { nome: t("Seleção"), cor: "#4fd1c5", fundo: "#0f3d3a" },
  boatos: { nome: t("Boatos"), cor: "#ff8ac2", fundo: "#4a2140" },
  agenda: { nome: t("Agenda"), cor: "#9aa7b4", fundo: "#26313d" },
};

/** Quantas matérias a grade mostra de início, e quantas a mais a cada "Mais notícias". */
const NA_GRADE = 6;
const A_MAIS = 9;

/** Valores em dinheiro com separador de milhar (os outros números ficam como estão). */
function texto(n: { texto: string; params?: Readonly<Record<string, string | number>> }): string {
  return textoDoMotor(n.texto, n.params);
}

/** Sigla do veículo (as iniciais das palavras que não são preposição). */
function sigla(veiculo: string): string {
  return veiculo
    .split(/\s+/)
    .filter((p) => p.length > 2)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/** A miniatura da matéria: o placar, o escudo do clube ou a editoria, nas cores de quem aparece. */
function Miniatura({ m, clube }: { m: Materia; clube: Clube | undefined }) {
  const p = m.noticia.params ?? {};
  const placar =
    typeof p.gc === "number" && typeof p.gf === "number" ? `${p.gc} x ${p.gf}` : undefined;
  const fundo =
    clube && (placar || m.editoria !== "boatos")
      ? clube.cores.primaria
      : EDITORIA[m.editoria].fundo;
  const tinta = corDeTexto(fundo);
  return (
    <div
      aria-hidden="true"
      className="relative flex h-[108px] items-end overflow-hidden px-3.5 py-3"
      style={{ background: fundo, color: tinta }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(110% 120% at 85% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 60%)",
        }}
      />
      {placar ? (
        <span className="relative font-placar text-[46px] leading-[0.9] font-black [text-shadow:0_6px_14px_rgba(0,0,0,0.35)]">
          {placar}
        </span>
      ) : m.editoria === "boatos" ? (
        <span
          className="relative font-placar text-[56px] leading-[0.9] font-black"
          style={{ color: EDITORIA.boatos.cor }}
        >
          ?
        </span>
      ) : clube ? (
        <span className="relative">
          <Escudo clube={clube} tamanho={50} relevo />
        </span>
      ) : (
        <span
          className="relative font-placar text-[34px] leading-[0.9] font-black"
          style={{ color: EDITORIA[m.editoria].cor }}
        >
          {EDITORIA[m.editoria].nome}
        </span>
      )}
      <span
        className="absolute top-2.5 right-2.5 rounded-[5px] bg-[#0c1620]/85 px-2 py-0.5 text-xs font-bold"
        style={{ color: EDITORIA[m.editoria].cor }}
      >
        {EDITORIA[m.editoria].nome}
      </span>
    </div>
  );
}

function CartaoDaMateria({
  m,
  clube,
  onAbrir,
}: {
  m: Materia;
  clube: Clube | undefined;
  onAbrir: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      className="sobe flex flex-col overflow-hidden rounded-xl border border-placar-borda bg-placar text-left shadow-[0_10px_20px_-12px_rgba(0,0,0,0.7)] hover:border-canarinho"
    >
      <Miniatura m={m} clube={clube} />
      <div className="flex flex-1 flex-col gap-2 px-3.5 pt-3 pb-3.5">
        <span className="text-base leading-snug font-bold text-white">{texto(m.noticia)}</span>
        <span className="mt-auto flex items-center gap-2 text-xs text-suave">
          <span
            aria-hidden="true"
            className="flex h-[18px] min-w-[18px] items-center justify-center rounded px-0.5 text-[10px] font-bold text-[#13202b]"
            style={{ background: EDITORIA[m.editoria].cor }}
          >
            {sigla(m.veiculo)}
          </span>
          {m.veiculo}, {dataCurta(m.noticia.data)} {t("às {hora}", { hora: m.hora })}
        </span>
      </div>
    </button>
  );
}

export function Jornal({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const { mundo } = montado;
  const [aba, setAba] = useState<"jornal" | "rede">("jornal");
  const [filtro, setFiltro] = useState<Editoria | "">("");
  const [quantas, setQuantas] = useState(NA_GRADE);
  const [aberta, setAberta] = useState<Materia | null>(null);
  const lista = useMemo(() => materias(c, mundo), [c, mundo]);
  const capa = useMemo(() => manchete(lista), [lista]);
  const posts = useMemo(() => postsDaRede(c, mundo, lista), [c, mundo, lista]);
  // A manchete abre a grade; o resto vem na ordem do jornal.
  const ordenadas = filtro
    ? lista.filter((m) => m.editoria === filtro)
    : capa
      ? [capa, ...lista.filter((m) => m !== capa)]
      : lista;
  const presentes = useMemo(() => new Set(lista.map((m) => m.editoria)), [lista]);

  return (
    <section aria-labelledby="t-noticias" className="flex flex-col gap-3.5">
      {aberta && (
        <MateriaAberta
          c={c}
          montado={montado}
          m={aberta}
          todas={lista}
          editorias={EDITORIA}
          onAbrir={setAberta}
          onFechar={() => setAberta(null)}
        />
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id="t-noticias" className="font-placar text-3xl font-extrabold">
          {t("Principais notícias")}
        </h2>
        <div className="flex gap-1" role="tablist" aria-label={t("Notícias")}>
          {(
            [
              ["jornal", t("Jornal")],
              ["rede", t("Na rede")],
            ] as const
          ).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={`rounded-full px-3.5 py-1.5 text-sm ${aba === id ? "bg-canarinho font-bold text-placar" : "bg-aba text-[#c9d4dc] hover:text-white"}`}
            >
              {rotulo}
            </button>
          ))}
        </div>
        {aba === "jornal" && (
          <select
            className="ml-auto rounded-md border border-placar-borda bg-placar px-2 py-1.5 text-sm"
            value={filtro}
            aria-label={t("Editoria")}
            onChange={(e) => {
              setFiltro(e.target.value as Editoria | "");
              setQuantas(NA_GRADE);
            }}
          >
            <option value="">{t("Todas as editorias")}</option>
            {(Object.keys(EDITORIA) as Editoria[])
              .filter((e) => presentes.has(e))
              .map((e) => (
                <option key={e} value={e}>
                  {EDITORIA[e].nome}
                </option>
              ))}
          </select>
        )}
      </div>

      {aba === "jornal" && (
        <>
          {ordenadas.length ? (
            <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(270px,1fr))]">
              {ordenadas.slice(0, quantas).map((m, i) => (
                <CartaoDaMateria
                  key={`${m.noticia.data}-${i}`}
                  m={m}
                  clube={m.clube ? mundo.clube(m.clube) : undefined}
                  onAbrir={() => setAberta(m)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-suave">{t("Nada por aqui ainda.")}</p>
          )}
          {ordenadas.length > quantas && (
            <button
              type="button"
              onClick={() => setQuantas((n) => n + A_MAIS)}
              className="self-center rounded-full bg-aba px-6 py-2.5 text-sm font-bold text-cal hover:text-canarinho"
            >
              {t("Mais notícias")}
            </button>
          )}
        </>
      )}

      {aba === "rede" && (
        <ul className="grid gap-3 text-sm [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
          {posts.slice(0, quantas * 2).map((p, i) => {
            const cores = mundo.pais(p.perfil.pais)?.cores;
            return (
              <li
                key={`${p.data}-${i}`}
                className="flex gap-3 rounded-xl border border-placar-borda bg-placar p-3.5"
              >
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-black ring-2"
                  style={{
                    background: cores?.primaria ?? "#24364a",
                    color: corDeTexto(cores?.primaria ?? "#24364a"),
                    // A borda leva a segunda cor do país do perfil.
                    ["--tw-ring-color" as string]: cores?.secundaria ?? "#ffffff33",
                  }}
                >
                  {p.perfil.nome
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((x) => x[0])
                    .join("")}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-xs">
                    <b className="text-cal">{p.perfil.nome}</b>{" "}
                    <span className="text-suave">
                      {p.perfil.arroba}, {dataCurta(p.data)} {t("às {hora}", { hora: p.hora })}
                    </span>
                  </p>
                  <p className="leading-snug">{t(p.texto, p.params)}</p>
                  <p className="mt-auto text-xs text-suave">
                    {t("{n} curtidas", { n: p.curtidas.toLocaleString(locale()) })}
                  </p>
                </div>
              </li>
            );
          })}
          {!posts.length && (
            <li className="text-suave">{t("A rede ainda não falou do seu time.")}</li>
          )}
        </ul>
      )}
      {aba === "rede" && posts.length > quantas * 2 && (
        <button
          type="button"
          onClick={() => setQuantas((n) => n + A_MAIS)}
          className="self-center rounded-full bg-aba px-6 py-2.5 text-sm font-bold text-cal hover:text-canarinho"
        >
          {t("Mais posts")}
        </button>
      )}
    </section>
  );
}
