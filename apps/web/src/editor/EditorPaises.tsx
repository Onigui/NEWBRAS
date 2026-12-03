/**
 * Países e seleções no editor (17g): o país (nome, confederação, cores, temporada, janelas e
 * grupo de nomes) e a seleção dele (reputação, pontos no ranking da Fifa e técnico de verdade).
 * Criar país novo também: começa só com a seleção.
 */
import { useMemo, useState, type FormEvent } from "react";
import {
  CONFEDERACOES,
  Pais,
  problemasDoZod,
  type Banco,
  type Momento,
  type Pais as PaisT,
  type Periodo,
  type Problema,
  type Selecao,
} from "@newbras/data";
import { t } from "@newbras/textos";
import { normalizar, type Indices } from "./indices";
import { Botao, Campo, ListaProblemas, estiloCampo } from "./ui";

export const NOME_REPUTACAO_TECNICO = [
  t("Municipal"),
  t("Estadual"),
  t("Regional"),
  t("Nacional"),
  t("Continental"),
  t("Mundial"),
] as const;

const NOME_REPUTACAO_SELECAO = [
  t("Fraca"),
  t("Modesta"),
  t("Média"),
  t("Forte"),
  t("Potência mundial"),
] as const;

const NOME_NIVEL = [
  t("Só a seleção"),
  t("Várias divisões e todas as copas"),
  t("1ª e 2ª divisão e copa nacional"),
  t("Só a 1ª divisão"),
] as const;

function Bandeira({ pais, tamanho = 18 }: { pais: Pick<PaisT, "cores">; tamanho?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-[2px] ring-1 ring-white/20"
      style={{
        width: tamanho,
        height: Math.round(tamanho * 0.68),
        background: `linear-gradient(90deg, ${pais.cores.primaria} 50%, ${pais.cores.secundaria} 50%)`,
      }}
    />
  );
}

function CampoPeriodo({
  valor,
  onMudar,
  rotulo,
}: {
  valor: Periodo;
  onMudar: (p: Periodo) => void;
  rotulo?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 text-sm">
      {rotulo && <span className="w-20 shrink-0 text-suave">{rotulo}</span>}
      <input
        className={`${estiloCampo} w-24`}
        value={valor.inicio}
        placeholder={t("MM-DD")}
        aria-label={t("Início (MM-DD)")}
        onChange={(e) => onMudar({ ...valor, inicio: e.target.value })}
      />
      <span className="text-suave">{t("a")}</span>
      <input
        className={`${estiloCampo} w-24`}
        value={valor.fim}
        placeholder={t("MM-DD")}
        aria-label={t("Fim (MM-DD)")}
        onChange={(e) => onMudar({ ...valor, fim: e.target.value })}
      />
    </div>
  );
}

