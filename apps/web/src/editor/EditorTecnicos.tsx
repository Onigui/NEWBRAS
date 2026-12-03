/**
 * Técnicos no editor (17g): quem comanda cada time e a seleção do país, com a reputação. Ficam na
 * fotografia do momento real (os técnicos de verdade); quem fica vazio ganha na carreira um nome
 * gerado pelo país.
 */
import { useMemo, useState } from "react";
import type { Banco, Clube, Momento } from "@newbras/data";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { NOME_REPUTACAO_TECNICO } from "./EditorPaises";
import { gruposDoPais, type Indices } from "./indices";
import { Botao, estiloCampo } from "./ui";

type Real = Momento["tecnicos"][number];

function Linha({
  rotulo,
  icone,
  real,
  doClube,
  onSalvar,
}: {
  rotulo: string;
  icone: React.ReactNode;
  real: Real | undefined;
  /** O nome que o clube já tem no cadastro (sem reputação). */
  doClube?: string | undefined;
  onSalvar: (nome: string, reputacao: number) => void;
}) {
  const [nome, setNome] = useState(real?.nome ?? "");
  const [reputacao, setReputacao] = useState(real?.reputacao ?? 2);
  const mudou = nome.trim() !== (real?.nome ?? "") || (!!real && reputacao !== real.reputacao);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_9rem_5.5rem] items-center gap-2 px-3 py-1.5 text-sm hover:bg-white/5">
      <span className="flex min-w-0 items-center gap-2">
        {icone}
        <span className="truncate">{rotulo}</span>
      </span>
      <input
        className={`${estiloCampo} py-1`}
        value={nome}
        placeholder={doClube ?? t("Nome gerado na carreira")}
        aria-label={t("Técnico de {time}", { time: rotulo })}
        onChange={(e) => setNome(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && mudou) onSalvar(nome.trim(), reputacao);
        }}
      />
      {nome.trim() ? (
        <select
          className={`${estiloCampo} py-1`}
          value={reputacao}
          aria-label={t("Reputação do técnico de {time}", { time: rotulo })}
          onChange={(e) => setReputacao(Number(e.target.value))}
        >
          {NOME_REPUTACAO_TECNICO.map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
      ) : (
        <span className="px-2.5 text-suave">—</span>
      )}
      <Botao
        variante={mudou ? "primario" : "discreto"}
        disabled={!mudou}
        className="py-1"
        onClick={() => onSalvar(nome.trim(), reputacao)}
      >
        {mudou ? t("Salvar") : real ? t("Salvo") : "—"}
      </Botao>
    </li>
  );
}

export function EditorTecnicos({
  banco,
  indices,
  onMomento,
}: {
  banco: Banco;
  indices: Indices;
  onMomento: (f: (m: Momento) => Momento) => void;
}) {
  const [pais, setPais] = useState("BRA");
  const paises = useMemo(
    () =>
      [...banco.paises]
        .filter((p) => indices.clubesDoPais.get(p.codigo)?.length || p.nivel === 0)
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [banco.paises, indices],
  );
  const grupos = useMemo(() => gruposDoPais(banco, indices, pais), [banco, indices, pais]);
  const tecnicos = banco.momento?.tecnicos ?? [];
  const porClube = new Map(tecnicos.filter((x) => x.clube).map((x) => [x.clube!, x]));
  const daSelecao = tecnicos.find((x) => x.selecao === pais);
  const noPais = tecnicos.filter(
    (x) => (x.clube && indices.clubePorId.get(x.clube)?.pais === pais) || x.selecao === pais,
  ).length;
  const nomeDoPais = banco.paises.find((p) => p.codigo === pais)?.nome ?? pais;

  /** Troca o técnico de um clube ou da seleção na fotografia (nome vazio tira). */
  const salvar = (onde: { clube: string } | { selecao: string }, nome: string, reputacao: number) =>
    onMomento((m) => {
      const eh = (x: Real) =>
        "clube" in onde ? x.clube === onde.clube : x.selecao === onde.selecao && !x.clube;
      const antigo = m.tecnicos.find(eh);
      const outros = m.tecnicos.filter((x) => !eh(x));
      // Quem comandava clube e seleção ao mesmo tempo perde só o lugar que mudou.
      const sobra =
        antigo?.clube && antigo.selecao && "selecao" in onde
          ? [{ nome: antigo.nome, reputacao: antigo.reputacao, clube: antigo.clube }]
          : [];
      return {
        ...m,
        tecnicos: [...outros, ...sobra, ...(nome ? [{ nome, reputacao, ...onde }] : [])],
      };
    });

  const linhaDoClube = (c: Clube) => {
    const real = porClube.get(c.id);
    return (
      <Linha
        key={`${c.id}:${real?.nome ?? ""}:${real?.reputacao ?? ""}`}
        rotulo={c.nome}
        icone={<Escudo clube={c} tamanho={18} />}
        real={real}
        doClube={c.tecnico}
        onSalvar={(nome, rep) => salvar({ clube: c.id }, nome, rep)}
      />
    );
  };

  return (
    <section className="flex min-h-0 w-full max-w-5xl flex-col self-center rounded-md border-2 border-placar-borda bg-placar lg:flex-1">
      <header className="flex flex-wrap items-end gap-3 border-b border-placar-borda p-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-bold text-suave">{t("País")}</span>
          <select
            className={`${estiloCampo} w-60`}
            value={pais}
            onChange={(e) => setPais(e.target.value)}
          >
            {paises.map((p) => (
              <option key={p.codigo} value={p.codigo}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        <p className="max-w-2xl text-xs text-suave">
          {t(
            "{n} técnicos de verdade neste país. A reputação pesa no ranking de técnicos e nos convites. Vazio: na carreira, o jogo gera um nome do país.",
            { n: noPais },
          )}
        </p>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_9rem_5.5rem] gap-2 border-b border-placar-borda px-3 py-1.5 text-xs font-bold text-suave">
        <span>{t("Time")}</span>
        <span>{t("Técnico")}</span>
        <span>{t("Reputação")}</span>
        <span />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        <h3 className="px-3 pt-3 pb-1 text-xs font-bold text-canarinho">{t("Seleção")}</h3>
        <ul>
          <Linha
            key={`sel:${pais}:${daSelecao?.nome ?? ""}:${daSelecao?.reputacao ?? ""}`}
            rotulo={t("{pais} (seleção)", { pais: nomeDoPais })}
            icone={<span className="w-[18px] text-center">★</span>}
            real={daSelecao}
            onSalvar={(nome, rep) => salvar({ selecao: pais }, nome, rep)}
          />
        </ul>
        {grupos.map((g) => (
          <div key={g.id}>
            <h3 className="px-3 pt-3 pb-1 text-xs font-bold text-canarinho">{g.nome}</h3>
            <ul>{g.clubes.map(linhaDoClube)}</ul>
          </div>
        ))}
      </div>
    </section>
  );
}
