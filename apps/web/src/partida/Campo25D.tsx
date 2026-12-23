/**
 * A partida em 2.5D: o campo em perspectiva, desenhado num canvas a cada quadro,
 * com a câmera de TV que segue a bola e aproxima nos lances de perigo, a bola com sombra mostrando
 * a altura, grama listrada, luz e torcida em volta. Mostra o que o motor calcula, sem inventar
 * corrida nem chute: os jogadores são miniaturas (decisão do dono, 14/12).
 *
 * Leve de propósito: canvas 2D, sem biblioteca, roda no navegador de PC fraco e no celular.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { t } from "@newbras/textos";
import {
  cameraDoModo,
  escalaDaTela,
  estadoInicial,
  projetor,
  seguir,
  type EstadoDaCamera,
  type ModoDaCamera,
  type NaTela,
  focoDaCamera,
} from "./camera25d";
import type { Evento, GestoTR } from "@newbras/engine";
import {
  ARBITROS,
  DURACAO_DA_CENA,
  quadroDaCena,
  type QuadroDaCena,
  type TipoDeCena,
} from "./cenas25d";
import { umaBolaSo } from "./bolaNoSprite";
import { duracaoDoGesto, gestoAgora, golNoLance, poseDoGesto } from "./gestos25d";
import { Chao, NO_CHAO, opacidadeAoSurgir, saltou, VOLTA_CORRENDO } from "./chao25d";
import { jeitoDeAndar, passoDoMovimento } from "./movimento25d";
import { agendar } from "./sincronia25d";
import { CONTATO_DA_ACAO, deslocamentoDeContato } from "./contato25d";
import { desenharEstadio } from "./estadio25d";
import type { CorTime } from "./MiniCampo";
import {
  COM_LADO,
  direcaoNaTela,
  folhaPintada,
  quadroDaFolha,
  type FolhaPintada,
  type Uniforme,
} from "./sprites";
import type { Instantaneo } from "./usePartidaAoVivo";

interface Props {
  anterior: Instantaneo;
  atual: Instantaneo;
  fracao: number;
  /** Onde a bola está agora (motor em tempo real); sem isso, no meio dos dois quadros. */
  bola?: readonly [number, number];
  /** Os gestos do motor em tempo real: quem toca na bola, onde e em que instante. */
  gestos?: readonly GestoTR[];
  /** Altura da bola em metros. */
  altura: number;
  /** Chute na tela: tempos e pontos da bola, para o gesto casar com ela (sincronia25d). */
  lance?: {
    saida: number;
    chute: number;
    chegada: number;
    de: readonly [number, number];
    onde: readonly [number, number];
    para: readonly [number, number];
  } | null;
  cores: { casa: CorTime; fora: CorTime };
  numeros?: readonly (number | undefined)[];
  camera: ModoDaCamera;
  /** Os lances já mostrados (faltas, gols, defesas...), para as animações de cada um. */
  eventos?: readonly Evento[];
  /** Quem ocupa cada vaga (casa e depois visitante), para achar o jogador de cada lance. */
  emCampo?: readonly (string | null | undefined)[];
  /** Lance de perigo na tela (a câmera aproxima). */
  perigo: boolean;
  /** Coletivo em campo reduzido: metros de verdade por metro do quadro (os jogadores ficam maiores). */
  escala?: number;
  /**
   * Cena fora do lance (entrada em campo, saída e volta do intervalo, fim de jogo). Enquanto ela
   * roda, o campo mostra a coreografia em vez do quadro da partida; `onFim` avisa quando acaba.
   */
  cena?: { tipo: TipoDeCena; vencedor?: "casa" | "fora" | null; onFim?: () => void } | null;
}

const COMPRIMENTO = 105;
const LARGURA = 68;
const MEIO_X = COMPRIMENTO / 2;
const MEIO_Y = LARGURA / 2;
const GRAMA = ["#2f8a3e", "#2a7c37"] as const;
const LINHA = "rgba(244, 248, 240, 0.92)";

type Proj = (x: number, y: number, z?: number) => NaTela | null;

/** Pixels por metro a 1 m de profundidade, na tela que está sendo desenhada agora. */
let pxPorMetro = 1000;
/** Pixels da tela por pixel do desenho (telas de alta densidade). */
let dprAtual = 1;
/**
 * Jogadores no tamanho de verdade em relação ao campo (pedido do dono, 17/12: com eles 35%
 * maiores, o campo parecia pequeno e tudo acontecia a poucos passos). A bola fica um pouco maior
 * que a real, só para não virar um ponto de longe.
 */
const TAMANHO_DOS_JOGADORES = 1;
const RAIO_DA_BOLA = 0.11 * 1.3;
/** O rastro da bola: quanto tempo fica na tela (ms) e o salto que o apaga (metros). */
const DURACAO_DO_RASTRO = 260;
const SALTO_DO_RASTRO = 7;

function poligono(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  pontos: readonly (readonly [number, number, number?])[],
): boolean {
  const naTela = pontos.map(([x, y, z]) => proj(x, y, z ?? 0));
  if (naTela.some((p) => !p)) return false;
  ctx.beginPath();
  naTela.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
  ctx.closePath();
  return true;
}

function linha(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  pontos: readonly (readonly [number, number, number?])[],
  largura: number,
  fechar = false,
) {
  const naTela = pontos.map(([x, y, z]) => proj(x, y, z ?? 0));
  if (naTela.some((p) => !p)) return;
  const meio = naTela[Math.floor(naTela.length / 2)]!;
  ctx.lineWidth = Math.max(1, (largura * pxPorMetro) / meio.prof);
  ctx.beginPath();
  naTela.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
  if (fechar) ctx.closePath();
  ctx.stroke();
}

const arco = (cx: number, cy: number, r: number, de: number, ate: number, n = 28) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = de + ((ate - de) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  });

/** Gramado, linhas e gols. */
function desenharCampo(ctx: CanvasRenderingContext2D, proj: Proj) {
  // Entorno (pista e gramado de fora).
  ctx.fillStyle = "#1f5e2b";
  if (
    poligono(ctx, proj, [
      [-5, -5],
      [COMPRIMENTO + 5, -5],
      [COMPRIMENTO + 5, LARGURA + 5],
      [-5, LARGURA + 5],
    ])
  )
    ctx.fill();
  // Faixas cortadas na grama.
  const faixas = 14;
  for (let i = 0; i < faixas; i++) {
    const x0 = (COMPRIMENTO * i) / faixas;
    const x1 = (COMPRIMENTO * (i + 1)) / faixas;
    ctx.fillStyle = GRAMA[i % 2]!;
    if (
      poligono(ctx, proj, [
        [x0, 0],
        [x1, 0],
        [x1, LARGURA],
        [x0, LARGURA],
      ])
    )
      ctx.fill();
  }
  ctx.strokeStyle = LINHA;
  ctx.lineCap = "round";
  const l = 0.14;
  linha(
    ctx,
    proj,
    [
      [0, 0],
      [COMPRIMENTO, 0],
      [COMPRIMENTO, LARGURA],
      [0, LARGURA],
    ],
    l,
    true,
  );
  linha(
    ctx,
    proj,
    [
      [MEIO_X, 0],
      [MEIO_X, LARGURA],
    ],
    l,
  );
  linha(ctx, proj, arco(MEIO_X, MEIO_Y, 9.15, 0, Math.PI * 2, 40), l, true);
  for (const lado of [0, 1] as const) {
    const x = lado ? COMPRIMENTO : 0;
    const s = lado ? -1 : 1;
    const area = [
      [x, MEIO_Y - 20.16],
      [x + s * 16.5, MEIO_Y - 20.16],
      [x + s * 16.5, MEIO_Y + 20.16],
      [x, MEIO_Y + 20.16],
    ] as const;
    linha(ctx, proj, area, l);
    linha(
      ctx,
      proj,
      [
        [x, MEIO_Y - 9.16],
        [x + s * 5.5, MEIO_Y - 9.16],
        [x + s * 5.5, MEIO_Y + 9.16],
        [x, MEIO_Y + 9.16],
      ],
      l,
    );
    // Meia-lua: o arco de 9,15 m em volta da marca do pênalti, só a parte fora da área.
    const px = x + s * 11;
    const abertura = Math.acos(5.5 / 9.15);
    linha(
      ctx,
      proj,
      lado
        ? arco(px, MEIO_Y, 9.15, Math.PI - abertura, Math.PI + abertura, 16)
        : arco(px, MEIO_Y, 9.15, -abertura, abertura, 16),
      l,
    );
  }
}

/** As traves e a rede de um gol (desenhadas na ordem da profundidade, junto com os jogadores). */
function desenharGol(ctx: CanvasRenderingContext2D, proj: Proj, lado: 0 | 1, tamanho: number) {
  const x = lado ? COMPRIMENTO : 0;
  const fundo = x + (lado ? 2 : -2);
  const a = 3.66;
  const h = 2.44;
  ctx.strokeStyle = "rgba(240, 244, 236, 0.35)";
  ctx.lineWidth = 1;
  // Rede: linhas do fundo e do teto.
  for (let i = 0; i <= 8; i++) {
    const y = MEIO_Y - a + (2 * a * i) / 8;
    linha(
      ctx,
      proj,
      [
        [x, y, h],
        [fundo, y, h * 0.75],
        [fundo, y, 0],
      ],
      0.02,
    );
  }
  for (let i = 0; i <= 4; i++) {
    const z = (h * 0.75 * i) / 4;
    linha(
      ctx,
      proj,
      [
        [fundo, MEIO_Y - a, z],
        [fundo, MEIO_Y + a, z],
      ],
      0.02,
    );
  }
  ctx.strokeStyle = "#f6f8f2";
  const t = 0.12 * Math.max(1, tamanho * 0.6);
  linha(
    ctx,
    proj,
    [
      [x, MEIO_Y - a, 0],
      [x, MEIO_Y - a, h],
      [x, MEIO_Y + a, h],
      [x, MEIO_Y + a, 0],
    ],
    t,
  );
}

