/**
 * Competições no editor (17g, segunda parte): nome, calendário, pontos e desempate, quem joga,
 * o formato das fases, acesso e rebaixamento e as vagas que a competição dá em outras. Criar liga
 * ou copa nova num país; deletar só as que foram criadas aqui.
 */
import { useMemo, useState } from "react";
import {
  Competicao,
  CRITERIOS_DESEMPATE,
  novaCopa,
  novaLiga,
  novoId,
  problemasDoZod,
  vagasQueDa,
  type Banco,
  type Competicao as CompeticaoT,
  type Fase,
  type Problema,
} from "@newbras/data";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { normalizar, type Indices } from "./indices";
import { Botao, Campo, ListaProblemas, estiloCampo } from "./ui";

const NOME_CRITERIO: Record<(typeof CRITERIOS_DESEMPATE)[number], string> = {
  pontos: t("Pontos"),
  vitorias: t("Vitórias"),
  saldo: t("Saldo de gols"),
  "gols-pro": t("Gols marcados"),
  "confronto-direto": t("Confronto direto"),
  "saldo-confronto-direto": t("Saldo no confronto direto"),
  "gols-fora": t("Gols fora de casa"),
  "menos-derrotas": t("Menos derrotas"),
  cartoes: t("Menos cartões"),
  sorteio: t("Sorteio"),
};

const NOME_TIPO: Record<CompeticaoT["tipo"], string> = {
  liga: t("Liga"),
  copa: t("Copa"),
  supercopa: t("Supercopa"),
  estadual: t("Estadual"),
  regional: t("Regional"),
  continental: t("Continental"),
  intercontinental: t("Intercontinental"),
  selecoes: t("Seleções"),
  eliminatorias: t("Eliminatórias"),
};

const NOME_MOVIMENTO = {
  acesso: t("Acesso"),
  rebaixamento: t("Rebaixamento"),
  "playoff-acesso": t("Playoff de acesso"),
  "playoff-rebaixamento": t("Playoff de rebaixamento"),
} as const;

const NOME_CRITERIO_VAGA = {
  posicoes: t("Posições na tabela"),
  campeao: t("Campeão"),
  vice: t("Vice"),
} as const;
type CriterioVaga = keyof typeof NOME_CRITERIO_VAGA;

const CONTINENTAL = "__continental";

