/**
 * Tela de tática da carreira (17c): planos A, B e C, o mini-campo de prévia (com e sem a bola), o
 * painel de instruções do plano escolhido e os gatilhos que trocam de plano durante o jogo.
 */
import { useState } from "react";
import {
  GATILHOS_SUGERIDOS,
  LETRAS_DOS_PLANOS,
  NOMES_FORMACOES,
  normalizarPlanos,
  normalizarTatica,
  previaDaTatica,
  type Carreira,
  type Formacao,
  type Gatilho,
  type LetraDoPlano,
  type Planos,
  type SituacaoDoPlacar,
  type Tatica,
  type Vaga,
  FORMACOES,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { MarcacoesCampo } from "../components/Pitch";
import { NOME_DO_ESTILO, PainelDeTatica } from "../components/PainelDeTatica";
import { Botao } from "../editor/ui";

const COR_DA_POSICAO: Record<Vaga["posicao"], string> = {
  G: "#f4c430",
  Z: "#4f8fd6",
  L: "#4f8fd6",
  M: "#5fbf6a",
  A: "#e46a4f",
};

const NOME_DO_PLACAR: Record<SituacaoDoPlacar, string> = {
  perdendo: t("perdendo"),
  empatando: t("empatando"),
  ganhando: t("ganhando"),
};

/** Mini-campo da prévia: o time atacando para a direita, com a linha e onde começa a pressão. */
export function PreviaDoCampo({ vagas, tatica }: { vagas: readonly Vaga[]; tatica: Tatica }) {
  const [fase, setFase] = useState<"com" | "sem">("sem");
  const previa = previaDaTatica(vagas, tatica, fase);
  const tela = (y: number) => 68 - y;
  return (
    <figure className="flex flex-col gap-2">
      <div className="flex gap-1" role="radiogroup" aria-label={t("Fase da prévia")}>
        {(
          [
            ["sem", t("Sem a bola")],
            ["com", t("Com a bola")],
          ] as const
        ).map(([id, nome]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={fase === id}
            onClick={() => setFase(id)}
            className={`rounded px-2.5 py-1 text-xs font-bold ${
              fase === id ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            {nome}
          </button>
        ))}
      </div>
      <svg
        viewBox="-4 -4 113 76"
        className="w-full rounded-md"
        role="img"
        aria-label={t("Prévia da tática no campo")}
      >
        <MarcacoesCampo />
        {fase === "sem" && (
          <g>
            <line
              x1={previa.pressao}
              y1={1}
              x2={previa.pressao}
              y2={67}
              stroke="#e46a4f"
              strokeWidth={0.5}
              strokeDasharray="1.5 1"
            />
            <text x={previa.pressao + 1} y={4} fontSize={2.6} fill="#ffd2c6" fontWeight={700}>
              {t("começa a pressão")}
            </text>
          </g>
        )}
        <line
          x1={previa.linha}
          y1={1}
          x2={previa.linha}
          y2={67}
          stroke="#9cc6ff"
          strokeWidth={0.5}
          strokeDasharray="1.5 1"
        />
        <text x={previa.linha + 1} y={66} fontSize={2.6} fill="#cfe3ff" fontWeight={700}>
          {t("linha defensiva")}
        </text>
        {previa.pontos.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={tela(p.y)}
            r={2}
            fill={COR_DA_POSICAO[p.posicao]}
            stroke="var(--color-placar)"
            strokeWidth={0.4}
            className="transition-all duration-300 motion-reduce:transition-none"
          />
        ))}
      </svg>
      <figcaption className="text-xs text-suave">
        {t("O time ataca para a direita, com a bola no meio-campo.")}
      </figcaption>
    </figure>
  );
}

function EditorDeGatilhos({ planos, onMudar }: { planos: Planos; onMudar: (p: Planos) => void }) {
  const disponiveis = LETRAS_DOS_PLANOS.filter((l) => l === "A" || planos[l]);
  const mudarGatilho = (i: number, g: Partial<Gatilho>) =>
    onMudar({
      ...planos,
      gatilhos: planos.gatilhos.map((x, k) => (k === i ? { ...x, ...g } : x)),
    });
  return (
    <fieldset className="flex flex-col gap-2 rounded-md bg-white/5 p-3">
      <legend className="px-1 text-sm font-bold text-canarinho">{t("Gatilhos")}</legend>
      <p className="text-xs text-suave">
        {t(
          "Durante o jogo, quando a situação bater, o jogo para e pergunta se quer trocar de plano (ou troca sozinho, se você preferir).",
        )}
      </p>
      {planos.gatilhos.map((g, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
          <span>{t("Usar o plano")}</span>
          <select
            className="rounded border border-placar-borda bg-placar px-1.5 py-0.5"
            value={g.plano}
            onChange={(e) => mudarGatilho(i, { plano: e.target.value as LetraDoPlano })}
          >
            {disponiveis.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <span>{t("quando estiver")}</span>
          <select
            className="rounded border border-placar-borda bg-placar px-1.5 py-0.5"
            value={g.placar}
            onChange={(e) => mudarGatilho(i, { placar: e.target.value as SituacaoDoPlacar })}
          >
            {(Object.keys(NOME_DO_PLACAR) as SituacaoDoPlacar[]).map((p) => (
              <option key={p} value={p}>
                {NOME_DO_PLACAR[p]}
              </option>
            ))}
          </select>
          <span>{t("a partir dos")}</span>
          <input
            type="number"
            min={1}
            max={120}
            className="w-16 rounded border border-placar-borda bg-placar px-1.5 py-0.5"
            value={g.aPartirDe}
            onChange={(e) =>
              mudarGatilho(i, { aPartirDe: Math.max(1, Math.min(120, Number(e.target.value))) })
            }
          />
          <span>{t("minutos")}</span>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={!!g.umAMenos}
              onChange={(e) => mudarGatilho(i, { umAMenos: e.target.checked })}
            />
            {t("só com um a menos")}
          </label>
          <Botao
            variante="discreto"
            onClick={() =>
              onMudar({ ...planos, gatilhos: planos.gatilhos.filter((_, k) => k !== i) })
            }
          >
            {t("Tirar")}
          </Botao>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        {planos.gatilhos.length < 6 && (
          <Botao
            onClick={() => {
              const sugerido = GATILHOS_SUGERIDOS.find(
                (g) =>
                  disponiveis.includes(g.plano) &&
                  !planos.gatilhos.some((x) => x.plano === g.plano && x.placar === g.placar),
              ) ?? { plano: "A" as const, placar: "empatando" as const, aPartirDe: 60 };
              onMudar({ ...planos, gatilhos: [...planos.gatilhos, { ...sugerido }] });
            }}
          >
            {t("Adicionar gatilho")}
          </Botao>
        )}
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={planos.aoDisparar === "trocar"}
            onChange={(e) =>
              onMudar({ ...planos, aoDisparar: e.target.checked ? "trocar" : "perguntar" })
            }
          />
          {t("Trocar sozinho, sem perguntar")}
        </label>
      </div>
    </fieldset>
  );
}

export function TelaDeTatica({
  c,
  mudar,
  vagas,
}: {
  c: Carreira;
  mudar: (f: (x: Carreira) => Carreira) => void;
  /** Vagas da escalação em uso (as do plano A). */
  vagas: readonly Vaga[];
}) {
  const [plano, setPlano] = useState<LetraDoPlano>("A");
  const planos = normalizarPlanos(c.planos);
  const taticaA = normalizarTatica(c.tatica);
  const atual = plano === "A" ? null : planos[plano];
  const tatica = plano === "A" ? taticaA : (atual?.tatica ?? null);
  const vagasDoPlano =
    plano !== "A" && atual?.formacao ? (FORMACOES[atual.formacao as Formacao] ?? vagas) : vagas;
  const mudarPlanos = (novo: Planos) => mudar((x) => ({ ...x, planos: novo }));
  const mudarTatica = (nova: Tatica) => {
    if (plano === "A") mudar((x) => ({ ...x, tatica: nova }));
    else if (atual) mudarPlanos({ ...planos, [plano]: { ...atual, tatica: nova } });
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={t("Planos")}>
        {LETRAS_DOS_PLANOS.map((l) => {
          const existe = l === "A" || !!planos[l];
          const tat = l === "A" ? taticaA : planos[l]?.tatica;
          return (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={plano === l}
              onClick={() => setPlano(l)}
              className={`rounded-t-md px-3 py-1.5 text-sm font-bold ${
                plano === l ? "bg-placar text-canarinho" : "bg-white/10 hover:bg-white/20"
              }`}
            >
              {t("Plano {plano}", { plano: l })}
              <span className="ml-1.5 text-xs font-normal text-suave">
                {existe && tat ? NOME_DO_ESTILO[tat.estilo] : t("vazio")}
              </span>
            </button>
          );
        })}
      </div>
      {!tatica ? (
        <div className="flex flex-col items-start gap-2 rounded-md bg-white/5 p-4">
          <p className="text-sm">
            {t(
              "O plano {plano} ainda não existe. Ele começa igual ao plano A, e você muda o que quiser.",
              { plano },
            )}
          </p>
          <Botao
            variante="primario"
            onClick={() => mudarPlanos({ ...planos, [plano]: { tatica: taticaA, formacao: null } })}
          >
            {t("Criar o plano {plano}", { plano })}
          </Botao>
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-[22rem_1fr]">
          <div className="flex flex-col gap-3">
            {plano !== "A" && atual && (
              <div className="flex flex-col gap-2 rounded-md bg-white/5 p-3">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-xs font-bold">{t("Formação do plano")}</span>
                  <select
                    className="rounded border border-placar-borda bg-placar px-2 py-1"
                    value={atual.formacao ?? ""}
                    onChange={(e) =>
                      mudarPlanos({
                        ...planos,
                        [plano]: { ...atual, formacao: e.target.value || null },
                      })
                    }
                  >
                    <option value="">{t("A que estiver em uso")}</option>
                    {NOMES_FORMACOES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
                <Botao
                  variante="perigo"
                  onClick={() => {
                    mudarPlanos({
                      ...planos,
                      [plano]: null,
                      gatilhos: planos.gatilhos.filter((g) => g.plano !== plano),
                    });
                    setPlano("A");
                  }}
                >
                  {t("Apagar o plano {plano}", { plano })}
                </Botao>
              </div>
            )}
            <PreviaDoCampo vagas={vagasDoPlano} tatica={tatica} />
          </div>
          <PainelDeTatica tatica={tatica} onMudar={mudarTatica} />
        </div>
      )}
      <EditorDeGatilhos planos={planos} onMudar={mudarPlanos} />
    </section>
  );
}
