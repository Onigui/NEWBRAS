/**
 * Página de teste do motor com corpo, já na tela cheia nova: a pessoa escolhe o time que comanda, o
 * estilo de cada um e joga uma partida inteira, antes de o motor entrar no jogo. Não aparece em nenhum
 * menu.
 */
import type { Ambiente } from "../partida3d/materia3d";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ESTILOS_PRONTOS,
  taticaDoEstilo,
  type EstiloPronto,
  type LadoCampo,
  type OpcoesPartida,
} from "@newbras/engine";
import { timeDeExibicao, timePerfeito } from "@newbras/engine/futebol3d";
import { t } from "@newbras/textos";
import { IDEIA_DO_ESTILO, NOME_DO_ESTILO } from "../components/PainelDeTatica";
import { Botao, Campo, estiloCampo } from "../editor/ui";
import { aplicarNoDocumento } from "../opcoes/preferencias";
import { aparenciaDe } from "../partida3d/aparencia3d";
import type { Uniforme } from "../partida3d/jogador3d";
import { entrarEmTelaCheia, TelaCheia, type PropsDaTelaCheia } from "../partida3d/TelaCheia";
import "../styles.css";

const url = new URLSearchParams(location.search);
const NOMES = { casa: "Rubro", fora: "Celeste" } as const;
/** Nomes inventados, na ordem do elenco de exibição (o banco no fim). */
const ELENCOS = {
  casa: `Beto Farias, Tonho, Cássio Lopes, Durval, Índio Paiva, Marcão, Jonas Reis, Pedrinho,
    Vavá Moreira, Lipe, Dudu Prates, Zé Raio, Romildo, Canela, Neném, Gilmar Sá, Rubão, Ditinho,
    Anselmo, Quirino, Tico Sales, Adão`,
  fora: `Osvaldo, Nilo Bastos, Fabinho Luz, Teixeira, Ademar, Bruno Cruz, Salomão, Kiko Neves,
    Wesley Prado, Raí Amaral, Edinho, Toninho Bala, Maicon Leal, Josué, Pipoca, Hélio, Baiano,
    Caio Rocha, Severino, Alemão, Neto Ramos, Gegê`,
} as const;
const nomesDe = (lado: LadoCampo) => ELENCOS[lado].split(",").map((n) => n.trim());
const TIMES: PropsDaTelaCheia["times"] = {
  casa: { sigla: "RUB", cores: ["#c8262d", "#1d1d22"] },
  fora: { sigla: "CEL", cores: ["#f1efe8", "#2359b4"] },
};
const uniforme = (lado: LadoCampo, goleiro: boolean): Uniforme => {
  const fora = lado === "fora";
  if (goleiro) {
    const g = fora ? "#e0a52a" : "#2c9a55";
    const e = fora ? "#8c671a" : "#1b6035";
    return { camisa: g, detalhe: e, calcao: e, meias: g, numero: "#f4f0e8", estilo: "lisa" };
  }
  const [camisa, detalhe] = TIMES[lado].cores;
  return {
    camisa,
    detalhe,
    calcao: detalhe,
    meias: camisa,
    numero: fora ? detalhe : "#f4f0e8",
    estilo: fora ? "listras" : "lisa",
  };
};
const ASPECTO: PropsDaTelaCheia["aspecto"] = {
  uniforme,
  aparencia: (id) => aparenciaDe(undefined, id),
};

interface Escolhas {
  humano: LadoCampo | null;
  casa: EstiloPronto;
  fora: EstiloPronto;
  mataMata: boolean;
  /** Os dois times com tudo no máximo: o que sair ruim é defeito do jogo. */
  perfeitos: boolean;
}
const doEndereco = (chave: string): EstiloPronto =>
  ESTILOS_PRONTOS.find((e) => e === url.get(chave)) ?? "equilibrado";

function montar(e: Escolhas, semente: string): OpcoesPartida {
  const time = (lado: LadoCampo) => ({
    ...(e.perfeitos
      ? timePerfeito(
          NOMES[lado],
          lado === "casa" ? "4-3-3" : "4-4-2",
          taticaDoEstilo(e[lado]),
          nomesDe(lado),
        )
      : timeDeExibicao(
          NOMES[lado],
          78,
          lado === "casa" ? "4-3-3" : "4-4-2",
          taticaDoEstilo(e[lado]),
          lado === "casa" ? 11 : 9,
          nomesDe(lado),
        )),
    cpu: e.humano !== lado,
  });
  return {
    semente,
    casa: time("casa"),
    fora: time("fora"),
    gravarMapas: true,
    ...(e.perfeitos ? { neutro: true, diaNormal: true } : {}),
    ...(e.mataMata ? { desempate: "prorrogacao" as const } : {}),
  };
}

