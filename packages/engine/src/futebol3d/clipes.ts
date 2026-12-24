/**
 * Os movimentos dos jogadores em 3D: cada clipe tem a pose de 13 juntas a 100 quadros por segundo, o
 * caminho do corpo no chão e, quando é o caso, o instante e o ponto em que ele toca a bola. A origem
 * está em docs/CREDITOS.md (Gameplay Football, domínio público).
 */
import dados from "./movimentos.json";
import { limita, volta, type V3 } from "./vetor";

export const JUNTAS = 13;
/** Números por quadro: a posição do corpo (x, y, altura) e um quatérnio por junta. */
export const POR_QUADRO = 3 + JUNTAS * 4;
export type Pose = Float32Array;

export type TipoDeClipe =
  | "movimento"
  | "conducao"
  | "dominio"
  | "passe"
  | "lancamento"
  | "chute"
  | "bote"
  | "carrinho"
  | "defesa"
  | "tropeco"
  | "comemoracao"
  | "especial";

const TIPO_DA_PASTA: Record<string, TipoDeClipe> = {
  movement: "movimento",
  templates: "movimento",
  ballcontrol: "conducao",
  trap: "dominio",
  pass: "passe",
  highpass: "lancamento",
  shot: "chute",
  interfere: "bote",
  sliding: "carrinho",
  deflect: "defesa",
  trip: "tropeco",
  celebration: "comemoracao",
  special: "especial",
  movement_special: "especial",
};

interface Bruto {
  n: string;
  r: number[][];
  j: number[][][];
  b?: number[];
  d?: number[];
  c?: number[];
  t?: number[];
  f?: string;
  i?: string;
  l?: number;
  s?: number;
}

export interface Clipe {
  nome: string;
  tipo: TipoDeClipe;
  espelhado: boolean;
  /** Último quadro (a 100 por segundo). */
  fim: number;
  /** Todos os quadros, um atrás do outro (`POR_QUADRO` números cada). */
  poses: Float32Array;
  /** Velocidade do corpo no começo e no fim (m/s), no espaço do clipe (ele começa indo para -Y). */
  vx0: number;
  vy0: number;
  vx1: number;
  vy1: number;
  /** Para onde o corpo olha no começo e no fim (rad; 0 é -Y). */
  olha0: number;
  olha1: number;
  /** Quadro e ponto do toque na bola, no espaço do clipe. */
  toque: (V3 & { quadro: number }) | null;
  /** Para onde a bola sai (passe, chute) e de onde vem (domínio, defesa), no espaço do clipe. */
  saida: V3 | null;
  chegada: V3 | null;
  /** De que lado vem a trombada, nos tropeços. */
  trombada: V3 | null;
  /** Termina deitado. */
  deita: "frente" | "costas" | null;
  /** Começa deitado (as animações de levantar). */
  deitado: "frente" | "costas" | null;
  /** Último recurso: esticado, só quando não há outro jeito. */
  esticado: boolean;
  /** Termina com a bola nas mãos. */
  segura: boolean;
}

/** Nome da junta espelhada: a esquerda vira direita. */
const PAR = [0, 1, 2, 5, 6, 3, 4, 10, 11, 12, 7, 8, 9];

function assar(b: Bruto, espelhado: boolean): Float32Array {
  const fim = b.r[b.r.length - 1]![0]!;
  const p = new Float32Array((fim + 1) * POR_QUADRO);
  const s = espelhado ? -1 : 1;
  const trilho = (chaves: number[][], f: number): [number[], number[], number] => {
    let k = 0;
    while (k < chaves.length - 2 && chaves[k + 1]![0]! <= f) k++;
    const a = chaves[k]!;
    const c = chaves[Math.min(k + 1, chaves.length - 1)]!;
    const t = c[0]! > a[0]! ? limita((f - a[0]!) / (c[0]! - a[0]!), 0, 1) : 0;
    return [a, c, t];
  };
  for (let f = 0; f <= fim; f++) {
    const o = f * POR_QUADRO;
    const [a, c, t] = trilho(b.r, f);
    p[o] = s * (a[1]! + (c[1]! - a[1]!) * t);
    p[o + 1] = a[2]! + (c[2]! - a[2]!) * t;
    p[o + 2] = a[3]! + (c[3]! - a[3]!) * t;
    for (let j = 0; j < JUNTAS; j++) {
      const [qa, qc, u] = trilho(b.j[espelhado ? PAR[j]! : j]!, f);
      const q = o + 3 + j * 4;
      const sinal =
        qa[1]! * qc[1]! + qa[2]! * qc[2]! + qa[3]! * qc[3]! + qa[4]! * qc[4]! < 0 ? -1 : 1;
      let n = 0;
      for (let k = 0; k < 4; k++) {
        const v = qa[k + 1]! * (1 - u) + sinal * qc[k + 1]! * u;
        // Espelho em x: os giros em y e z trocam de lado.
        p[q + k] = espelhado && (k === 1 || k === 2) ? -v : v;
        n += v * v;
      }
      n = Math.sqrt(n) || 1;
      for (let k = 0; k < 4; k++) p[q + k]! /= n;
    }
  }
  return p;
}