function elipse(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  x: number,
  y: number,
  r: number,
  z = 0,
  n = 20,
): boolean {
  return poligono(
    ctx,
    proj,
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [x + r * Math.cos(a), y + r * Math.sin(a), z] as const;
    }),
  );
}

interface Figura {
  i: number;
  x: number;
  y: number;
  prof: number;
  lado: "casa" | "fora";
  goleiro: boolean;
  comBola: boolean;
  /** Para onde anda, em metros por segundo (do quadro anterior para o atual). */
  vx: number;
  vy: number;
  /** Juiz ou assistente (só nas cenas). */
  arbitro?: boolean;
  /** Pose decidida pela cena (sem o animador). */
  poseFixa?: Pose;
}

/** O que um jogador está fazendo agora: a animação, o quadro e para onde olha (ângulo no campo). */
interface Pose {
  anim: string;
  quadro: number;
  angulo: number;
  /** Deslocamento do corpo no campo, em metros (mergulho, carrinho). */
  dx: number;
  dy: number;
  /** Altura do corpo no ar, em metros (salto da cabeçada, voo do goleiro). */
  dz?: number;
  /** Corpo estendido na linha do gol, para este lado do campo (o voo do goleiro). */
  plano?: -1 | 1;
  /** No voo: o ponto do toque e quanto a mão já foi até ele (0 a 1); `falta`: a mão não chega. */
  alvo?: { x: number; y: number; z: number; quanto: number; falta: boolean };
}

interface Acao {
  anim: string;
  inicio: number;
  duracao: number;
  angulo: number;
  /** Na disputa (dividida, carrinho): o adversário em quem o corpo encosta. */
  alvo?: number;
  /** No chute ou cabeceio: onde está a bola (o corpo vai até ela). */
  ponto?: { x: number; y: number };
}

/**
 * O voo do goleiro na linha do gol, visto de lado (folha 40): na direção da câmera (linha 0) ou para
 * longe dela (linha 1). `angulo` é para onde o corpo aponta no desenho (na tela, virado para a
 * direita), e a tela gira o que falta até ele apontar para onde o goleiro se joga.
 */
const VOO = [
  {
    angulo: 0.77,
    // Onde está a mão (ou a bola nela) em cada quadro, em metros a partir dos pés.
    mao: [
      [0.3, 0.7],
      [0.55, 1.13],
      [0.62, 0.32],
      [0.72, 0.23],
      [0.42, 0.21],
    ],
  },
  {
    angulo: -0.87,
    mao: [
      [0.3, 0.7],
      [0.42, 1.53],
      [0.58, 1.7],
      [0.67, 1.72],
      [0.6, 0.54],
    ],
  },
] as const;
/** A defesa rasteira só tem a vista de frente: o desenho sobe uns 24 graus para o lado da mão. */
const SUBIDA_NA_FOLHA = -0.42;
/** O corpo recua um pouco para as mãos (e não o peito) caírem na bola. */
const RECUO_NO_VOO = 0.25;
/** Na rasteira, onde está a mão da frente (ou a bola nela) em cada quadro (m, dos pés). */
const MAO_NA_RASTEIRA = [
  [0.45, 0.75],
  [0.75, 0.35],
  [0.72, 0.18],
  [0.72, 0.18],
  [0.72, 0.18],
] as const;
/** Quanto a folha do salto desce o desenho nos quadros com os braços para cima (22 de 60 px por m). */
const SOBE_NO_SALTO = 22 / 60;
/** A mão que não chega fica a isso da bola (m). */
const FALTOU = 0.45;

const limitar = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** O goleiro está dentro da área dele (onde pode usar as mãos). */
const naAreaDoGoleiro = (f: { x: number; y: number }) =>
  (f.x < 16.5 || f.x > COMPRIMENTO - 16.5) && Math.abs(f.y - MEIO_Y) < 20.16;

/** Quanto dura cada ação na tela (segundos), mais curto que a animação inteira. */
const DURACAO_DA_ACAO: Record<string, number> = {
  ombro: 0.8,
  tropeco: 0.9,
  cabeceioDisputa: 1,
  passe: 0.7,
  chute: 0.9,
  gChutao: 1,
  dominio: 0.6,
  cabeceio: 1,
  carrinho: 1.2,
  queda: 1.1,
  gMergulhoEsq: 1.3,
  gMergulhoDir: 1.3,
  gAgarra: 0.9,
  gAgarraAlto: 0.9,
  gSaida: 1.1,
  gRasteira: 1.1,
  gEspalma: 1,
  gArremesso: 0.9,
  dividida: 0.8,
  drible: 0.9,
  caido: 1.6,
  levantar: 1,
  comemorar: 3,
  lamentar: 2.4,
};

/**
 * Decide a animação de cada jogador a partir do que o motor mostra (sem mudar o motor): quem solta
 * a bola passa ou chuta, quem recebe domina, no chute o goleiro se joga para o lado da bola,
 * agarra ou salta, e quem corre corre virado para onde vai.
 */
class Animador {
  private acoes = new Map<number, Acao>();
  /** Ações em fila depois da atual (queda, caído e levantando). */
  private fila = new Map<number, string[]>();
  private eventosVistos = -1;
  /** Onde cada um está agora (para o contato das disputas). */
  private posicoes = new Map<number, { x: number; y: number }>();
  /** Os jogadores do quadro atual (para quem protege a bola achar o adversário mais perto). */
  private figuras: readonly Figura[] = [];
  /** Até quando cada marcador espera para outra disputa de ombro. */
  private ombroAte = new Map<number, number>();
  /** Em que ponto da passada cada jogador está (0 a 1) e quando foi visto. */
  private passos = new Map<number, { fase: number; t: number }>();
  /** Tamanho dos jogadores na tela (maior nos coletivos em campo reduzido). */
  private tamanho = 1;
  /** O goleiro com a bola está com ela nas mãos (pela regra)? */
  private maos = false;
  /** A última falta marcada, para o aviso em cima do lance. */
  apito: {
    x: number;
    y: number;
    t: number;
    em: number;
    vantagem: boolean;
    jogador: number;
  } | null = null;

  /** O aviso da falta agora: onde e quanto dele aparece (0 a 1); some em menos de 2 s de ação. */
  avisoDaFalta(agora: number): { x: number; y: number; alfa: number; vantagem: boolean } | null {
    const a = this.apito;
    if (!a) return null;
    const passou = this.instante === null ? (agora - a.em) / 1000 : this.instante - a.t;
    if (passou < 0 || passou > 1.9) return null;
    const alfa = Math.min(1, passou / 0.12, (1.9 - passou) / 0.35);
    // Na vantagem o aviso acompanha quem sofreu e segue com a bola.
    const f = a.vantagem ? this.figuras.find((q) => q.i === a.jogador) : undefined;
    return { x: f?.x ?? a.x, y: f?.y ?? a.y, alfa, vantagem: a.vantagem };
  }
  /** Onde a bola passou na tela nos últimos instantes, com a altura (o rastro atrás dela). */
  rastro: { x: number; y: number; z: number; t: number }[] = [];

  /** Motor em tempo real: o instante da ação na tela (s) e os gestos em volta dele. */
  private instante: number | null = null;
  private gestos: readonly GestoTR[] = [];
  /** Quem está na barreira esperando a falta: parado, com as mãos na frente. */
  private barreira: readonly number[] = [];
  /** Para onde cada um está virado: o corpo gira, não troca de lado de uma vez. */
  private olhar = new Map<number, { angulo: number; t: number }>();

  /** Guarda a bola para o rastro; um salto grande (bola reposta) apaga o que havia. */
  guardarBola(agora: number, x: number, y: number, z: number) {
    if (Number.isNaN(x) || Number.isNaN(y)) {
      this.rastro = [];
      return;
    }
    const ultimo = this.rastro[this.rastro.length - 1];
    if (ultimo && Math.hypot(x - ultimo.x, y - ultimo.y, z - ultimo.z) > SALTO_DO_RASTRO)
      this.rastro = [];
    this.rastro.push({ x, y, z, t: agora });
    this.rastro = this.rastro.filter((p) => agora - p.t <= DURACAO_DO_RASTRO);
  }
  private ultimo: Instantaneo | null = null;
  private voando = false;
  private alturaAntes = 0;
  /** Quanto dura cada quadro do motor na tela agora (ms): a bola leva isso de um dono a outro. */
  private duracaoDoQuadro = 700;
  private chegouQuadroEm = 0;

