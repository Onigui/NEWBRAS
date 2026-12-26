/**
 * Página de teste do motor com corpo (11 contra 11): os dois times pela CPU, para o dono acompanhar
 * cada etapa antes de o motor entrar no jogo. Não aparece em nenhum menu.
 */
import { Jogo3D, timeDeExibicao, type EventoDoJogo } from "@newbras/engine/futebol3d";
import { ESTILOS_PRONTOS, taticaDoEstilo, type EstiloPronto } from "@newbras/engine";
import { t } from "@newbras/textos";
import { IDEIA_DO_ESTILO, NOME_DO_ESTILO } from "../components/PainelDeTatica";
import { alturaDe, aparenciaDe } from "../partida3d/aparencia3d";
import { aquecer3D, Cena3D } from "../partida3d/cena3d";
import { JogoNaTela } from "../partida3d/jogoNaTela";
import type { Uniforme } from "../partida3d/jogador3d";

const url = new URLSearchParams(location.search);
const NOMES = ["Rubro", "Celeste"] as const;
const CORES = {
  casa: ["#c8262d", "#1d1d22"] as [string, string],
  fora: ["#f1efe8", "#2359b4"] as [string, string],
};
const uniforme = (time: 0 | 1, goleiro: boolean): Uniforme => {
  if (goleiro) {
    const g = time ? "#e0a52a" : "#2c9a55";
    const e = time ? "#8c671a" : "#1b6035";
    return { camisa: g, detalhe: e, calcao: e, meias: g, numero: "#f4f0e8", estilo: "lisa" };
  }
  const [camisa, detalhe] = time ? CORES.fora : CORES.casa;
  return {
    camisa,
    detalhe,
    calcao: detalhe,
    meias: camisa,
    numero: time ? detalhe : "#f4f0e8",
    estilo: time ? "listras" : "lisa",
  };
};

const estilo = document.createElement("style");
estilo.textContent = `
  body{margin:0;background:#14181f;overflow:hidden;font:600 15px system-ui,sans-serif;color:#f4f0e8}
  canvas{display:block;width:100vw;height:100vh}
  .placar,.lance,.botoes{position:fixed;left:14px;background:#14181fd9;padding:6px 12px;border-radius:6px}
  .placar{top:14px;font-size:18px;font-variant-numeric:tabular-nums}
  .lance{top:58px;transition:opacity .3s}
  .botoes{bottom:14px;display:flex;gap:8px;flex-wrap:wrap;max-width:calc(100vw - 52px)}
  button{font:inherit;color:inherit;background:#2c3442;border:0;border-radius:5px;padding:8px 12px;cursor:pointer}
  button[aria-pressed=true]{background:#f0c33c;color:#14181f}
  .taticas{position:fixed;right:14px;top:14px;display:grid;gap:8px;width:min(250px,44vw)}
  .taticas label{display:grid;gap:4px;background:#14181fd9;padding:8px 12px;border-radius:6px}
  .taticas small{font-weight:400;font-size:12px;line-height:1.35;color:#c9ccd3}
  select{font:inherit;color:inherit;background:#2c3442;border:0;border-radius:5px;padding:7px 8px;width:100%}
  @media (max-width:700px),(max-height:480px){.taticas small{display:none}}
  .replay{position:fixed;left:50%;top:14px;transform:translateX(-50%);background:#f0c33c;color:#14181f;padding:6px 14px;border-radius:6px;cursor:pointer}
  .replay[hidden]{display:none}
  .escuro{position:fixed;inset:0;background:#14181f;opacity:0;pointer-events:none}`;
document.head.append(estilo);
const el = (classe: string, tag = "div") => {
  const e = document.createElement(tag);
  e.className = classe;
  document.body.append(e);
  return e;
};
const canvas = document.createElement("canvas");
document.body.append(canvas);
const escuro = el("escuro");
const placar = el("placar");
const lance = el("lance");
const botoes = el("botoes");
const replay = el("replay");
replay.textContent = t("Replay: toque para pular");
replay.hidden = true;

const TEXTOS: Partial<Record<EventoDoJogo["tipo"], string>> = {
  falta: t("Falta"),
  vantagem: t("Vantagem"),
  lateral: t("Lateral"),
  escanteio: t("Escanteio"),
  "tiro-de-meta": t("Tiro de meta"),
  impedimento: t("Impedimento"),
  penalti: t("Pênalti"),
  amarelo: t("Cartão amarelo"),
  vermelho: t("Cartão vermelho"),
  trave: t("Na trave!"),
  gol: t("GOL!"),
  "gol-contra": t("Gol contra!"),
  defesa: t("Defesa!"),
  "oito-segundos": t("O goleiro segurou por mais de 8 segundos"),
  "dois-toques": t("Dois toques na cobrança"),
  intervalo: t("Intervalo"),
  fim: t("Fim de jogo"),
};

/** O estilo de cada time: dá para trocar com a bola rolando. */
const doEndereco = (chave: string): EstiloPronto =>
  ESTILOS_PRONTOS.find((e) => e === url.get(chave)) ?? "equilibrado";
const estilos: [EstiloPronto, EstiloPronto] = [doEndereco("casa"), doEndereco("fora")];

const novoJogo = (semente: string) =>
  new Jogo3D({
    semente,
    casa: timeDeExibicao(NOMES[0], 78, "4-3-3", taticaDoEstilo(estilos[0]), 11),
    fora: timeDeExibicao(NOMES[1], 78, "4-4-2", taticaDoEstilo(estilos[1]), 9),
    altura: (id) => alturaDe(undefined, id),
  });

