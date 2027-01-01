/** A bola da partida em 3D: solta de verdade, com peso, ar, efeito, quique e atrito na grama. */
import { CHAO, type Chao } from "./piso3d";
import { type V3 } from "./vetor";

export const PASSO = 0.01;
export const RAIO = 0.11;
/** Os gols: linhas em x = 52,5 e x = -52,5, com o centro em y = 0. As laterais ficam em y = ±34. */
export const LINHA = 52.5;
export const LATERAL = 34;
/** As placas de publicidade, a esta distância das linhas: a bola que sai bate nelas. */
export const PLACAS = 4;
export const TRAVE = 3.66;
export const TRAVESSAO = 2.44;
const G = 9.81;
const ARRASTO = 0.0105;
const RAIO_DA_TRAVE = 0.06;
/** A rede: o fundo do gol, a altura da vara de trás, o caimento do teto e até quanto o pano estica (m). */
const FUNDO = 2.1;
const DE_TRAS = 1.7;
const CAIMENTO = (TRAVESSAO - DE_TRAS) / FUNDO;
const ESTICA = 0.85;

export interface EstadoDaBola {
  p: V3;
  v: V3;
  /** Efeito: giro em torno do eixo vertical (curva) e para a frente (cai antes), em rad/s. */
  curva: number;
  mergulho: number;
  /** Entrou no gol: a rede a segura por dentro. */
  dentro?: boolean;
  /** O gramado de hoje (sem ele, o seco). */
  chao?: Chao;
}

/** Um passo da bola. Devolve o que ela bateu, se bateu. */
export function andarBola(b: EstadoDaBola, dt = PASSO): "trave" | "rede" | null {
  const { p, v, chao = CHAO.seco } = b;
  const vel = Math.hypot(v.x, v.y, v.z);
  const noAr = p.z > RAIO + 0.005 || v.z > 0.05;
  const k = ARRASTO * vel;
  v.x -= v.x * k * dt;
  v.y -= v.y * k * dt;
  if (noAr) {
    v.z -= (G + v.z * k) * dt;
    // A curva empurra de lado; o giro para a frente empurra para baixo.
    const h = Math.hypot(v.x, v.y);
    if (h > 1) {
      const m = 0.0052 * b.curva * dt;
      const [vx, vy] = [v.x, v.y];
      v.x -= vy * m;
      v.y += vx * m;
      v.z -= 0.0052 * b.mergulho * h * dt;
    }
  } else {
    // Rolando: a grama segura, mais quanto mais devagar ela vai em proporção.
    const h = Math.hypot(v.x, v.y);
    if (h > 0) {
      const freio = Math.min(h, (0.75 + 0.16 * h) * chao.segura * dt);
      v.x -= (v.x / h) * freio;
      v.y -= (v.y / h) * freio;
    }
    v.z = 0;
    p.z = RAIO;
  }
  const antes = { x: p.x, y: p.y, z: p.z };
  p.x += v.x * dt;
  p.y += v.y * dt;
  p.z += v.z * dt;
  if (p.z < RAIO) {
    p.z = RAIO;
    if (v.z < -0.7) {
      v.z = -v.z * chao.quica;
      v.x *= chao.guarda;
      v.y *= chao.guarda;
      b.curva *= 0.6;
      b.mergulho *= 0.3;
    } else v.z = 0;
  }
  return bater(b, antes);
}

/** Trave, travessão, rede e placas. As contas são do gol da direita; o da esquerda é o espelho. */
function bater(b: EstadoDaBola, antes: V3): "trave" | "rede" | null {
  if (Math.abs(b.p.x) < LINHA - 1) {
    b.dentro = false;
    naPlaca(b, antes);
    return null;
  }
  if (b.p.x > 0) return noGol(b, antes);
  const lado = (q: V3) => (q.x = -q.x);
  [b.p, b.v].forEach(lado);
  const r = noGol(b, { ...antes, x: -antes.x });
  [b.p, b.v].forEach(lado);
  return r;
}

/** A bola que saiu de campo bate na placa e morre por ali. */
function naPlaca({ p, v }: EstadoDaBola, antes: V3) {
  if (p.z > 1) return;
  const y = LATERAL + PLACAS;
  if (Math.abs(p.y) > y && Math.abs(antes.y) <= y) {
    p.y = Math.sign(p.y) * y;
    v.y *= -0.3;
    v.x *= 0.6;
  }
}