  atualizar(
    agora: number,
    props: Props,
    figuras: readonly Figura[],
    bola: readonly [number, number],
  ) {
    const { anterior, atual, altura } = props;
    this.maos = !!donoNaTela(props).maos;
    const porId = new Map(figuras.map((f) => [f.i, f]));
    for (const f of figuras) this.posicoes.set(f.i, f);
    this.figuras = figuras;
    this.tamanho = Math.min(2.4, 1 / (props.escala ?? 1));
    this.instante =
      anterior.tr !== undefined && atual.tr !== undefined
        ? anterior.tr + (atual.tr - anterior.tr) * props.fracao
        : null;
    this.gestos = props.gestos ?? [];
    this.barreira = atual.barreira ?? [];
    const comecar = (
      i: number,
      anim: string,
      angulo: number,
      depois: string[] = [],
      alvo?: number,
      contato?: { em: number; podeEsperar?: boolean; ponto?: { x: number; y: number } },
    ) => {
      const normal = (DURACAO_DA_ACAO[anim] ?? 0.8) * 1000;
      // Com hora de toque na bola, o gesto é agendado para o toque cair nessa hora.
      const { inicio, duracao } = contato
        ? agendar(anim, normal, agora, contato.em, contato.podeEsperar ?? true)
        : { inicio: agora, duracao: normal };
      this.acoes.set(i, {
        anim,
        inicio,
        duracao,
        angulo,
        ...(alvo !== undefined ? { alvo } : {}),
        ...(contato?.ponto ? { ponto: contato.ponto } : {}),
      });
      this.fila.set(i, depois);
    };
    // A ação acabou e tem outra na fila: emenda (a queda vira caído, que vira levantando).
    for (const [i, acao] of this.acoes) {
      const prox = this.fila.get(i);
      if (agora >= acao.inicio + acao.duracao && prox?.length) {
        const [anim, ...resto] = prox;
        this.acoes.set(i, {
          anim: anim!,
          inicio: acao.inicio + acao.duracao,
          duracao: (DURACAO_DA_ACAO[anim!] ?? 0.8) * 1000,
          angulo: acao.angulo,
        });
        this.fila.set(i, resto);
      }
    }
    const anguloPara = (f: Figura, x: number, y: number) => Math.atan2(y - f.y, x - f.x);
    this.lances(agora, props, porId, comecar, anguloPara);
    // No motor em tempo real, cada toque na bola vem do motor com a hora certa (gestos25d); aqui
    // ficam só as reações aos lances (queda, comemoração, lamento).
    if (this.instante !== null) {
      for (const f of figuras) {
        const acao = this.acoes.get(f.i);
        if (f.comBola && acao && /queda|caido/.test(acao.anim) && agora >= acao.inicio) {
          this.acoes.set(f.i, {
            anim: "levantar",
            inicio: agora,
            duracao: 600,
            angulo: acao.angulo,
          });
          this.fila.set(f.i, []);
        }
      }
      this.ultimo = atual;
      return;
    }
    // Quem está no chão e recebe a bola (vai cobrar a falta) levanta logo.
    for (const f of figuras) {
      const acao = this.acoes.get(f.i);
      if (
        f.comBola &&
        acao &&
        (acao.anim === "queda" || acao.anim === "caido") &&
        agora >= acao.inicio
      ) {
        this.acoes.set(f.i, { anim: "levantar", inicio: agora, duracao: 600, angulo: acao.angulo });
        this.fila.set(f.i, []);
      }
    }
    // Marcador correndo colado ao lado de quem conduz: disputa de ombro (de tempos em tempos).
    const dono = figuras.find((f) => f.comBola && !f.goleiro);
    if (dono && Math.hypot(dono.vx, dono.vy) > 3)
      for (const f of figuras) {
        if (f.lado === dono.lado || f.goleiro || this.acoes.has(f.i)) continue;
        if ((this.ombroAte.get(f.i) ?? 0) > agora) continue;
        const d = Math.hypot(f.x - dono.x, f.y - dono.y);
        const v = Math.hypot(f.vx, f.vy);
        const juntos =
          v > 3 && (f.vx * dono.vx + f.vy * dono.vy) / (v * Math.hypot(dono.vx, dono.vy)) > 0.7;
        if (d < 1.6 && juntos) {
          comecar(f.i, "ombro", Math.atan2(f.vy, f.vx), [], dono.i);
          this.ombroAte.set(f.i, agora + 2500);
        }
      }
    const voando = atual === anterior && atual.dono === null;
    if (atual !== this.ultimo && !voando) {
      // O ritmo da tela: quanto tempo cada quadro do motor está levando para passar.
      if (this.chegouQuadroEm) {
        const dq = agora - this.chegouQuadroEm;
        if (dq > 50 && dq < 3000) this.duracaoDoQuadro += (dq - this.duracaoDoQuadro) * 0.3;
      }
      this.chegouQuadroEm = agora;
      const dq = this.duracaoDoQuadro;
      const antes = this.ultimo;
      if (antes && antes.dono !== null && atual.dono !== antes.dono) {
        const quem = porId.get(antes.dono);
        const longe = Math.hypot(atual.bola[0] - antes.bola[0], atual.bola[1] - antes.bola[1]);
        if (quem && longe > 3)
          comecar(
            quem.i,
            // Chutão de bate-pronto só com a bola nas mãos; no chão (tiro de meta, recuo), chute.
            quem.goleiro && antes.maos
              ? longe > 30
                ? "gChutao"
                : "gArremesso"
              : longe > 30
                ? "chute"
                : "passe",
            anguloPara(quem, atual.bola[0], atual.bola[1]),
            [],
            undefined,
            // A bola sai agora: o pé toca nela agora (o gesto já vem adiantado).
            { em: agora, ponto: { x: antes.bola[0], y: antes.bola[1] } },
          );
        const recebe = atual.dono !== null ? porId.get(atual.dono) : undefined;
        const tomou =
          !!recebe &&
          !!quem &&
          recebe.lado !== quem.lado &&
          Math.hypot(recebe.x - quem.x, recebe.y - quem.y) < 3;
        if (recebe && quem && tomou && !recebe.goleiro) {
          // Desarme sem falta: dividida em pé (às vezes de carrinho).
          comecar(
            recebe.i,
            (recebe.i + Math.floor(agora / 1000)) % 4 === 0 ? "carrinho" : "dividida",
            anguloPara(recebe, quem.x, quem.y),
            [],
            quem.i,
            { em: agora + dq * 0.3 },
          );
          // Quem perdeu a bola tropeça no desarme (sem cair).
          comecar(
            quem.i,
            "tropeco",
            Math.atan2(quem.vy, quem.vx) || anguloPara(quem, recebe.x, recebe.y),
          );
        } else if (recebe && !recebe.goleiro && antes.dono !== null)
          // Domina quando a bola chega (no fim do quadro), não quando ela sai do outro pé.
          comecar(
            recebe.i,
            "dominio",
            anguloPara(recebe, antes.bola[0], antes.bola[1]),
            [],
            undefined,
            {
              em: agora + dq,
            },
          );
        // O goleiro fica com a bola na área: agarra (no alto, se veio de cruzamento ou de longe).
        // Só com a regra: bola de um lance do adversário (recuo e tiro de meta são com os pés).
        if (recebe?.goleiro && atual.maos && naAreaDoGoleiro(recebe) && antes.dono !== recebe.i) {
          const veio = Math.hypot(atual.bola[0] - antes.bola[0], atual.bola[1] - antes.bola[1]);
          comecar(
            recebe.i,
            veio > 14 ? "gAgarraAlto" : "gAgarra",
            anguloPara(recebe, antes.bola[0], antes.bola[1]),
            [],
            undefined,
            { em: agora + dq },
          );
        }
      }
      this.ultimo = atual;
    }
    if (voando && !this.voando) {
      const lance = props.lance;
      const golDireita = (lance?.para[0] ?? bola[0]) > COMPRIMENTO / 2;
      const gol = { x: golDireita ? COMPRIMENTO : 0, y: MEIO_Y };
      const maisPerto = (x: number, y: number, fora?: Figura | null) => {
        let melhor: Figura | null = null;
        let d = Infinity;
        for (const f of figuras) {
          if (f.goleiro || f === fora) continue;
          const df = Math.hypot(f.x - x, f.y - y);
          if (df < d) {
            d = df;
            melhor = f;
          }
        }
        return { f: melhor, d };
      };
      if (lance) {
        const cruzou = lance.chute > lance.saida + 1;
        // Com cruzamento: quem cruza toca quando a bola sai, e quem finaliza (de cabeça) quando
        // ela chega nele. Sem cruzamento: quem chuta toca quando a bola sai.
        const [ox, oy] = lance.de;
        const primeiro = maisPerto(ox, oy);
        if (cruzou && primeiro.f && primeiro.d < 5)
          comecar(
            primeiro.f.i,
            "chute",
            anguloPara(primeiro.f, lance.onde[0], lance.onde[1]),
            [],
            undefined,
            {
              em: lance.saida,
              ponto: { x: ox, y: oy },
            },
          );
        const [fx, fy] = lance.onde;
        const finaliza = cruzou ? maisPerto(fx, fy, primeiro.f) : primeiro;
        // No cruzamento, o adversário mais perto de quem cabeceia sobe junto na disputa.
        if (cruzou && finaliza.f) {
          const quem = finaliza.f;
          const rival = figuras
            .filter((f) => !f.goleiro && f.lado !== quem.lado)
            .map((f) => ({ f, d: Math.hypot(f.x - fx, f.y - fy) }))
            .sort((a, b) => a.d - b.d)[0];
          if (rival && rival.d < 3)
            comecar(rival.f.i, "cabeceioDisputa", anguloPara(rival.f, fx, fy), [], undefined, {
              em: lance.chute,
              ponto: { x: fx, y: fy },
            });
        }
        if (finaliza.f && finaliza.d < 5)
          comecar(
            finaliza.f.i,
            cruzou || this.alturaAntes > 1.4 ? "cabeceio" : "chute",
            anguloPara(finaliza.f, gol.x, gol.y),
            [],
            undefined,
            { em: lance.chute, ponto: { x: fx, y: fy } },
          );
        // O goleiro decide já no chute e se joga para chegar junto com a bola.
        const g = figuras
          .filter((f) => f.goleiro)
          .sort((a, b) => Math.abs(a.x - gol.x) - Math.abs(b.x - gol.x))[0];
        if (g) {
          const angulo = Math.atan2(MEIO_Y - g.y, COMPRIMENTO / 2 - g.x);
          const [px, py] = lance.para;
          const lado = -Math.sin(angulo) * (px - g.x) + Math.cos(angulo) * (py - g.y);
          // Bola muito longe dele (para fora, longe do gol): só acompanha.
          if (Math.abs(lado) < 5 && Math.hypot(px - g.x, py - g.y) < 9) {
            const anim = cruzou
              ? "gAgarraAlto"
              : Math.abs(lado) < 0.9
                ? "gAgarra"
                : lado > 0
                  ? "gMergulhoEsq"
                  : "gMergulhoDir";
            comecar(g.i, anim, angulo, [], undefined, { em: lance.chegada, podeEsperar: false });
          }
        }
      } else {
        // Sem os tempos do lance (não deveria acontecer): quem está mais perto chuta agora.
        const { f, d } = maisPerto(bola[0], bola[1]);
        if (f && d < 4)
          comecar(f.i, this.alturaAntes > 1.4 ? "cabeceio" : "chute", anguloPara(f, gol.x, gol.y));
      }
    }
    this.voando = voando;
    if (!voando) this.alturaAntes = altura;
  }

