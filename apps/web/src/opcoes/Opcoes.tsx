/**
 * Opções (F3): velocidades padrão, menos movimento e a lista de atalhos. Abre pelo menu principal
 * e, durante a carreira, numa janela por cima.
 */
import { t } from "@newbras/textos";
import { Campo, estiloCampo } from "../editor/ui";
import { sons } from "../sons/sons";
import { ATALHOS_DA_CARREIRA, ATALHOS_DA_PARTIDA, type Atalho } from "./atalhos";
import {
  mudarPreferencias,
  usePreferencias,
  type ExibicaoDaPartida,
  type VelocidadeDaPartida,
  type MotorDaPartida,
  type VelocidadeDoAvanco,
} from "./preferencias";
import { NOME_EXIBICAO } from "../partida/usePartidaAoVivo";

const NOME_DA_VELOCIDADE: Record<VelocidadeDaPartida, string> = {
  lenta: t("Lenta"),
  normal: t("Normal"),
  rapida: t("Rápida"),
};

export function Opcoes() {
  const p = usePreferencias();
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="font-bold">{t("Jogo")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo
            rotulo={t("Velocidade da partida ao vivo")}
            dica={t("Os 90 minutos em uns 10 minutos reais (lenta), 5 (normal) ou 3 (rápida).")}
          >
            <select
              className={estiloCampo}
              value={p.velocidadePartida}
              onChange={(e) =>
                mudarPreferencias({ velocidadePartida: e.target.value as VelocidadeDaPartida })
              }
            >
              {(["lenta", "normal", "rapida"] as const).map((v) => (
                <option key={v} value={v}>
                  {NOME_DA_VELOCIDADE[v]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            rotulo={t("Exibição da partida")}
            dica={t(
              "Por lances, o tempo morto passa rápido e os lances de perigo aparecem com calma. Jogo inteiro mostra tudo no mesmo ritmo.",
            )}
          >
            <select
              className={estiloCampo}
              value={p.exibicaoPartida}
              onChange={(e) =>
                mudarPreferencias({ exibicaoPartida: e.target.value as ExibicaoDaPartida })
              }
            >
              {(Object.keys(NOME_EXIBICAO) as ExibicaoDaPartida[]).map((v) => (
                <option key={v} value={v}>
                  {NOME_EXIBICAO[v]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            rotulo={t("Motor da partida")}
            dica={t(
              "O novo joga em tempo real: cada jogador decide e corre de verdade. O antigo, por lances, fica guardado para comparar.",
            )}
          >
            <select
              className={estiloCampo}
              value={p.motorPartida}
              onChange={(e) =>
                mudarPreferencias({ motorPartida: e.target.value as MotorDaPartida })
              }
            >
              <option value="tempo-real">{t("Tempo real (novo)")}</option>
              <option value="lances">{t("Por lances (antigo)")}</option>
            </select>
          </Campo>
          <Campo
            rotulo={t("Velocidade do calendário")}
            dica={t("Quanto cada dia fica na tela ao avançar: 5, 3 ou 1 segundo.")}
          >
            <select
              className={estiloCampo}
              value={p.velocidadeAvanco}
              onChange={(e) =>
                mudarPreferencias({ velocidadeAvanco: e.target.value as VelocidadeDoAvanco })
              }
            >
              {(["lenta", "normal", "rapida"] as const).map((v) => (
                <option key={v} value={v}>
                  {NOME_DA_VELOCIDADE[v]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            rotulo={t("Moeda")}
            dica={t(
              "Os valores são de verdade, em euros, convertidos pelo câmbio de julho de 2026.",
            )}
          >
            <select
              className={estiloCampo}
              value={p.moeda}
              onChange={(e) => mudarPreferencias({ moeda: e.target.value as typeof p.moeda })}
            >
              <option value="auto">{t("Automática (pelo idioma)")}</option>
              <option value="BRL">{t("Real (R$)")}</option>
              <option value="EUR">{t("Euro (€)")}</option>
              <option value="USD">{t("Dólar (US$)")}</option>
              <option value="GBP">{t("Libra (£)")}</option>
            </select>
          </Campo>
        </div>
        <Marcar
          valor={p.menosMovimento}
          onMudar={(menosMovimento) => mudarPreferencias({ menosMovimento })}
          rotulo={t("Menos movimento")}
          dica={t(
            "Corta as animações da interface. O jogo já segue a preferência do sistema por menos movimento.",
          )}
        />
        <p className="text-xs text-suave">
          {t("As opções ficam guardadas neste navegador e valem para todas as carreiras.")}
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-bold">{t("Sons e comemorações")}</h2>
        <Marcar
          valor={p.sons}
          onMudar={(sons) => mudarPreferencias({ sons })}
          rotulo={t("Sons")}
          dica={t(
            "Apitos do juiz, cartões, a torcida nos gols e nos lances perigosos, e as vinhetas de título.",
          )}
        />
        <label className="flex max-w-md items-center gap-3 text-sm">
          <span className="w-16 text-suave">{t("Volume")}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={p.volume}
            disabled={!p.sons}
            onChange={(e) => mudarPreferencias({ volume: Number(e.target.value) })}
            className="flex-1 accent-canarinho"
            aria-label={t("Volume")}
          />
          <span className="w-10 text-right tabular-nums">{p.volume}</span>
          <button
            type="button"
            disabled={!p.sons}
            onClick={() => {
              sons.apito();
              setTimeout(() => sons.quase(), 700);
              setTimeout(() => sons.gol(), 2600);
            }}
            className="rounded border border-placar-borda px-2 py-0.5 text-xs hover:border-canarinho hover:text-canarinho disabled:opacity-40"
          >
            {t("Testar")}
          </button>
        </label>
        <Marcar
          valor={p.torcida}
          onMudar={(torcida) => mudarPreferencias({ torcida })}
          rotulo={t("Barulho da torcida durante a partida")}
          desligado={!p.sons}
        />
        <Marcar
          valor={p.comemoracoes}
          onMudar={(comemoracoes) => mudarPreferencias({ comemoracoes })}
          rotulo={t("Telas de comemoração")}
          dica={t(
            "Título, acesso, rebaixamento, a entrada dos jogos grandes e a troca entre o clube e a seleção.",
          )}
        />
        <Marcar
          valor={p.especialidadesNaPartida}
          onMudar={(especialidadesNaPartida) => mudarPreferencias({ especialidadesNaPartida })}
          rotulo={t("Destaque das especialidades na partida")}
          dica={t(
            "Quando uma especialidade decide o lance, o jogador ganha um destaque rápido antes de a bola sair.",
          )}
        />
        <Marcar
          valor={p.cenas25d}
          onMudar={(cenas25d) => mudarPreferencias({ cenas25d })}
          rotulo={t("Cenas da partida em 2.5D")}
          dica={t(
            "Na visão 2.5D: a entrada dos times em campo, a saída e a volta do intervalo e o fim de jogo. Cada cena pode ser pulada.",
          )}
        />
      </section>
      <section className="grid gap-6 md:grid-cols-2">
        <ListaDeAtalhos titulo={t("Atalhos na carreira")} atalhos={ATALHOS_DA_CARREIRA} />
        <ListaDeAtalhos titulo={t("Atalhos na partida")} atalhos={ATALHOS_DA_PARTIDA} />
      </section>
    </div>
  );
}

function Marcar({
  valor,
  onMudar,
  rotulo,
  dica,
  desligado,
}: {
  valor: boolean;
  onMudar: (v: boolean) => void;
  rotulo: string;
  dica?: string;
  desligado?: boolean;
}) {
  return (
    <label className={`flex items-start gap-2 text-sm ${desligado ? "opacity-50" : ""}`}>
      <input
        type="checkbox"
        className="mt-1 accent-canarinho"
        checked={valor}
        disabled={desligado}
        onChange={(e) => onMudar(e.target.checked)}
      />
      <span>
        {rotulo}
        {dica && <span className="block text-xs text-suave">{dica}</span>}
      </span>
    </label>
  );
}

export function ListaDeAtalhos({
  titulo,
  atalhos,
}: {
  titulo: string;
  atalhos: readonly Atalho[];
}) {
  return (
    <div>
      <h2 className="mb-2 font-bold">{titulo}</h2>
      <dl className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
        {atalhos.map((a) => (
          <div key={a.tecla} className="contents">
            <dt>
              <kbd className="inline-block whitespace-nowrap rounded border border-placar-borda bg-placar px-1.5 py-0.5 text-xs">
                {a.tecla}
              </kbd>
            </dt>
            <dd className="text-suave">{a.oQue}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
