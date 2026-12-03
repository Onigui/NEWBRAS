/**
 * Jornal da carreira (17h): a manchete do momento, as matérias com editoria, veículo e horário, e a
 * rede, com perfis de imprensa de vários países comentando no seu tom. Veículos e perfis fictícios.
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
import { corDeTexto } from "@newbras/data";
import { locale, t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import type { MundoMontado } from "./useCarreira";

const EDITORIA: Record<Editoria, { nome: string; cor: string }> = {
  resultados: { nome: t("Resultados"), cor: "#7ed37a" },
  mercado: { nome: t("Mercado"), cor: "#ffb34d" },
  elenco: { nome: t("Elenco"), cor: "#7cc4f5" },
  clube: { nome: t("Clube"), cor: "#c49bff" },
  premios: { nome: t("Prêmios"), cor: "#f4c430" },
  selecao: { nome: t("Seleção"), cor: "#4fd1c5" },
  boatos: { nome: t("Boatos"), cor: "#ff8ac2" },
  agenda: { nome: t("Agenda"), cor: "#9aa7b4" },
};

/** Valores em dinheiro com separador de milhar (os outros números ficam como estão). */
function texto(n: { texto: string; params?: Readonly<Record<string, string | number>> }): string {
  const params = Object.fromEntries(
    Object.entries(n.params ?? {}).map(([k, v]) => [
      k,
      typeof v === "number" && /valor|salario|receita|saldo|cache|renda|preco|lance|multa/i.test(k)
        ? v.toLocaleString(locale())
        : v,
    ]),
  );
  return t(n.texto, params);
}

function Meta({ m }: { m: Materia }) {
  return (
    <span className="text-xs text-suave">
      {m.veiculo}, {dataCurta(m.noticia.data)} {t("às {hora}", { hora: m.hora })}
    </span>
  );
}

export function Jornal({ c, montado }: { c: Carreira; montado: MundoMontado }) {
  const { mundo } = montado;
  const [aba, setAba] = useState<"jornal" | "rede">("jornal");
  const [filtro, setFiltro] = useState<Editoria | "">("");
  const lista = useMemo(() => materias(c, mundo), [c, mundo]);
  const capa = useMemo(() => manchete(lista), [lista]);
  const posts = useMemo(() => postsDaRede(c, mundo, lista), [c, mundo, lista]);
  const visiveis = lista.filter(
    (m) => (!filtro || m.editoria === filtro) && m !== (filtro ? undefined : capa),
  );
  const presentes = useMemo(() => new Set(lista.map((m) => m.editoria)), [lista]);
  const escudo = (id: string | undefined, tamanho: number) => {
    const clube = id ? mundo.clube(id) : undefined;
    return clube ? <Escudo clube={clube} tamanho={tamanho} /> : null;
  };

  return (
    <div className="flex flex-col rounded border border-placar-borda p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-bold text-suave">{t("Notícias")}</p>
        <div className="flex gap-1" role="tablist">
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
              className={`rounded px-2 py-0.5 text-xs ${aba === id ? "bg-canarinho font-bold text-black" : "text-suave hover:text-canarinho"}`}
            >
              {rotulo}
            </button>
          ))}
        </div>
        {aba === "jornal" && (
          <select
            className="ml-auto rounded border border-placar-borda bg-transparent px-1.5 py-0.5 text-xs"
            value={filtro}
            aria-label={t("Editoria")}
            onChange={(e) => setFiltro(e.target.value as Editoria | "")}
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
        <div className="mt-2 flex max-h-[32rem] flex-col overflow-y-auto">
          {capa && !filtro && (
            <article className="mb-2 flex gap-3 rounded border border-white/10 bg-white/[0.03] p-3">
              {escudo(capa.clube, 44)}
              <div className="min-w-0">
                <p className="text-xs font-bold" style={{ color: EDITORIA[capa.editoria].cor }}>
                  {EDITORIA[capa.editoria].nome}
                </p>
                <h3 className="font-placar text-2xl leading-tight font-bold">
                  {texto(capa.noticia)}
                </h3>
                <Meta m={capa} />
              </div>
            </article>
          )}
          <ul className="flex flex-col text-sm">
            {visiveis.slice(0, 40).map((m, i) => (
              <li
                key={`${m.noticia.data}-${i}`}
                className="flex gap-2.5 border-b border-white/5 py-1.5"
              >
                <span className="mt-0.5 w-[18px] shrink-0">{escudo(m.clube, 18)}</span>
                <div className="min-w-0 flex-1">
                  <p>
                    <span
                      className="mr-1.5 text-xs font-bold"
                      style={{ color: EDITORIA[m.editoria].cor }}
                    >
                      {EDITORIA[m.editoria].nome}
                    </span>
                    {texto(m.noticia)}
                  </p>
                  <Meta m={m} />
                </div>
              </li>
            ))}
            {!visiveis.length && <li className="py-2 text-suave">{t("Nada por aqui ainda.")}</li>}
          </ul>
        </div>
      )}

      {aba === "rede" && (
        <ul className="mt-2 flex max-h-[32rem] flex-col gap-2 overflow-y-auto text-sm">
          {posts.map((p, i) => {
            const cores = mundo.pais(p.perfil.pais)?.cores;
            return (
              <li
                key={`${p.data}-${i}`}
                className="flex gap-2.5 rounded border border-white/10 p-2.5"
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black ring-2"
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
                <div className="min-w-0 flex-1">
                  <p className="text-xs">
                    <b className="text-cal">{p.perfil.nome}</b>{" "}
                    <span className="text-suave">
                      {p.perfil.arroba}, {dataCurta(p.data)} {t("às {hora}", { hora: p.hora })}
                    </span>
                  </p>
                  <p className="mt-0.5">{t(p.texto, p.params)}</p>
                  <p className="mt-1 text-xs text-suave">
                    {t("{n} curtidas", { n: p.curtidas.toLocaleString(locale()) })}
                  </p>
                </div>
              </li>
            );
          })}
          {!posts.length && (
            <li className="py-2 text-suave">{t("A rede ainda não falou do seu time.")}</li>
          )}
        </ul>
      )}
    </div>
  );
}
