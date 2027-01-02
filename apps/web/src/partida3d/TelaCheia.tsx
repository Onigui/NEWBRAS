/**
 * A partida em tela cheia (etapa 4 do motor com corpo): o jogo ocupa tudo, do apito inicial ao final.
 * Ficam sempre na tela o placar, o minuto e quem está com a bola. Câmera, pausa e saída aparecem ao
 * mexer o mouse (ou tocar no campo) e somem sozinhas. Time, instruções e números abrem por cima do
 * campo, com o jogo parado.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { LadoCampo, OpcoesPartida, ResultadoPartida } from "@newbras/engine";
import type { Ambiente } from "./materia3d";
import { Compasso } from "./video3d";
import { OpcoesDeVideo } from "../opcoes/OpcoesDeVideo";
import { locale, t } from "@newbras/textos";
import { IconeDaEspecialidade } from "../components/IconeDaEspecialidade";
import { especialidadesEmOrdem } from "../components/SeloDeEspecialidades";
import { Botao } from "../editor/ui";
import { Comando } from "../partida/Comando";
import { Mapas } from "../partida/Mapas";
import { NotasAoVivo } from "../partida/NotasAoVivo";
import { Estatisticas, LanceALance } from "../partida/Resumo";
import { mudarPreferencias, preferencias, usePreferencias } from "../opcoes/preferencias";
import { sons } from "../sons/sons";
import { useSonsDaPartida } from "../sons/useSonsDaPartida";
import { aquecer3D, Cena3D } from "./cena3d";
import type { Apito } from "./apito3d";
import type { Placa } from "./placas3d";
import { Trocas } from "./Trocas";
import {
  Regente,
  type Aspecto,
  type Camera,
  type Extras,
  type HabilidadeNaTela,
  type Momento,
} from "./regente";
import { LeitorDoControle } from "./controle3d";

const APITO: Record<Apito, () => void> = {
  saiu: () => sons.apitoSaiu(),
  marcou: () => sons.apitoMarcou(),
  penalti: () => sons.apitoPenalti(),
  autoriza: () => sons.apitoAutoriza(),
  saida: () => sons.apito(),
  gol: () => sons.apitoGol(),
};

/** Quanto os botões ficam na tela depois do último movimento do mouse (ms). */
const SOME = 2600;

const NOME_DA_CAMERA: Record<Camera, string> = {
  tv: t("TV"),
  alto: t("Do alto"),
  campo: t("Campo inteiro"),
};
const NOME_DO_MOMENTO: Record<Momento, string> = {
  intervalo: t("Intervalo"),
  prorrogacao: t("Fim do tempo normal"),
  penaltis: t("Empate: vai para os pênaltis"),
  fim: t("Fim de jogo"),
};
const SEGUIR: Record<Exclude<Momento, "fim">, string> = {
  intervalo: t("Começar o próximo tempo"),
  prorrogacao: t("Começar a prorrogação"),
  penaltis: t("Começar os pênaltis"),
};

type Aba = "trocas" | "time" | "instrucoes" | "numeros" | "notas" | "lances" | "mapas";
const NOME_DA_ABA: Record<Aba, string> = {
  trocas: t("Trocas"),
  time: t("Formação"),
  instrucoes: t("Instruções"),
  numeros: t("Números"),
  notas: t("Notas"),
  lances: t("Lances"),
  mapas: t("Mapas"),
};

export interface PropsDaTelaCheia {
  opcoes: OpcoesPartida;
  /** Quem a pessoa comanda (null: só assiste). */
  humano: LadoCampo | null;
  /** As três letras e as cores de cada time (a camisa e o detalhe). */
  times: Record<LadoCampo, { sigla: string; cores: [string, string] }>;
  aspecto: Aspecto;
  onSair: () => void;
  onTerminou?: (r: ResultadoPartida) => void;
  rotuloSair?: string;
  /** Para filmar: o jogo só anda quando mandam. */
  filme?: boolean;
  /** A hora e o tempo da partida; sem ele, a luz simples. */
  ambiente?: Ambiente | null;
  /** A entrada em campo, o intervalo e o fim de jogo (sem isto, vale a opção da pessoa). */
  cenas?: boolean;
  /** A página de teste: controlar os jogadores e gravar a partida. */
  extras?: Extras;
}

