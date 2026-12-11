/**
 * A comissão técnica (17n, quarta parte), na aba Plantel: auxiliar, preparador físico,
 * fisioterapeuta, analista e técnico da base, cada um com nível, salário e o que muda no jogo.
 * Trocar abre os candidatos do mês; quem sai recebe a rescisão.
 */
import { useState } from "react";
import {
  baseDe,
  candidatosDaComissao,
  comissaoDe,
  contratarParaAComissao,
  fatorDoAuxiliar,
  fatorDoFisioterapeuta,
  fatorDoPreparador,
  folhaDaComissao,
  FUNCOES_DA_COMISSAO,
  rescisaoDaComissao,
  SALARIOS_DE_RESCISAO,
  caixaDe,
  type Carreira,
  type FuncaoDaComissao,
  type MembroDaComissao,
  type Mundo,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { dinheiro } from "../moeda";
import { Botao } from "../editor/ui";
import { BLOCO, Numero, Painel } from "../components/Painel";
import { AvatarDoOlheiro, Estrelas } from "./Olheiros";

const NOME_DA_FUNCAO: Record<FuncaoDaComissao, string> = {
  auxiliar: t("Auxiliar técnico"),
  preparador: t("Preparador físico"),
  fisioterapeuta: t("Fisioterapeuta"),
  analista: t("Analista de desempenho"),
  tecnicoDaBase: t("Técnico da base"),
};

const PAPEL: Record<FuncaoDaComissao, string> = {
  auxiliar: t(
    "Monta a semana de treino: quanto melhor, mais o treino rende em força e entrosamento.",
  ),
  preparador: t("Cuida do físico: quanto melhor, menos lesões no treino e no jogo."),
  fisioterapeuta: t("Trata os lesionados: quanto melhor, mais cedo eles voltam."),
  analista: t("Estuda o adversário: quanto melhor, mais o relatório antes do jogo revela."),
  tecnicoDaBase: t(
    "Forma os garotos: quanto melhor, mais eles evoluem e mais certa é a avaliação.",
  ),
};

const pct = (f: number) => {
  const v = Math.round((f - 1) * 100);
  return v === 0 ? "0%" : `${v > 0 ? "+" : "−"}${Math.abs(v)}%`;
};

/** O que o nível muda, em uma linha, e se é bom (verde), ruim (vermelho) ou neutro. */
function efeito(f: FuncaoDaComissao, nivel: number): { texto: string; tom: "bom" | "ruim" | "" } {
  const tom = nivel > 3 ? "bom" : nivel < 3 ? "ruim" : "";
  switch (f) {
    case "auxiliar":
      return {
        texto:
          nivel === 3 ? t("Treino normal") : t("Treino {p}", { p: pct(fatorDoAuxiliar(nivel)) }),
        tom,
      };
    case "preparador":
      return {
        texto:
          nivel === 3
            ? t("Lesões no normal")
            : t("Lesões {p}", { p: pct(fatorDoPreparador(nivel)) }),
        tom,
      };
    case "fisioterapeuta":
      return {
        texto:
          nivel === 3
            ? t("Tempo fora normal")
            : t("Tempo fora {p}", { p: pct(fatorDoFisioterapeuta(nivel)) }),
        tom,
      };
    case "analista":
      return {
        texto: [
          t("Relatório básico"),
          t("Relatório com especiais"),
          t("Relatório completo"),
          t("Relatório completo e o craque deles"),
          t("Tudo, até a formação provável"),
        ][nivel - 1]!,
        tom,
      };
    case "tecnicoDaBase":
      return {
        texto:
          nivel === 3
            ? t("Evolução normal na base")
            : nivel > 3
              ? t("Garotos evoluem mais e a faixa é mais justa")
              : t("Garotos evoluem menos e a faixa é mais larga"),
        tom,
      };
  }
}

function Efeito({ f, nivel }: { f: FuncaoDaComissao; nivel: number }) {
  const e = efeito(f, nivel);
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
        e.tom === "bom"
          ? "bg-[#7ed37a]/15 text-[#a8e6a4]"
          : e.tom === "ruim"
            ? "bg-[#ff8a7a]/15 text-[#ffb3a8]"
            : "bg-white/10 text-suave"
      }`}
    >
      {e.texto}
    </span>
  );
}

function Pessoa({ m, f }: { m: MembroDaComissao; f: FuncaoDaComissao }) {
  return (
    <div className="flex items-center gap-3">
      <AvatarDoOlheiro o={m} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{m.nome}</p>
        <p className="text-xs text-suave">
          <Estrelas n={m.nivel} /> · {t("{idade} anos", { idade: m.idade })} ·{" "}
          {t("{salario}/mês", { salario: dinheiro(m.salario) })}
        </p>
      </div>
      <Efeito f={f} nivel={m.nivel} />
    </div>
  );
}

export function ComissaoTecnica({
  c,
  mundo,
  mudar,
  onBase,
}: {
  c: Carreira;
  mundo: Mundo;
  mudar: (f: (c: Carreira) => Carreira) => void;
  /** Vai para a aba Base, onde estão os olheiros. */
  onBase?: () => void;
}) {
  const [trocando, setTrocando] = useState<FuncaoDaComissao | null>(null);
  const comissao = comissaoDe(c, mundo);
  const olheiros = baseDe(c, mundo).olheiros;
  const folha = folhaDaComissao(c, mundo) + olheiros.reduce((s, o) => s + o.salario, 0);
  const caixa = caixaDe(c, mundo);
  return (
    <div className="flex flex-col gap-4">
      <Painel
        titulo={t("Comissão técnica")}
        descricao={t(
          "Cada função tem uma pessoa com nível de 1 a 5. O nível 3 é o normal: acima dele ajuda, abaixo atrapalha. Os candidatos mudam todo mês; trocar alguém paga a rescisão de quem sai ({n} salários).",
          { n: SALARIOS_DE_RESCISAO },
        )}
        acao={<Numero rotulo={t("Folha da comissão por mês")} valor={dinheiro(folha)} />}
      >
        <div className="grid items-start gap-3 lg:grid-cols-2">
          {FUNCOES_DA_COMISSAO.map((f) => {
            const m = comissao[f];
            const aberto = trocando === f;
            const rescisao = rescisaoDaComissao(c, mundo, f);
            return (
              <article
                key={f}
                className={`flex flex-col gap-3 p-4 ${BLOCO} ${aberto ? "border-canarinho/50!" : ""}`}
              >
                <header className="flex items-center justify-between gap-2">
                  <h3 className="font-placar text-xl font-bold">{NOME_DA_FUNCAO[f]}</h3>
                  <Botao
                    variante={aberto ? "secundario" : "discreto"}
                    className="px-2.5 py-1 text-xs"
                    onClick={() => setTrocando(aberto ? null : f)}
                  >
                    {aberto ? t("Fechar") : t("Trocar")}
                  </Botao>
                </header>
                <Pessoa m={m} f={f} />
                <p className="text-xs text-suave">{PAPEL[f]}</p>
                {aberto && (
                  <div className="flex flex-col gap-2 border-t border-white/5 pt-3">
                    <p className="text-xs text-suave">
                      {t("Candidatos deste mês. Trocar paga {custo} de rescisão a {nome}.", {
                        custo: dinheiro(rescisao),
                        nome: m.nome,
                      })}
                    </p>
                    {candidatosDaComissao(c, mundo, f).map((x) => (
                      <div
                        key={x.id}
                        className="flex flex-wrap items-center gap-3 rounded-xl border border-white/5 bg-topo/60 p-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <Pessoa m={x} f={f} />
                        </div>
                        <Botao
                          variante="primario"
                          className="px-2.5 py-1 text-xs"
                          disabled={caixa < rescisao}
                          title={caixa < rescisao ? t("Falta caixa para a rescisão") : undefined}
                          onClick={() => {
                            mudar((y) => contratarParaAComissao(y, mundo, f, x.id));
                            setTrocando(null);
                          }}
                        >
                          {t("Contratar")}
                        </Botao>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
          <article className={`flex flex-col gap-3 p-4 ${BLOCO}`}>
            <header className="flex items-center justify-between gap-2">
              <h3 className="font-placar text-xl font-bold">{t("Olheiros")}</h3>
              {onBase && (
                <Botao variante="discreto" className="px-2.5 py-1 text-xs" onClick={onBase}>
                  {t("Ver na Base")}
                </Botao>
              )}
            </header>
            {olheiros.length ? (
              olheiros.map((o) => (
                <div key={o.id} className="flex items-center gap-3">
                  <AvatarDoOlheiro o={o} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{o.nome}</p>
                    <p className="text-xs text-suave">
                      <Estrelas n={o.nivel} /> ·{" "}
                      {t("{salario}/mês", { salario: dinheiro(o.salario) })}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-suave">
                    {o.missao ? t("Em missão") : t("Livre")}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-suave">
                {t("Nenhum olheiro contratado. Contrate na aba Base.")}
              </p>
            )}
          </article>
        </div>
      </Painel>
    </div>
  );
}