function noGol(b: EstadoDaBola, antes: V3): "trave" | "rede" | null {
  const { p, v } = b;
  naPlaca(b, antes);
  if (p.x > LINHA + PLACAS && antes.x <= LINHA + PLACAS && p.z < 1) {
    p.x = LINHA + PLACAS;
    v.x *= -0.3;
    v.y *= 0.6;
  }
  if (p.x > LINHA + 3.2) return null;
  const alcance = RAIO + RAIO_DA_TRAVE;
  const rebate = (nx: number, ny: number, nz: number) => {
    const n = Math.hypot(nx, ny, nz) || 1;
    const vn = (v.x * nx + v.y * ny + v.z * nz) / n;
    if (vn >= 0) return false;
    v.x -= (1.65 * vn * nx) / n;
    v.y -= (1.65 * vn * ny) / n;
    v.z -= (1.65 * vn * nz) / n;
    // Sai encostada, sem entrar no ferro; e nunca fica equilibrada em cima do travessão.
    const fora = Math.max(0, alcance + 0.002 - n) / n;
    p.x += nx * fora;
    p.y += ny * fora;
    p.z = Math.max(RAIO, p.z + nz * fora);
    if (nz > 0 && Math.abs(vn) < 1) v.x += antes.x < LINHA ? -0.9 : 0.9;
    return true;
  };
  for (const y of [-TRAVE - RAIO_DA_TRAVE, TRAVE + RAIO_DA_TRAVE]) {
    const dx = p.x - LINHA;
    const dy = p.y - y;
    if (p.z < TRAVESSAO + 0.1 && Math.hypot(dx, dy) < alcance && rebate(dx, dy, 0)) return "trave";
  }
  {
    const dx = p.x - LINHA;
    const dz = p.z - (TRAVESSAO + RAIO_DA_TRAVE);
    if (Math.abs(p.y) < TRAVE + 0.1 && Math.hypot(dx, dz) < alcance && rebate(dx, 0, dz))
      return "trave";
  }
  const x = p.x - LINHA;
  if (x < 0) b.dentro = false;
  else if (
    !b.dentro &&
    antes.x <= LINHA + 0.02 &&
    Math.abs(antes.y) < TRAVE &&
    antes.z < TRAVESSAO &&
    Math.abs(p.y) < TRAVE
  )
    b.dentro = true;
  if (b.dentro) return porDentro(b) ? "rede" : null;
  // Por fora: a rede segura quem erra por pouco, sem deixar a bola entrar pelo lado nem por trás.
  const fundo = p.z < DE_TRAS ? FUNDO : (TRAVESSAO - p.z) / CAIMENTO;
  if (x < 0.05 || x > fundo || Math.abs(p.y) > TRAVE || p.z > TRAVESSAO) return null;
  if (Math.abs(antes.y) >= TRAVE) {
    p.y = Math.sign(antes.y) * (TRAVE + 0.02);
    v.y *= -0.15;
    v.x *= 0.6;
  } else if (antes.z >= TRAVESSAO - CAIMENTO * (antes.x - LINHA)) {
    p.z = TRAVESSAO - CAIMENTO * x + 0.02;
    v.z *= -0.15;
    v.x *= 0.8;
  } else {
    p.x = LINHA + fundo + 0.02;
    v.x *= -0.15;
  }
  return "rede";
}

/**
 * Dentro do gol a rede é macia: a bola entra nela, o pano estica, segura e a devolve devagar. Cada lado é um
 * plano com a direção de fora.
 */
function porDentro({ p, v }: EstadoDaBola): boolean {
  const x = p.x - LINHA + RAIO;
  const lado = Math.sign(p.y) || 1;
  const n = Math.hypot(1, CAIMENTO);
  let bateu = false;
  for (const [nx, ny, nz, passou] of [
    [1, 0, 0, x - FUNDO],
    [0, lado, 0, Math.abs(p.y) + RAIO - TRAVE],
    [CAIMENTO / n, 0, 1 / n, (CAIMENTO * x + p.z + RAIO - TRAVESSAO) / n],
  ] as const) {
    if (passou <= 0) continue;
    bateu = true;
    const vn = v.x * nx + v.y * ny + v.z * nz;
    const segura = Math.exp(-34 * PASSO);
    const roca = Math.exp(-7 * PASSO);
    const puxa = vn * segura - 95 * passou * PASSO;
    v.x = (v.x - vn * nx) * roca + puxa * nx;
    v.y = (v.y - vn * ny) * roca + puxa * ny;
    v.z = (v.z - vn * nz) * roca + puxa * nz;
    const demais = passou - ESTICA;
    if (demais > 0) {
      p.x -= demais * nx;
      p.y -= demais * ny;
      p.z = Math.max(RAIO, p.z - demais * nz);
    }
  }
  return bateu;
}

