/**
 * Personalidade na ficha (17n): os quatro traços em barras de 1 a 20 e o que se destaca.
 * Os números ficam escondidos, como num relatório de vestiário: baixa, média ou alta.
 */
import {
  destaquesDaPersonalidade,
  personalidadeDe,
  type DestaqueDaPersonalidade,
  type TracoDaPersonalidade,
} from "@newbras/engine";
import type { Jogador } from "@newbras/data";
import { t } from "@newbras/textos";

export const NOME_DO_DESTAQUE: Record<DestaqueDaPersonalidade, string> = {
  ambicioso: t("Ambicioso"),
  acomodado: t("Acomodado"),
  leal: t("Leal ao clube"),
  "pensa-na-carreira": t("Pensa na carreira"),
  profissional: t("Profissional exemplar"),
  "pouco-dedicado": t("Pouco dedicado"),
  esquentado: t("Esquentado"),
  tranquilo: t("Tranquilo"),
};

const TRACO: Record<TracoDaPersonalidade, { nome: string; mede: string }> = {
  ambicao: {
    nome: t("Ambição"),
    mede: t("Quer jogar mais, ganhar mais e ir para clubes maiores."),
  },
  lealdade: { nome: t("Lealdade"), mede: t("Apego ao clube: pede menos para sair.") },
  profissionalismo: {
    nome: t("Profissionalismo"),
    mede: t("Dedicação no treino: o jovem evolui de 75% a 125% do normal."),
  },
  temperamento: {
    nome: t("Temperamento"),
    mede: t("O quanto esquenta: puxa as brigas no vestiário."),
  },
};

const nivel = (v: number) => (v >= 14 ? t("alta") : v <= 7 ? t("baixa") : t("média"));
const nivelTemperamento = (v: number) =>
  v >= 14 ? t("quente") : v <= 7 ? t("calmo") : t("normal");

/** O destaque mais forte, para uma linha curta (verso da carta). */
export function resumoDaPersonalidade(j: Jogador): string {
  const d = destaquesDaPersonalidade(personalidadeDe(j));
  return d.length
    ? d
        .slice(0, 2)
        .map((x) => NOME_DO_DESTAQUE[x])
        .join(", ")
    : t("Equilibrado");
}

export function PersonalidadeDoJogador({ j }: { j: Jogador }) {
  const p = personalidadeDe(j);
  const destaques = destaquesDaPersonalidade(p);
  return (
    <div className="text-sm">
      <p className="mb-1 text-xs font-bold text-suave">{t("Personalidade")}</p>
      <div className="mb-2 flex flex-wrap gap-1">
        {(destaques.length ? destaques.map((d) => NOME_DO_DESTAQUE[d]) : [t("Equilibrado")]).map(
          (n) => (
            <span key={n} className="rounded bg-white/10 px-2 py-0.5 text-xs font-bold">
              {n}
            </span>
          ),
        )}
      </div>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
        {(Object.keys(TRACO) as TracoDaPersonalidade[]).map((k) => (
          <li key={k} title={TRACO[k].mede} className="flex items-center gap-2">
            <span className="w-32 shrink-0">{TRACO[k].nome}</span>
            <span className="block h-1.5 flex-1 rounded bg-white/10" aria-hidden="true">
              <span
                className="block h-1.5 rounded bg-canarinho"
                style={{ width: `${(p[k] / 20) * 100}%` }}
              />
            </span>
            <span className="w-14 text-right text-xs text-suave">
              {k === "temperamento" ? nivelTemperamento(p[k]) : nivel(p[k])}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