export function TelaCheia({
  opcoes,
  humano,
  times,
  aspecto,
  onSair,
  onTerminou,
  rotuloSair = t("Sair da partida"),
  filme = false,
  ambiente = null,
  cenas,
  extras,
}: PropsDaTelaCheia) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const escuro = useRef<HTMLDivElement>(null);
  const etiqueta = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const prefs = usePreferencias();
  const comCenas = cenas ?? (!filme && prefs.cenas25d && !prefs.menosMovimento);
  const [regente] = useState(() => new Regente(opcoes, aspecto, humano, comCenas, extras));
  const forca = useRef<HTMLDivElement>(null);
  const [habilidades, setHabilidades] = useState<HabilidadeNaTela[]>([]);
  const lugares = useRef(new Map<string, HTMLDivElement>());
  useSyncExternalStore(regente.ouvir, regente.lerVersao);
  const { partida } = regente;
  const [pronta, setPronta] = useState(false);
  const [aba, setAba] = useState<Aba | null>(null);
  const [confirma, setConfirma] = useState<"pular" | "sair" | null>(null);
  const [opcoesAbertas, setOpcoesAbertas] = useState(false);
  const terminada = partida.terminada && regente.momento === "fim";
  const { impedimento } = regente;

  // ---------- o jogo andando

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const leve = matchMedia("(pointer: coarse)").matches;
    const cena = new Cena3D(
      el,
      { casa: times.casa.cores, fora: times.fora.cores },
      { leve, filme, semInterprete: true, ambiente },
    );
    let { video } = preferencias();
    cena.porVideo(video);
    const caber = () => {
      cena.tamanho(innerWidth, innerHeight);
      regente.mudou();
    };
    caber();
    addEventListener("resize", caber);
    let vivo = true;
    let pedido = 0;
    let mostrando = "";
    const quadro = (dt: number) => {
      const preto = regente.quadro(dt, cena);
      if (escuro.current) escuro.current.style.opacity = preto.toFixed(2);
      if (etiqueta.current)
        porNome(
          etiqueta.current,
          preferencias().nomeNaBola ? regente.nomeNaTela(cena) : null,
          times,
        );
      const usadas = preferencias().especialidadesNaPartida ? regente.habilidadesNaTela(cena) : [];
      for (const h of usadas) {
        const el = lugares.current.get(h.chave);
        if (el) el.style.transform = lugarDaHabilidade(h);
      }
      const quais = usadas.map((h) => h.chave).join();
      if (quais !== mostrando) {
        mostrando = quais;
        setHabilidades(usadas);
      }
      const f = regente.forca;
      if (forca.current) {
        forca.current.style.opacity = f === null ? "0" : "1";
        (forca.current.firstElementChild as HTMLElement).style.width = `${(f ?? 0) * 100}%`;
      }
    };
    void aquecer3D().then(() => {
      if (!vivo) return;
      quadro(0);
      setPronta(true);
      Object.assign(window, {
        __jogo: partida.jogo,
        __regente: regente,
        __quadro: quadro,
        __cena: cena,
      });
      if (filme) {
        document.title = "pronto";
        return;
      }
      let antes = performance.now();
      const compasso = new Compasso();
      let [contados, desde] = [0, antes];
      const volta = (agora: number) => {
        pedido = requestAnimationFrame(volta);
        const v = preferencias().video;
        if (v !== video) {
          video = v;
          cena.porVideo(v);
        }
        if (!compasso.bate(agora, v.limite)) return;
        quadro(Math.min(0.05, (agora - antes) / 1000));
        antes = agora;
        contados++;
        if (agora - desde < 500) return;
        if (contador.current)
          contador.current.textContent = `${Math.round((contados * 1000) / (agora - desde))} fps`;
        [contados, desde] = [0, agora];
      };
      pedido = requestAnimationFrame(volta);
    });
    return () => {
      vivo = false;
      cancelAnimationFrame(pedido);
      removeEventListener("resize", caber);
      regente.descartar();
      cena.descartar();
    };
    // A cena nasce uma vez por partida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regente]);

  // A tela do celular não apaga no meio do jogo.
  useEffect(() => {
    let trava: { release: () => Promise<void> } | null = null;
    void navigator.wakeLock
      ?.request("screen")
      .then((w) => (trava = w))
      .catch(() => null);
    return () => void trava?.release().catch(() => null);
  }, []);

  const contador = useRef<HTMLParagraphElement>(null);
  const avisou = useRef(false);
  useEffect(() => {
    if (!terminada || avisou.current) return;
    avisou.current = true;
    onTerminou?.(partida.resultado());
  }, [terminada, onTerminou, partida]);

  const eventos = partida.eventos;
  const eventosDoSom = useMemo(
    () => [...eventos],
    // A lista cresce no lugar: a cópia só muda quando chega lance novo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventos.length],
  );
  useSonsDaPartida(
    eventosDoSom,
    partida.placar,
    pronta && !regente.pausado && !regente.pulando,
    partida.terminada,
    humano,
    0,
    true,
  );
  useEffect(() => regente.ouvirJuiz((a) => APITO[a]()), [regente]);

  // ---------- os botões que somem

  const [mexeu, setMexeu] = useState(false);
  const some = useRef(0);
  const mostrar = useCallback(() => {
    setMexeu(true);
    clearTimeout(some.current);
    some.current = window.setTimeout(() => {
      // Com o teclado num botão, eles ficam.
      if (caixa.current?.querySelector("[data-botoes] :focus-visible")) return;
      setMexeu(false);
    }, SOME);
  }, []);
  useEffect(() => () => clearTimeout(some.current), []);

  const painel: Aba | null =
    regente.momento !== null ? (aba ?? "numeros") : aba && !regente.pulando ? aba : null;
  const naCena = regente.cena !== null && !regente.cena.acabou;
  const botoes =
    pronta &&
    !painel &&
    !naCena &&
    !regente.pulando &&
    !opcoesAbertas &&
    (mexeu || regente.pausado);

  const abrir = useCallback(
    (qual: Aba) => {
      regente.pausar(true);
      setAba(qual);
    },
    [regente],
  );
  const fechar = useCallback(() => {
    setAba(null);
    if (!regente.momento) regente.seguir();
  }, [regente]);
  const seguir = () => {
    setAba(null);
    regente.seguir();
  };
  const cheia = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else entrarEmTelaCheia();
  };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (/INPUT|SELECT|TEXTAREA/.test(alvo.tagName) || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Escape") {
        if (opcoesAbertas) setOpcoesAbertas(false);
        else if (confirma) setConfirma(null);
        else if (aba && !regente.momento) fechar();
        return;
      }
      if (regente.pulando || confirma || opcoesAbertas) return;
      if (e.key === " " && alvo.tagName !== "BUTTON") {
        e.preventDefault();
        if (naCena) regente.pularCena();
        else if (regente.noReplay) regente.pularReplay();
        else if (regente.comemorando) regente.pularComemoracao();
        else if (!painel) regente.pausar();
        mostrar();
        return;
      }
      if (regente.momento || regente.decisao) return;
      const k = e.key.toLowerCase();
      // Com um time na mão, as letras do controle são do controle.
      if (partida.jogo.controle && LeitorDoControle.usa(k)) return;
      if (k === "m") mudarPreferencias({ sons: !prefs.sons });
      else if (k === "o") setOpcoesAbertas(true);
      else if (k === "c") regente.trocarCamera();
      else if (k === "f") cheia();
      else if (k === "t" && humano) abrir("trocas");
      else if (k === "i" && humano) abrir("instrucoes");
      else if (k === "n") abrir("numeros");
      else return;
      mostrar();
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  });

  // Os botões do controle que são da tela: pausar, pular o que está passando e seguir adiante.
  useEffect(() => {
    return regente.ouvirBotoes((a) => {
      if (regente.pulando || confirma || opcoesAbertas || regente.decisao) return;
      if (naCena) return regente.pularCena();
      if (regente.noReplay) return regente.pularReplay();
      if (regente.comemorando) return regente.pularComemoracao();
      if (a !== "pausar") return;
      if (regente.momento === "fim") return;
      if (regente.momento) seguir();
      else if (painel) fechar();
      else regente.pausar();
      mostrar();
    });
  });

  return (
    <div
      ref={caixa}
      className={`fixed inset-0 z-40 overflow-hidden bg-fundo select-none ${botoes || painel || confirma || opcoesAbertas || regente.decisao ? "" : "cursor-none"}`}
      onPointerMove={(e) => e.pointerType === "mouse" && mostrar()}
    >
      <canvas
        ref={canvas}
        className="block h-full w-full"
        onClick={() => {
          if (naCena) regente.pularCena();
          else if (regente.noReplay) regente.pularReplay();
          else if (regente.comemorando) regente.pularComemoracao();
          else if (mexeu && matchMedia("(pointer: coarse)").matches) setMexeu(false);
          else mostrar();
        }}
      />
      <div ref={escuro} className="pointer-events-none absolute inset-0 bg-fundo opacity-0" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div
          ref={etiqueta}
          className="absolute left-0 top-0 flex flex-col items-center opacity-0 transition-opacity duration-150"
        >
          <span className="rounded-[3px] bg-placar/85 px-1.5 py-0.5 font-placar text-sm font-bold leading-none whitespace-nowrap [@media(max-height:480px)]:text-xs" />
          <span className="mt-0.5 h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent" />
        </div>
        {habilidades.map((h) => (
          <div
            key={h.chave}
            ref={(el) => {
              if (el) lugares.current.set(h.chave, el);
              else lugares.current.delete(h.chave);
            }}
            className="absolute left-0 top-0"
            style={{ transform: lugarDaHabilidade(h) }}
          >
            <IconeDaEspecialidade
              qual={h.qual}
              nivel={h.nivel}
              className="habilidade-surge h-9 w-9 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] [@media(max-height:480px)]:h-7 [@media(max-height:480px)]:w-7"
            />
          </div>
        ))}
      </div>
      {partida.jogo.controle && (
        <div
          ref={forca}
          className="pointer-events-none absolute bottom-16 left-1/2 h-2.5 w-52 -translate-x-1/2 overflow-hidden rounded-sm bg-placar/85 opacity-0"
          aria-hidden
        >
          <div className="h-full bg-canarinho" />
        </div>
      )}
      {prefs.video.mostrarFps && (
        <p
          ref={contador}
          className="pointer-events-none absolute bottom-1 left-1 z-10 rounded-sm bg-placar/70 px-1.5 text-xs font-bold tabular-nums"
        />
      )}
      {!pronta && (
        <p className="absolute inset-0 flex items-center justify-center font-placar text-2xl font-bold">
          {t("Preparando os jogadores...")}
        </p>
      )}

      {!regente.pulando && (
        <div className="pointer-events-none absolute left-[max(0.75rem,env(safe-area-inset-left))] top-3 flex flex-col items-start gap-2">
          {!painel && <Placar regente={regente} times={times} />}
          {!painel &&
            regente.placas.map((p) => (
              <PlacaNaTela key={p.n} placa={p} cor={p.lado ? times[p.lado].cores[0] : null} />
            ))}
        </div>
      )}
      {!painel && !regente.pulando && pronta && !naCena && !regente.noReplay && (
        <ComABola regente={regente} times={times} />
      )}
      {naCena && pronta && !painel && (
        <button
          type="button"
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded bg-canarinho px-4 py-1.5 text-sm font-bold text-placar"
          onClick={() => regente.pularCena()}
        >
          {t("Pular a cena")}
        </button>
      )}
      {regente.noReplay && !painel && (
        <button
          type="button"
          className="absolute left-1/2 top-3 -translate-x-1/2 rounded bg-canarinho px-4 py-1.5 text-sm font-bold text-placar"
          onClick={() => regente.pularReplay()}
        >
          {t("Replay: toque para pular")}
        </button>
      )}
      {regente.comemorando && !painel && (
        <button
          type="button"
          className="absolute left-1/2 top-3 -translate-x-1/2 rounded bg-canarinho px-4 py-1.5 text-sm font-bold text-placar"
          onClick={() => regente.pularComemoracao()}
        >
          {t("Comemoração: toque para pular")}
        </button>
      )}

      {impedimento && !painel && (
        <p
          role="status"
          className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 items-stretch overflow-hidden rounded bg-placar/90 font-placar text-2xl font-bold leading-none [@media(max-height:480px)]:text-lg"
        >
          <span className="w-1.5 bg-[#ff4238]" />
          <span className="px-3 py-2">
            {t("{nome}, impedido por {distancia}", {
              nome: impedimento.nome,
              distancia: distanciaDoImpedimento(impedimento.metros),
            })}
          </span>
        </p>
      )}

      {/* Câmera, pausa e saída; embaixo, o que abre por cima do campo. */}
      <div
        data-botoes
        className={`transition-opacity duration-200 ${botoes ? "opacity-100" : "pointer-events-none opacity-0 focus-within:pointer-events-auto focus-within:opacity-100"}`}
      >
        <div className="absolute right-[max(0.75rem,env(safe-area-inset-right))] top-3 flex flex-wrap justify-end gap-1.5">
          <BotaoDoCampo
            onClick={() => mudarPreferencias({ sons: !prefs.sons })}
            dica={t("Tecla M")}
          >
            {prefs.sons ? t("Tirar o som") : t("Ligar o som")}
          </BotaoDoCampo>
          <BotaoDoCampo onClick={() => regente.trocarCamera()} dica={t("Tecla C")}>
            {t("Câmera: {nome}", { nome: NOME_DA_CAMERA[regente.camera] })}
          </BotaoDoCampo>
          <BotaoDoCampo onClick={() => setOpcoesAbertas(true)} dica={t("Tecla O")}>
            {t("Opções")}
          </BotaoDoCampo>
          <BotaoDoCampo onClick={() => regente.pausar()} dica={t("Barra de espaço")}>
            {regente.pausado ? t("Continuar") : t("Pausar")}
          </BotaoDoCampo>
          {!!document.documentElement.requestFullscreen && (
            <BotaoDoCampo onClick={cheia} dica={t("Tecla F")}>
              {t("Tela cheia")}
            </BotaoDoCampo>
          )}
          <BotaoDoCampo onClick={() => setConfirma("sair")}>{t("Sair")}</BotaoDoCampo>
        </div>
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          {humano && (
            <>
              <BotaoDoCampo onClick={() => abrir("trocas")} dica={t("Tecla T")}>
                {t("Trocas")}
              </BotaoDoCampo>
              <BotaoDoCampo onClick={() => abrir("instrucoes")} dica={t("Tecla I")}>
                {t("Tática")}
              </BotaoDoCampo>
            </>
          )}
          <BotaoDoCampo onClick={() => abrir("numeros")} dica={t("Tecla N")}>
            {t("Números")}
          </BotaoDoCampo>
          <BotaoDoCampo onClick={() => setConfirma("pular")}>{t("Pular partida")}</BotaoDoCampo>
          {regente.gravador && <SalvarGravacao regente={regente} noCampo />}
        </div>
      </div>

      {painel && !regente.decisao && (
        <Painel
          regente={regente}
          opcoes={opcoes}
          humano={humano}
          aba={painel}
          onAba={setAba}
          rodape={
            regente.momento === "fim" ? (
              <>
                {regente.gravador && <SalvarGravacao regente={regente} />}
                <Botao variante="primario" onClick={onSair}>
                  {rotuloSair}
                </Botao>
              </>
            ) : regente.momento ? (
              <>
                <Botao onClick={() => setConfirma("pular")}>{t("Pular partida")}</Botao>
                <Botao variante="primario" onClick={seguir}>
                  {SEGUIR[regente.momento]}
                </Botao>
              </>
            ) : (
              <Botao variante="primario" onClick={fechar}>
                {t("Voltar ao jogo")}
              </Botao>
            )
          }
        />
      )}

      {regente.decisao && !painel && (
        <Pergunta
          titulo={
            regente.decisao.tipo === "lesao"
              ? t("{nome} se machucou", { nome: regente.nomes.get(regente.decisao.id) ?? "" })
              : t("Hora do plano {plano}?", { plano: regente.decisao.plano })
          }
          texto={
            regente.decisao.tipo === "lesao"
              ? t("Se ficar, joga no sacrifício e rende bem menos.")
              : t("O jogo chegou no ponto que você combinou com o time.")
          }
        >
          {regente.decisao.tipo === "lesao" ? (
            <>
              <Botao
                variante="primario"
                onClick={() => {
                  regente.seguir();
                  abrir("trocas");
                }}
              >
                {t("Escolher quem entra")}
              </Botao>
              <Botao onClick={() => regente.seguir()}>{t("Deixar em campo")}</Botao>
            </>
          ) : (
            <>
              <Botao
                variante="primario"
                onClick={() => {
                  const d = regente.decisao;
                  if (humano && d?.tipo === "plano") partida.usarPlano(humano, d.plano);
                  regente.seguir();
                }}
              >
                {t("Usar o plano {plano}", { plano: regente.decisao.plano })}
              </Botao>
              <Botao
                onClick={() => {
                  if (humano) partida.recusarPlano(humano);
                  regente.seguir();
                }}
              >
                {t("Seguir no plano {plano}", {
                  plano: humano ? partida.planoAtivo(humano) : "A",
                })}
              </Botao>
            </>
          )}
        </Pergunta>
      )}

      {opcoesAbertas && (
        <OpcoesDaPartida regente={regente} onFechar={() => setOpcoesAbertas(false)} />
      )}

      {confirma && (
        <Pergunta
          titulo={confirma === "pular" ? t("Pular a partida?") : t("Sair da partida?")}
          texto={
            confirma === "pular"
              ? t("O resto é jogado sem mostrar, a partir de {placar}. Não dá para voltar.", {
                  placar: partida.placar.join(" x "),
                })
              : t("O jogo para aqui e o resultado se perde.")
          }
        >
          <Botao
            variante="primario"
            onClick={() => {
              setConfirma(null);
              setAba(null);
              if (confirma === "sair") onSair();
              else regente.pular();
            }}
          >
            {confirma === "pular" ? t("Pular até o fim") : t("Sair")}
          </Botao>
          <Botao onClick={() => setConfirma(null)}>{t("Voltar ao jogo")}</Botao>
        </Pergunta>
      )}

      {regente.pulando && <Pulando regente={regente} times={times} />}

      <div className="absolute inset-0 z-50 hidden flex-col items-center justify-center gap-2 bg-fundo p-6 text-center [@media(orientation:portrait)_and_(max-width:640px)]:flex">
        <p className="font-placar text-3xl font-bold">{t("Vire o celular de lado")}</p>
        <p className="text-suave">{t("A partida usa a tela deitada.")}</p>
      </div>
    </div>
  );
}

