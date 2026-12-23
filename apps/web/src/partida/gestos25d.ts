/**
 * Os gestos da partida em tempo real na 2.5D: o motor diz quem toca na bola, onde e em que instante
 * (`GestoTR`), e aqui sai a pose de cada jogador naquele instante: a perna arma antes do chute, o
 * corpo sobe antes da cabeçada, o goleiro reage, voa, cai e levanta.
 *
 * O tempo é o da ação (segundos do motor), não o do relógio da tela: se o jogo passa mais rápido ou
 * para numa placa, os gestos acompanham.
 */
import { COMPRIMENTO, LARGURA, type GestoTR, type TipoDeGesto } from "@newbras/engine";

/** A pose de um gesto num instante. */
export interface PoseDoGesto {
  anim: string;
  /** Andamento da animação, de 0 a 1. */
  prog: number;
  /** Para onde o corpo olha (ângulo no campo). */
  angulo: number;
  /** Altura do corpo no ar (m). */
  dz: number;
  /** De 0 a 1: quanto o corpo já foi até o ponto do toque. */
  encosta: number;
  /**
   * O corpo está estendido na linha do gol, para este lado do campo (-1 ou 1). A folha só tem o voo
   * visto de frente: a tela gira esse desenho até ele apontar para onde o goleiro se joga.
   */
  plano?: -1 | 1;
  /** De 0 a 1, no voo: quanto a mão já foi para o ponto do toque. */
  mao?: number;
  gesto: GestoTR;
}

/** Quanto cada gesto começa antes do toque e termina depois (s), e em que ponto da folha ele cai. */
const TEMPO: Readonly<
  Record<string, { anim: string; antes: number; depois: number; toque: number }>
> = {
  passe: { anim: "passe", antes: 0.24, depois: 0.28, toque: 0.5 },
  chute: { anim: "chute", antes: 0.36, depois: 0.4, toque: 0.5 },
  lateral: { anim: "lateral", antes: 0.5, depois: 0.35, toque: 0.72 },
  cabeceio: { anim: "cabeceio", antes: 0.4, depois: 0.42, toque: 0.5 },
  disputa: { anim: "cabeceioDisputa", antes: 0.38, depois: 0.42, toque: 0.5 },
  dominio: { anim: "dominio", antes: 0.18, depois: 0.22, toque: 0.35 },
  desarme: { anim: "dividida", antes: 0.22, depois: 0.4, toque: 0.4 },
  carrinho: { anim: "carrinho", antes: 0.34, depois: 0.75, toque: 0.45 },
  desarmado: { anim: "tropeco", antes: 0.02, depois: 0.75, toque: 0.1 },
  driblado: { anim: "tropeco", antes: 0.06, depois: 0.8, toque: 0.15 },
  drible: { anim: "drible", antes: 0.2, depois: 0.45, toque: 0.3 },
  barreira: { anim: "barreira", antes: 0.42, depois: 0.42, toque: 0.6 },
  bloqueio: { anim: "carrinho", antes: 0.28, depois: 0.7, toque: 0.45 },
  reposicao: { anim: "gArremesso", antes: 0.45, depois: 0.35, toque: 0.6 },
  chutao: { anim: "gChutao", antes: 0.5, depois: 0.4, toque: 0.55 },
};

const DO_GOLEIRO: ReadonlySet<TipoDeGesto> = new Set<TipoDeGesto>([
  "mergulho",
  "agarra",
  "agarra-alto",
  "rasteira",
  "espalma",
  "saida",
]);

/** Quanto tempo o goleiro leva para levantar, no fim do gesto (s). */
const LEVANTAR = 0.45;
/** Antes de sair do lugar, ele já está flexionado, pronto para pular (s). */
const FLEXIONA = 0.22;
/** Até onde as mãos chegam com os braços esticados para cima, sem sair do chão (m). */
const ALCANCE_NO_SALTO = 2.1;
/** O salto do goleiro dura no máximo isso até a bola (s); com mais tempo, antes ele dá passos. */
const SALTO = 0.42;

/** Quando o gesto começa e acaba na tela (s da partida). */
export function duracaoDoGesto(g: GestoTR): { inicio: number; fim: number } {
  if (DO_GOLEIRO.has(g.tipo)) {
    const desde = g.desde ?? g.t - (g.tipo === "saida" ? 0.05 : 0.3);
    return { inicio: desde - FLEXIONA, fim: Math.max(g.ate ?? g.t + 0.5, g.t + 0.3) };
  }
  const k = TEMPO[g.tipo]!;
  return { inicio: g.t - k.antes, fim: g.t + k.depois };
}

/**
 * O gesto de um jogador nesse instante: entre os que estão acontecendo, o do toque mais próximo (o
 * domínio dá lugar ao passe que vem em seguida). Defesa do goleiro só cede para outra defesa.
 */