const leve = matchMedia("(pointer: coarse)").matches;
const cena = new Cena3D(canvas, CORES, { leve, filme: url.has("filme"), semInterprete: true });
const caber = () => cena.tamanho(innerWidth, innerHeight);
addEventListener("resize", caber);
caber();

let jogo = novoJogo(url.get("semente") ?? "natal");
let tela = new JogoNaTela(jogo);
let camera: "tv" | "alto" | "campo" = "tv";
let velocidade = 1;
let visto = 0;
let mostraAte = 0;
let replays = true;

function escalar() {
  const porTime = [0, 0];
  cena.escalar(
    jogo.jogadores.map((j) => ({
      id: `${j.id}`,
      numero: ++porTime[j.time]!,
      goleiro: j.goleiro,
      altura: j.corpo.fisico.altura,
      aparencia: aparenciaDe(undefined, j.id),
      uniforme: uniforme(j.time, j.goleiro),
    })),
  );
}

function botao(texto: string, clique: () => void, ligado?: () => boolean) {
  const b = document.createElement("button");
  b.textContent = texto;
  const ver = () => ligado && b.setAttribute("aria-pressed", String(ligado()));
  b.onclick = () => {
    clique();
    botoes.querySelectorAll("button").forEach((o) => o.dispatchEvent(new Event("ver")));
  };
  b.addEventListener("ver", ver);
  ver();
  botoes.append(b);
}
botao(
  t("Câmera de TV"),
  () => (camera = "tv"),
  () => camera === "tv",
);
botao(
  t("Do alto"),
  () => (camera = "alto"),
  () => camera === "alto",
);
botao(
  t("Campo inteiro"),
  () => (camera = "campo"),
  () => camera === "campo",
);
botao(
  t("Tempo real"),
  () => (velocidade = 1),
  () => velocidade === 1,
);
botao(
  "2x",
  () => (velocidade = 2),
  () => velocidade === 2,
);
botao(
  t("Pausar"),
  () => (velocidade = 0),
  () => velocidade === 0,
);
botao(
  t("Replays"),
  () => (tela.comReplay = replays = !replays),
  () => replays,
);
const pular = () => tela.pularReplay();
canvas.addEventListener("click", pular);
replay.addEventListener("click", pular);
window.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === " ") pular();
});
let partidas = 0;
botao(t("Outra partida"), () => {
  jogo = novoJogo(`outra-${++partidas}-${Math.floor(performance.now())}`);
  tela = new JogoNaTela(jogo);
  tela.comReplay = replays;
  visto = 0;
  Object.assign(window, { __jogo: jogo });
});

const taticas = el("taticas");
([0, 1] as const).forEach((time) => {
  const rotulo = document.createElement("label");
  const lista = document.createElement("select");
  const ideia = document.createElement("small");
  for (const e of ESTILOS_PRONTOS) lista.add(new Option(NOME_DO_ESTILO[e], e));
  lista.value = estilos[time];
  const mostrar = () => (ideia.textContent = IDEIA_DO_ESTILO[estilos[time]]);
  lista.onchange = () => {
    estilos[time] = lista.value as EstiloPronto;
    jogo.times[time].plano.mudar(taticaDoEstilo(estilos[time]));
    mostrar();
  };
  mostrar();
  rotulo.append(NOMES[time], lista, ideia);
  taticas.append(rotulo);
});

function quadro(dt: number) {
  cena.pintar(tela.avancar(dt * velocidade, camera), dt);
  escuro.style.opacity = cena.corte.toFixed(2);
  replay.hidden = !tela.replay;
  for (; visto < jogo.eventos.length; visto++) {
    const e = jogo.eventos[visto]!;
    const nome = jogo.jogadores[e.jogador]?.nome;
    let texto = TEXTOS[e.tipo];
    if (e.tipo === "drible" && nome) texto = t("Drible: {nome}", { nome });
    if (e.tipo === "efeito" && nome)
      texto = [
        t("Bicicleta: {nome}", { nome }),
        t("Voleio: {nome}", { nome }),
        t("Peixinho: {nome}", { nome }),
      ][e.valor ?? 0];
    if (!texto) continue;
    const outro = jogo.jogadores[e.outro ?? -1]?.nome;
    if (e.tipo === "falta" && nome && outro)
      texto = t("Falta de {nome} em {outro}", { nome, outro });
    else if (e.tipo === "gol" && nome) texto = t("GOL de {nome}!", { nome });
    else if (nome && ["amarelo", "vermelho", "impedimento"].includes(e.tipo)) texto += `: ${nome}`;
    lance.textContent = texto;
    mostraAte = jogo.t + (e.tipo === "gol" ? 4 : 2);
  }
  lance.style.opacity = jogo.t < mostraAte || tela.replay ? "1" : "0";
  const m = Math.floor(jogo.arbitro.minuto);
  placar.textContent = `${NOMES[0]} ${jogo.placar[0]} x ${jogo.placar[1]} ${NOMES[1]}   ${m}'`;
}

await aquecer3D();
await new Promise((r) => setTimeout(r));
escalar();
// Para filmar quadro a quadro; sem isso, roda no tempo real.
Object.assign(window, { __jogo: jogo, __quadro: quadro });
if (url.has("filme")) document.title = "pronto";
else {
  let antes = performance.now();
  const volta = (agora: number) => {
    quadro(Math.min(0.05, (agora - antes) / 1000));
    antes = agora;
    requestAnimationFrame(volta);
  };
  requestAnimationFrame(volta);
}
