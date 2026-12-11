/**
 * Capitão e cobradores de bola parada: decisões do técnico. Em cada fundamento, o primeiro da lista
 * que estiver em campo bate; sem ninguém da lista, bate o melhor no fundamento.
 */
import {
  notaDeCobranca,
  type Cobradores as CobradoresDoTime,
  type JogadorPartida,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { BLOCO, Painel } from "../components/Painel";
import { estiloCampo } from "../editor/ui";

type Tipo = keyof CobradoresDoTime;

const TIPOS: { tipo: Tipo; nome: string; vagas: number }[] = [
  { tipo: "penaltis", nome: t("Pênaltis"), vagas: 3 },
  { tipo: "faltas", nome: t("Faltas"), vagas: 3 },
  { tipo: "escanteios", nome: t("Escanteios"), vagas: 2 },
];

const ORDINAL = [t("1º"), t("2º"), t("3º")];

const campo = `${estiloCampo} w-full`;

export function Cobradores({
  jogadores,
  valor,
  onMudar,
  capitao,
}: {
  jogadores: readonly JogadorPartida[];
  valor: CobradoresDoTime | undefined;
  onMudar: (c: CobradoresDoTime) => void;
  /** O capitão de agora (do clube ou da seleção) e como trocar. */
  capitao?: {
    atual: string | undefined;
    onEscolher: (id: string) => void;
    lideranca: (id: string) => number;
  };
}) {
  const mudar = (tipo: Tipo, i: number, id: string) => {
    const lista = [...(valor?.[tipo] ?? [])];
    while (lista.length <= i) lista.push("");
    lista[i] = id;
    const limpa = lista.filter((x, k) => x && lista.indexOf(x) === k);
    onMudar({ ...valor, [tipo]: limpa });
  };
  return (
    <Painel
      titulo={t("Capitão e bolas paradas")}
      descricao={t(
        "Bate o primeiro da lista que estiver em campo; sem ninguém dela, o de melhor nota. Os de pênalti também abrem a disputa de pênaltis, nessa ordem. A nota soma vários fundamentos: no pênalti, finalização, frieza, precisão e força do chute; na falta, chute de longe, finalização, passe, curva e leitura da barreira; no escanteio, cruzamento, passe e visão.",
      )}
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {capitao && (
          <div className={`flex flex-col gap-2 p-3 ${BLOCO}`}>
            <label htmlFor="capitao" className="font-placar text-lg leading-none font-bold">
              {t("Capitão")}
            </label>
            <p className="text-[11px] text-suave">
              {t("A liderança dele segura a moral do time nos momentos difíceis.")}
            </p>
            <select
              id="capitao"
              className={campo}
              value={capitao.atual ?? ""}
              onChange={(e) => e.target.value && capitao.onEscolher(e.target.value)}
            >
              {[...jogadores]
                .sort((a, b) => capitao.lideranca(b.id) - capitao.lideranca(a.id))
                .map((j) => (
                  <option key={j.id} value={j.id}>
                    {t("{jogador} (liderança {valor})", {
                      jogador: j.nome,
                      valor: capitao.lideranca(j.id),
                    })}
                  </option>
                ))}
            </select>
          </div>
        )}
        {TIPOS.map(({ tipo, nome, vagas }) => {
          const lista = valor?.[tipo] ?? [];
          const ordenados = [...jogadores].sort(
            (a, b) => notaDeCobranca(b, tipo) - notaDeCobranca(a, tipo),
          );
          const melhor = ordenados[0];
          return (
            <div key={tipo} className={`flex flex-col gap-2 p-3 ${BLOCO}`}>
              <span className="font-placar text-lg leading-none font-bold">{nome}</span>
              {melhor && (
                <p className="text-[11px] text-suave">
                  {t("Melhor nota: {jogador} ({valor})", {
                    jogador: melhor.nome,
                    valor: notaDeCobranca(melhor, tipo),
                  })}
                </p>
              )}
              {Array.from({ length: vagas }, (_, i) => {
                const atual = lista[i] ?? "";
                // Sem o anterior escolhido, a vaga seguinte não abre.
                const aberta = i === 0 || !!lista[i - 1];
                return (
                  <select
                    key={i}
                    aria-label={t("{fundamento}: {ordem} cobrador", {
                      fundamento: nome,
                      ordem: ORDINAL[i] ?? "",
                    })}
                    className={`${campo} disabled:opacity-40`}
                    value={atual}
                    disabled={!aberta}
                    onChange={(e) => mudar(tipo, i, e.target.value)}
                  >
                    <option value="">
                      {i === 0
                        ? t("Automático")
                        : t("{ordem}: ninguém", { ordem: ORDINAL[i] ?? "" })}
                    </option>
                    {ordenados
                      .filter((j) => j.id === atual || !lista.includes(j.id))
                      .map((j) => (
                        <option key={j.id} value={j.id}>
                          {t("{ordem} {jogador} ({valor})", {
                            ordem: ORDINAL[i] ?? "",
                            jogador: j.nome,
                            valor: notaDeCobranca(j, tipo),
                          })}
                        </option>
                      ))}
                  </select>
                );
              })}
            </div>
          );
        })}
      </div>
    </Painel>
  );
}