const copia = (b: EstadoDaBola): EstadoDaBola => ({
  p: { ...b.p },
  v: { ...b.v },
  curva: b.curva,
  mergulho: b.mergulho,
  dentro: !!b.dentro,
  ...(b.chao && { chao: b.chao }),
});

export class Bola implements EstadoDaBola {
  p: V3 = { x: 0, y: 0, z: RAIO };
  v: V3 = { x: 0, y: 0, z: 0 };
  curva = 0;
  mergulho = 0;
  dentro = false;
  chao: Chao = CHAO.seco;
  private caminho: V3[] = [];
  private ponta: EstadoDaBola | null = null;

  /** Muda a velocidade (um toque) e joga fora a previsão. */
  tocar(v: V3, curva = 0, mergulho = 0) {
    this.v = { ...v };
    this.curva = curva;
    this.mergulho = mergulho;
    this.esquecer();
  }

  esquecer() {
    this.caminho.length = 0;
    this.ponta = null;
  }

  andar(): "trave" | "rede" | null {
    const r = andarBola(this);
    if (r) this.esquecer();
    else this.caminho.shift();
    return r;
  }

  /** Onde ela vai estar daqui a `t` segundos, se ninguém tocar. */
  prever(t: number): V3 {
    const n = Math.max(0, Math.round(t / PASSO));
    if (n === 0) return this.p;
    this.ponta ??= copia(this);
    while (this.caminho.length < n) {
      andarBola(this.ponta);
      this.caminho.push({ ...this.ponta.p });
    }
    return this.caminho[n - 1]!;
  }
}

/** A velocidade para a bola sair de `de` e passar por `alvo` com `rapidez` m/s (pelo ar). */
export function mirar(de: V3, alvo: V3, rapidez: number, curva = 0, mergulho = 0): V3 {
  let ax = alvo.x;
  let ay = alvo.y;
  let az = alvo.z;
  let v: V3 = { x: 0, y: 0, z: 0 };
  for (let k = 0; k < 7; k++) {
    const dx = ax - de.x;
    const dy = ay - de.y;
    const h = Math.hypot(dx, dy) || 1;
    const t = h / rapidez;
    const vz = (az - de.z) / t + 0.5 * G * t;
    v = { x: (dx / h) * rapidez, y: (dy / h) * rapidez, z: vz };
    const b: EstadoDaBola = { p: { ...de }, v: { ...v }, curva, mergulho };
    const alvoH = Math.hypot(alvo.x - de.x, alvo.y - de.y);
    let n = 0;
    while (Math.hypot(b.p.x - de.x, b.p.y - de.y) < alvoH && n++ < 500) {
      // Só o ar: o chão e as traves não contam para a mira.
      const kk = ARRASTO * Math.hypot(b.v.x, b.v.y, b.v.z);
      const hh = Math.hypot(b.v.x, b.v.y);
      const m = 0.0052 * curva * PASSO;
      const [vx, vy] = [b.v.x, b.v.y];
      b.v.x += (-vx * kk - 0) * PASSO - vy * m;
      b.v.y += (-vy * kk - 0) * PASSO + vx * m;
      b.v.z -= (G + b.v.z * kk + 0.0052 * mergulho * hh) * PASSO;
      b.p.x += b.v.x * PASSO;
      b.p.y += b.v.y * PASSO;
      b.p.z += b.v.z * PASSO;
    }
    ax += alvo.x - b.p.x;
    ay += alvo.y - b.p.y;
    az += alvo.z - b.p.z;
  }
  return v;
}

/** A que altura a bola batida assim passa a `longe` metros de quem bateu. */
export function alturaEm(de: V3, v: V3, curva: number, mergulho: number, longe: number): number {
  const b: EstadoDaBola = { p: { ...de }, v: { ...v }, curva, mergulho };
  for (let n = 0; n < 200 && Math.hypot(b.p.x - de.x, b.p.y - de.y) < longe; n++) andarBola(b);
  return b.p.z;
}

/** A força de um passe rasteiro para chegar a `d` metros ainda com `chegada` m/s. */
export function forcaDoPasse(d: number, chegada: number): number {
  let v = chegada;
  let x = 0;
  while (x < d && v < 32) {
    x += v * PASSO;
    v += (0.75 + 0.16 * v + ARRASTO * v * v) * PASSO;
  }
  return v;
}
