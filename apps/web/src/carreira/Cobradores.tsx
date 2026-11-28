/**
 * Capitão e cobradores de bola parada: decisões do técnico. Em cada fundamento, o primeiro da lista
 * que estiver em campo bate; sem ninguém da lista, bate o melhor no fundamento.
 */
import type { Cobradores as CobradoresDoTime, JogadorPartida } from "@newbras/engine";
import { t } from "@newbras/textos";

type Tipo = keyof CobradoresDoTime;

const TIPOS: {
  tipo: Tipo;
  nome: string;
  atributo: "finalizacao" | "chuteLonge" | "cruzamento";
  vagas: number;
}[] = [
  { tipo: "penaltis", nome: t("Pênaltis"), atributo: "finalizacao", vagas: 3 },
  { tipo: "faltas", nome: t("Faltas"), atributo: "chuteLonge", vagas: 3 },
  { tipo: "escanteios", nome: t("Escanteios"), atributo: "cruzamento", vagas: 2 },
];

const ORDINAL = [t("1º"), t("2º"), t("3º")];

const campo =
  "rounded border border-placar-borda bg-placar px-1.5 py-1 text-xs text-cal focus:border-canarinho focus:outline-none";

/** O valor do fundamento como o motor lê (sem o atributo, um terço da força). */
const valorNo = (j: JogadorPartida, atributo: string) =>
  Math.round((j.atributos as Partial<Record<string, number>>)[atributo] ?? j.forca * 0.35);

export function Cobradores({
  jogadores,
  valor,
  onMudar,
  capitao,
}: {
  jogadores: readonly JogadorPartida[];
  valor: CobradoresDoTime | undefined;
  onMudar: (c: CobradoresDoTime) => void;
  /** Só no clube: o capitão de agora, se foi o técnico que escolheu e como trocar. */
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
    <section className="flex flex-col gap-2 rounded border border-placar-borda p-3">
      <div>
        <h3 className="text-sm font-bold">{t("Capitão e cobradores")}</h3>
        <p className="text-xs text-suave">
          {t(
            "Bate o primeiro da lista que estiver em campo; sem ninguém dela, o melhor no fundamento. Os de pênalti também abrem a disputa de pênaltis, nessa ordem.",
          )}
        </p>
      </div>
      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-sm">
        {capitao && (
          <>
            <label htmlFor="capitao" className="text-xs text-suave">
              {t("Capitão")}
            </label>
            <select
              id="capitao"
              className={`${campo} max-w-72`}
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
          </>
        )}
        {TIPOS.map(({ tipo, nome, atributo, vagas }) => {
          const lista = valor?.[tipo] ?? [];
          const ordenados = [...jogadores].sort(
            (a, b) => valorNo(b, atributo) - valorNo(a, atributo),
          );
          return (
            <div key={tipo} className="contents">
              <span className="text-xs text-suave">{nome}</span>
              <div className="flex flex-wrap gap-2">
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
                      className={`${campo} max-w-52`}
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
                              valor: valorNo(j, atributo),
                            })}
                          </option>
                        ))}
                    </select>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