/** JSON com as chaves em ordem (para saber se algo mudou de verdade). */
function textoEstavel(x: unknown): string {
  return JSON.stringify(x, (_k, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}

/** Chaves das linhas novas de acesso, rebaixamento e vagas. */
let proximaChave = 0;

/** "17, 18, 19, 20" ou "17-20" em [17, 18, 19, 20]. */
export function lerPosicoes(texto: string): number[] {
  const r = new Set<number>();
  for (const parte of texto.split(/[,;\s]+/)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(parte.trim());
    if (!m) continue;
    const de = Number(m[1]);
    const ate = Number(m[2] ?? m[1]);
    for (let k = Math.min(de, ate); k <= Math.max(de, ate) && k - de < 200; k++)
      if (k >= 1) r.add(k);
  }
  return [...r].sort((a, b) => a - b);
}

/** [17, 18, 19, 20] em "17-20"; [1, 2, 5] em "1, 2, 5". */
export function escreverPosicoes(lista: readonly number[]): string {
  const ordenada = [...lista].sort((a, b) => a - b);
  const partes: string[] = [];
  for (let i = 0; i < ordenada.length;) {
    let j = i;
    while (j + 1 < ordenada.length && ordenada[j + 1] === ordenada[j]! + 1) j++;
    partes.push(j - i >= 2 ? `${ordenada[i]}-${ordenada[j]}` : ordenada.slice(i, j + 1).join(", "));
    i = j + 1;
  }
  return partes.join(", ");
}

interface VagaEditada {
  chave: string;
  destino: string;
  /** Fase em que entra (vazia: na entrada da competição). */
  fase: string;
  /** Índice da vaga na competição de destino (vaga que já existia). */
  indice?: number;
  criterio: CriterioVaga;
  posicoes: string;
}

interface MovimentoEditado {
  chave: string;
  tipo: CompeticaoT["movimentos"][number]["tipo"];
  para: string;
  posicoes: string;
  /** O resto do movimento (barragem, anos), mantido como estava. */
  resto?: Omit<CompeticaoT["movimentos"][number], "tipo" | "para" | "posicoes">;
}

function FaseForm({ fase, onMudar }: { fase: Fase; onMudar: (f: Fase) => void }) {
  const numero = (rotulo: string, valor: number, mudar: (n: number) => void, min = 0) => (
    <Campo rotulo={rotulo} className="w-36">
      <input
        type="number"
        min={min}
        className={estiloCampo}
        value={valor}
        onChange={(e) => mudar(Math.max(min, Number(e.target.value) || min))}
      />
    </Campo>
  );
  const marca = (rotulo: string, valor: boolean, mudar: (b: boolean) => void) => (
    <label className="flex items-center gap-1.5 text-sm">
      <input type="checkbox" checked={valor} onChange={(e) => mudar(e.target.checked)} />
      {rotulo}
    </label>
  );
  return (
    <div className="flex flex-col gap-2 rounded-sm border border-placar-borda p-3">
      <Campo rotulo={t("Nome da fase")} className="max-w-sm">
        <input
          className={estiloCampo}
          value={fase.nome}
          onChange={(e) => onMudar({ ...fase, nome: e.target.value })}
        />
      </Campo>
      {fase.tipo === "grupos" && (
        <div className="flex flex-wrap gap-3">
          {numero(t("Grupos"), fase.grupos, (grupos) => onMudar({ ...fase, grupos }), 1)}
          {numero(
            t("Turnos"),
            fase.turnos,
            (turnos) => onMudar({ ...fase, turnos: Math.min(4, turnos) }),
            1,
          )}
          {numero(t("Avançam por grupo"), fase.classificamPorGrupo, (classificamPorGrupo) =>
            onMudar({ ...fase, classificamPorGrupo }),
          )}
        </div>
      )}
      {fase.tipo === "fase-de-liga" && (
        <div className="flex flex-wrap gap-3">
          {numero(
            t("Jogos por time"),
            fase.jogosPorTime,
            (jogosPorTime) => onMudar({ ...fase, jogosPorTime }),
            2,
          )}
          {numero(t("Avançam direto"), fase.classificamDireto, (classificamDireto) =>
            onMudar({ ...fase, classificamDireto }),
          )}
        </div>
      )}
      {fase.tipo === "mata-mata" && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Campo rotulo={t("Jogos")} className="w-40">
            <select
              className={estiloCampo}
              value={fase.jogos}
              onChange={(e) => onMudar({ ...fase, jogos: Number(e.target.value) as 1 | 2 })}
            >
              <option value={1}>{t("Jogo único")}</option>
              <option value={2}>{t("Ida e volta")}</option>
            </select>
          </Campo>
          {fase.jogos === 2 &&
            marca(t("Final em jogo único"), fase.finalJogoUnico, (finalJogoUnico) =>
              onMudar({ ...fase, finalJogoUnico }),
            )}
          {marca(t("Prorrogação"), fase.prorrogacao, (prorrogacao) =>
            onMudar({ ...fase, prorrogacao }),
          )}
          {marca(t("Pênaltis"), fase.penaltis, (penaltis) => onMudar({ ...fase, penaltis }))}
          {fase.jogos === 2 &&
            marca(t("Gol fora desempata"), fase.golForaDesempata, (golForaDesempata) =>
              onMudar({ ...fase, golForaDesempata }),
            )}
        </div>
      )}
    </div>
  );
}

function FormCompeticao({
  original,
  nova,
  banco,
  indices,
  podeDeletar,
  onSalvar,
  onDeletar,
}: {
  original: CompeticaoT;
  nova: boolean;
  banco: Banco;
  indices: Indices;
  podeDeletar: boolean;
  onSalvar: (lista: CompeticaoT[]) => void;
  onDeletar: () => void;
}) {
  const [c, setC] = useState<CompeticaoT>(original);
  const [busca, setBusca] = useState("");
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [salvo, setSalvo] = useState(false);
  const [movimentos, setMovimentos] = useState<MovimentoEditado[]>(() =>
    original.movimentos.map(({ tipo, para, posicoes, ...resto }, i) => ({
      chave: `m${i}`,
      tipo,
      para,
      posicoes: escreverPosicoes(posicoes),
      resto,
    })),
  );
  const [vagas, setVagas] = useState<VagaEditada[]>(() =>
    vagasQueDa(banco.competicoes, original.id).flatMap(({ competicao, fase, indice, vaga }) =>
      vaga.criterio === "posicoes" || vaga.criterio === "campeao" || vaga.criterio === "vice"
        ? [
            {
              chave: `${competicao.id}#${fase ?? ""}#${indice}`,
              destino: competicao.id,
              fase: fase ?? "",
              indice,
              criterio: vaga.criterio,
              posicoes: escreverPosicoes(vaga.posicoes ?? []),
            },
          ]
        : [],
    ),
  );
  const mudar = (parcial: Partial<CompeticaoT>) => {
    setSalvo(false);
    setC((a) => ({ ...a, ...parcial }));
  };
  const pais = c.escopo.tipo === "pais" || c.escopo.tipo === "estado" ? c.escopo.pais : undefined;
  const deClubes = c.categoria === "clubes";
  const nomeDe = (id: string) =>
    deClubes
      ? (indices.clubePorId.get(id)?.nome ?? id)
      : (banco.paises.find((p) => p.codigo === id)?.nome ?? id);
  const temTabela = c.fases.some((f) => f.tipo !== "mata-mata");
  const fixosAqui = c.fases.reduce((s, f) => s + f.fixosAqui.length, 0);
  const temVagas = c.participantes.vagas.length > 0 || c.fases.some((f) => f.entramAqui.length > 0);
  const ligasDoPais = pais
    ? banco.competicoes.filter(
        (x) =>
          x.tipo === "liga" && x.escopo.tipo === "pais" && x.escopo.pais === pais && x.id !== c.id,
      )
    : [];
  const destinosDeVaga = banco.competicoes.filter(
    (x) =>
      x.id !== c.id &&
      x.categoria === c.categoria &&
      x.tipo !== "liga" &&
      ((pais &&
        (x.escopo.tipo === "pais" || x.escopo.tipo === "estado") &&
        x.escopo.pais === pais) ||
        x.escopo.tipo === "confederacao" ||
        x.escopo.tipo === "mundial"),
  );
  const sugestoes = useMemo(() => {
    const alvo = normalizar(busca);
    if (alvo.length < 2) return [];
    const ja = new Set(c.participantes.fixos);
    if (!deClubes)
      return banco.paises
        .filter((p) => !ja.has(p.codigo) && normalizar(p.nome).includes(alvo))
        .slice(0, 8)
        .map((p) => ({ id: p.codigo, nome: p.nome, extra: p.codigo }));
    return banco.clubes
      .filter(
        (x) =>
          !ja.has(x.id) &&
          (!pais || c.tipo === "continental" || x.pais === pais) &&
          normalizar(x.nome).includes(alvo),
      )
      .slice(0, 8)
      .map((x) => ({
        id: x.id,
        nome: x.nome,
        extra: indices.ligaDoClube.get(x.id)?.nomeCurto ?? x.pais,
      }));
  }, [busca, banco, c.participantes.fixos, c.tipo, deClubes, indices, pais]);
  // Numa liga, quem entra sai da liga em que estava (cada clube joga uma divisão só).
  const saemDeOutraLiga =
    c.tipo === "liga"
      ? c.participantes.fixos.flatMap((id) => {
          const l = indices.ligaDoClube.get(id);
          return l && l.id !== c.id ? [{ id, liga: l }] : [];
        })
      : [];

  const fixos = (lista: string[]) =>
    mudar({
      participantes: {
        ...c.participantes,
        fixos: lista,
        // Sem vagas, a quantidade é a dos fixos.
        ...(temVagas ? {} : { quantidade: Math.max(2, lista.length + fixosAqui) }),
      },
    });

  const salvar = () => {
    const problemasAqui: Problema[] = [];
    const erro = (onde: string, mensagem: string) =>
      problemasAqui.push({ nivel: "erro", onde, mensagem });
    const total = c.participantes.fixos.length + fixosAqui;
    if (!temVagas && total < 2) erro(t("Participantes"), t("pelo menos 2 participantes"));
    const movs = movimentos.map((m) => ({
      ...(m.resto ?? { porGrupo: false, barragem: "divisao-de-baixo" as const }),
      tipo: m.tipo,
      para: m.para,
      posicoes: lerPosicoes(m.posicoes),
    }));
    for (const m of movs) {
      if (!m.posicoes.length) erro(NOME_MOVIMENTO[m.tipo], t("informe as posições"));
      else if (!temVagas && Math.max(...m.posicoes) > total)
        erro(NOME_MOVIMENTO[m.tipo], t("posição além do último colocado"));
    }
    const r = Competicao.safeParse({ ...c, movimentos: movs });
    if (!r.success) problemasAqui.push(...problemasDoZod(r.error, c));
    // As vagas nas outras competições: as que já existiam mudam no mesmo lugar (a ordem das vagas
    // pesa nos potes), as tiradas saem e as novas entram no fim.
    const outras = new Map<string, CompeticaoT>();
    const existentes = vagasQueDa(banco.competicoes, original.id);
    const trazidos = (v: { criterio: string; posicoes?: readonly number[] | undefined }) =>
      v.criterio === "posicoes" ? (v.posicoes?.length ?? 0) : 1;
    const editaveis = existentes.filter(
      (e) =>
        e.vaga.criterio === "posicoes" ||
        e.vaga.criterio === "campeao" ||
        e.vaga.criterio === "vice",
    );
    type Vaga = CompeticaoT["participantes"]["vagas"][number];
    const montar = (v: VagaEditada, antiga: Vaga | undefined): Vaga | null => {
      const posicoes = lerPosicoes(v.posicoes);
      if (v.criterio === "posicoes" && !posicoes.length) return null;
      const { posicoes: _p, ...base } = antiga ?? {
        de: c.id,
        criterio: v.criterio,
        porGrupo: false,
        depois: false,
        alternativas: [],
        repassa: true,
      };
      return {
        ...base,
        de: c.id,
        criterio: v.criterio,
        ...(v.criterio === "posicoes" ? { posicoes } : {}),
      };
    };
    // Mudanças por destino: troca[fase][índice] = vaga nova (null: sai) e as novas no fim.
    const mudancas = new Map<
      string,
      { troca: Map<string, Vaga | null>; novas: { fase: string; vaga: Vaga }[]; delta: number }
    >();
    const mudancaDe = (id: string) => {
      let m = mudancas.get(id);
      if (!m) mudancas.set(id, (m = { troca: new Map(), novas: [], delta: 0 }));
      return m;
    };
    for (const e of editaveis) {
      const m = mudancaDe(e.competicao.id);
      m.troca.set(`${e.fase ?? ""}#${e.indice}`, null);
      m.delta -= trazidos(e.vaga);
    }
    for (const v of vagas) {
      const d = banco.competicoes.find((x) => x.id === v.destino);
      if (!d) continue;
      const antiga =
        v.indice !== undefined
          ? editaveis.find(
              (e) =>
                e.competicao.id === v.destino && (e.fase ?? "") === v.fase && e.indice === v.indice,
            )
          : undefined;
      const vaga = montar(v, antiga?.vaga);
      if (!vaga) {
        erro(d.nome, t("informe as posições da vaga"));
        continue;
      }
      const m = mudancaDe(d.id);
      m.delta += trazidos(vaga);
      if (antiga) m.troca.set(`${v.fase}#${v.indice}`, vaga);
      else m.novas.push({ fase: d.fases.some((f) => f.id === v.fase) ? v.fase : "", vaga });
    }
    for (const [id, m] of mudancas) {
      const d = banco.competicoes.find((x) => x.id === id)!;
      const aplicar = (lista: readonly Vaga[], fase: string): Vaga[] => [
        ...lista.flatMap((vaga, k) => {
          const chave = `${fase}#${k}`;
          if (vaga.de !== original.id || !m.troca.has(chave)) return [vaga];
          const nova = m.troca.get(chave);
          return nova ? [nova] : [];
        }),
        ...m.novas.filter((x) => x.fase === fase).map((x) => x.vaga),
      ];
      outras.set(id, {
        ...d,
        participantes: {
          ...d.participantes,
          vagas: aplicar(d.participantes.vagas, ""),
          // As vagas trazem clubes: a quantidade esperada acompanha.
          quantidade: Math.max(2, d.participantes.quantidade + m.delta),
        },
        fases: d.fases.map((f) => ({ ...f, entramAqui: aplicar(f.entramAqui, f.id) })),
      });
    }
    setProblemas(problemasAqui);
    if (problemasAqui.length || !r.success) return;
    // Na liga, os clubes que entraram saem da liga de antes.
    for (const { id, liga } of saemDeOutraLiga) {
      const atual = outras.get(liga.id) ?? liga;
      outras.set(liga.id, {
        ...atual,
        participantes: {
          ...atual.participantes,
          fixos: atual.participantes.fixos.filter((f) => f !== id),
          ...(atual.participantes.vagas.length
            ? {}
            : { quantidade: Math.max(2, atual.participantes.quantidade - 1) }),
        },
      });
    }
    // Só grava o que mudou de verdade.
    const igual = (x: CompeticaoT) =>
      textoEstavel(x) === textoEstavel(banco.competicoes.find((y) => y.id === x.id));
    onSalvar([r.data, ...outras.values()].filter((x) => !igual(x)));
    setSalvo(true);
  };

  const secao = (titulo: string) => (
    <h3 className="mt-2 text-sm font-bold text-canarinho">{titulo}</h3>
  );

  return (
    <div className="flex flex-col gap-3">
      {secao(t("Dados"))}
      <div className="grid gap-3 sm:grid-cols-4">
        <Campo rotulo={t("Nome")} className="sm:col-span-2">
          <input
            className={estiloCampo}
            value={c.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
          />
        </Campo>
        <Campo rotulo={t("Nome curto")}>
          <input
            className={estiloCampo}
            value={c.nomeCurto ?? ""}
            maxLength={24}
            onChange={(e) => {
              const { nomeCurto: _n, ...resto } = c;
              setSalvo(false);
              setC(e.target.value ? { ...resto, nomeCurto: e.target.value } : resto);
            }}
          />
        </Campo>
        {c.tipo === "liga" ? (
          <Campo rotulo={t("Divisão")}>
            <input
              type="number"
              min={1}
              max={10}
              className={estiloCampo}
              value={c.divisao ?? 1}
              onChange={(e) =>
                mudar({ divisao: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })
              }
            />
          </Campo>
        ) : (
          <Campo rotulo={t("Tipo")}>
            <input className={estiloCampo} value={NOME_TIPO[c.tipo]} disabled />
          </Campo>
        )}
        <Campo rotulo={t("Começa (MM-DD)")}>
          <input
            className={estiloCampo}
            value={c.calendario.inicio}
            onChange={(e) => mudar({ calendario: { ...c.calendario, inicio: e.target.value } })}
          />
        </Campo>
        <Campo rotulo={t("Termina (MM-DD)")}>
          <input
            className={estiloCampo}
            value={c.calendario.fim}
            onChange={(e) => mudar({ calendario: { ...c.calendario, fim: e.target.value } })}
          />
        </Campo>
        {temTabela && (
          <>
            <Campo rotulo={t("Pontos por vitória")}>
              <input
                type="number"
                min={0}
                className={estiloCampo}
                value={c.pontos.vitoria}
                onChange={(e) =>
                  mudar({
                    pontos: { ...c.pontos, vitoria: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
              />
            </Campo>
            <Campo rotulo={t("Pontos por empate")}>
              <input
                type="number"
                min={0}
                className={estiloCampo}
                value={c.pontos.empate}
                onChange={(e) =>
                  mudar({
                    pontos: { ...c.pontos, empate: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
              />
            </Campo>
          </>
        )}
      </div>
      {temTabela && (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold text-suave">{t("Desempate, na ordem")}</span>
          <ol className="flex flex-wrap gap-1.5">
            {c.desempate.map((cr, i) => (
              <li
                key={cr}
                className="flex items-center gap-1 rounded-sm border border-placar-borda bg-[#15212d] px-2 py-0.5 text-sm"
              >
                <span className="text-suave">{i + 1}.</span> {NOME_CRITERIO[cr]}
                <button
                  type="button"
                  className="px-0.5 text-suave hover:text-canarinho disabled:opacity-30"
                  disabled={i === 0}
                  aria-label={t("Subir {criterio}", { criterio: NOME_CRITERIO[cr] })}
                  onClick={() => {
                    const d = [...c.desempate];
                    [d[i - 1], d[i]] = [d[i]!, d[i - 1]!];
                    mudar({ desempate: d });
                  }}
                >
                  ↑
                </button>
                {c.desempate.length > 1 && (
                  <button
                    type="button"
                    className="px-0.5 text-suave hover:text-[#ff8a7e]"
                    aria-label={t("Tirar {criterio}", { criterio: NOME_CRITERIO[cr] })}
                    onClick={() => mudar({ desempate: c.desempate.filter((x) => x !== cr) })}
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
            {c.desempate.length < CRITERIOS_DESEMPATE.length && (
              <li>
                <select
                  className={`${estiloCampo} py-0.5`}
                  value=""
                  aria-label={t("Adicionar critério de desempate")}
                  onChange={(e) =>
                    e.target.value &&
                    mudar({
                      desempate: [
                        ...c.desempate,
                        e.target.value as (typeof CRITERIOS_DESEMPATE)[number],
                      ],
                    })
                  }
                >
                  <option value="">{t("+ critério")}</option>
                  {CRITERIOS_DESEMPATE.filter((x) => !c.desempate.includes(x)).map((x) => (
                    <option key={x} value={x}>
                      {NOME_CRITERIO[x]}
                    </option>
                  ))}
                </select>
              </li>
            )}
          </ol>
        </div>
      )}

      {secao(
        t("Participantes ({n})", {
          n: temVagas ? c.participantes.quantidade : c.participantes.fixos.length + fixosAqui,
        }),
      )}
      {temVagas && (
        <div className="flex flex-wrap items-end gap-3">
          <Campo rotulo={t("Quantidade esperada")} className="w-40">
            <input
              type="number"
              min={2}
              className={estiloCampo}
              value={c.participantes.quantidade}
              onChange={(e) =>
                mudar({
                  participantes: {
                    ...c.participantes,
                    quantidade: Math.max(2, Number(e.target.value) || 2),
                  },
                })
              }
            />
          </Campo>
          <p className="pb-2 text-xs text-suave">
            {t("Além dos fixos, entram {n} vagas de outras competições.", {
              n:
                c.participantes.vagas.length + c.fases.reduce((s, f) => s + f.entramAqui.length, 0),
            })}
          </p>
        </div>
      )}
      <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
        {c.participantes.fixos.map((id) => {
          const clube = deClubes ? indices.clubePorId.get(id) : undefined;
          return (
            <li
              key={id}
              className="flex items-center gap-2 rounded-sm border border-placar-borda px-2 py-1 text-sm"
            >
              {clube && <Escudo clube={clube} tamanho={18} />}
              <span className="flex-1 truncate">{nomeDe(id)}</span>
              <button
                type="button"
                className="text-suave hover:text-[#ff8a7e]"
                aria-label={t("Tirar {nome}", { nome: nomeDe(id) })}
                onClick={() => fixos(c.participantes.fixos.filter((x) => x !== id))}
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
      <div className="relative max-w-md">
        <input
          type="search"
          className={estiloCampo}
          placeholder={
            deClubes ? t("Adicionar time: digite o nome") : t("Adicionar seleção: digite o nome")
          }
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        {sugestoes.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full rounded-sm border border-placar-borda bg-[#15212d] shadow-xl">
            {sugestoes.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-sm hover:bg-[#24364a]"
                  onClick={() => {
                    fixos([...c.participantes.fixos, s.id]);
                    setBusca("");
                  }}
                >
                  <span className="truncate">{s.nome}</span>
                  <span className="shrink-0 text-xs text-suave">{s.extra}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {saemDeOutraLiga.length > 0 && (
        <p className="text-xs text-[#ffd27a]">
          {t("Ao salvar, saem da liga em que estavam: {lista}.", {
            lista: saemDeOutraLiga
              .map((x) => `${nomeDe(x.id)} (${x.liga.nomeCurto ?? x.liga.nome})`)
              .join(", "),
          })}
        </p>
      )}

      {secao(t("Formato"))}
      {c.fases.map((f, i) => (
        <FaseForm
          key={f.id}
          fase={f}
          onMudar={(nova) => mudar({ fases: c.fases.map((x, k) => (k === i ? nova : x)) })}
        />
      ))}
      <div className="flex flex-wrap gap-2">
        <Botao
          onClick={() => {
            let n = c.fases.length + 1;
            while (c.fases.some((f) => f.id === `fase-${n}`)) n++;
            mudar({
              fases: [
                ...c.fases,
                {
                  id: `fase-${n}`,
                  nome: t("Mata-mata"),
                  tipo: "mata-mata",
                  entramAqui: [],
                  fixosAqui: [],
                  jogos: 2,
                  finalJogoUnico: false,
                  prorrogacao: false,
                  prorrogacaoNaFinal: false,
                  penaltis: true,
                  golForaDesempata: false,
                  chaveamento: "campanha",
                  mando: "melhor-campanha",
                },
              ],
            });
          }}
        >
          {t("Adicionar mata-mata no fim")}
        </Botao>
        {c.fases.length > 1 && (
          <Botao variante="discreto" onClick={() => mudar({ fases: c.fases.slice(0, -1) })}>
            {t("Tirar a última fase")}
          </Botao>
        )}
      </div>

      {c.tipo === "liga" && (
        <>
          {secao(t("Acesso e rebaixamento"))}
          {movimentos.map((m, i) => (
            <div key={m.chave} className="flex flex-wrap items-end gap-2">
              <Campo rotulo={t("Tipo")} className="w-52">
                <select
                  className={estiloCampo}
                  value={m.tipo}
                  onChange={(e) =>
                    setMovimentos((ms) =>
                      ms.map((x, k) =>
                        k === i ? { ...x, tipo: e.target.value as MovimentoEditado["tipo"] } : x,
                      ),
                    )
                  }
                >
                  {Object.entries(NOME_MOVIMENTO).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo={t("Para")} className="w-64">
                <select
                  className={estiloCampo}
                  value={m.para}
                  onChange={(e) =>
                    setMovimentos((ms) =>
                      ms.map((x, k) => (k === i ? { ...x, para: e.target.value } : x)),
                    )
                  }
                >
                  {ligasDoPais.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nome}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo={t("Posições")} className="w-40">
                <input
                  className={estiloCampo}
                  value={m.posicoes}
                  placeholder={t("Ex.: 17-20")}
                  onChange={(e) =>
                    setMovimentos((ms) =>
                      ms.map((x, k) => (k === i ? { ...x, posicoes: e.target.value } : x)),
                    )
                  }
                />
              </Campo>
              <Botao
                variante="discreto"
                onClick={() => setMovimentos((ms) => ms.filter((_, k) => k !== i))}
              >
                {t("Tirar")}
              </Botao>
            </div>
          ))}
          {ligasDoPais.length > 0 && (
            <Botao
              className="self-start"
              onClick={() =>
                setMovimentos((ms) => [
                  ...ms,
                  {
                    chave: `n${++proximaChave}`,
                    tipo: "rebaixamento",
                    para:
                      ligasDoPais.find((l) => (l.divisao ?? 1) > (c.divisao ?? 1))?.id ??
                      ligasDoPais[0]!.id,
                    posicoes: "",
                  },
                ])
              }
            >
              {t("Adicionar acesso ou rebaixamento")}
            </Botao>
          )}
        </>
      )}

      {secao(t("Vagas que dá em outras competições"))}
      {vagas.length === 0 && <p className="text-sm text-suave">{t("Nenhuma por enquanto.")}</p>}
      {vagas.map((v, i) => (
        <div key={v.chave} className="flex flex-wrap items-end gap-2">
          <Campo rotulo={t("Competição")} className="w-72">
            <select
              className={estiloCampo}
              value={v.destino}
              onChange={(e) =>
                setVagas((vs) =>
                  vs.map((x, k) => (k === i ? { ...x, destino: e.target.value, fase: "" } : x)),
                )
              }
            >
              {destinosDeVaga.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo={t("Entra em")} className="w-48">
            <select
              className={estiloCampo}
              value={v.fase}
              onChange={(e) =>
                setVagas((vs) => vs.map((x, k) => (k === i ? { ...x, fase: e.target.value } : x)))
              }
            >
              <option value="">{t("Início")}</option>
              {(banco.competicoes.find((d) => d.id === v.destino)?.fases ?? []).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo={t("Quem")} className="w-48">
            <select
              className={estiloCampo}
              value={v.criterio}
              onChange={(e) =>
                setVagas((vs) =>
                  vs.map((x, k) =>
                    k === i ? { ...x, criterio: e.target.value as CriterioVaga } : x,
                  ),
                )
              }
            >
              {Object.entries(NOME_CRITERIO_VAGA).map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </Campo>
          {v.criterio === "posicoes" && (
            <Campo rotulo={t("Posições")} className="w-40">
              <input
                className={estiloCampo}
                value={v.posicoes}
                placeholder={t("Ex.: 1-4")}
                onChange={(e) =>
                  setVagas((vs) =>
                    vs.map((x, k) => (k === i ? { ...x, posicoes: e.target.value } : x)),
                  )
                }
              />
            </Campo>
          )}
          <Botao variante="discreto" onClick={() => setVagas((vs) => vs.filter((_, k) => k !== i))}>
            {t("Tirar")}
          </Botao>
        </div>
      ))}
      {destinosDeVaga.length > 0 && (
        <Botao
          className="self-start"
          onClick={() =>
            setVagas((vs) => [
              ...vs,
              {
                chave: `v${++proximaChave}`,
                destino: destinosDeVaga[0]!.id,
                fase: "",
                criterio: c.tipo === "liga" ? "posicoes" : "campeao",
                posicoes: "",
              },
            ])
          }
        >
          {t("Adicionar vaga")}
        </Botao>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
        {salvo && <span className="text-sm text-[#9be597]">{t("Salvo")}</span>}
        {podeDeletar && (
          <Botao variante="perigo" onClick={onDeletar}>
            {t("Deletar competição")}
          </Botao>
        )}
        <Botao variante="primario" onClick={salvar}>
          {nova ? t("Criar competição") : t("Salvar competição")}
        </Botao>
      </div>
      <ListaProblemas problemas={problemas} />
    </div>
  );
}

export function EditorCompeticoes({
  banco,
  indices,
  criadaAqui,
  onSalvar,
  onDeletar,
}: {
  banco: Banco;
  indices: Indices;
  /** A competição foi criada no editor (não existe no banco oficial). */
  criadaAqui: (id: string) => boolean;
  onSalvar: (lista: CompeticaoT[]) => void;
  onDeletar: (id: string) => void;
}) {
  const [escopo, setEscopo] = useState("BRA");
  const [escolhida, setEscolhida] = useState<string>();
  const [nova, setNova] = useState<CompeticaoT | null>(null);
  const paises = useMemo(() => {
    const com = new Set(
      banco.competicoes.flatMap((c) =>
        c.escopo.tipo === "pais" || c.escopo.tipo === "estado" ? [c.escopo.pais] : [],
      ),
    );
    return banco.paises
      .filter((p) => com.has(p.codigo) || indices.clubesDoPais.has(p.codigo))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [banco, indices]);
  const doEscopo = useMemo(
    () =>
      banco.competicoes
        .filter((c) =>
          escopo === CONTINENTAL
            ? c.escopo.tipo === "confederacao" || c.escopo.tipo === "mundial"
            : (c.escopo.tipo === "pais" || c.escopo.tipo === "estado") && c.escopo.pais === escopo,
        )
        .sort(
          (a, b) =>
            Number(a.tipo !== "liga") - Number(b.tipo !== "liga") ||
            (a.divisao ?? 9) - (b.divisao ?? 9) ||
            a.tipo.localeCompare(b.tipo) ||
            a.nome.localeCompare(b.nome, "pt-BR"),
        ),
    [banco.competicoes, escopo],
  );
  const comp = nova ?? doEscopo.find((c) => c.id === escolhida) ?? doEscopo[0];
  const pais = banco.paises.find((p) => p.codigo === escopo);

  const criar = (tipo: "liga" | "copa") => {
    if (!pais) return;
    const nome = tipo === "liga" ? t("Nova liga") : t("Nova copa");
    const id = novoId(pais.codigo.toLowerCase(), nome, (x) =>
      banco.competicoes.some((c) => c.id === x),
    );
    const divisao =
      Math.max(0, ...(indices.ligasDoPais.get(pais.codigo) ?? []).map((l) => l.divisao ?? 1)) + 1;
    setNova(
      tipo === "liga"
        ? novaLiga({ id, nome, pais: pais.codigo, divisao, calendario: pais.temporada })
        : novaCopa({ id, nome, pais: pais.codigo, calendario: pais.temporada }),
    );
  };

  return (
    <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[21rem_1fr]">
      <aside className="flex max-h-[60vh] min-h-0 min-w-0 flex-col rounded-md border-2 border-placar-borda bg-placar lg:max-h-none">
        <div className="flex flex-col gap-2 border-b border-placar-borda p-3">
          <label className="text-xs font-bold text-suave" htmlFor="editor-escopo">
            {t("Onde")}
          </label>
          <select
            id="editor-escopo"
            className={estiloCampo}
            value={escopo}
            onChange={(e) => {
              setEscopo(e.target.value);
              setEscolhida(undefined);
              setNova(null);
            }}
          >
            <option value={CONTINENTAL}>{t("Continentais e mundiais")}</option>
            {paises.map((p) => (
              <option key={p.codigo} value={p.codigo}>
                {p.nome}
              </option>
            ))}
          </select>
          {pais && (
            <div className="flex gap-2">
              <Botao className="flex-1" onClick={() => criar("liga")}>
                {t("Nova liga")}
              </Botao>
              <Botao className="flex-1" onClick={() => criar("copa")}>
                {t("Nova copa")}
              </Botao>
            </div>
          )}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto py-1">
          {doEscopo.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setNova(null);
                  setEscolhida(c.id);
                }}
                aria-current={!nova && c.id === comp?.id ? "true" : undefined}
                className={`flex w-full items-center gap-2 border-l-4 px-3 py-1.5 text-left text-sm hover:bg-[#24364a] ${!nova && c.id === comp?.id ? "border-canarinho bg-[#24364a]" : "border-transparent"}`}
              >
                <span className="flex-1 truncate">{c.nome}</span>
                <span className="shrink-0 text-xs text-suave">
                  {c.tipo === "liga" ? t("{n}ª divisão", { n: c.divisao ?? 1 }) : NOME_TIPO[c.tipo]}
                </span>
              </button>
            </li>
          ))}
          {!doEscopo.length && (
            <li className="px-3 py-2 text-sm text-suave">{t("Nenhuma competição aqui ainda.")}</li>
          )}
        </ul>
      </aside>
      {comp ? (
        <section
          key={nova ? `nova:${nova.id}` : comp.id}
          className="flex min-h-0 flex-col overflow-y-auto rounded-md border-2 border-placar-borda bg-placar p-4"
        >
          <h2 className="font-placar text-3xl font-extrabold">{comp.nome}</h2>
          <p className="text-sm text-suave">
            {NOME_TIPO[comp.tipo]}
            {comp.categoria === "selecoes" ? ` (${t("seleções")})` : ""}
          </p>
          <FormCompeticao
            original={comp}
            nova={!!nova}
            banco={banco}
            indices={indices}
            podeDeletar={!nova && criadaAqui(comp.id)}
            onSalvar={(lista) => {
              onSalvar(lista);
              if (nova) {
                setNova(null);
                setEscolhida(lista[0]!.id);
              }
            }}
            onDeletar={() => {
              onDeletar(comp.id);
              setEscolhida(undefined);
            }}
          />
        </section>
      ) : (
        <section className="flex items-center justify-center rounded-md border-2 border-placar-borda bg-placar p-8 text-suave">
          {t("Escolha uma competição ou crie uma nova.")}
        </section>
      )}
    </div>
  );
}
