/**
 * Motor em tempo real (17p), etapa 1: a física. Jogadores com aceleração e velocidade máxima de
 * verdade, vindas dos sub-atributos (pique e aceleração), e a bola com gravidade, resistência do
 * ar, efeito, quique e atrito na grama. Tudo em metros, segundos e passos de 0,1 s. Sem sorteio:
 * a sorte entra nas decisões (etapa 2), sempre pelo `Rng`.
 */

/** Duração de cada passo do motor em tempo real (s). */
export const PASSO = 0.1;
export const GRAVIDADE = 9.81;

/** Ponto ou vetor no plano do campo. */
export interface Vetor {
  x: number;
  y: number;
}

/** Velocidade máxima (m/s) pelo pique (0 a 100): de 6,4 (bem lento) a 9,6 (os mais rápidos). */
export function velocidadeMaxima(pique: number): number {
  return 6.4 + (3.2 * limitar(pique, 0, 100)) / 100;
}

/** Aceleração máxima (m/s²) pela aceleração (0 a 100): de 3 a 6,5. */
export function aceleracaoMaxima(aceleracao: number): number {
  return 3 + (3.5 * limitar(aceleracao, 0, 100)) / 100;
}

/** O ritmo pedido ao jogador: parado, andando, trotando, correndo ou no pique (o máximo dele). */
export type Ritmo = "parado" | "andar" | "trote" | "correr" | "pique";

/** Velocidade de cada ritmo (m/s); o pique é a velocidade máxima de cada um. */
export const VELOCIDADE_DO_RITMO: Readonly<Record<Exclude<Ritmo, "pique">, number>> = {
  parado: 0,
  andar: 1.5,
  trote: 3.5,
  correr: 6,
};

/** O corpo de um jogador no motor: onde está, para onde vai e como corre. */
export interface Corpo {
  pos: Vetor;
  vel: Vetor;
  /** Velocidade máxima (m/s) e aceleração máxima (m/s²), já calculadas pelos atributos. */
  maxima: number;
  aceleracao: number;
  /**
   * Energia de 1 (inteiro) a 0 (esgotado). Cansado, corre e arranca menos. Sem ela, o corpo não
   * cansa (testes de física pura).
   */
  energia?: number;
}

/**
 * A partida de 10 minutos vale 90 do relógio: o cansaço corre na escala do relógio, para o ala
 * que sobe e desce o jogo inteiro chegar ao fim cansado como num jogo de verdade.
 */
export const ESCALA_DO_RELOGIO = 9;

/**
 * Quanto a energia pesa na velocidade máxima e na aceleração. Até 40% de energia a queda é suave;
 * abaixo disso o jogador está esgotado e cai de vez (sem energia nenhuma: 65% e 75%).
 */
export const fatorDoCansaco = (energia = 1) => ({
  velocidade: 0.8 + 0.2 * energia - 0.15 * Math.max(0, 1 - energia / 0.4),
  aceleracao: 0.75 + 0.25 * energia,
  /**
   * A técnica do cansado: abaixo de 60% de energia, o passe, o domínio, o drible e o desarme
   * perdem até 15% (antes o cansaço só tirava velocidade, e pressionar o jogo todo não custava).
   */
  tecnica: 0.85 + 0.15 * Math.min(1, energia / 0.6),
});

/**
 * Gasta (ou recupera) a energia de um passo, pela velocidade em que o corpo está: andar quase não
 * gasta, trotar gasta aos poucos, o pique gasta muito (cresce com o quadrado). O fôlego diminui o gasto; a
 * recuperação devolve energia quando ele para ou anda.
 */
/**
 * `escala` (nas funções abaixo): metros de verdade por metro do quadro. O coletivo em campo reduzido
 * roda no quadro de 105 × 68, e a física continua em metros de verdade (velocidade, atrito, ar).
 */
export function cansar(
  c: Corpo,
  folego: number,
  recuperacao: number,
  dt = PASSO,
  escala = 1,
  /** O esforço da tática do time (pressão e bloco alto gastam mais; bloco baixo, menos). */
  esforco = 1,
): void {
  if (c.energia === undefined) return;
  const v = Math.hypot(c.vel.x, c.vel.y) * escala;
  // Trotar gasta aos poucos; o pique (acima de 4 m/s) gasta muito, crescendo com o quadrado.
  const trote = Math.max(0, v - 2);
  const pique = Math.max(0, v - 4);
  const gasto =
    (2e-5 + 7e-5 * trote + 2.5e-5 * pique * pique) * (1.4 - (0.8 * folego) / 100) * esforco;
  const recupera = v < 1.6 ? 1.2e-5 * (0.5 + recuperacao / 100) : 0;
  c.energia = Math.max(0, Math.min(1, c.energia - ESCALA_DO_RELOGIO * (gasto - recupera) * dt));
}