  /**
   * Os lances do narrador viram animação: na falta, quem fez entra na dividida (ou de carrinho)
   * e quem sofreu cai, fica no chão e levanta; no gol, quem marcou e os companheiros por perto
   * comemoram, e o goleiro e os defensores de quem sofreu lamentam; na lesão, o jogador fica no chão.
   */
  private lances(
    agora: number,
    props: Props,
    porId: Map<number, Figura>,
    comecar: (i: number, anim: string, angulo: number, depois?: string[], alvo?: number) => void,
    anguloPara: (f: Figura, x: number, y: number) => number,
  ) {
    const eventos = props.eventos ?? [];
    const emCampo = props.emCampo ?? [];
    // Ao abrir a vista no meio do jogo, os lances antigos não viram animação.
    if (this.eventosVistos < 0 || eventos.length < this.eventosVistos)
      this.eventosVistos = eventos.length;
    const indice = (id?: string) => (id ? emCampo.indexOf(id) : -1);
    for (let k = this.eventosVistos; k < eventos.length; k++) {
      const e = eventos[k]!;
      const quem = porId.get(indice(e.jogador));
      const outro = porId.get(indice(e.outro));
      if (e.tipo === "falta" && quem && outro) {
        this.apito = {
          x: e.x ?? outro.x,
          y: e.y ?? outro.y,
          t: this.instante ?? 0,
          em: agora,
          vantagem: !!e.vantagem,
          jogador: outro.i,
        };
        // No motor em tempo real, quem fez a falta já vem no gesto dele (o bote ou o carrinho).
        if (this.instante === null || quem.goleiro)
          comecar(
            quem.i,
            k % 3 === 0 ? "carrinho" : "dividida",
            anguloPara(quem, outro.x, outro.y),
            [],
            outro.i,
          );
        // Com a vantagem, quem sofreu segue de pé com a bola: só tropeça (antes caía e ficava
        // deitado enquanto o motor seguia com ele e a bola).
        const vantagem = !!e.vantagem;
        if (vantagem)
          comecar(
            outro.i,
            "tropeco",
            Math.atan2(outro.vy, outro.vx) || anguloPara(outro, quem.x, quem.y),
          );
        else
          comecar(outro.i, "queda", anguloPara(outro, quem.x, quem.y) + Math.PI, [
            "caido",
            "levantar",
          ]);
      } else if (e.tipo === "lesao" && quem) {
        comecar(quem.i, "queda", 0, ["caido", "caido", "caido", "levantar"]);
      } else if ((e.tipo === "gol" || e.tipo === "gol-contra") && e.time) {
        const marcou = e.tipo === "gol" ? quem : undefined;
        for (const f of porId.values()) {
          const doTime = f.lado === e.time;
          const perto = !!marcou && Math.hypot(f.x - marcou.x, f.y - marcou.y) < 25;
          if (doTime && !f.goleiro && (f === marcou || perto))
            comecar(f.i, "comemorar", Math.atan2(MEIO_Y - f.y, 0));
          else if (!doTime && (f.goleiro || Math.min(f.x, COMPRIMENTO - f.x) < 30)) {
            comecar(f.i, "lamentar", Math.atan2(MEIO_Y - f.y, COMPRIMENTO / 2 - f.x));
            // Quem ainda está no chão ou no meio de um gesto termina antes de lamentar.
            const g = this.instante === null ? null : gestoAgora(this.gestos, f.i, this.instante);
            const acao = this.acoes.get(f.i);
            if (g && acao)
              acao.inicio += Math.max(0, (duracaoDoGesto(g).fim - this.instante!) * 1000);
          }
        }
      } else if (
        e.tipo === "defesa" &&
        this.instante === null &&
        quem?.goleiro &&
        !this.acoes.has(quem.i)
      ) {
        // Defesa sem o goleiro ter decidido no voo: espalma ou defesa rasteira.
        comecar(
          quem.i,
          k % 2 ? "gEspalma" : "gRasteira",
          Math.atan2(MEIO_Y - quem.y, COMPRIMENTO / 2 - quem.x),
        );
      }
    }
    this.eventosVistos = eventos.length;
  }

  /** Quem caiu fica onde caiu (o motor segue levando o jogador; a tela não o arrasta deitado). */
  private chao = new Chao();
  /** Quem foi posto em outro lugar pelo motor (e em que quadro): surge aos poucos no lugar novo. */
  private surgiu = new Map<number, { quadro: object; desde: number }>();

  surgir(i: number, quadro: object, agora: number): void {
    if (this.surgiu.get(i)?.quadro !== quadro) this.surgiu.set(i, { quadro, desde: agora });
    this.chao.esquecer(i);
  }

  opacidade(i: number, agora: number): number {
    return opacidadeAoSurgir(agora, this.surgiu.get(i)?.desde);
  }

  pose(
    agora: number,
    f: Figura,
    bola: readonly [number, number],
    folha: FolhaPintada | null,
  ): Pose {
    const acao = this.acoes.get(f.i);
    const noChao =
      !!acao &&
      NO_CHAO.has(acao.anim) &&
      agora >= acao.inicio &&
      agora < acao.inicio + acao.duracao;
    if (acao?.anim === "queda" && noChao && !this.caiu.has(acao)) {
      this.caiu.add(acao);
      this.chao.cair(f.i, f.x, f.y);
    }
    const lugar = this.chao.onde(f.i, agora, f.x, f.y, noChao);
    const ox = (lugar.x - f.x) / this.tamanho;
    const oy = (lugar.y - f.y) / this.tamanho;
    const emAcao = !!acao && agora >= acao.inicio && agora < acao.inicio + acao.duracao;
    if (lugar.correndo !== undefined && !emAcao) {
      // Depois de levantar, corre de volta até onde o motor está (sem deslizar parado).
      const a = folha?.anims.correr;
      const passo = passoDoMovimento(VOLTA_CORRENDO, folha?.anims.andar?.duracao, a?.duracao);
      const antes = this.passos.get(f.i) ?? { fase: 0, t: agora };
      const fase = (antes.fase + Math.min(100, agora - antes.t) / passo!.ciclo) % 1;
      this.passos.set(f.i, { fase, t: agora });
      return {
        anim: "correr",
        quadro: a ? Math.floor(fase * a.quadros) : 0,
        angulo: lugar.correndo,
        dx: ox,
        dy: oy,
      };
    }
    const p =
      (emAcao ? null : this.poseDoLance(f, folha, bola)) ?? this.poseNormal(agora, f, bola, folha);
    p.angulo = this.virar(f.i, p.angulo, agora);
    return ox || oy ? { ...p, dx: p.dx + ox, dy: p.dy + oy } : p;
  }

  /** O corpo vira na direção nova em um décimo de segundo, pelo lado mais curto. */
  private virar(i: number, angulo: number, agora: number): number {
    const antes = this.olhar.get(i);
    if (!antes || agora - antes.t > 400) {
      this.olhar.set(i, { angulo, t: agora });
      return angulo;
    }
    const dif = Math.atan2(Math.sin(angulo - antes.angulo), Math.cos(angulo - antes.angulo));
    const novo = antes.angulo + dif * (1 - Math.exp(-(agora - antes.t) / 70));
    this.olhar.set(i, { angulo: novo, t: agora });
    return novo;
  }