/** Baixa a partida gravada, com os lances que a pessoa marcou. */
function SalvarGravacao({ regente, noCampo }: { regente: Regente; noCampo?: boolean }) {
  const [salvou, setSalvou] = useState(false);
  const salvar = () => {
    const texto = regente.gravacao();
    if (!texto) return;
    const url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `craque-gravacao-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setSalvou(true);
  };
  const n = regente.gravador?.marcas.length ?? 0;
  const nome = salvou
    ? t("Gravação salva em Downloads")
    : t("Salvar gravação ({n} marcados)", { n });
  return noCampo ? (
    <BotaoDoCampo onClick={salvar}>{nome}</BotaoDoCampo>
  ) : (
    <Botao onClick={salvar}>{nome}</Botao>
  );
}

/** Entra em tela cheia e deita a tela do celular, onde o navegador deixa. */
export function entrarEmTelaCheia() {
  const d = document.documentElement;
  if (!d.requestFullscreen) return;
  void d
    .requestFullscreen()
    .then(() => {
      const o = screen.orientation as ScreenOrientation & {
        lock?: (como: string) => Promise<void>;
      };
      return o.lock?.("landscape");
    })
    .catch(() => null);
}

// ---------- o que fica sempre na tela

type Times = PropsDaTelaCheia["times"];

function rotuloDoRelogio(regente: Regente): string {
  const { partida } = regente;
  const r = partida.relogio;
  if (regente.momento === "fim") return t("Fim");
  if (r.periodo === 5) return t("Pênaltis");
  // O placar conta minutos completos: começa em 0. (O gol aos 30 segundos continua sendo "no 1º minuto".)
  if (!r.acrescimo) return `${r.minuto - 1}'`;
  return r.acrescimo > 1 ? `${r.minuto}+${r.acrescimo - 1}'` : `${r.minuto}'`;
}

function Placar({ regente, times }: { regente: Regente; times: Times }) {
  const { partida } = regente;
  const d = partida.jogo.arbitro.disputa;
  const time = (lado: LadoCampo) => (
    <span className={`flex items-stretch gap-2 ${lado === "fora" ? "flex-row-reverse" : ""}`}>
      <span className="w-1.5" style={{ background: times[lado].cores[0] }} />
      <span className="py-1.5 font-bold">{times[lado].sigla}</span>
    </span>
  );
  return (
    <div className="flex flex-col gap-1">
      <div
        className="flex items-stretch overflow-hidden rounded bg-placar/90 font-placar text-2xl leading-none tabular-nums [@media(max-height:480px)]:text-lg"
        aria-label={t("Placar")}
      >
        {time("casa")}
        <span className="mx-3 flex items-center font-black text-canarinho">
          {partida.placar[0]} x {partida.placar[1]}
        </span>
        {time("fora")}
        <span className="flex min-w-14 items-center justify-center bg-aba px-2 font-bold">
          {rotuloDoRelogio(regente)}
        </span>
      </div>
      {d && (
        <div className="flex flex-col gap-1 rounded bg-placar/90 px-2 py-1.5">
          {(["casa", "fora"] as const).map((lado, i) => (
            <div key={lado} className="flex items-center gap-1.5 text-sm font-bold">
              <span className="w-10 font-placar">{times[lado].sigla}</span>
              {Array.from({ length: Math.max(5, d.cobrancas[i]!.length) }, (_, k) => {
                const c = d.cobrancas[i]![k];
                return (
                  <span
                    key={k}
                    className={`h-3 w-3 rounded-full ${c === undefined ? "border border-suave/60" : c ? "bg-[#4fc36a]" : "bg-[#e0564a]"}`}
                    title={c === undefined ? "" : c ? t("Converteu") : t("Perdeu o pênalti")}
                  />
                );
              })}
              <span className="ml-auto pl-1 tabular-nums">{partida.penaltis?.[i]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const MARCA: Partial<Record<Placa["tipo"], string>> = {
  amarelo: "bg-[#f5d020]",
  vermelho: "bg-[#e23b2e]",
};

function PlacaNaTela({ placa, cor }: { placa: Placa; cor: string | null }) {
  const gol = placa.tipo === "gol";
  const marca = MARCA[placa.tipo];
  return (
    <div
      role="status"
      className={`noticia-chegando flex max-w-[min(26rem,60vw)] items-stretch overflow-hidden rounded ${gol ? "bg-canarinho text-placar" : "bg-placar/90"}`}
    >
      <span className="w-1.5 shrink-0" style={{ background: cor ?? "transparent" }} />
      <div className="flex items-center gap-2.5 px-3 py-1.5">
        {marca && <span className={`h-5 w-3.5 shrink-0 rounded-[2px] ${marca}`} />}
        <div className="min-w-0">
          <p
            className={`font-placar font-bold leading-tight ${gol ? "text-3xl font-black" : "text-lg"} [@media(max-height:480px)]:text-base`}
          >
            {placa.titulo}
          </p>
          {placa.texto && (
            <p className={`text-sm leading-snug ${gol ? "font-bold" : "text-suave"}`}>
              {placa.texto}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** Quem está com a bola, do lado do time dele, com o fôlego que ainda tem. */
/** Em centímetros até um metro; daí para cima, em metros com uma casa. */
function distanciaDoImpedimento(m: number): string {
  if (m < 1) return t("{n} cm", { n: Math.max(1, Math.round(m * 100)) });
  return t("{n} m", { n: m.toLocaleString(locale(), { maximumFractionDigits: 1 }) });
}

/** Põe a etiqueta em cima do jogador (ou some com ela). Direto no elemento: muda a cada quadro. */
function porNome(el: HTMLElement, em: ReturnType<Regente["nomeNaTela"]>, times: Times) {
  el.style.opacity = em ? "1" : "0";
  if (!em) return;
  const { j, x, y } = em;
  el.style.transform = `translate(${(x * innerWidth).toFixed(1)}px, ${(y * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
  if (el.dataset["quem"] === j.id) return;
  el.dataset["quem"] = j.id;
  const [nome, seta] = el.children as unknown as [HTMLElement, HTMLElement];
  nome.textContent = j.nome;
  seta.style.borderTopColor = times[j.time ? "fora" : "casa"].cores[0];
}

/** Em cima da cabeça, e acima do nome de quem o tem na tela. */
const lugarDaHabilidade = (h: HabilidadeNaTela) =>
  `translate(${(h.x * innerWidth).toFixed(1)}px, ${(h.y * innerHeight).toFixed(1)}px) translate(-50%, -100%) translateY(${h.comNome ? -28 : 0}px)`;

function ComABola({ regente, times }: { regente: Regente; times: Times }) {
  const j = regente.comABola;
  if (!j) return null;
  const casa = j.time === 0;
  const lado = casa ? "casa" : "fora";
  return (
    <div
      className={`pointer-events-none absolute bottom-3 flex items-stretch overflow-hidden rounded bg-placar/90 ${casa ? "left-[max(0.75rem,env(safe-area-inset-left))]" : "right-[max(0.75rem,env(safe-area-inset-right))] flex-row-reverse"}`}
    >
      <span className="w-1.5" style={{ background: times[lado].cores[0] }} />
      <div className="px-3 py-1.5">
        <p className="flex items-baseline gap-2 font-placar text-xl leading-none [@media(max-height:480px)]:text-base">
          <span className="font-black text-canarinho tabular-nums">
            {regente.numeros.get(j.id)}
          </span>
          <span className="font-bold">{j.nome}</span>
          {j.amarelos > 0 && <span className="h-3 w-2 rounded-[1px] bg-[#f5d020]" />}
          <span className="flex self-center">
            {especialidadesEmOrdem(j.esp).map(([e, n]) => (
              <IconeDaEspecialidade key={e} qual={e} nivel={n} className="h-6 w-6" />
            ))}
          </span>
        </p>
        <span className="mt-1.5 block h-1 w-28 overflow-hidden rounded bg-white/15">
          <span
            className={`block h-full ${j.gas < 0.6 ? "bg-[#e0564a]" : "bg-[#4fc36a]"}`}
            style={{ width: `${Math.round(j.gas * 100)}%` }}
            title={t("Fôlego")}
          />
        </span>
      </div>
    </div>
  );
}

function BotaoDoCampo({
  children,
  onClick,
  dica,
  ligado,
}: {
  children: ReactNode;
  onClick: () => void;
  dica?: string;
  ligado?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={dica}
      {...(ligado === undefined ? {} : { "aria-pressed": ligado })}
      className="whitespace-nowrap rounded bg-placar/90 px-3.5 py-2 text-sm font-bold hover:bg-aba hover:text-canarinho [@media(max-height:480px)]:px-2.5 [@media(max-height:480px)]:py-2 [@media(max-height:480px)]:text-xs"
    >
      {children}
    </button>
  );
}

// ---------- o que abre por cima do campo

function Pergunta({
  titulo,
  texto,
  children,
}: {
  titulo: string;
  texto: string;
  children: ReactNode;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => caixa.current?.querySelector("button")?.focus(), []);
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-fundo/60 p-4">
      <div
        ref={caixa}
        role="alertdialog"
        aria-label={titulo}
        className="max-w-md rounded-md bg-placar p-5"
      >
        <h2 className="font-placar text-2xl font-bold leading-tight">{titulo}</h2>
        <p className="mt-1 text-suave">{texto}</p>
        <div className="mt-4 flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

/** Som, replay e câmera, sem sair da partida (valem também para as próximas). */
function OpcoesDaPartida({ regente, onFechar }: { regente: Regente; onFechar: () => void }) {
  const prefs = usePreferencias();
  const linha = (nome: string, ligado: boolean, mudar: (sim: boolean) => void) => (
    <label className="flex items-center justify-between gap-6 py-1.5 font-bold">
      {nome}
      <input
        type="checkbox"
        className="h-5 w-5 accent-canarinho"
        checked={ligado}
        onChange={(e) => mudar(e.target.checked)}
      />
    </label>
  );
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center bg-fundo/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div
        role="dialog"
        aria-label={t("Opções")}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-md bg-placar p-5"
      >
        <h2 className="mb-2 font-placar text-2xl font-bold leading-tight">{t("Opções")}</h2>
        {linha(t("Som"), prefs.sons, (sons) => mudarPreferencias({ sons }))}
        <label className="flex items-center justify-between gap-6 py-1.5 font-bold">
          {t("Volume")}
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="w-40 accent-canarinho disabled:opacity-40"
            value={prefs.volume}
            disabled={!prefs.sons}
            onChange={(e) => mudarPreferencias({ volume: Number(e.target.value) })}
          />
        </label>
        {linha(t("Barulho da torcida"), prefs.torcida, (torcida) => mudarPreferencias({ torcida }))}
        {linha(t("Replay dos lances"), regente.replays, (sim) => regente.ligarReplays(sim))}
        {linha(t("Nome em cima de quem tem a bola"), prefs.nomeNaBola, (nomeNaBola) => {
          mudarPreferencias({ nomeNaBola });
          regente.mudou();
        })}
        <div className="py-1.5">
          <p className="mb-1.5 font-bold">{t("Câmera")}</p>
          <div className="flex gap-1" role="radiogroup">
            {(Object.keys(NOME_DA_CAMERA) as Camera[]).map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={regente.camera === c}
                onClick={() => regente.porCamera(c)}
                className={`rounded-sm px-3 py-1.5 text-sm font-bold ${regente.camera === c ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"}`}
              >
                {NOME_DA_CAMERA[c]}
              </button>
            ))}
          </div>
        </div>
        <h3 className="mb-1 mt-3 font-placar text-xl font-bold leading-tight">{t("Vídeo")}</h3>
        <OpcoesDeVideo />
        <Botao variante="primario" className="mt-3" onClick={onFechar}>
          {t("Voltar ao jogo")}
        </Botao>
      </div>
    </div>
  );
}

function Painel({
  regente,
  opcoes,
  humano,
  aba,
  onAba,
  rodape,
}: {
  regente: Regente;
  opcoes: OpcoesPartida;
  humano: LadoCampo | null;
  aba: Aba;
  onAba: (a: Aba) => void;
  rodape: ReactNode;
}) {
  const { partida, momento } = regente;
  const fim = momento === "fim";
  const [todos, setTodos] = useState(false);
  const [notasDe, setNotasDe] = useState<LadoCampo>(humano ?? "casa");
  const times = { casa: opcoes.casa, fora: opcoes.fora };
  const porId = useMemo(
    () => new Map([...opcoes.casa.jogadores, ...opcoes.fora.jogadores].map((j) => [j.id, j])),
    [opcoes],
  );
  // O jogo está parado: os números são os deste instante.
  const parcial = useMemo(() => partida.parcial(), [partida]);
  const resultado = useMemo(() => (fim ? partida.resultado() : null), [fim, partida]);
  const abas: Aba[] = [
    ...(humano && !fim ? (["trocas", "time", "instrucoes"] as const) : []),
    "numeros",
    "notas",
    "lances",
    ...(resultado?.mapas ? (["mapas"] as const) : []),
  ];
  const p = partida.penaltis;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-fundo/55 p-6 [@media(max-height:480px)]:p-0">
      <section
        role="dialog"
        aria-label={momento ? NOME_DO_MOMENTO[momento] : NOME_DA_ABA[aba]}
        className="flex h-full max-h-[56rem] w-full max-w-6xl flex-col rounded-md bg-placar/95 [@media(max-height:480px)]:rounded-none"
      >
        <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-placar-borda px-4 py-2.5 [@media(max-height:480px)]:gap-x-3 [@media(max-height:480px)]:px-3 [@media(max-height:480px)]:py-1.5">
          <p className="font-placar text-2xl font-bold leading-tight [@media(max-height:480px)]:text-lg">
            {opcoes.casa.nome}{" "}
            <span className="font-black text-canarinho tabular-nums">
              {partida.placar[0]} x {partida.placar[1]}
            </span>{" "}
            {opcoes.fora.nome}
            <span className="ml-3 text-base font-bold text-suave">
              {momento ? NOME_DO_MOMENTO[momento] : rotuloDoRelogio(regente)}
              {fim && p
                ? t(" (pênaltis {penaltis} x {penaltis2})", { penaltis: p[0], penaltis2: p[1] })
                : ""}
            </span>
          </p>
          <div className="flex items-center gap-1" role="tablist">
            {abas.map((a) => (
              <button
                key={a}
                type="button"
                role="tab"
                aria-selected={a === aba}
                onClick={() => onAba(a)}
                className={`rounded-sm px-3 py-1.5 text-sm font-bold [@media(max-height:480px)]:px-2 [@media(max-height:480px)]:text-xs ${a === aba ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"}`}
              >
                {NOME_DA_ABA[a]}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-2">{rodape}</div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 select-text [@media(max-height:480px)]:p-2">
          {aba === "trocas" && humano && !fim && (
            <Trocas
              partida={partida}
              lado={humano}
              porId={porId}
              numeros={regente.numeros}
              notas={new Map(parcial.jogadores.map((j) => [j.id, j.nota]))}
              onMudou={() => regente.mudou()}
            />
          )}
          {(aba === "time" || aba === "instrucoes") && humano && !fim && (
            <Comando
              parte={aba}
              lado={humano}
              time={times[humano]}
              partida={partida}
              porId={porId}
              onMudou={() => regente.mudou()}
              historicoDe={undefined}
            />
          )}
          {aba === "numeros" && (
            <div className="mx-auto max-w-2xl">
              <div className="mb-1 flex justify-between font-placar text-xl font-bold">
                <span>{opcoes.casa.nome}</span>
                <span>{opcoes.fora.nome}</span>
              </div>
              <Estatisticas estatisticas={parcial.estatisticas} semMoldura />
            </div>
          )}
          {aba === "notas" && (
            <div className="letra-maior mx-auto max-w-3xl">
              <span className="mb-3 flex gap-1">
                {(["casa", "fora"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={notasDe === l}
                    onClick={() => setNotasDe(l)}
                    className={`rounded-sm px-3 py-1.5 text-sm font-bold ${notasDe === l ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"}`}
                  >
                    {times[l].nome}
                  </button>
                ))}
              </span>

              <NotasAoVivo
                jogadores={parcial.jogadores}
                times={times}
                emCampo={{ casa: partida.emCampo("casa"), fora: partida.emCampo("fora") }}
                destacar={humano}
                lado={notasDe}
              />
            </div>
          )}
          {aba === "lances" && (
            <LanceALance
              eventos={partida.eventos}
              contexto={{
                nomes: regente.nomes,
                times: { casa: opcoes.casa.nome, fora: opcoes.fora.nome },
              }}
              todos={todos}
              onTodos={() => setTodos((x) => !x)}
              recentesPrimeiro={!fim}
              altura=""
              semMoldura
            />
          )}
          {aba === "mapas" && resultado && (
            <Mapas resultado={resultado} times={times} porId={porId} inicial={humano ?? "casa"} />
          )}
        </div>
      </section>
    </div>
  );
}

/** O resto do jogo passando sem a tela: o placar e o minuto correm. */
function Pulando({ regente, times }: { regente: Regente; times: Times }) {
  const { partida } = regente;
  const r = partida.relogio;
  const total = r.periodo > 2 ? 120 : 90;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-fundo">
      <p className="font-placar text-6xl font-black tabular-nums [@media(max-height:480px)]:text-4xl">
        {times.casa.sigla}{" "}
        <span className="text-canarinho">
          {partida.placar[0]} x {partida.placar[1]}
        </span>{" "}
        {times.fora.sigla}
      </p>
      <span className="block h-1.5 w-64 overflow-hidden rounded bg-white/15">
        <span
          className="block h-full bg-canarinho"
          style={{ width: `${Math.min(100, (r.minuto / total) * 100)}%` }}
        />
      </span>
      <p className="font-bold text-suave tabular-nums" role="status">
        {t("Jogando o resto da partida, {minuto}", { minuto: rotuloDoRelogio(regente) })}
      </p>
    </div>
  );
}