function Preparar({ onComecar }: { onComecar: (e: Escolhas) => void }) {
  const [e, setE] = useState<Escolhas>({
    humano: "casa",
    casa: doEndereco("casa"),
    fora: doEndereco("fora"),
    mataMata: false,
    perfeitos: true,
  });
  const quem = [
    ["casa", NOMES.casa],
    ["fora", NOMES.fora],
    [null, t("Só assistir")],
  ] as const;
  return (
    <main className="mx-auto flex min-h-full max-w-2xl flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="font-placar text-4xl font-black leading-none">{t("Teste da partida")}</h1>
        <p className="mt-2 text-suave">
          {t(
            "Dois times inventados, para jogar a partida nova do começo ao fim. A partida ocupa a tela inteira e dura uns 10 minutos.",
          )}
        </p>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-bold text-suave">{t("Quem você comanda")}</legend>
        <div className="flex flex-wrap gap-1.5" role="radiogroup">
          {quem.map(([lado, nome]) => (
            <button
              key={nome}
              type="button"
              role="radio"
              aria-checked={e.humano === lado}
              onClick={() => setE({ ...e, humano: lado })}
              className={`rounded-sm px-4 py-2 font-bold ${e.humano === lado ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"}`}
            >
              {nome}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-sm font-bold text-suave">{t("Nível dos times")}</legend>
        <div className="flex flex-wrap gap-1.5" role="radiogroup">
          {(
            [
              [true, t("Tudo no máximo")],
              [false, t("Times normais, com um craque")],
            ] as const
          ).map(([perfeitos, nome]) => (
            <button
              key={nome}
              type="button"
              role="radio"
              aria-checked={e.perfeitos === perfeitos}
              onClick={() => setE({ ...e, perfeitos })}
              className={`rounded-sm px-4 py-2 font-bold ${e.perfeitos === perfeitos ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"}`}
            >
              {nome}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-suave">
          {e.perfeitos
            ? t(
                "Todos os atributos em 99, sem sorte do dia: o que sair ruim aqui é defeito do jogo, não do jogador.",
              )
            : t("Força 78, com o humor e o dia de cada um valendo.")}
        </p>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["casa", "fora"] as const).map((lado) => (
          <Campo key={lado} rotulo={NOMES[lado]} dica={IDEIA_DO_ESTILO[e[lado]]}>
            <select
              className={estiloCampo}
              value={e[lado]}
              onChange={(ev) => setE({ ...e, [lado]: ev.target.value as EstiloPronto })}
            >
              {ESTILOS_PRONTOS.map((k) => (
                <option key={k} value={k}>
                  {NOME_DO_ESTILO[k]}
                </option>
              ))}
            </select>
          </Campo>
        ))}
      </div>
      <label className="flex items-center gap-2 font-bold">
        <input
          type="checkbox"
          checked={e.mataMata}
          onChange={(ev) => setE({ ...e, mataMata: ev.target.checked })}
        />
        {t("Mata-mata: empate vai para a prorrogação e os pênaltis")}
      </label>
      <Botao
        variante="primario"
        className="self-start px-6 py-3 text-lg"
        onClick={() => {
          entrarEmTelaCheia();
          onComecar(e);
        }}
      >
        {t("Começar a partida")}
      </Botao>
    </main>
  );
}

/** Em estudo: `?hora=dia|tarde|noite&tempo=limpo|chuva|neve|neblina`. */
function doTempo(): Ambiente | null {
  const hora = url.get("hora") as Ambiente["hora"] | null;
  return hora && { hora, tempo: (url.get("tempo") ?? "limpo") as Ambiente["tempo"] };
}

function Teste() {
  const filme = url.has("filme");
  const [jogo, setJogo] = useState<{ humano: LadoCampo | null; opcoes: OpcoesPartida } | null>(
    () => {
      if (!filme) return null;
      const h = url.get("humano");
      const e: Escolhas = {
        humano: h === "casa" || h === "fora" ? h : null,
        casa: doEndereco("casa"),
        fora: doEndereco("fora"),
        mataMata: url.has("matamata"),
        perfeitos: !url.has("normais"),
      };
      return { humano: e.humano, opcoes: montar(e, url.get("semente") ?? "natal") };
    },
  );
  if (!jogo)
    return (
      <Preparar
        onComecar={(e) =>
          setJogo({
            humano: e.humano,
            opcoes: montar(e, url.get("semente") ?? `teste-${Math.floor(performance.now())}`),
          })
        }
      />
    );
  return (
    <TelaCheia
      key={jogo.opcoes.semente}
      opcoes={jogo.opcoes}
      humano={jogo.humano}
      times={TIMES}
      aspecto={ASPECTO}
      filme={filme}
      ambiente={doTempo()}
      {...(filme && { cenas: url.has("cenas") })}
      rotuloSair={t("Outra partida")}
      onSair={() => {
        if (document.fullscreenElement) void document.exitFullscreen();
        setJogo(null);
      }}
    />
  );
}

aplicarNoDocumento();
createRoot(document.getElementById("root")!).render(<Teste />);
