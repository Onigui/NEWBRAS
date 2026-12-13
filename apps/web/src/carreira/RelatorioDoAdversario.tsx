/**
 * Relatório do adversário antes do jogo (17c): o estilo que o técnico dele deve usar, até dois
 * pontos fracos e dois cuidados, tirados da mesma leitura que a CPU faz.
 */
import { useMemo } from "react";
import { NOME_POSICAO } from "@newbras/data";
import { relatorioDoAdversario, type MembroDaComissao, type OpcoesPartida } from "@newbras/engine";
import { t } from "@newbras/textos";
import { NOME_DO_ESTILO } from "../components/PainelDeTatica";
import { BLOCO } from "../components/Painel";

const NOME_DA_ESPECIAL: Record<string, string> = {
  "bola-nas-costas": t("Bola nas costas"),
  "cruzar-cedo": t("Cruzar cedo"),
  "marcar-o-craque": t("Marcar o craque"),
};

export function RelatorioDoAdversario({
  opcoes,
  analista,
}: {
  opcoes: OpcoesPartida;
  /** O analista de desempenho (17n): o nível dele decide quanto o relatório revela. */
  analista?: MembroDaComissao;
}) {
  const nivel = analista?.nivel ?? 3;
  const relatorio = useMemo(() => {
    const nosso = opcoes.casa.cpu ? opcoes.fora : opcoes.casa;
    const deles = opcoes.casa.cpu ? opcoes.casa : opcoes.fora;
    return { nome: deles.nome, ...relatorioDoAdversario(nosso, deles, nivel) };
  }, [opcoes, nivel]);
  return (
    <section className={`flex flex-col gap-2 p-4 text-sm ${BLOCO}`}>
      <h3 className="font-bold">
        {t("Relatório do adversário: {time}", { time: relatorio.nome })}
      </h3>
      {analista && (
        <p className="text-xs text-suave">
          {t("Feito por {nome}, analista de nível {nivel}.", {
            nome: analista.nome,
            nivel: analista.nivel,
          })}{" "}
          {nivel < 5 && t("Um analista melhor revela mais.")}
        </p>
      )}
      <p>
        {t("Estilo provável:")}{" "}
        <strong className="text-canarinho">{NOME_DO_ESTILO[relatorio.estiloProvavel]}</strong>
        {relatorio.ajustado && (
          <span className="text-suave"> {t("com ajustes para este jogo")}</span>
        )}
        {relatorio.especiais.length > 0 && (
          <span className="text-suave">
            {" "}
            ({relatorio.especiais.map((e) => NOME_DA_ESPECIAL[e] ?? e).join(", ")})
          </span>
        )}
      </p>
      {(relatorio.craque || relatorio.formacao) && (
        <p>
          {relatorio.formacao && (
            <>
              {t("Formação provável:")}{" "}
              <strong className="text-canarinho">
                {relatorio.formacao === "personalizada" ? t("personalizada") : relatorio.formacao}
              </strong>{" "}
            </>
          )}
          {relatorio.craque && (
            <>
              {t("Mais perigoso:")}{" "}
              <strong className="text-canarinho">
                {relatorio.craque.nome} ({NOME_POSICAO[relatorio.craque.posicao]},{" "}
                {relatorio.craque.forca})
              </strong>
            </>
          )}
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold text-[#8fd18f]">{t("Pontos fracos")}</p>
          {relatorio.pontosFracos.length ? (
            <ul className="list-disc pl-4">
              {relatorio.pontosFracos.map((p) => (
                <li key={p}>{t(p)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-suave">{t("Nada que chame a atenção.")}</p>
          )}
        </div>
        <div>
          <p className="text-xs font-bold text-[#f0c070]">{t("Cuidados")}</p>
          {relatorio.cuidados.length ? (
            <ul className="list-disc pl-4">
              {relatorio.cuidados.map((p) => (
                <li key={p}>{t(p)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-suave">{t("Nada que chame a atenção.")}</p>
          )}
        </div>
      </div>
    </section>
  );
}
