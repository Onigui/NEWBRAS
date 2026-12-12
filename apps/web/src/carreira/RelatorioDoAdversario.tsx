/**
 * Relatório do adversário antes do jogo (17c): o estilo que o técnico dele deve usar, até dois
 * pontos fracos e dois cuidados, tirados da mesma leitura que a CPU faz.
 */
import { useMemo, useState } from "react";
import { NOME_POSICAO } from "@newbras/data";
import { relatorioDoAdversario, type MembroDaComissao, type OpcoesPartida } from "@newbras/engine";
import { t } from "@newbras/textos";
import { NOME_DO_ESTILO } from "../components/PainelDeTatica";
import { BLOCO, PAINEL } from "../components/Painel";
import { Botao, estiloCampo } from "../editor/ui";

const NOME_DA_ESPECIAL: Record<string, string> = {
  "bola-nas-costas": t("Bola nas costas"),
  "cruzar-cedo": t("Cruzar cedo"),
  "marcar-o-craque": t("Marcar o craque"),
};

export function RelatorioDoAdversario({
  opcoes,
  analista,
  marcacao,
  onMarcar,
}: {
  opcoes: OpcoesPartida;
  /** O analista de desempenho (17n): o nível dele decide quanto o relatório revela. */
  analista?: MembroDaComissao;
  /** A marcação individual escolhida para o jogo (17o). */
  marcacao?: { alvo: string; marcador: string } | undefined;
  /** Escolhe (ou tira, com null) a marcação individual; sem ela, não mostra a escolha. */
  onMarcar?: (escolha: { alvo: string; marcador: string } | null) => void;
}) {
  const nivel = analista?.nivel ?? 3;
  const relatorio = useMemo(() => {
    const nosso = opcoes.casa.cpu ? opcoes.fora : opcoes.casa;
    const deles = opcoes.casa.cpu ? opcoes.casa : opcoes.fora;
    return { nome: deles.nome, ...relatorioDoAdversario(nosso, deles, nivel) };
  }, [opcoes, nivel]);
  return (
    <section className={`flex flex-col gap-2 p-4 text-sm ${PAINEL}`}>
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
      {onMarcar && <MarcacaoIndividual opcoes={opcoes} marcacao={marcacao} onMarcar={onMarcar} />}
    </section>
  );
}

/**
 * A marcação individual do jogo (17o): escolher um adversário e quem o segue. O marcador fica
 * colado nele sem a bola, entre ele e o gol; a posição dele fica mais descoberta.
 */
function MarcacaoIndividual({
  opcoes,
  marcacao,
  onMarcar,
}: {
  opcoes: OpcoesPartida;
  marcacao: { alvo: string; marcador: string } | undefined;
  onMarcar: (escolha: { alvo: string; marcador: string } | null) => void;
}) {
  const nosso = opcoes.casa.cpu ? opcoes.fora : opcoes.casa;
  const deles = opcoes.casa.cpu ? opcoes.casa : opcoes.fora;
  const titulares = (time: typeof nosso) => {
    const ids = new Set(time.escalacao.titulares);
    return time.jogadores.filter((j) => ids.has(j.id) && j.posicao !== "G");
  };
  const alvos = [...titulares(deles)].sort((a, b) => b.forca - a.forca);
  const nota = (j: (typeof nosso.jogadores)[number]) =>
    (j.atributos.marcacao ?? 50) + (j.atributos.desarme ?? 50);
  const marcadores = [...titulares(nosso)].sort((a, b) => nota(b) - nota(a));
  const [alvo, setAlvo] = useState(marcacao?.alvo ?? alvos[0]?.id ?? "");
  const [marcador, setMarcador] = useState(marcacao?.marcador ?? marcadores[0]?.id ?? "");
  if (!alvos.length || !marcadores.length) return null;
  const nomeDe = (id: string) =>
    [...nosso.jogadores, ...deles.jogadores].find((j) => j.id === id)?.nome ?? id;
  return (
    <div className={`mt-1 flex flex-col gap-2 p-3 ${BLOCO}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold">{t("Marcação individual")}</p>
        {marcacao && (
          <span className="rounded-full bg-canarinho/15 px-2 py-0.5 text-[11px] font-bold text-canarinho">
            {t("{marcador} marca {alvo}", {
              marcador: nomeDe(marcacao.marcador),
              alvo: nomeDe(marcacao.alvo),
            })}
          </span>
        )}
      </div>
      <p className="text-xs text-suave">
        {t(
          "Escolha um adversário e quem vai segui-lo o jogo todo. Sem a bola, o marcador fica colado nele, entre ele e o gol; a posição do marcador fica mais descoberta.",
        )}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-suave">
          {t("Marcar")}
          <select className={estiloCampo} value={alvo} onChange={(e) => setAlvo(e.target.value)}>
            {alvos.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nome} ({NOME_POSICAO[j.posicao]}, {j.forca})
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-suave">
          {t("Com")}
          <select
            className={estiloCampo}
            value={marcador}
            onChange={(e) => setMarcador(e.target.value)}
          >
            {marcadores.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nome} ({NOME_POSICAO[j.posicao]},{" "}
                {t("marcação {n}", { n: j.atributos.marcacao ?? 50 })})
              </option>
            ))}
          </select>
        </label>
        <Botao variante="primario" onClick={() => onMarcar({ alvo, marcador })}>
          {marcacao ? t("Trocar marcação") : t("Marcar")}
        </Botao>
        {marcacao && <Botao onClick={() => onMarcar(null)}>{t("Tirar")}</Botao>}
      </div>
    </div>
  );
}