  /** O gesto do motor em tempo real neste instante (o chute, a cabeçada, o voo do goleiro). */
  private poseDoLance(
    f: Figura,
    folha: FolhaPintada | null,
    bola: readonly [number, number],
  ): Pose | null {
    if (this.instante === null) return null;
    const g = gestoAgora(this.gestos, f.i, this.instante);
    if (!g) return null;
    const outro = g.outro !== undefined ? this.posicoes.get(g.outro) : undefined;
    const p = poseDoGesto(g, this.instante, f.x, f.y, f.x < MEIO_X ? 0 : Math.PI, outro, bola);
    const anim = p.plano && p.anim === "gMergulhoEsq" && folha?.anims.gVoo ? "gVoo" : p.anim;
    const a = folha?.anims[anim];
    const quadro = a ? Math.min(a.quadros - 1, Math.floor(p.prog * a.quadros)) : 0;
    // O corpo vai até a bola (ou até o adversário) para o toque acontecer nela, e volta.
    let dx = 0;
    let dy = 0;
    const contato = CONTATO_DA_ACAO[p.anim];
    if (contato !== undefined && p.encosta > 0) {
      const alvo = outro ?? g;
      const vx = alvo.x - f.x;
      const vy = alvo.y - f.y;
      const d = Math.hypot(vx, vy);
      const anda = Math.min(1.2, d - contato * this.tamanho) * p.encosta;
      if (d > 0.01 && d < 3 && anda > 0) {
        dx = ((vx / d) * anda) / this.tamanho;
        dy = ((vy / d) * anda) / this.tamanho;
      }
    }
    if (p.plano) dy -= p.plano * RECUO_NO_VOO;
    return {
      anim,
      quadro,
      angulo: p.angulo,
      dx,
      dy,
      dz: p.dz,
      ...(p.plano ? { plano: p.plano } : {}),
      ...(p.mao
        ? { alvo: { x: g.x, y: g.y, z: g.z, quanto: p.mao, falta: g.toca === false } }
        : {}),
    };
  }

  /** As ações que já prenderam o jogador no chão (a mesma queda não prende duas vezes). */
  private caiu = new WeakSet<Acao>();

  private poseNormal(
    agora: number,
    f: Figura,
    bola: readonly [number, number],
    folha: FolhaPintada | null,
  ): Pose {
    const acao = this.acoes.get(f.i);
    // Ação agendada para daqui a pouco (o toque na bola ainda vai acontecer): por enquanto, o
    // movimento normal.
    if (acao && agora >= acao.inicio && agora < acao.inicio + acao.duracao) {
      const a = folha?.anims[acao.anim];
      const prog = (agora - acao.inicio) / acao.duracao;
      const quadro = a ? Math.min(a.quadros - 1, Math.floor(prog * a.quadros)) : 0;
      let dx = 0;
      let dy = 0;
      if (a && /Mergulho|carrinho|gSaida/.test(acao.anim)) {
        // O corpo voa junto (deslocamento do quadril, do jeito do jogador para o campo).
        const [lx, ly] = a.deslocamento[quadro] ?? [0, 0];
        const c = Math.cos(acao.angulo);
        const sn = Math.sin(acao.angulo);
        dx = -sn * lx + c * -ly;
        dy = c * lx + sn * -ly;
      }
      // Disputa: o corpo vai até encostar no adversário e volta no fim da ação.
      const alvo =
        acao.alvo !== undefined ? this.posicoes.get(acao.alvo) : (acao.ponto ?? undefined);
      const contato = CONTATO_DA_ACAO[acao.anim];
      if (alvo && contato !== undefined) {
        // O deslocamento da pose é multiplicado pelo tamanho na hora de desenhar.
        const [cx, cy] = deslocamentoDeContato(f, alvo, contato * this.tamanho, prog);
        dx += cx / this.tamanho;
        dy += cy / this.tamanho;
      }
      return { anim: acao.anim, quadro, angulo: acao.angulo, dx, dy };
    }
    if (acao && agora >= acao.inicio) this.acoes.delete(f.i);
    if (this.barreira.includes(f.i) && Math.hypot(f.vx, f.vy) < 0.6)
      return {
        anim: "barreira",
        quadro: 0,
        angulo: Math.atan2(bola[1] - f.y, bola[0] - f.x),
        dx: 0,
        dy: 0,
      };
    // O goleiro andando com a bola nas mãos (antes era a caminhada comum, com a bola colada no ombro).
    if (f.goleiro && f.comBola && this.maos && naAreaDoGoleiro(f) && folha?.anims.gAndarBola) {
      const v = Math.hypot(f.vx, f.vy);
      if (v > 0.35) {
        const antes = this.passos.get(f.i) ?? { fase: 0, t: agora };
        // Um ciclo (dois passos) a cada 1,5 m, com a cadência de quem anda.
        const ciclo = Math.max(520, 1500 / Math.max(1, v));
        const fase = (antes.fase + Math.min(100, agora - antes.t) / ciclo) % 1;
        this.passos.set(f.i, { fase, t: agora });
        return {
          anim: "gAndarBola",
          quadro: Math.floor(fase * folha.anims.gAndarBola.quadros),
          angulo: Math.atan2(f.vy, f.vx),
          dx: 0,
          dy: 0,
        };
      }
    }
    // O goleiro com o jogo perto do gol dele: de frente para a bola, flexionado, em passos de lado.
    if (f.goleiro && !f.comBola && this.instante !== null) {
      const golDele = f.x < MEIO_X ? 0 : COMPRIMENTO;
      const v = Math.hypot(f.vx, f.vy);
      if (Math.abs(bola[0] - golDele) < 38 && v < 4.5) {
        const olhar = Math.atan2(bola[1] - f.y, bola[0] - f.x);
        const lado = folha?.anims.gLateral;
        if (v > 0.35 && lado) {
          const antes = this.passos.get(f.i) ?? { fase: 0, t: agora };
          const ciclo = Math.max(320, 950 / Math.max(0.8, v));
          const fase = (antes.fase + Math.min(100, agora - antes.t) / ciclo) % 1;
          this.passos.set(f.i, { fase, t: agora });
          return {
            anim: "gLateral",
            quadro: Math.floor(fase * lado.quadros),
            angulo: olhar,
            dx: 0,
            dy: 0,
          };
        }
        return { anim: "gMergulhoEsq", quadro: 0, angulo: olhar, dx: 0, dy: 0 };
      }
    }
    // Andando ou correndo, o passo acompanha a velocidade (sem deslizar parado).
    const passo = passoDoMovimento(
      Math.hypot(f.vx, f.vy),
      folha?.anims.andar?.duracao,
      folha?.anims.correr?.duracao,
    );
    if (passo) {
      // Sem a bola e devagar, olhando o lance: recua de costas ou anda de lado.
      const jeito =
        f.comBola || f.goleiro
          ? { anim: passo.anim, angulo: Math.atan2(f.vy, f.vx) }
          : (jeitoDeAndar(f.vx, f.vy, Math.atan2(bola[1] - f.y, bola[0] - f.x), {
              recuar: !!folha?.anims.recuar,
              deLado: !!folha?.anims.passoDir && !!folha?.anims.passoEsq,
            }) ?? { anim: passo.anim, angulo: Math.atan2(f.vy, f.vx) });
      const a = folha?.anims[jeito.anim];
      // A fase anda pelo tempo dividido pelo ciclo: mudar a velocidade não faz a perna pular.
      const antes = this.passos.get(f.i) ?? { fase: (f.i * 0.37) % 1, t: agora };
      const fase = (antes.fase + Math.min(100, agora - antes.t) / passo.ciclo) % 1;
      this.passos.set(f.i, { fase, t: agora });
      const quadro = a ? Math.floor(fase * a.quadros) : 0;
      return { anim: jeito.anim, quadro, angulo: jeito.angulo, dx: 0, dy: 0 };
    }
    // Goleiro com a bola na área: segurando nas mãos, olhando o campo.
    if (f.goleiro && f.comBola && this.maos && naAreaDoGoleiro(f)) {
      const a = folha?.anims.gAgarra;
      return {
        anim: "gAgarra",
        quadro: a ? a.quadros - 1 : 0,
        angulo: Math.atan2(MEIO_Y - f.y, COMPRIMENTO / 2 - f.x),
        dx: 0,
        dy: 0,
      };
    }
    // Com a bola e um adversário chegando: protege a bola com toques curtos, de costas para ele
    // (antes ficava parado, esperando a marcação).
    if (f.comBola && !f.goleiro && folha?.anims.drible) {
      let perto: Figura | null = null;
      let d = 6;
      for (const o of this.figuras)
        if (o.lado !== f.lado) {
          const dd = Math.hypot(o.x - f.x, o.y - f.y);
          if (dd < d) {
            d = dd;
            perto = o;
          }
        }
      if (perto) {
        const a = folha.anims.drible;
        const quadro = Math.floor((agora / (a.duracao * 1000 * 1.4)) * a.quadros) % a.quadros;
        return {
          anim: "drible",
          quadro,
          angulo: Math.atan2(f.y - perto.y, f.x - perto.x),
          dx: 0,
          dy: 0,
        };
      }
    }
    const parado = f.goleiro ? "gParado" : "parado";
    const a = folha?.anims[parado];
    const quadro = a ? Math.floor((agora / 400 + f.i) % a.quadros) : 0;
    return { anim: parado, quadro, angulo: Math.atan2(bola[1] - f.y, bola[0] - f.x), dx: 0, dy: 0 };
  }
}

