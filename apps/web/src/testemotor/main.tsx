/**
 * Página de teste do motor com corpo, já na tela cheia nova: a pessoa escolhe o time que comanda, o
 * estilo de cada um e joga uma partida inteira, antes de o motor entrar no jogo. Não aparece em nenhum
 * menu.
 */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  escalacaoAutomatica,
  ESTILOS_PRONTOS,
  taticaDoEstilo,
  type EstiloPronto,
  type JogadorPartida,
  type LadoCampo,
  type OpcoesPartida,
  type TimePartida,
} from "@newbras/engine";
import { noMaximo } from "@newbras/engine/futebol3d";
import { t } from "@newbras/textos";
import { IDEIA_DO_ESTILO, NOME_DO_ESTILO } from "../components/PainelDeTatica";
import { Botao, Campo, estiloCampo } from "../editor/ui";
import {
  ambienteDaPartida,
  HORAS,
  pisoDoTempo,
  TEMPOS,
  type Hora,
  type Tempo,
} from "../partida3d/tempo3d";
import type { Ambiente } from "../partida3d/materia3d";
import { aplicarNoDocumento } from "../opcoes/preferencias";
import { aparenciaDe } from "../partida3d/aparencia3d";
import type { Uniforme } from "../partida3d/jogador3d";
import { LeitorDoControle } from "../partida3d/controle3d";
import { entrarEmTelaCheia, TelaCheia, type PropsDaTelaCheia } from "../partida3d/TelaCheia";
import times from "./times.json";
import "../styles.css";

const url = new URLSearchParams(location.search);
/** O Madrid Blanco e o Barcelona Azulgrana do nosso banco (`packages/banco/scripts/times-de-teste.ts`). */
const DADOS = times as unknown as Record<
  LadoCampo,
  {
    nome: string;
    sigla: string;
    cores: { primaria: string; secundaria: string };
    jogadores: JogadorPartida[];
  }
>;
const NOMES = { casa: DADOS.casa.nome, fora: DADOS.fora.nome };
const coresDe = (lado: LadoCampo): [string, string] => [
  DADOS[lado].cores.primaria,
  DADOS[lado].cores.secundaria,
];
const TIMES: PropsDaTelaCheia["times"] = {
  casa: { sigla: DADOS.casa.sigla, cores: coresDe("casa") },
  fora: { sigla: DADOS.fora.sigla, cores: coresDe("fora") },
};
const uniforme = (lado: LadoCampo, goleiro: boolean): Uniforme => {
  const fora = lado === "fora";
  if (goleiro) {
    const g = fora ? "#e0a52a" : "#2c9a55";
    const e = fora ? "#8c671a" : "#1b6035";
    return { camisa: g, detalhe: e, calcao: e, meias: g, numero: "#f4f0e8", estilo: "lisa" };
  }
  const [camisa, detalhe] = TIMES[lado].cores;
  return fora
    ? { camisa, detalhe, calcao: detalhe, meias: detalhe, numero: "#f4c430", estilo: "listras" }
    : { camisa, detalhe, calcao: camisa, meias: camisa, numero: "#1d1d22", estilo: "lisa" };
};
const ASPECTO: PropsDaTelaCheia["aspecto"] = {
  uniforme,
  aparencia: (id) => aparenciaDe(undefined, id),
};

interface Escolhas {
  humano: LadoCampo | null;
  /** Os jogadores do time dela na mão da pessoa. */
  controlar: boolean;
  casa: EstiloPronto;
  fora: EstiloPronto;
  mataMata: boolean;
  /** Todos com tudo no máximo (cada um com as especialidades dele): o que sair ruim é defeito do jogo. */
  perfeitos: boolean;
  /** Sem escolha, sai no sorteio. */
  hora: Hora | null;
  tempo: Tempo | null;
}
const horaDoEndereco = () => HORAS.find((h) => h === url.get("hora")) ?? null;
const tempoDoEndereco = () => TEMPOS.find((h) => h === url.get("tempo")) ?? null;
const doEndereco = (chave: string): EstiloPronto =>
  ESTILOS_PRONTOS.find((e) => e === url.get(chave)) ?? "equilibrado";

