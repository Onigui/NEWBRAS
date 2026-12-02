/**
 * Aba Instruções do popup do jogador (17c): até 3 instruções individuais por cima da função. A que
 * briga com a função aparece em amarelo, com o motivo.
 */
import {
  conflitosComFuncao,
  limparIndividuais,
  MAXIMO_DE_INDIVIDUAIS,
  quantasIndividuais,
  type ChaveIndividual,
  type InstrucoesIndividuais,
} from "@newbras/engine";
import type { Funcao } from "@newbras/data";
import { t } from "@newbras/textos";

type Valor = -1 | 0 | 1;

const LINHAS: ReadonlyArray<{
  chave: Exclude<ChaveIndividual, "voltar">;
  grupo: "com" | "sem";
  rotulo: string;
  nomes: readonly [string, string, string];
}> = [
  {
    chave: "drible",
    grupo: "com",
    rotulo: t("Drible"),
    nomes: [t("Menos"), t("Normal"), t("Mais")],
  },
  {
    chave: "chuteDeFora",
    grupo: "com",
    rotulo: t("Chute de fora"),
    nomes: [t("Menos"), t("Normal"), t("Mais")],
  },
  {
    chave: "passe",
    grupo: "com",
    rotulo: t("Passe"),
    nomes: [t("Mais seguro"), t("Normal"), t("Mais arriscado")],
  },
  {
    chave: "posicao",
    grupo: "com",
    rotulo: t("Posição"),
    nomes: [t("Por dentro"), t("Normal"), t("Aberto")],
  },
  {
    chave: "avanco",
    grupo: "com",
    rotulo: t("Avanço"),
    nomes: [t("Mais atrás"), t("Normal"), t("Pisar na área")],
  },
  {
    chave: "pressao",
    grupo: "sem",
    rotulo: t("Pressão"),
    nomes: [t("Segurar a posição"), t("Normal"), t("Pressionar mais")],
  },
  {
    chave: "bote",
    grupo: "sem",
    rotulo: t("Bote"),
    nomes: [t("Cuidadoso"), t("Normal"), t("Duro")],
  },
];

export function InstrucoesDoJogador({
  valor,
  funcao,
  onMudar,
}: {
  valor: InstrucoesIndividuais;
  funcao: Funcao | undefined;
  onMudar: (ind: InstrucoesIndividuais) => void;
}) {
  const usadas = quantasIndividuais(valor);
  const cheio = usadas >= MAXIMO_DE_INDIVIDUAIS;
  const conflitos = conflitosComFuncao(valor, funcao);
  const mudar = (parte: InstrucoesIndividuais) =>
    onMudar(limparIndividuais({ ...valor, ...parte }));
  const botao = (ativo: boolean, desligado: boolean, conflito: boolean) =>
    `rounded px-1 py-0.5 text-[0.7rem] font-bold leading-tight ${
      ativo
        ? conflito
          ? "bg-[#f0a030] text-placar"
          : "bg-canarinho text-placar"
        : desligado
          ? "cursor-not-allowed bg-white/5 text-suave"
          : "bg-white/10 hover:bg-white/20"
    }`;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-suave">
        {t("Até {n} instruções por jogador ({usadas} em uso).", {
          n: MAXIMO_DE_INDIVIDUAIS,
          usadas,
        })}
      </p>
      {(["com", "sem"] as const).map((grupo) => (
        <div key={grupo} className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-canarinho">
            {grupo === "com" ? t("Com a bola") : t("Sem a bola")}
          </span>
          {LINHAS.filter((l) => l.grupo === grupo).map((l) => {
            const atual = (valor[l.chave] ?? 0) as Valor;
            const conflito = conflitos[l.chave];
            return (
              <div key={l.chave} className="flex flex-col gap-0.5">
                <span className="text-xs">{l.rotulo}</span>
                <div className="grid grid-cols-3 gap-1">
                  {([-1, 0, 1] as const).map((v, i) => {
                    const desligado = v !== 0 && atual === 0 && cheio;
                    return (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={atual === v}
                        disabled={desligado}
                        onClick={() => mudar({ [l.chave]: v })}
                        className={botao(atual === v, desligado, !!conflito && v !== 0)}
                      >
                        {l.nomes[i]}
                      </button>
                    );
                  })}
                </div>
                {conflito && <p className="text-[0.7rem] text-[#f0c070]">{t(conflito)}</p>}
              </div>
            );
          })}
          {grupo === "sem" && (
            <div className="flex flex-col gap-0.5">
              <span className="text-xs">{t("Voltar para marcar")}</span>
              <div className="grid grid-cols-2 gap-1">
                {([true, false] as const).map((v) => {
                  const ativo = (valor.voltar ?? true) === v;
                  const desligado = !v && valor.voltar !== false && cheio;
                  return (
                    <button
                      key={String(v)}
                      type="button"
                      aria-pressed={ativo}
                      disabled={desligado}
                      onClick={() => mudar({ voltar: v })}
                      className={botao(ativo, desligado, !!conflitos.voltar && !v)}
                    >
                      {v ? t("Sim") : t("Não, fica na frente")}
                    </button>
                  );
                })}
              </div>
              {conflitos.voltar && (
                <p className="text-[0.7rem] text-[#f0c070]">{t(conflitos.voltar)}</p>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