/** Cor do goleiro: a da lista mais longe das camisas dos dois times. */
const CORES_DE_GOLEIRO = [
  "#1f9d55",
  "#e8b21c",
  "#7b3fa0",
  "#16a0c8",
  "#e8661c",
  "#2a2f36",
] as const;
function corDeGoleiro(evitar: readonly string[], outra?: string): string {
  const dist = (a: string, b: string) => {
    const [r1, g1, b1] = rgb(a);
    const [r2, g2, b2] = rgb(b);
    return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
  };
  return [...CORES_DE_GOLEIRO]
    .filter((c) => c !== outra)
    .sort(
      (a, b) =>
        Math.min(...evitar.map((e) => dist(b, e))) - Math.min(...evitar.map((e) => dist(a, e))),
    )[0]!;
}

/** O jogador com o sprite: sombra, o anel de quem tem a bola e o quadro da animação. */
/**
 * Quem está com a bola neste instante, entre os dois quadros: só depois de tocar nela. (O quadro que
 * vem já tem o dono novo, e a bola pulava para o corpo do goleiro antes de ele a pegar.)
 */
function donoNaTela({ anterior, atual, fracao, gestos }: Props): Instantaneo {
  if (anterior.tr === undefined || atual.tr === undefined || atual.dono === anterior.dono)
    return atual;
  const t = anterior.tr + (atual.tr - anterior.tr) * fracao;
  const toque = gestos?.findLast(
    (g) => g.i === atual.dono && g.toca !== false && g.t > anterior.tr! && g.t <= atual.tr!,
  );
  return (toque ? t >= toque.t : fracao >= 0.5) ? atual : anterior;
}

function desenharSprite(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  f: Figura,
  pose: Pose,
  folha: FolhaPintada,
  t: number,
) {
  const x = f.x + pose.dx * t;
  const y = f.y + pose.dy * t;
  t *= TAMANHO_DOS_JOGADORES;
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  const alto = (pose.dz ?? 0) * t;
  // No ar, a sombra fica no chão, menor e mais longe do corpo.
  const encolhe = 1 - 0.3 * Math.min(1, alto);
  if (elipse(ctx, proj, x + (0.3 + 0.25 * alto) * t, y + 0.1 * t, 0.5 * t * encolhe)) ctx.fill();
  if (f.comBola) {
    ctx.strokeStyle = "#f4c430";
    ctx.lineWidth = 2.5;
    if (elipse(ctx, proj, x, y, 0.8 * t, 0.02)) ctx.stroke();
  }
  const p = proj(x, y, 0);
  const frente = proj(x + Math.cos(pose.angulo), y + Math.sin(pose.angulo), 0);
  if (!p || !frente) return;
  // Voando na linha do gol: a folha de frente, girada para onde ele se joga.
  const ponta = pose.plano ? proj(x, y + pose.plano, 0) : null;
  const voo = ponta && pose.anim === "gVoo" ? (ponta.y < p.y ? 1 : 0) : null;
  const direcao =
    voo !== null ? voo : ponta ? 0 : direcaoNaTela(Math.atan2(p.y - frente.y, frente.x - p.x));
  const q = quadroDaFolha(folha, pose.anim, direcao, pose.quadro);
  if (!q) return;
  // No alto do salto a folha desce o desenho para caber na célula: aqui ele volta para o lugar.
  const sobe =
    pose.anim === "gSalto" && (pose.quadro === 2 || pose.quadro === 3) ? SOBE_NO_SALTO * t : 0;
  const noAr = alto + sobe > 0 ? (proj(x, y, alto + sobe) ?? p) : p;
  const s = (pxPorMetro / p.prof / folha.pxPorMetro) * t;
  const c = folha.celula;
  // A folha reduzida mais perto do tamanho na tela (reduzir muito de uma vez serrilha).
  const nivel = Math.max(0, Math.min(2, Math.floor(Math.log2(1 / (s * dprAtual)))));
  const k = 2 ** nivel;
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.translate(noAr.x, noAr.y);
  if (ponta) {
    // Gira em volta do quadril até o corpo apontar para onde ele se joga.
    const metro = (pxPorMetro / p.prof) * t;
    const inclina = Math.atan2(ponta.y - p.y, Math.abs(ponta.x - p.x));
    const todo =
      voo !== null
        ? limitar((inclina - VOO[voo]!.angulo) * 0.7, -0.45, 0.45)
        : limitar((inclina - SUBIDA_NA_FOLHA) * 0.72, -0.7, 0.95);
    // Antes de esticar, o corpo ainda está quase em pé.
    const giro = pose.quadro >= 2 ? todo : voo !== null ? 0 : todo * 0.6;
    const lado = ponta.x < p.x ? -1 : 1;
    const quadril = voo !== null ? 0.85 : 0.55;
    // A mão vai até a bola: a folha tem um só voo, e a bola passa mais alta, mais baixa ou mais
    // perto do que ele.
    const mao = voo !== null ? VOO[voo]!.mao[pose.quadro] : MAO_NA_RASTEIRA[pose.quadro];
    const bola = pose.alvo ? proj(pose.alvo.x, pose.alvo.y, pose.alvo.z) : null;
    if (pose.alvo && mao && bola) {
      const mx = mao[0] * metro;
      const my = (quadril - mao[1]) * metro;
      const vx = bola.x - noAr.x - lado * (mx * Math.cos(giro) - my * Math.sin(giro));
      const vy = bola.y - noAr.y + quadril * metro - (mx * Math.sin(giro) + my * Math.cos(giro));
      const d = Math.hypot(vx, vy);
      const anda = Math.min(1.3 * metro, d - (pose.alvo.falta ? FALTOU * metro : 0));
      if (d > 0 && anda > 0)
        ctx.translate((vx / d) * anda * pose.alvo.quanto, (vy / d) * anda * pose.alvo.quanto);
    }
    ctx.translate(0, -quadril * metro);
    ctx.scale(lado, 1);
    ctx.rotate(giro);
    ctx.translate(0, quadril * metro);
  } else if (q.espelhar) ctx.scale(-1, 1);
  ctx.drawImage(
    folha.niveis[nivel]!,
    q.sx / k,
    q.sy / k,
    c / k,
    c / k,
    (-c / 2) * s,
    -folha.ancora * s,
    c * s,
    c * s,
  );
  ctx.restore();
}

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) || 0) as [number, number, number];
}
/** Onde a bola estava `ms` atrás, pelo rastro guardado (interpolando entre os pontos). */
function bolaNoRastro(
  rastro: readonly { x: number; y: number; z: number; t: number }[],
  quando: number,
): { x: number; y: number; z: number } | null {
  for (let k = rastro.length - 1; k > 0; k--) {
    const b = rastro[k]!;
    const a = rastro[k - 1]!;
    if (a.t <= quando && quando <= b.t) {
      const f = b.t === a.t ? 0 : (quando - a.t) / (b.t - a.t);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f };
    }
  }
  return null;
}

/**
 * O rastro atrás da bola, discreto: algumas bolas fantasmas, com volume e cada vez menores e mais
 * transparentes, por onde ela acabou de passar (no ar ou no chão), e uma esteira bem fraca por
 * baixo. Só aparece quando a bola anda rápido (passe longo, cruzamento, chute): é para dar a
 * sensação de movimento e não perder a bola de vista, sem chamar a atenção.
 */