function FormPais({
  pais,
  novo,
  existe,
  gruposDeNomes,
  onSalvar,
}: {
  pais: PaisT;
  novo: boolean;
  existe: (codigo: string) => boolean;
  gruposDeNomes: readonly string[];
  onSalvar: (p: PaisT) => void;
}) {
  const [p, setP] = useState<PaisT>(pais);
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [salvo, setSalvo] = useState(false);
  const mudar = (parcial: Partial<PaisT>) => {
    setSalvo(false);
    setP((a) => ({ ...a, ...parcial }));
  };

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (novo && existe(p.codigo)) {
      setProblemas([
        { onde: t("Código"), mensagem: t("já existe um país com esse código"), nivel: "erro" },
      ]);
      return;
    }
    const r = Pais.safeParse(p);
    if (!r.success) {
      setProblemas(problemasDoZod(r.error, p));
      return;
    }
    setProblemas([]);
    setSalvo(true);
    onSalvar(r.data);
  };

  return (
    <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-3">
      <Campo rotulo={t("Nome")} className="sm:col-span-2">
        <input
          className={estiloCampo}
          value={p.nome}
          required
          onChange={(e) => mudar({ nome: e.target.value })}
        />
      </Campo>
      <Campo rotulo={t("Código")} {...(novo ? { dica: t("3 letras, como na Fifa") } : {})}>
        <input
          className={estiloCampo}
          value={p.codigo}
          maxLength={3}
          disabled={!novo}
          onChange={(e) => mudar({ codigo: e.target.value.toUpperCase() })}
        />
      </Campo>
      <Campo rotulo={t("Confederação")}>
        <select
          className={estiloCampo}
          value={p.confederacao}
          onChange={(e) => mudar({ confederacao: e.target.value as PaisT["confederacao"] })}
        >
          {CONFEDERACOES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Campo>
      <Campo
        rotulo={t("Nomes dos jogadores gerados")}
        dica={t("O estilo dos nomes que o jogo cria para esse país.")}
      >
        <select
          className={estiloCampo}
          value={p.grupoNomes}
          onChange={(e) => mudar({ grupoNomes: e.target.value })}
        >
          {gruposDeNomes.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </Campo>
      <Campo
        rotulo={t("Profundidade")}
        dica={t("As divisões de verdade vêm das competições do país.")}
      >
        <select
          className={estiloCampo}
          value={p.nivel}
          onChange={(e) => mudar({ nivel: Number(e.target.value) as PaisT["nivel"] })}
        >
          {NOME_NIVEL.map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
      </Campo>
      <div className="flex flex-col gap-1 text-sm">
        <span className="font-bold text-suave">{t("Cores da seleção")}</span>
        <div className="flex items-center gap-3">
          {(["primaria", "secundaria"] as const).map((k) => (
            <input
              key={k}
              type="color"
              aria-label={k === "primaria" ? t("Cor principal") : t("Cor secundária")}
              value={p.cores[k]}
              onChange={(e) => mudar({ cores: { ...p.cores, [k]: e.target.value.toUpperCase() } })}
              className="h-8 w-11 cursor-pointer rounded-sm border border-placar-borda bg-transparent"
            />
          ))}
          <Bandeira pais={p} tamanho={30} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="text-sm font-bold text-suave">{t("Temporada dos clubes")}</span>
        <CampoPeriodo valor={p.temporada} onMudar={(temporada) => mudar({ temporada })} />
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-3">
        <span className="text-sm font-bold text-suave">{t("Janelas de transferência")}</span>
        {p.janelas.map((j, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <CampoPeriodo
              rotulo={t("{n}ª janela", { n: i + 1 })}
              valor={j}
              onMudar={(nova) => mudar({ janelas: p.janelas.map((x, k) => (k === i ? nova : x)) })}
            />
            {p.janelas.length > 1 && (
              <Botao
                variante="discreto"
                onClick={() => mudar({ janelas: p.janelas.filter((_, k) => k !== i) })}
              >
                {t("Tirar")}
              </Botao>
            )}
          </div>
        ))}
        {p.janelas.length < 4 && (
          <Botao
            className="self-start"
            onClick={() => mudar({ janelas: [...p.janelas, { inicio: "07-01", fim: "08-31" }] })}
          >
            {t("Adicionar janela")}
          </Botao>
        )}
      </div>
      <div className="flex items-center justify-end gap-3 sm:col-span-3">
        {salvo && <span className="text-sm text-[#9be597]">{t("Salvo")}</span>}
        <Botao variante="primario" type="submit">
          {novo ? t("Criar país") : t("Salvar país")}
        </Botao>
      </div>
      <div className="sm:col-span-3">
        <ListaProblemas problemas={problemas} />
      </div>
    </form>
  );
}

function FormSelecao({
  pais,
  selecao,
  momento,
  onSalvarSelecao,
  onMomento,
}: {
  pais: PaisT;
  selecao: Selecao | undefined;
  momento: Momento | undefined;
  onSalvarSelecao: (s: Selecao) => void;
  onMomento: (f: (m: Momento) => Momento) => void;
}) {
  const real = momento?.tecnicos.find((x) => x.selecao === pais.codigo);
  const [reputacao, setReputacao] = useState(selecao?.reputacao ?? 2);
  const [pontos, setPontos] = useState(String(momento?.rankingFifa?.pontos[pais.codigo] ?? ""));
  const [tecnico, setTecnico] = useState(real?.nome ?? "");
  const [repTecnico, setRepTecnico] = useState(real?.reputacao ?? 3);
  const [salvo, setSalvo] = useState(false);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    onSalvarSelecao({ ...(selecao ?? { pais: pais.codigo }), reputacao });
    const n = Number(pontos.replace(",", "."));
    onMomento((m) => {
      const outros = m.tecnicos.filter((x) => x.selecao !== pais.codigo);
      // O técnico do clube que também comanda a seleção continua no clube.
      const doClube = real?.clube
        ? [{ nome: real.nome, reputacao: real.reputacao, clube: real.clube }]
        : [];
      const nome = tecnico.trim();
      const tecnicos = [
        ...outros,
        ...doClube,
        ...(nome ? [{ nome, reputacao: repTecnico, selecao: pais.codigo }] : []),
      ];
      const pontosNovos = { ...(m.rankingFifa?.pontos ?? {}) };
      if (pontos.trim() && Number.isFinite(n) && n >= 0) pontosNovos[pais.codigo] = n;
      else delete pontosNovos[pais.codigo];
      return {
        ...m,
        tecnicos,
        rankingFifa: { data: m.rankingFifa?.data ?? m.data, pontos: pontosNovos },
      };
    });
    setSalvo(true);
  };

  return (
    <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-3">
      <Campo rotulo={t("Reputação da seleção")}>
        <select
          className={estiloCampo}
          value={reputacao}
          onChange={(e) => {
            setSalvo(false);
            setReputacao(Number(e.target.value));
          }}
        >
          {NOME_REPUTACAO_SELECAO.map((n, i) => (
            <option key={i} value={i + 1}>
              {i + 1}: {n}
            </option>
          ))}
        </select>
      </Campo>
      <Campo
        rotulo={t("Pontos no ranking da Fifa")}
        dica={t("Vazio: o jogo calcula pela profundidade do país.")}
      >
        <input
          className={estiloCampo}
          inputMode="decimal"
          value={pontos}
          onChange={(e) => {
            setSalvo(false);
            setPontos(e.target.value);
          }}
        />
      </Campo>
      <span />
      <Campo
        rotulo={t("Técnico da seleção")}
        dica={t("Vazio: o jogo gera um nome do país.")}
        className="sm:col-span-2"
      >
        <input
          className={estiloCampo}
          value={tecnico}
          onChange={(e) => {
            setSalvo(false);
            setTecnico(e.target.value);
          }}
        />
      </Campo>
      <Campo rotulo={t("Reputação do técnico")}>
        <select
          className={estiloCampo}
          value={repTecnico}
          disabled={!tecnico.trim()}
          onChange={(e) => {
            setSalvo(false);
            setRepTecnico(Number(e.target.value));
          }}
        >
          {NOME_REPUTACAO_TECNICO.map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
      </Campo>
      <div className="flex items-center justify-end gap-3 sm:col-span-3">
        {salvo && <span className="text-sm text-[#9be597]">{t("Salvo")}</span>}
        <Botao variante="primario" type="submit">
          {t("Salvar seleção")}
        </Botao>
      </div>
    </form>
  );
}

export function EditorPaises({
  banco,
  indices,
  onSalvarPais,
  onSalvarSelecao,
  onMomento,
}: {
  banco: Banco;
  indices: Indices;
  onSalvarPais: (p: PaisT) => void;
  onSalvarSelecao: (s: Selecao) => void;
  onMomento: (f: (m: Momento) => Momento) => void;
}) {
  const [busca, setBusca] = useState("");
  const [escolhido, setEscolhido] = useState<string>("BRA");
  const [novo, setNovo] = useState<PaisT | null>(null);
  const paises = useMemo(
    () => [...banco.paises].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [banco.paises],
  );
  const gruposDeNomes = useMemo(
    () => [...new Set(banco.paises.map((p) => p.grupoNomes))].sort(),
    [banco.paises],
  );
  const alvo = normalizar(busca);
  const visiveis = alvo
    ? paises.filter(
        (p) => normalizar(p.nome).includes(alvo) || p.codigo.includes(busca.toUpperCase()),
      )
    : paises;
  const pais = novo ?? banco.paises.find((p) => p.codigo === escolhido) ?? paises[0];
  const selecao = pais ? banco.selecoes.find((s) => s.pais === pais.codigo) : undefined;
  const clubes = pais ? (indices.clubesDoPais.get(pais.codigo)?.length ?? 0) : 0;
  const jogadores = useMemo(
    () => (pais ? banco.jogadores.filter((j) => j.nacionalidade === pais.codigo).length : 0),
    [banco.jogadores, pais],
  );

  const criar = () => {
    const modelo = banco.paises.find((p) => p.codigo === escolhido) ?? paises[0]!;
    setNovo({
      ...modelo,
      codigo: "",
      nome: t("Novo país"),
      nivel: 0,
      cores: { primaria: "#1F5FAF", secundaria: "#FFFFFF" },
    });
  };

  return (
    <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[21rem_1fr]">
      <aside className="flex max-h-[60vh] min-h-0 min-w-0 flex-col rounded-md border-2 border-placar-borda bg-placar lg:max-h-none">
        <div className="flex flex-col gap-2 border-b border-placar-borda p-3">
          <label className="text-xs font-bold text-suave" htmlFor="editor-busca-pais">
            {t("Procurar país")}
          </label>
          <input
            id="editor-busca-pais"
            type="search"
            className={estiloCampo}
            placeholder={t("Ex.: Argentina, ARG")}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          <Botao onClick={criar}>{t("Adicionar país")}</Botao>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto py-1">
          {visiveis.map((p) => (
            <li key={p.codigo}>
              <button
                type="button"
                onClick={() => {
                  setNovo(null);
                  setEscolhido(p.codigo);
                }}
                aria-current={!novo && p.codigo === pais?.codigo ? "true" : undefined}
                className={`flex w-full items-center gap-2.5 border-l-4 px-3 py-1.5 text-left text-sm hover:bg-[#24364a] ${!novo && p.codigo === pais?.codigo ? "border-canarinho bg-[#24364a]" : "border-transparent"}`}
              >
                <Bandeira pais={p} />
                <span className="flex-1 truncate">{p.nome}</span>
                <span className="shrink-0 text-xs text-suave">
                  {p.codigo} · {p.confederacao}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {pais && (
        <section
          key={novo ? "novo" : pais.codigo}
          className="flex min-h-0 flex-col gap-5 overflow-y-auto rounded-md border-2 border-placar-borda bg-placar p-4"
        >
          <header className="flex items-center gap-3">
            <Bandeira pais={pais} tamanho={44} />
            <div>
              <h2 className="font-placar text-3xl font-extrabold">{pais.nome}</h2>
              {!novo && (
                <p className="text-sm text-suave">
                  {t("{clubes} times e {jogadores} jogadores dessa nacionalidade", {
                    clubes,
                    jogadores: jogadores.toLocaleString("pt-BR"),
                  })}
                </p>
              )}
            </div>
          </header>
          <div>
            <h3 className="mb-2 text-sm font-bold text-canarinho">{t("País")}</h3>
            <FormPais
              pais={pais}
              novo={!!novo}
              existe={(c) => banco.paises.some((p) => p.codigo === c)}
              gruposDeNomes={gruposDeNomes}
              onSalvar={(p) => {
                onSalvarPais(p);
                if (novo) {
                  setNovo(null);
                  setEscolhido(p.codigo);
                }
              }}
            />
          </div>
          {!novo && (
            <div>
              <h3 className="mb-2 text-sm font-bold text-canarinho">{t("Seleção")}</h3>
              <FormSelecao
                pais={pais}
                selecao={selecao}
                momento={banco.momento}
                onSalvarSelecao={onSalvarSelecao}
                onMomento={onMomento}
              />
              {jogadores < 23 && (
                <p className="mt-2 text-xs text-suave">
                  {t(
                    "Para a seleção entrar em campo, ela precisa de pelo menos 23 jogadores dessa nacionalidade e de uma competição.",
                  )}
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
