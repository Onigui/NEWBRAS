/**
 * Aba Histórico do popup do jogador (escalação e partida): os números dele na carreira do técnico.
 */
import { dataCurta, estadoDe, faixaDaMoral, moralDe, type Carreira } from "@newbras/engine";
import { t } from "@newbras/textos";
import { COR_DA_MORAL, NOME_DA_MORAL } from "./Plantel";

export function HistoricoDoJogador({ c, id }: { c: Carreira; id: string }) {
  const e = estadoDe(c, id);
  const linhas: [string, string | number][] = [
    [t("Jogos"), e.jogos],
    [t("Minutos"), e.minutos],
    [t("Gols"), e.gols],
    [t("Assistências"), e.assistencias],
    [t("Nota média"), e.jogos ? (e.somaNotas / e.jogos).toFixed(1) : "-"],
    [t("Amarelos"), e.amarelos],
    [t("Vermelhos"), e.vermelhos],
  ];
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="text-xs font-bold text-suave">{t("No seu comando")}</p>
      <table className="w-full">
        <tbody>
          {linhas.map(([nome, valor]) => (
            <tr key={nome} className="border-b border-white/5">
              <td className="py-0.5 text-suave">{nome}</td>
              <td className="py-0.5 text-right font-bold tabular-nums">{valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {e.selecao && (
        <p>
          {t("Pela seleção: {jogos} jogos e {gols} gols.", {
            jogos: e.selecao.jogos,
            gols: e.selecao.gols,
          })}
        </p>
      )}
      <p className={COR_DA_MORAL[faixaDaMoral(moralDe(e))]}>
        {t("Moral: {faixa} ({moral}).", {
          faixa: NOME_DA_MORAL[faixaDaMoral(moralDe(e))],
          moral: Math.round(moralDe(e)),
        })}
      </p>
      {e.lesao && e.lesao.ate > c.data && (
        <p className="text-[#ffb3a8]">
          {t("Lesionado: {lesao}, volta em {data}.", {
            lesao: t(e.lesao.nome),
            data: dataCurta(e.lesao.ate),
          })}
        </p>
      )}
    </div>
  );
}