export function gestoAgora(gestos: readonly GestoTR[], i: number, t: number): GestoTR | null {
  let melhor: GestoTR | null = null;
  let distancia = Infinity;
  for (const g of gestos) {
    if (g.i !== i) continue;
    const { inicio, fim } = duracaoDoGesto(g);
    if (t < inicio || t > fim) continue;
    const d = Math.abs(g.t - t) - (DO_GOLEIRO.has(g.tipo) ? 0.5 : 0);
    if (d <= distancia) {
      distancia = d;
      melhor = g;
    }
  }
  return melhor;
}

/**
 * O gol que está em jogo neste instante: há um chute (ou cabeçada) indo nele, ou o goleiro está no
 * meio de uma defesa. A câmera corre para lá.
 */
export function golNoLance(gestos: readonly GestoTR[], t: number): [number, number] | null {
  for (let k = gestos.length - 1; k >= 0; k--) {
    const g = gestos[k]!;
    if (g.t < t - 3) break;
    if ((g.tipo === "chute" || g.tipo === "cabeceio") && g.para) {
      const x = g.para.x;
      const noGol = (x <= 0.5 || x >= COMPRIMENTO - 0.5) && Math.abs(g.para.y - LARGURA / 2) < 9;
      if (noGol && t > g.t - 0.35 && t < g.t + 1.3) return [x < 50 ? 0 : COMPRIMENTO, LARGURA / 2];
    } else if (DO_GOLEIRO.has(g.tipo)) {
      const { inicio, fim } = duracaoDoGesto(g);
      if (t >= inicio && t <= fim) return [g.x < 50 ? 0 : COMPRIMENTO, LARGURA / 2];
    }
  }
  return null;
}

/** Subida e descida do corpo em torno do toque: 1 no instante dele, 0 com os pés no chão. */
function arco(t: number, toque: number, subida: number, descida: number): number {
  const f = t < toque ? (toque - t) / subida : (t - toque) / descida;
  return f >= 1 ? 0 : 1 - f * f;
}

const suave = (n: number) => {
  const f = Math.max(0, Math.min(1, n));
  return f * f * (3 - 2 * f);
};

/** A que altura a cabeça de um jogador de pé alcança a bola (m). */
const CABECA = 1.65;

const limita = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/**
 * A pose do gesto no instante `t`. `x`, `y`: onde o jogador está; `campo`: ângulo do meio-campo;
 * `bola`: onde ela está agora (o goleiro que se prepara olha para ela, não para onde vai tocar nela,
 * que pode estar ao lado ou atrás dele).
 */
export function poseDoGesto(
  g: GestoTR,
  t: number,
  x: number,
  y: number,
  campo: number,
  outro?: { x: number; y: number },
  bola?: readonly [number, number],
): PoseDoGesto {
  const paraPonto = Math.atan2(g.y - y, g.x - x);
  if (DO_GOLEIRO.has(g.tipo)) {
    const longe = bola && Math.hypot(bola[0] - x, bola[1] - y) > 2;
    const olhar = longe ? Math.atan2(bola[1] - y, bola[0] - x) : campo;
    return poseDoGoleiro(g, t, campo, olhar, outro, { x, y });
  }
  const k = TEMPO[g.tipo]!;
  const prog =
    t < g.t
      ? k.toque * limita(1 - (g.t - t) / k.antes, 0, 1)
      : k.toque + (1 - k.toque) * limita((t - g.t) / k.depois, 0, 1);
  const angulo = outro
    ? Math.atan2(outro.y - y, outro.x - x)
    : g.para
      ? Math.atan2(g.para.y - y, g.para.x - x)
      : paraPonto;
  const pula = g.tipo === "cabeceio" || g.tipo === "disputa";
  // A bola alta pede salto maior; a baixa, só um pulinho. A barreira salta junto, uns 40 cm.
  const dz =
    g.tipo === "barreira"
      ? 0.42 * arco(t, g.t, 0.3, 0.3)
      : pula
        ? limita(g.z - CABECA, 0.12, 0.7) *
          (g.tipo === "disputa" ? 0.85 : 1) *
          arco(t, g.t, 0.3, 0.32)
        : 0;
  return {
    anim: k.anim,
    prog,
    // Quem disputa no alto olha a bola.
    angulo: g.tipo === "disputa" ? paraPonto : angulo,
    dz,
    encosta: arco(t, g.t, k.antes, Math.min(0.35, k.depois)),
    gesto: g,
  };
}

/**
 * Quem agarrou no chão levanta abraçado com ela: encolhido no chão e, depois, agachado com ela no
 * peito. A folha de levantar não tem bola, e ela ficava solta na altura do ombro.
 */
function levantaComABola(prog: number): { anim: string; prog: number } {
  return prog < 0.5 ? { anim: "gSaida", prog: 0.7 } : { anim: "gSalto", prog: 0.9 };
}

