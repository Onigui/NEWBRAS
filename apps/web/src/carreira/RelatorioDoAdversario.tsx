/**
 * Relatório do adversário antes do jogo (17c): o estilo que o técnico dele deve usar, até dois
 * pontos fracos e dois cuidados, tirados da mesma leitura que a CPU faz.
 */
import { useMemo } from "react";
import { relatorioDoAdversario, type OpcoesPartida } from "@newbras/engine";
import { t } from "@newbras/textos";
import { NOME_DO_ESTILO } from "../components/PainelDeTatica";

const NOME_DA_ESPECIAL: Record<string, string> = {
  "bola-nas-costas": t("Bola nas costas"),
  "cruzar-cedo": t("Cruzar cedo"),
  "marcar-o-craque": t("Marcar o craque"),
};

export function RelatorioDoAdversario({ opcoes }: { opcoes: OpcoesPartida }) {
  const relatorio = useMemo(() => {
    const nosso = opcoes.casa.cpu ? opcoes.fora : opcoes.casa;
    const deles = opcoes.casa.cpu ? opcoes.casa : opcoes.fora;
    return { nome: deles.nome, ...relatorioDoAdversario(nosso, deles) };
  }, [opcoes]);
  return (
    <section className="flex flex-col gap-2 rounded-md border-2 border-placar-borda bg-placar p-3 text-sm">
      <h3 className="font-bold">
        {t("Relatório do adversário: {time}", { time: relatorio.nome })}
      </h3>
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