function montar(e: Escolhas, semente: string): OpcoesPartida {
  const time = (lado: LadoCampo): TimePartida => {
    const { nome } = DADOS[lado];
    const jogadores = e.perfeitos ? noMaximo(DADOS[lado].jogadores) : DADOS[lado].jogadores;
    return {
      id: nome,
      nome,
      jogadores,
      escalacao: escalacaoAutomatica(DADOS[lado].jogadores, "4-3-3"),
      tatica: taticaDoEstilo(e[lado]),
      cpu: e.humano !== lado,
    };
  };
  return {
    semente,
    casa: time("casa"),
    fora: time("fora"),
    gravarMapas: true,
    piso: pisoDoTempo(ambienteDaPartida(semente, e).tempo),
    ...(e.perfeitos ? { neutro: true, diaNormal: true } : {}),
    ...(e.mataMata ? { desempate: "prorrogacao" as const } : {}),
  };
}

const comecar = (e: Escolhas, semente: string) => ({
  humano: e.humano,
  controlar: e.controlar && !!e.humano,
  opcoes: montar(e, semente),
  ambiente: ambienteDaPartida(semente, e),
});

function Preparar({ onComecar }: { onComecar: (e: Escolhas) => void }) {
  const [e, setE] = useState<Escolhas>({
    humano: "casa",
    controlar: true,
    casa: doEndereco("casa"),
    fora: doEndereco("fora"),
    mataMata: false,
    perfeitos: false,
    hora: horaDoEndereco(),
    tempo: tempoDoEndereco(),
  });
  const horas: Record<Hora, string> = {
    dia: t("Dia"),
    tarde: t("Fim de tarde"),
    noite: t("Noite"),
  };
  const tempos: Record<Tempo, string> = {
    limpo: t("Tempo limpo"),
    chuva: t("Chuva"),
    neblina: t("Neblina"),
    neve: t("Neve"),
  };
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
            "Os nossos dois gigantes da Espanha, para jogar a partida nova do começo ao fim. A partida ocupa a tela inteira e dura uns 10 minutos.",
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
      {e.humano && (
        <ComoJoga controlar={e.controlar} onMudar={(controlar) => setE({ ...e, controlar })} />
      )}
      <fieldset>
        <legend className="mb-1.5 text-sm font-bold text-suave">{t("Nível dos times")}</legend>
        <div className="flex flex-wrap gap-1.5" role="radiogroup">
          {(
            [
              [false, t("Como eles são")],
              [true, t("Tudo no máximo")],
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
                "Todos os atributos em 99, sem sorte do dia e cada um com as especialidades dele: o que sair ruim aqui é defeito do jogo, não do jogador.",
              )
            : t("Cada um com os atributos e as especialidades dele, e o dia de cada um valendo.")}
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
        <Campo rotulo={t("Hora do jogo")}>
          <select
            className={estiloCampo}
            value={e.hora ?? ""}
            onChange={(ev) => setE({ ...e, hora: (ev.target.value || null) as Hora | null })}
          >
            <option value="">{t("Sortear")}</option>
            {HORAS.map((h) => (
              <option key={h} value={h}>
                {horas[h]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo
          rotulo={t("Tempo")}
          dica={t(
            "Com chuva, a bola corre um pouco menos; com neve, os jogadores também escorregam.",
          )}
        >
          <select
            className={estiloCampo}
            value={e.tempo ?? ""}
            onChange={(ev) => setE({ ...e, tempo: (ev.target.value || null) as Tempo | null })}
          >
            <option value="">{t("Sortear")}</option>
            {TEMPOS.map((h) => (
              <option key={h} value={h}>
                {tempos[h]}
              </option>
            ))}
          </select>
        </Campo>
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

/** O que cada botão faz: com a bola e sem ela. No controle, pelo nome do DualShock e do Xbox. */
const BOTOES_DO_CONTROLE: readonly [string, string, string, string][] = [
  [t("Alavanca esquerda"), t("Setas"), t("Correr com a bola"), t("Andar com o jogador")],
  [t("Xis (A)"), "S", t("Passe curto"), t("Cercar quem está com a bola")],
  [t("Bola (B)"), "A", t("Passe longo e cruzamento"), t("Carrinho")],
  [t("Quadrado (X)"), "D", t("Chute"), t("Pressão dos colegas")],
  [t("Triângulo (Y)"), "W", t("Passe em profundidade"), t("Sair com o goleiro")],
  ["R1 (RB)", "E", t("Acelerar"), t("Acelerar")],
  [t("R1 duas vezes"), t("E duas vezes"), t("Jogar a bola na frente e arrancar"), ""],
  [
    t("Alavanca direita"),
    "I J K L",
    t("Jogar a bola na frente, para aquele lado"),
    t("Trocar para o jogador daquele lado"),
  ],
  [
    "L1 (LB)",
    "Q",
    t("Na bola parada: escolher outro jogador"),
    t("Trocar para o mais perto da bola (de novo: o segundo)"),
  ],
  ["R2 (RT)", "C", t("Bola colada no pé"), ""],
  [t("L1 + R1 + chute"), "Q + E + D", t("Superchute: demora mais e sai muito mais forte"), ""],
  [t("L1 + chute"), "Q + D", t("Cavadinha, por cima do goleiro"), ""],
  [t("R2 + chute"), "C + D", t("Chute colocado, com curva"), ""],
  ["L2 (LT)", "Z", t("Junto com o passe: passe manual"), ""],
  [t("Share ou o touchpad"), "Enter", t("Marcar um lance errado"), t("Marcar um lance errado")],
  ["Options", t("Espaço"), t("Pausar"), t("Pausar")],
];

function ComoJoga({ controlar, onMudar }: { controlar: boolean; onMudar: (sim: boolean) => void }) {
  const [nome, setNome] = useState<string | null>(null);
  useEffect(() => {
    const ver = () => setNome(LeitorDoControle.aparelho()?.id ?? null);
    const de = setInterval(ver, 500);
    return () => clearInterval(de);
  }, []);
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-suave">{t("Como você joga")}</legend>
      <div className="flex flex-wrap gap-1.5" role="radiogroup">
        {(
          [
            [true, t("Controlando os jogadores")],
            [false, t("Só como técnico")],
          ] as const
        ).map(([sim, rotulo]) => (
          <button
            key={rotulo}
            type="button"
            role="radio"
            aria-checked={controlar === sim}
            onClick={() => onMudar(sim)}
            className={`rounded-sm px-4 py-2 font-bold ${controlar === sim ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"}`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {controlar && (
        <div className="mt-3">
          <p className={`font-bold ${nome ? "text-canarinho" : "text-suave"}`} role="status">
            {nome
              ? t("Controle ligado: {nome}", { nome })
              : t("Conecte o controle e aperte qualquer botão. Dá para jogar no teclado também.")}
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-suave">
                <tr>
                  {[t("Controle"), t("Teclado"), t("Com a bola"), t("Sem a bola")].map((c) => (
                    <th key={c} className="py-1 pr-3 font-bold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {BOTOES_DO_CONTROLE.map(([botao, tecla, com, sem]) => (
                  <tr key={botao} className="border-t border-white/10">
                    <td className="py-1 pr-3 font-bold">{botao}</td>
                    <td className="py-1 pr-3">{tecla}</td>
                    <td className="py-1 pr-3">{com}</td>
                    <td className="py-1 pr-3">{sem}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-suave">
            {t(
              "Nas bolas paradas, mire com a alavanca e aperte o botão. No pênalti, a alavanca escolhe o canto, batendo e defendendo. Com a bola nas mãos do goleiro: xis lança, bola e quadrado chutam longe, triângulo põe no chão.",
            )}
          </p>
        </div>
      )}
    </fieldset>
  );
}

function Teste() {
  const filme = url.has("filme");
  const [jogo, setJogo] = useState<{
    humano: LadoCampo | null;
    controlar: boolean;
    opcoes: OpcoesPartida;
    ambiente: Ambiente;
  } | null>(() => {
    if (!filme) return null;
    const h = url.get("humano");
    const e: Escolhas = {
      humano: h === "casa" || h === "fora" ? h : null,
      controlar: url.has("controlar"),
      casa: doEndereco("casa"),
      fora: doEndereco("fora"),
      mataMata: url.has("matamata"),
      perfeitos: !url.has("normais"),
      hora: horaDoEndereco() ?? "dia",
      tempo: tempoDoEndereco() ?? "limpo",
    };
    return comecar(e, url.get("semente") ?? "natal");
  });
  if (!jogo)
    return (
      <Preparar
        onComecar={(e) =>
          setJogo(comecar(e, url.get("semente") ?? `teste-${Math.floor(performance.now())}`))
        }
      />
    );
  return (
    <TelaCheia
      key={jogo.opcoes.semente}
      opcoes={jogo.opcoes}
      humano={jogo.humano}
      extras={{ controlar: jogo.controlar, gravar: true }}
      times={TIMES}
      aspecto={ASPECTO}
      filme={filme}
      ambiente={jogo.ambiente}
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