/** Para onde um quatérnio aponta o -Y (rad, no chão). */
export function olharDe(p: ArrayLike<number>, q: number): number {
  const x = p[q]!;
  const y = p[q + 1]!;
  const z = p[q + 2]!;
  const w = p[q + 3]!;
  // -(segunda coluna da matriz de giro).
  const fx = -2 * (x * y - w * z);
  const fy = -(1 - 2 * (x * x + z * z));
  return Math.atan2(fx, -fy);
}

function criar(b: Bruto, espelhado: boolean): Clipe {
  const poses = assar(b, espelhado);
  const fim = poses.length / POR_QUADRO - 1;
  const s = espelhado ? -1 : 1;
  const v = (f0: number, f1: number, k: number) =>
    ((poses[f1 * POR_QUADRO + k]! - poses[f0 * POR_QUADRO + k]!) / (f1 - f0)) * 100;
  const n = Math.min(4, fim);
  const ponto = (d?: number[]): V3 | null => (d ? { x: s * d[0]!, y: d[1]!, z: d[2] ?? 0 } : null);
  const deitado = (e?: string) =>
    e === "lay_front" ? "frente" : e === "lay_back" ? "costas" : null;
  return {
    nome: b.n,
    tipo: TIPO_DA_PASTA[b.n.split("/")[0]!]!,
    espelhado,
    fim,
    poses,
    vx0: v(0, n, 0),
    vy0: v(0, n, 1),
    vx1: v(fim - n, fim, 0),
    vy1: v(fim - n, fim, 1),
    olha0: olharDe(poses, 3),
    olha1: volta(olharDe(poses, fim * POR_QUADRO + 3)),
    toque: b.b ? { quadro: b.b[0]!, x: s * b.b[1]!, y: b.b[2]!, z: b.b[3]! } : null,
    saida: ponto(b.d),
    chegada: ponto(b.c),
    trombada: ponto(b.t),
    deita: deitado(b.f),
    deitado: deitado(b.i),
    esticado: b.l === 1,
    segura: b.s === 1,
  };
}

let todos: Clipe[] | null = null;

/** Todos os movimentos, cada um dos dois lados. São montados no primeiro uso. */
export function clipes(): readonly Clipe[] {
  todos ??= (dados.clipes as Bruto[]).flatMap((b) => [criar(b, false), criar(b, true)]);
  return todos;
}

export function clipesDoTipo(...tipos: TipoDeClipe[]): Clipe[] {
  return clipes().filter((c) => tipos.includes(c.tipo));
}

export function clipe(nome: string, espelhado = false): Clipe {
  const c = clipes().find((q) => q.nome === nome && q.espelhado === espelhado);
  if (!c) throw new Error(`Movimento desconhecido: ${nome}`);
  return c;
}

/** A pose no quadro `f` (com fração), escrita em `saida`. */
export function amostrar(c: Clipe, f: number, saida: Pose): Pose {
  const g = limita(f, 0, c.fim);
  const a = Math.min(c.fim - 1, Math.floor(g));
  const t = g - a;
  const o = a * POR_QUADRO;
  for (let k = 0; k < POR_QUADRO; k++)
    saida[k] = c.poses[o + k]! * (1 - t) + c.poses[o + POR_QUADRO + k]! * t;
  return saida;
}

/** Mistura `a` em `b` (0 é `a`), junta por junta, pelo caminho curto; escreve em `b`. */
export function misturarPose(a: Pose, b: Pose, t: number): Pose {
  b[2] = a[2]! + (b[2]! - a[2]!) * t;
  for (let q = 3; q < POR_QUADRO; q += 4) {
    const s =
      a[q]! * b[q]! + a[q + 1]! * b[q + 1]! + a[q + 2]! * b[q + 2]! + a[q + 3]! * b[q + 3]! < 0
        ? -1
        : 1;
    let n = 0;
    for (let k = q; k < q + 4; k++) {
      b[k] = a[k]! * (1 - t) * s + b[k]! * t;
      n += b[k]! * b[k]!;
    }
    n = Math.sqrt(n) || 1;
    for (let k = q; k < q + 4; k++) b[k]! /= n;
  }
  return b;
}