function desenharRastro(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  rastro: readonly { x: number; y: number; z: number; t: number }[],
  t: number,
) {
  if (rastro.length < 2) return;
  const a = rastro[0]!;
  const b = rastro[rastro.length - 1]!;
  const velocidade = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / Math.max(1, b.t - a.t);
  // Metros por milissegundo: 0,012 é uns 43 km/h.
  if (velocidade < 0.012) return;
  const forca = Math.min(1, (velocidade - 0.012) / 0.02);
  const r = RAIO_DA_BOLA * t;
  const fantasmas = 6;
  const pontos: { c: NaTela; raio: number; idade: number }[] = [];
  for (let k = fantasmas; k >= 1; k--) {
    const p = bolaNoRastro(rastro, b.t - k * 28);
    if (!p) continue;
    const c = proj(p.x, p.y, p.z + r);
    const borda = proj(p.x + r, p.y, p.z + r);
    if (!c || !borda) continue;
    pontos.push({ c, raio: Math.max(2, Math.abs(borda.x - c.x)), idade: k / fantasmas });
  }
  if (pontos.length < 2) return;
  const atual = proj(b.x, b.y, b.z + r);
  // A esteira: um véu fino do fantasma mais velho até a bola, quase transparente.
  if (atual) {
    const velho = pontos[0]!;
    const g = ctx.createLinearGradient(velho.c.x, velho.c.y, atual.x, atual.y);
    g.addColorStop(0, "rgba(255, 255, 255, 0)");
    g.addColorStop(1, `rgba(255, 255, 255, ${0.18 * forca})`);
    ctx.strokeStyle = g;
    ctx.lineCap = "round";
    ctx.lineWidth = pontos[pontos.length - 1]!.raio * 1.2;
    ctx.beginPath();
    ctx.moveTo(velho.c.x, velho.c.y);
    ctx.lineTo(atual.x, atual.y);
    ctx.stroke();
  }
  // As bolas fantasmas, com luz de cima como a bola de verdade.
  for (const { c, raio, idade } of pontos) {
    const rr = raio * (1 - idade * 0.35);
    const alfa = (1 - idade) * 0.5 * forca + 0.06 * forca;
    const g = ctx.createRadialGradient(c.x - rr * 0.35, c.y - rr * 0.35, rr * 0.1, c.x, c.y, rr);
    g.addColorStop(0, `rgba(255, 255, 255, ${alfa})`);
    g.addColorStop(1, `rgba(200, 207, 214, ${alfa * 0.5})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, rr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function desenharBola(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  x: number,
  y: number,
  h: number,
  t: number,
) {
  const r = RAIO_DA_BOLA * t;
  // Sombra no chão: menor e mais clara quanto mais alta a bola.
  const sombra = Math.max(0.35, 1 - h / 12);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.4 * sombra})`;
  if (elipse(ctx, proj, x + h * 0.25, y + h * 0.1, r * (1.2 + h * 0.04), 0, 14)) ctx.fill();
  const c = proj(x, y, h + r);
  const borda = proj(x + r, y, h + r);
  if (!c || !borda) return;
  const raio = Math.max(2.2, Math.abs(borda.x - c.x));
  const g = ctx.createRadialGradient(
    c.x - raio * 0.35,
    c.y - raio * 0.35,
    raio * 0.1,
    c.x,
    c.y,
    raio,
  );
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#c9cfd6");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c232b";
  ctx.beginPath();
  ctx.arc(c.x + raio * 0.15, c.y + raio * 0.1, raio * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

/** Uma tela inteira: fundo, torcida, campo, gols, jogadores e bola, e a luz por cima. */
/** O aviso em cima da falta (ou da vantagem), para ninguém se perguntar por que o jogo parou. */
function desenharAvisoDaFalta(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  { x, y, alfa, vantagem }: { x: number; y: number; alfa: number; vantagem: boolean },
  texto: string,
) {
  const p = proj(x, y, 2.6);
  if (!p) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alfa);
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const largura = ctx.measureText(texto).width + 18;
  ctx.fillStyle = vantagem ? "rgba(20, 92, 52, 0.94)" : "rgba(10, 16, 22, 0.92)";
  ctx.beginPath();
  ctx.roundRect(p.x - largura / 2, p.y - 11, largura, 22, 5);
  ctx.moveTo(p.x - 5, p.y + 10.5);
  ctx.lineTo(p.x, p.y + 17);
  ctx.lineTo(p.x + 5, p.y + 10.5);
  ctx.fill();
  ctx.fillStyle = vantagem ? "#f4f8f0" : "#ffd84a";
  ctx.fillText(texto, p.x, p.y + 0.5);
  ctx.restore();
}

function desenhar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  props: Props,
  estado: EstadoDaCamera,
  animador: Animador,
  daCena: QuadroDaCena | null,
  escuro: number,
  /** Texto enquanto os jogadores ficam prontos (já traduzido). */
  aviso: string,
  /** "Falta" e "Vantagem", já traduzidos. */
  textoDaFalta: readonly [string, string],
): boolean {
  const { anterior, atual, fracao, altura, cores, camera, escala = 1 } = props;
  const cam = cameraDoModo(camera, estado);
  const proj = projetor(cam, w, h);
  pxPorMetro = cam.foco * escalaDaTela(w, h);
  const ceu = ctx.createLinearGradient(0, 0, 0, h);
  ceu.addColorStop(0, "#0b1118");
  ceu.addColorStop(1, "#16212c");
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, w, h);
  desenharEstadio(ctx, proj, cores.casa.fundo, cores.fora.fundo, dprAtual);
  desenharCampo(ctx, proj);

  // Jogadores, gols e bola, do mais longe para o mais perto.
  const t = Math.min(2.4, 1 / escala);
  const porTime = atual.posicoes.length / 4;
  const figuras: Figura[] = [];
  const agora = performance.now();
  // Quanto dura o trecho entre os dois quadros (s): no motor em tempo real, um nono de segundo. Sem
  // isso, quem corria a 6 m/s aparecia a 0,6, e o jogador deslizava pela grama sem correr.
  const dt =
    anterior.tr !== undefined && atual.tr !== undefined
      ? Math.max(0.03, atual.tr - anterior.tr)
      : 1;
  const naTela = donoNaTela(props);
  const mistura = (i: number) => {
    const a = anterior.posicoes[i] ?? NaN;
    const b = atual.posicoes[i] ?? NaN;
    return Number.isNaN(a) ? b : a + (b - a) * fracao;
  };
  for (const a of daCena?.atores ?? []) {
    const p = proj(a.x, a.y, 0);
    if (!p) continue;
    figuras.push({
      i: a.i,
      x: a.x,
      y: a.y,
      prof: p.prof,
      lado: a.i >= porTime && a.i < ARBITROS ? "fora" : "casa",
      goleiro: a.i === 0 || a.i === porTime,
      comBola: false,
      vx: 0,
      vy: 0,
      arbitro: a.i >= ARBITROS,
      poseFixa: { anim: a.anim, quadro: 0, angulo: a.angulo, dx: 0, dy: 0 },
    });
  }
  // Na cena, a tempo de cada ator vai no quadro (convertido pela duração da animação na folha).
  const tempos = new Map(daCena?.atores.map((a) => [a.i, a]) ?? []);
  for (let i = 0; i < (daCena ? 0 : porTime * 2); i++) {
    // Posto em outro lugar pelo motor (não é corrida): aparece no lugar novo, sem deslizar.
    const salto = saltou(
      anterior.posicoes[i * 2] ?? NaN,
      anterior.posicoes[i * 2 + 1] ?? NaN,
      atual.posicoes[i * 2] ?? NaN,
      atual.posicoes[i * 2 + 1] ?? NaN,
    );
    if (salto) animador.surgir(i, atual, agora);
    const x = salto ? atual.posicoes[i * 2]! : mistura(i * 2);
    const y = salto ? atual.posicoes[i * 2 + 1]! : mistura(i * 2 + 1);
    if (Number.isNaN(x) || Number.isNaN(y)) continue;
    const p = proj(x, y, 0);
    if (!p) continue;
    const vx = salto ? 0 : (atual.posicoes[i * 2] ?? x) - (anterior.posicoes[i * 2] ?? x);
    const vy = salto ? 0 : (atual.posicoes[i * 2 + 1] ?? y) - (anterior.posicoes[i * 2 + 1] ?? y);
    figuras.push({
      i,
      x,
      y,
      prof: p.prof,
      lado: i < porTime ? "casa" : "fora",
      goleiro: i === 0 || i === porTime,
      comBola: naTela.dono === i,
      vx: Number.isNaN(vx) ? 0 : vx / dt,
      vy: Number.isNaN(vy) ? 0 : vy / dt,
    });
  }
  const [ax, ay] = anterior.bola;
  const [bx, by] = atual.bola;
  const bolaX = props.bola?.[0] ?? ax + (bx - ax) * fracao;
  const bolaY = props.bola?.[1] ?? ay + (by - ay) * fracao;
  if (!daCena) animador.atualizar(agora, props, figuras, [bolaX, bolaY]);
  // Uniformes: camisa e calção do time; o goleiro de cada time numa cor que não confunde.
  const gCasa = corDeGoleiro([cores.casa.fundo, cores.fora.fundo]);
  const gFora = corDeGoleiro([cores.casa.fundo, cores.fora.fundo], gCasa);
  const juiz = corDeArbitro([cores.casa.fundo, cores.fora.fundo, gCasa, gFora]);
  const uniforme = (lado: "casa" | "fora", goleiro: boolean, arbitro = false): Uniforme => {
    if (arbitro) return { camisa: juiz, calcao: "#15181c", meia: "#15181c" };
    const c = cores[lado];
    if (goleiro) {
      const g = lado === "casa" ? gCasa : gFora;
      return { camisa: g, calcao: "#1d232b", meia: g };
    }
    return { camisa: c.fundo, calcao: c.calcao ?? c.fundo, meia: c.calcao ?? c.fundo };
  };
  // As poses antes de desenhar: quadro com a bola já desenhada decide qual bola aparece.
  let esconderBola = false;
  const preparadas = new Map(
    figuras.map((f) => {
      const folha = folhaPintada(
        camera,
        f.goleiro && !f.arbitro ? "goleiro" : "linha",
        uniforme(f.lado, f.goleiro, f.arbitro),
      );
      if (!folha) return [f.i, null] as const;
      const ator = tempos.get(f.i);
      const bruta =
        f.poseFixa && ator
          ? {
              ...f.poseFixa,
              quadro: quadroDaCenaNaFolha(folha, ator.anim, ator.tempo, ator.repete),
            }
          : animador.pose(agora, f, [bolaX, bolaY], folha);
      const longe = daCena
        ? Infinity
        : Math.hypot(f.x + bruta.dx * t - bolaX, f.y + bruta.dy * t - bolaY);
      // Virado para a esquerda, a folha desenha a versão "Esq" (com outros quadros de bola).
      const px = f.x + bruta.dx * t;
      const py = f.y + bruta.dy * t;
      const pp = proj(px, py, 0);
      const frente = proj(px + Math.cos(bruta.angulo), py + Math.sin(bruta.angulo), 0);
      const direcao =
        pp && frente ? direcaoNaTela(Math.atan2(pp.y - frente.y, frente.x - pp.x)) : 0;
      const desenhada =
        direcao > 4 && COM_LADO.has(bruta.anim) && folha.anims[`${bruta.anim}Esq`]
          ? `${bruta.anim}Esq`
          : bruta.anim;
      const { pose, esconderBola: esconde } = umaBolaSo(
        bruta,
        longe,
        desenhada,
        !!daCena || f.comBola,
      );
      if (esconde) esconderBola = true;
      return [f.i, { folha, pose }] as const;
    }),
  );
  const itens: { prof: number; desenha: () => void }[] = figuras.map((f) => ({
    prof: f.prof,
    desenha: () => {
      const pronta = preparadas.get(f.i);
      if (pronta) {
        const alfa = f.poseFixa ? 1 : animador.opacidade(f.i, agora);
        if (alfa <= 0) return;
        if (alfa < 1) ctx.globalAlpha = alfa;
        desenharSprite(ctx, proj, f, pronta.pose, pronta.folha, t);
        ctx.globalAlpha = 1;
        return;
      }
      // Até as folhas ficarem prontas, ninguém aparece (antes aparecia o visual antigo).
    },
  }));
  const prontos = figuras.every((f) => preparadas.get(f.i));
  for (const lado of [0, 1] as const) {
    const p = proj(lado ? COMPRIMENTO : 0, MEIO_Y, 1);
    if (p)
      itens.push({
        prof: p.prof + 0.5,
        desenha: () => desenharGol(ctx, proj, lado, t),
      });
  }
  // Com o goleiro segurando na área, a bola fica nas mãos dele (na altura do peito), não no pé.
  const goleiroComBola = naTela.maos
    ? figuras.find((f) => f.goleiro && f.comBola && naAreaDoGoleiro(f))
    : undefined;
  // Levantando do chão com ela, a bola sobe junto (antes flutuava em cima dele).
  const doGoleiro = goleiroComBola ? preparadas.get(goleiroComBola.i)?.pose : undefined;
  const peito = doGoleiro?.anim === "levantar" ? 0.3 + 0.28 * doGoleiro.quadro : 1.15;
  const [bolaXv, bolaYv, alturaV] = goleiroComBola
    ? [goleiroComBola.x, goleiroComBola.y - 0.25, peito * TAMANHO_DOS_JOGADORES * t]
    : [bolaX, bolaY, altura];
  const pb = Number.isNaN(bolaXv) || daCena || esconderBola ? null : proj(bolaXv, bolaYv, 0);
  // Bola presa nas mãos do goleiro ou na cena não deixa rastro.
  if (pb && !goleiroComBola) animador.guardarBola(agora, bolaXv, bolaYv, alturaV);
  else animador.rastro = [];
  const rastro = animador.rastro;
  if (pb)
    itens.push({
      prof: pb.prof - 0.3,
      desenha: () => {
        desenharRastro(ctx, proj, rastro, t);
        desenharBola(ctx, proj, bolaXv, bolaYv, alturaV, t);
      },
    });
  itens.sort((a, b) => b.prof - a.prof);
  for (const it of itens) it.desenha();
  const falta = daCena ? null : animador.avisoDaFalta(agora);
  if (falta) desenharAvisoDaFalta(ctx, proj, falta, textoDaFalta[falta.vantagem ? 1 : 0]);

  // Luz dos refletores: claro no meio, escurece nas bordas.
  const luz = ctx.createRadialGradient(
    w / 2,
    h * 0.45,
    h * 0.2,
    w / 2,
    h * 0.5,
    Math.max(w, h) * 0.75,
  );
  luz.addColorStop(0, "rgba(255, 250, 230, 0.06)");
  luz.addColorStop(1, "rgba(0, 0, 0, 0.45)");
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, w, h);
  // Corte da cena para o pontapé inicial: a tela escurece e clareia.
  if (escuro > 0) {
    ctx.fillStyle = `rgba(4, 7, 10, ${Math.min(1, escuro)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (!prontos) {
    ctx.fillStyle = "rgba(4, 7, 10, 0.55)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f4f8f0";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(aviso, w / 2, h / 2);
    ctx.textAlign = "start";
  }
  return prontos;
}

/** O quadro da animação da cena, pelos segundos já tocados e a duração dela na folha. */
function quadroDaCenaNaFolha(
  folha: FolhaPintada,
  anim: string,
  tempo: number,
  repete: boolean,
): number {
  const a = folha.anims[anim];
  if (!a) return 0;
  const k = Math.floor((tempo / Math.max(0.1, a.duracao)) * a.quadros);
  return repete ? k % a.quadros : Math.min(a.quadros - 1, k);
}

/** Cor do juiz: a mais longe das camisas dos dois times e dos goleiros. */
function corDeArbitro(evitar: readonly string[]): string {
  const dist = (a: string, b: string) => {
    const [r1, g1, b1] = rgb(a);
    const [r2, g2, b2] = rgb(b);
    return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
  };
  return ["#15181c", "#f0d419", "#d6336c", "#3a8ee6"].sort(
    (a, b) =>
      Math.min(...evitar.map((e) => dist(b, e))) - Math.min(...evitar.map((e) => dist(a, e))),
  )[0]!;
}

export function Campo25D(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const estado = useRef<EstadoDaCamera>(estadoInicial());
  const animador = useRef(new Animador());
  const ultimo = useRef<number | null>(null);
  const tamanho = useRef({ w: 0, h: 0, dpr: 1 });
  const atuais = useRef(props);
  const jogadoresProntos = useRef(false);
  const avisoDeCarregando = useRef(t("Preparando os jogadores..."));
  const textoDaFalta = useRef<readonly [string, string]>([t("Falta"), t("Vantagem")]);
  const [prontos, setProntos] = useState(false);
  // A cena em andamento: quando começou, de onde os jogadores partiram e se o fim já foi avisado.
  const cena = useRef<{
    tipo: TipoDeCena | null;
    inicio: number;
    base: readonly number[];
    avisado: boolean;
    clarearDesde: number;
  }>({ tipo: null, inicio: 0, base: [], avisado: false, clarearDesde: -Infinity });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      tamanho.current = { w: r.width, h: r.height, dpr };
      el.width = Math.max(1, Math.round(r.width * dpr));
      el.height = Math.max(1, Math.round(r.height * dpr));
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const desenharAgora = useRef(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const p = atuais.current;
    const agora = performance.now();
    const dt = ultimo.current === null ? 1000 : Math.min(100, agora - ultimo.current);
    ultimo.current = agora;
    const c = cena.current;
    const tipo = p.cena?.tipo ?? null;
    if (tipo !== c.tipo) {
      // Acabou uma cena que corta para o jogo: a tela clareia a partir do escuro.
      if (c.tipo && c.tipo !== "intervalo" && c.tipo !== "fim") c.clarearDesde = agora;
      c.tipo = tipo;
      c.inicio = agora;
      c.base = [...p.atual.posicoes];
      c.avisado = false;
    }
    // Enquanto os jogadores não ficam prontos, a cena espera para começar.
    if (tipo && !jogadoresProntos.current) c.inicio = agora;
    let daCena: QuadroDaCena | null = null;
    if (tipo) {
      const porTime = p.atual.posicoes.length / 4;
      daCena = quadroDaCena(tipo, agora - c.inicio, c.base, porTime, p.cena?.vencedor ?? null);
      if (daCena.acabou && !c.avisado && DURACAO_DA_CENA[tipo] < Infinity) {
        c.avisado = true;
        const onFim = p.cena?.onFim;
        if (onFim) window.setTimeout(onFim, 0);
      }
    }
    const { anterior, atual, fracao } = p;
    const foco: [number, number] = daCena
      ? [daCena.foco[0], daCena.foco[1]]
      : p.bola
        ? [p.bola[0], p.bola[1]]
        : [
            anterior.bola[0] + (atual.bola[0] - anterior.bola[0]) * fracao,
            anterior.bola[1] + (atual.bola[1] - anterior.bola[1]) * fracao,
          ];
    // No motor em tempo real a câmera sabe do chute e corre para o gol junto com ele.
    let chute = false;
    if (!daCena && p.gestos && anterior.tr !== undefined && atual.tr !== undefined) {
      const gol = golNoLance(p.gestos, anterior.tr + (atual.tr - anterior.tr) * fracao);
      const passo = Math.max(0.03, atual.tr - anterior.tr);
      const vx = atual.bola[0] - anterior.bola[0];
      const vy = atual.bola[1] - anterior.bola[1];
      // Bola reposta em outro lugar não é velocidade.
      const v: [number, number] = Math.hypot(vx, vy) > 7 ? [0, 0] : [vx / passo, vy / passo];
      [foco[0], foco[1]] = focoDaCamera(foco, v, gol);
      chute = gol !== null;
    }
    estado.current = seguir(estado.current, foco, p.perigo, dt, daCena?.zoom, chute);
    const { w, h, dpr } = tamanho.current;
    if (!w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dprAtual = dpr;
    const clareando = 1 - (agora - c.clarearDesde) / 500;
    const escuro = daCena ? daCena.escuro : Math.max(0, clareando);
    const prontos = desenhar(
      ctx,
      w,
      h,
      p,
      estado.current,
      animador.current,
      daCena,
      escuro,
      avisoDeCarregando.current,
      textoDaFalta.current,
    );
    if (prontos !== jogadoresProntos.current) {
      jogadoresProntos.current = prontos;
      setProntos(prontos);
    }
  });

  // Desenha a cada renderização (o ao vivo renderiza a cada quadro da animação).
  useLayoutEffect(() => {
    atuais.current = props;
    desenharAgora.current();
  });

  // Na cena, a partida pode estar parada (entrada, intervalo, fim): a tela anima sozinha. O
  // mesmo enquanto os jogadores ficam prontos.
  const tipoDaCena = props.cena?.tipo ?? null;
  useEffect(() => {
    if (!tipoDaCena && prontos) return;
    let quadro = 0;
    const passo = () => {
      desenharAgora.current();
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [tipoDaCena, prontos]);

  return <canvas ref={canvas} className="block h-full w-full rounded-md" />;
}