/**
 * Um passo do jogador rumo a `alvo` no ritmo pedido: acelera até a velocidade do ritmo (limitada
 * pela máxima dele), freia para chegar sem passar do ponto e muda de direção com a aceleração que
 * tem (quem é mais lento para arrancar também demora mais para virar).
 */
export function moverCorpo(
  c: Corpo,
  alvo: Vetor,
  /** O ritmo, ou a velocidade pedida (m/s de verdade). */
  ritmo: Ritmo | number,
  dt = PASSO,
  escala = 1,
): void {
  const dx = alvo.x - c.pos.x;
  const dy = alvo.y - c.pos.y;
  const d = Math.hypot(dx, dy);
  const cansaco = fatorDoCansaco(c.energia);
  const maxima = c.maxima * cansaco.velocidade;
  const aceleracao = c.aceleracao * cansaco.aceleracao;
  const desejada =
    ritmo === "pique"
      ? maxima
      : Math.min(
          maxima,
          (typeof ritmo === "number" ? ritmo : VELOCIDADE_DO_RITMO[ritmo]) / escala,
        );
  // Para chegar sem passar: não vai mais rápido do que dá para frear no que falta.
  const frear = Math.sqrt(2 * aceleracao * d);
  const v = d < 0.05 ? 0 : Math.min(desejada, frear);
  const ax = d < 0.05 ? -c.vel.x / dt : ((dx / d) * v - c.vel.x) / dt;
  const ay = d < 0.05 ? -c.vel.y / dt : ((dy / d) * v - c.vel.y) / dt;
  // Frear é mais fácil que arrancar (1,2 vezes a aceleração).
  const acelerando = ax * c.vel.x + ay * c.vel.y > 0;
  const limite = aceleracao * (acelerando ? 1 : 1.2);
  const a = Math.hypot(ax, ay);
  const k = a > limite ? limite / a : 1;
  c.vel.x += ax * k * dt;
  c.vel.y += ay * k * dt;
  const sv = Math.hypot(c.vel.x, c.vel.y);
  if (sv > maxima) {
    c.vel.x *= maxima / sv;
    c.vel.y *= maxima / sv;
  }
  c.pos.x += c.vel.x * dt;
  c.pos.y += c.vel.y * dt;
}

/** A bola: posição com altura, velocidade e efeito (giro em torno do eixo vertical, rad/s). */
export interface Bola {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  efeito: number;
}

/** Resistência do ar (por metro), atrito de rolar na grama (m/s²) e quique. */
export const AR = 0.012;
export const ATRITO_NA_GRAMA = 1.1;
export const QUIQUE = 0.55;
/** Quanto o efeito curva a bola no ar (Magnus), por rad/s, em m/s². */
export const CURVA_DO_EFEITO = 0.035;

/**
 * Um passo da bola: no ar, gravidade, ar e a curva do efeito; no chão, quica (perdendo energia)
 * e rola com o atrito da grama até parar.
 */
export function moverBola(b: Bola, dt = PASSO, escala = 1): void {
  // Subdivide o passo para o quique e a curva saírem precisos.
  const partes = 4;
  const h = dt / partes;
  for (let i = 0; i < partes; i++) {
    // A altura fica em metros de verdade; o chão, no quadro.
    const v = Math.hypot(b.vx * escala, b.vy * escala, b.vz);
    if (b.z > 0 || b.vz > 0) {
      // No ar.
      const arrasto = AR * v;
      b.vx -= b.vx * arrasto * h;
      b.vy -= b.vy * arrasto * h;
      b.vz -= (b.vz * arrasto + GRAVIDADE) * h;
      // O efeito empurra para o lado, perpendicular à direção no chão.
      const vh = Math.hypot(b.vx, b.vy);
      if (vh > 0.1 && b.efeito !== 0) {
        const f = CURVA_DO_EFEITO * b.efeito * h;
        const nx = -b.vy / vh;
        const ny = b.vx / vh;
        b.vx += nx * f * vh;
        b.vy += ny * f * vh;
      }
      b.efeito *= 1 - 0.3 * h;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.z += b.vz * h;
      if (b.z <= 0) {
        b.z = 0;
        // Quica e perde parte da velocidade no chão também.
        b.vz = -b.vz * QUIQUE;
        b.vx *= 0.85;
        b.vy *= 0.85;
        if (b.vz < 0.6) b.vz = 0;
      }
    } else {
      // Rolando: o atrito tira velocidade até parar.
      const vh = Math.hypot(b.vx, b.vy);
      const atrito = ATRITO_NA_GRAMA / escala;
      if (vh <= atrito * h) {
        b.vx = 0;
        b.vy = 0;
      } else {
        const k = (vh - atrito * h) / vh;
        b.vx *= k;
        b.vy *= k;
      }
      b.efeito = 0;
      b.x += b.vx * h;
      b.y += b.vy * h;
    }
  }
}