/** Os quadros da folha do goleiro: pronto, sai, estica (o toque), cai e fica. */
function poseDoGoleiro(
  g: GestoTR,
  t: number,
  campo: number,
  olhar: number,
  outro: { x: number; y: number } | undefined,
  eu: { x: number; y: number },
): PoseDoGesto {
  const { fim } = duracaoDoGesto(g);
  const voa = g.tipo === "mergulho";
  const caiu = voa || g.tipo === "rasteira";
  const desde = g.desde ?? g.t - 0.3;
  const salta = Math.max(desde, g.t - (voa ? SALTO : 0.3));
  const base = { gesto: g, encosta: 0, dz: 0 };
  // Antes de saltar: flexionado, de frente para a bola, e em passos de lado se tem tempo.
  if (t < salta)
    return t < desde || !g.lado
      ? { ...base, anim: "gMergulhoEsq", prog: 0.1, angulo: olhar }
      : { ...base, anim: "gLateral", prog: ((t - desde) / 0.34) % 1, angulo: campo };
  const paraOLado = g.lado ? (g.lado * Math.PI) / 2 : campo;
  // Sem a bola nas mãos, cai e já começa a levantar (os quadros do chão da folha têm a bola): o
  // corpo está estendido para onde ele se jogou e, de pé, volta a olhar o campo.
  const levanta = g.segura ? Math.max(g.t + 0.2, fim - LEVANTAR) : g.t + 0.3;
  if (caiu && t > levanta) {
    const prog = limita((t - levanta) / Math.max(0.1, fim - levanta), 0, 1);
    if (g.segura) return { ...base, ...levantaComABola(prog), angulo: campo };
    return { ...base, anim: "levantar", prog, angulo: prog < 0.55 && voa ? paraOLado : campo };
  }
  if (g.tipo === "saida" && t > Math.max(g.t + 0.15, fim - LEVANTAR)) {
    const prog = limita(1 - (fim - t) / LEVANTAR, 0, 1);
    if (g.segura) return { ...base, ...levantaComABola(prog), angulo: campo };
    return { ...base, anim: "levantar", prog, angulo: campo };
  }
  const f = (t - salta) / Math.max(0.05, g.t - salta);
  // Um quinto do andamento por quadro: sai do chão, estica (e fica esticado até a bola), cai. Se
  // agarrou, a bola já está nas mãos dele a partir do toque.
  const estica = g.t + (g.segura ? 0 : 0.16);
  const prog = f < 0.42 ? 0.3 : t < estica ? 0.5 : t < g.t + 0.34 ? 0.7 : 0.9;
  // Bola por cima da cabeça: salta com os dois braços esticados.
  const salto = g.tipo === "agarra-alto" || (g.tipo === "espalma" && g.z > 1.6);
  const alto = voa
    ? limita(g.z - 0.45, 0.08, 1.15)
    : salto
      ? limita(g.z - ALCANCE_NO_SALTO, 0.12, 0.7)
      : 0;
  const dz = alto * arco(t, g.t, Math.max(0.12, g.t - salta), 0.3);
  if (caiu && g.lado)
    return {
      ...base,
      mao: t < g.t ? suave((t - salta) / Math.max(0.08, g.t - salta)) : 1 - suave((t - g.t) / 0.45),
      anim: voa ? "gMergulhoEsq" : "gRasteira",
      plano: g.lado,
      angulo: campo,
      // Sem segurar, fica no quadro esticado até tocar o chão.
      prog: g.segura ? prog : Math.min(prog, 0.5),
      dz,
    };
  const anims: Partial<Record<TipoDeGesto, string>> = {
    mergulho: "gMergulhoEsq",
    agarra: "gAgarra",
    "agarra-alto": "gAgarraAlto",
    rasteira: "gRasteira",
    espalma: "gEspalma",
    saida: "gSaida",
  };
  const deFrente = g.tipo === "agarra" || g.tipo === "espalma" || voa;
  const angulo = outro ? Math.atan2(outro.y - eu.y, outro.x - eu.x) : deFrente ? campo : olhar;
  if (salto) {
    // No ar ele vira para onde vai tocar nela (e não segue a bola que já passou).
    const px = g.x - eu.x;
    const py = g.y - eu.y;
    const paraOToque = Math.hypot(px, py) > 0.6 ? Math.atan2(py, px) : campo;
    return {
      ...base,
      anim: "gSalto",
      // Sem a bola, fica esticado enquanto está no ar e pousa agachado (o quadro do pouso tem a bola).
      prog: g.segura ? prog : t < g.t + 0.24 ? Math.min(prog, 0.5) : 0.1,
      angulo: paraOToque,
      dz,
      encosta: arco(t, g.t, 0.3, 0.35),
    };
  }
  return { ...base, anim: anims[g.tipo]!, prog, angulo, dz };
}
