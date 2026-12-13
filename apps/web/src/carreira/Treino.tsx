/**
 * Treino da semana e entrosamento (17j): o plano (automático ou do técnico) com o que cada escolha
 * faz, e a barra de entrosamento do time na escalação.
 */
import {
  ENTROSAMENTO_SEM_DESCONTO,
  dataCurta,
  entrosamentoDoTime,
  formatoDoTreino,
  somarDias,
  fatorDeEntrosamento,
  mudarTreino,
  planoDe,
  treinoDoDia,
  type Carreira,
  type FocoDoTreino,
  type IntensidadeDoTreino,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { BLOCO, BOTAO_PEQUENO } from "../components/Painel";
import { estiloCampo } from "../editor/ui";

const FOCO: Record<FocoDoTreino, { nome: string; dica: string }> = {
  fisico: { nome: t("Físico"), dica: t("Recupera um pouco melhor e prepara o fôlego.") },
  tatico: { nome: t("Tático"), dica: t("O entrosamento sobe três vezes mais rápido.") },
  finalizacao: { nome: t("Finalização"), dica: t("Atacantes e meias jovens evoluem mais.") },
  defesa: { nome: t("Defesa"), dica: t("Zagueiros, laterais e goleiros jovens evoluem mais.") },
  recuperacao: { nome: t("Recuperação"), dica: t("Condição volta mais rápido; ninguém evolui.") },
  rondo: {
    nome: t("Rondo"),
    dica: t("Roda de posse (5 contra 2): técnica e ativação com pouca carga. Ideal na véspera."),
  },
  "reduzido-pequeno": {
    nome: t("Jogo reduzido pequeno (4 contra 4, 5 contra 5)"),
    dica: t(
      "Muita aceleração, freada e toque na bola: força e técnica. Cansa mais e o risco de lesão sobe 20%.",
    ),
  },
  "reduzido-medio": {
    nome: t("Jogo reduzido médio (5 contra 5 a 7 contra 7)"),
    dica: t("Técnica e tática juntas, carga média; ajuda o entrosamento."),
  },
  "reduzido-grande": {
    nome: t("Jogo reduzido grande (8 contra 8 a 10 contra 10)"),
    dica: t("Corrida em alta velocidade e transições; bom para o entrosamento e o esquema."),
  },
  coletivo: {
    nome: t("Coletivo (titulares contra reservas)"),
    dica: t(
      "O esquema de jogo em campo inteiro: o que mais dá entrosamento e deixa a formação familiar.",
    ),
  },
};

const INTENSIDADE: Record<IntensidadeDoTreino, { nome: string; dica: string }> = {
  leve: { nome: t("Leve"), dica: t("Recupera mais e quase não machuca, mas ninguém evolui.") },
  normal: { nome: t("Normal"), dica: t("Equilíbrio entre evolução, cansaço e risco.") },
  forte: {
    nome: t("Forte"),
    dica: t("Os jovens evoluem quase o triplo, mas cansa e o risco de lesão sobe 50%."),
  },
};

/** O plano de treino, no Plantel. */
export function PlanoDeTreino({
  c,
  mudar,
  onAssistir,
  semColetivo = null,
  nomeDe = (id) => id,
}: {
  c: Carreira;
  mudar: (f: (c: Carreira) => Carreira) => void;
  /** Por que o coletivo de hoje não dá (dia de jogo, não é dia de coletivo, já assistiu). */
  semColetivo?: "dia-de-jogo" | "nao-e-dia" | "ja-assistiu" | null;
  /** Nome de cada jogador (para os destaques dos jogos do treino). */
  nomeDe?: (id: string) => string;
  /** Abre o coletivo (titulares x reservas) no motor, só para assistir (16c). */
  onAssistir?: (() => void) | undefined;
}) {
  const plano = planoDe(c);
  const hoje = treinoDoDia(c, c.data);
  const formato = formatoDoTreino(c);
  const jogosDeHoje = c.treinoEmJogo?.data === c.data ? c.treinoEmJogo.jogos : [];
  return (
    <section className={`flex flex-col gap-3 p-4 text-sm ${BLOCO}`}>
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-placar text-xl font-bold">{t("Treino")}</h3>
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={plano.automatico}
            onChange={(e) => mudar((x) => mudarTreino(x, { automatico: e.target.checked }))}
          />
          {t("O auxiliar monta (automático)")}
        </label>
        <span className="text-xs text-suave">
          {t("Hoje: {foco}, {intensidade}.", {
            foco: FOCO[hoje.foco].nome,
            intensidade: INTENSIDADE[hoje.intensidade].nome.toLowerCase(),
          })}
        </span>
        {onAssistir && (
          <button
            type="button"
            className={`ml-auto ${BOTAO_PEQUENO} px-3! py-1.5!`}
            disabled={!!semColetivo}
            title={
              semColetivo === "dia-de-jogo"
                ? t("Dia de jogo: hoje não tem jogo no treino.")
                : semColetivo === "nao-e-dia"
                  ? t(
                      "Só nos dias de jogo reduzido ou de coletivo do plano de treino (no automático, 4 e 3 dias antes do jogo).",
                    )
                  : semColetivo === "ja-assistiu"
                    ? t(
                        "O jogo do treino de hoje já foi. O próximo é no próximo dia de jogo no treino.",
                      )
                    : t(
                        "O primeiro jogo do treino de hoje, no motor do jogo e no campo do tamanho certo. Só para assistir: o efeito e o cansaço do treino vêm do plano do dia.",
                      )
            }
            onClick={onAssistir}
          >
            {semColetivo === "ja-assistiu"
              ? t("Jogo do treino de hoje já foi")
              : formato === "11x11"
                ? t("Assistir ao coletivo")
                : t("Assistir ao jogo reduzido")}
          </button>
        )}
      </div>
      {jogosDeHoje.length > 0 && (
        <div className="flex flex-col gap-1 rounded-md border border-placar-borda/60 bg-placar/40 px-3 py-2 text-xs">
          <span className="font-bold text-suave">{t("Jogos do treino de hoje")}</span>
          {jogosDeHoje.map((j, i) => (
            <span key={i}>
              {(j.formato === "11x11"
                ? t("Titulares {a} x {b} reservas", { a: j.placar[0], b: j.placar[1] })
                : j.formato === "8x8"
                  ? t("8 contra 8: {a} x {b}", { a: j.placar[0], b: j.placar[1] })
                  : t("5 contra 5: {a} x {b}", { a: j.placar[0], b: j.placar[1] })) + " "}
              <span className="text-suave">
                {t("Destaques: {nomes}", {
                  nomes: j.destaques
                    .map((d) => `${nomeDe(d.id)} (${d.nota.toFixed(1)})`)
                    .join(", "),
                })}
              </span>
            </span>
          ))}
          <span className="text-suave">{t("Os destaques ganham um pouco de moral amanhã.")}</span>
        </div>
      )}
      {plano.automatico ? (
        <p className="text-xs text-suave">
          {t(
            "A semana dos clubes: recuperação depois do jogo, jogos reduzidos pequenos 4 dias antes, coletivo 3 dias antes, finalização 2 dias antes e rondo na véspera. Sem jogo por perto, carga de pré-temporada.",
          )}
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-bold text-suave">{t("Foco")}</span>
            <select
              className={estiloCampo}
              value={plano.foco}
              onChange={(e) =>
                mudar((x) => mudarTreino(x, { foco: e.target.value as FocoDoTreino }))
              }
            >
              {(Object.keys(FOCO) as FocoDoTreino[]).map((f) => (
                <option key={f} value={f}>
                  {FOCO[f].nome}
                </option>
              ))}
            </select>
            <span className="text-suave">{FOCO[plano.foco].dica}</span>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-bold text-suave">{t("Intensidade")}</span>
            <select
              className={estiloCampo}
              value={plano.intensidade}
              onChange={(e) =>
                mudar((x) => mudarTreino(x, { intensidade: e.target.value as IntensidadeDoTreino }))
              }
            >
              {(Object.keys(INTENSIDADE) as IntensidadeDoTreino[]).map((f) => (
                <option key={f} value={f}>
                  {INTENSIDADE[f].nome}
                </option>
              ))}
            </select>
            <span className="text-suave">{INTENSIDADE[plano.intensidade].dica}</span>
          </label>
        </div>
      )}
      <ol
        className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-4 lg:grid-cols-7"
        aria-label={t("Próximos dias")}
      >
        {Array.from({ length: 7 }, (_, i) => {
          const data = somarDias(c.data, i);
          const dia = treinoDoDia(c, data);
          return (
            <li
              key={data}
              className={`flex flex-col gap-0.5 rounded-lg border px-2.5 py-1.5 ${
                i === 0 ? "border-canarinho/70 bg-canarinho/10" : "border-white/5 bg-topo/60"
              }`}
              title={FOCO[dia.foco].dica}
            >
              <span className={`text-[11px] ${i === 0 ? "text-canarinho" : "text-suave"}`}>
                {i === 0 ? t("Hoje") : dataCurta(data)}
              </span>
              <span className="leading-tight font-bold">{FOCO[dia.foco].nome}</span>
              <span className="text-[11px] text-suave">
                {INTENSIDADE[dia.intensidade].nome.toLowerCase()}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** A barra de entrosamento do time, na escalação. */
export function BarraDeEntrosamento({
  c,
  titulares,
  formacao,
}: {
  c: Carreira;
  titulares: readonly string[];
  formacao: string;
}) {
  const valor = entrosamentoDoTime(c, titulares, formacao);
  const efeito = Math.round((fatorDeEntrosamento(valor) - 1) * 1000) / 10;
  const cor = valor >= ENTROSAMENTO_SEM_DESCONTO ? "#7ed37a" : valor >= 55 ? "#f4c430" : "#ff8a7a";
  return (
    <div
      className="flex flex-wrap items-center gap-2 text-sm"
      title={t(
        "Sai do tempo jogando e treinando junto. A formação nova e os contratados recentes baixam; o treino tático sobe. Abaixo de 70%, todas as ações do time (passe, drible, chute, desarme) saem um pouco piores, até 5% em 35% ou menos.",
      )}
    >
      <span className="text-xs font-bold text-suave">{t("Entrosamento")}</span>
      <span className="relative h-2 w-40 rounded bg-white/10">
        <span className="block h-2 rounded" style={{ width: `${valor}%`, background: cor }} />
        {/* A marca dos 70%: abaixo dela, o time rende menos. */}
        <span
          aria-hidden="true"
          className="absolute -top-1 h-4 w-0.5 bg-white/60"
          style={{ left: `${ENTROSAMENTO_SEM_DESCONTO}%` }}
        />
      </span>
      <b>{valor}%</b>
      <span className={`text-xs ${efeito < 0 ? "text-[#ffab9f]" : "text-suave"}`}>
        {efeito < 0
          ? t("o time rende {efeito}% (abaixo de {limite}% tem desconto)", {
              efeito: `${efeito}`,
              limite: ENTROSAMENTO_SEM_DESCONTO,
            })
          : t("sem desconto (abaixo de {limite}% o time rende menos)", {
              limite: ENTROSAMENTO_SEM_DESCONTO,
            })}
      </span>
    </div>
  );
}