/**
 * Velocidade de saída de um passe rasteiro para a bola chegar a `distancia` metros ainda com
 * `chegada` m/s (a força certa para o companheiro dominar).
 */
export function forcaDoPasseRasteiro(distancia: number, chegada = 3, escala = 1): number {
  return Math.sqrt(chegada * chegada + 2 * ATRITO_NA_GRAMA * distancia * escala) / escala;
}

/**
 * Bola pelo alto de `de` até cair em `para` depois de `tempo` segundos de voo (lançamento,
 * cruzamento): a velocidade de saída, já descontando a resistência do ar pela distância.
 */
export function bolaPeloAlto(de: Vetor, para: Vetor, tempo: number): Bola {
  const dx = para.x - de.x;
  const dy = para.y - de.y;
  const d = Math.hypot(dx, dy);
  // O ar freia a bola: sai um pouco mais forte para chegar no ponto.
  const correcao = 1 + (AR * d) / 2;
  const vh = (d / tempo) * correcao;
  return {
    x: de.x,
    y: de.y,
    z: 0,
    vx: d ? (dx / d) * vh : 0,
    vy: d ? (dy / d) * vh : 0,
    // O ar também encurta o voo: sobe um pouco mais para ficar no ar o tempo pedido.
    vz: ((GRAVIDADE * tempo) / 2) * (1 + (AR * vh * tempo) / 3),
    efeito: 0,
  };
}

/** Quanto tempo um corpo leva para chegar a um ponto, saindo da velocidade atual (estimativa). */
export function tempoAte(c: Corpo, alvo: Vetor): number {
  const d = Math.hypot(alvo.x - c.pos.x, alvo.y - c.pos.y);
  const v0 = Math.max(0, (c.vel.x * (alvo.x - c.pos.x) + c.vel.y * (alvo.y - c.pos.y)) / (d || 1));
  // Arranca até a máxima e segue nela.
  const tAcel = (c.maxima - v0) / c.aceleracao;
  const dAcel = v0 * tAcel + (c.aceleracao * tAcel * tAcel) / 2;
  if (d <= dAcel) {
    const a = c.aceleracao / 2;
    return (-v0 + Math.sqrt(v0 * v0 + 4 * a * d)) / (2 * a);
  }
  return tAcel + (d - dAcel) / c.maxima;
}

function limitar(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

/** Até essa altura (m) o jogador alcança a bola (com o pé, o peito ou a cabeça). */
export const ALCANCE_DE_ALTURA = 2.2;

/**
 * Onde e quando o jogador consegue chegar à bola: segue a bola no futuro, passo a passo, e acha o
 * primeiro ponto em que ele chega antes dela (ou junto). É o que decide as corridas: a bola em
 * profundidade, a sobra, o lançamento. Devolve null se não alcança dentro do horizonte.
 */
export function interceptacao(
  c: Corpo,
  bola: Bola,
  horizonte = 5,
  escala = 1,
): { tempo: number; ponto: Vetor } | null {
  const b = { ...bola };
  for (let t = PASSO; t <= horizonte + 1e-9; t += PASSO) {
    moverBola(b, PASSO, escala);
    if (b.z > ALCANCE_DE_ALTURA) continue;
    const ponto = { x: b.x, y: b.y };
    if (tempoAte(c, ponto) <= t) return { tempo: t, ponto };
  }
  return null;
}

/** Quem chega primeiro à bola entre vários (o índice na lista) e onde; null se ninguém chega. */
export function quemChegaPrimeiro(
  corpos: readonly Corpo[],
  bola: Bola,
  horizonte = 5,
  escala = 1,
): { indice: number; tempo: number; ponto: Vetor } | null {
  let melhor: { indice: number; tempo: number; ponto: Vetor } | null = null;
  corpos.forEach((c, indice) => {
    const r = interceptacao(c, bola, horizonte, escala);
    if (r && (!melhor || r.tempo < melhor.tempo)) melhor = { indice, ...r };
  });
  return melhor;
}

/** O corpo de um jogador pelos sub-atributos de velocidade (0 a 100). */
export function corpoDoJogador(pos: Vetor, pique: number, aceleracao: number): Corpo {
  return {
    pos: { ...pos },
    vel: { x: 0, y: 0 },
    maxima: velocidadeMaxima(pique),
    aceleracao: aceleracaoMaxima(aceleracao),
  };
}
