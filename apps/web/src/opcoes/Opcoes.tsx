/**
 * Opções (F3): velocidades padrão, menos movimento e a lista de atalhos. Abre pelo menu principal
 * e, durante a carreira, numa janela por cima.
 */
import { t } from "@newbras/textos";
import { Campo, estiloCampo } from "../editor/ui";
import { ATALHOS_DA_CARREIRA, ATALHOS_DA_PARTIDA, type Atalho } from "./atalhos";
import {
  mudarPreferencias,
  usePreferencias,
  type VelocidadeDaPartida,
  type VelocidadeDoAvanco,
} from "./preferencias";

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
            dica={t("Lenta: os 90 minutos em uns 5 minutos reais; rápida, em uns 3.")}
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
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1 accent-canarinho"
            checked={p.menosMovimento}
            onChange={(e) => mudarPreferencias({ menosMovimento: e.target.checked })}
          />
          <span>
            {t("Menos movimento")}
            <span className="block text-xs text-suave">
              {t(
                "Corta as animações da interface. O jogo já segue a preferência do sistema por menos movimento.",
              )}
            </span>
          </span>
        </label>
        <p className="text-xs text-suave">
          {t("As opções ficam guardadas neste navegador e valem para todas as carreiras.")}
        </p>
      </section>
      <section className="grid gap-6 md:grid-cols-2">
        <ListaDeAtalhos titulo={t("Atalhos na carreira")} atalhos={ATALHOS_DA_CARREIRA} />
        <ListaDeAtalhos titulo={t("Atalhos na partida")} atalhos={ATALHOS_DA_PARTIDA} />
      </section>
    </div>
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
