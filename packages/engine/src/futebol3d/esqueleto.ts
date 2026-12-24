/** O esqueleto do jogador em 3D: onde fica cada junta numa pose, para o contato com a bola e os testes. */
import { JUNTAS, type Pose } from "./clipes";
import type { V3 } from "./vetor";

/** Pai e deslocamento (m) de cada junta, na ordem das animações. */
export const OSSOS: readonly { pai: number; x: number; y: number; z: number }[] = [
  { pai: -1, x: 0, y: 0, z: 0.96 },
  { pai: 0, x: 0, y: 0, z: 0.15 },
  { pai: 1, x: 0, y: -0.03, z: 0.5 },
  { pai: 1, x: 0.16, y: -0.01, z: 0.48 },
  { pai: 3, x: -0.01, y: 0, z: -0.33 },
  { pai: 1, x: -0.16, y: -0.01, z: 0.48 },
  { pai: 5, x: 0.01, y: 0, z: -0.33 },
  { pai: 0, x: 0.087, y: 0, z: -0.01 },
  { pai: 7, x: 0, y: 0, z: -0.42 },
  { pai: 8, x: 0, y: -0.04, z: -0.44 },
  { pai: 0, x: -0.087, y: 0, z: -0.01 },
  { pai: 10, x: 0, y: 0, z: -0.42 },
  { pai: 11, x: 0, y: -0.04, z: -0.44 },
];
export const CABECA = 2;
export const MAO_ESQUERDA = 4;
export const MAO_DIREITA = 6;
export const PE_ESQUERDO = 9;
export const PE_DIREITO = 12;

const mundo = new Float64Array(JUNTAS * 7);

/** Gira o vetor (x, y, z) pelo quatérnio que está em `q[i..i+3]`. */
function girar(q: ArrayLike<number>, i: number, x: number, y: number, z: number): V3 {
  const a = q[i]!;
  const b = q[i + 1]!;
  const c = q[i + 2]!;
  const w = q[i + 3]!;
  const tx = 2 * (b * z - c * y);
  const ty = 2 * (c * x - a * z);
  const tz = 2 * (a * y - b * x);
  return {
    x: x + w * tx + b * tz - c * ty,
    y: y + w * ty + c * tx - a * tz,
    z: z + w * tz + a * ty - b * tx,
  };
}

/**
 * O ponto (x, y, z) preso à junta, no espaço do corpo (sem a posição no chão nem o rumo). A altura
 * do quadril já conta.
 */
export function pontoDaJunta(pose: Pose, junta: number, x = 0, y = 0, z = 0): V3 {
  for (let j = 0; j <= junta; j++) {
    const o = OSSOS[j]!;
    const m = j * 7;
    const q = 3 + j * 4;
    if (o.pai < 0) {
      for (let k = 0; k < 4; k++) mundo[m + k] = pose[q + k]!;
      mundo[m + 4] = 0;
      mundo[m + 5] = 0;
      mundo[m + 6] = o.z + pose[2]!;
      continue;
    }
    const p = o.pai * 7;
    const [ax, ay, az, aw] = [mundo[p]!, mundo[p + 1]!, mundo[p + 2]!, mundo[p + 3]!];
    const [bx, by, bz, bw] = [pose[q]!, pose[q + 1]!, pose[q + 2]!, pose[q + 3]!];
    mundo[m] = aw * bx + ax * bw + ay * bz - az * by;
    mundo[m + 1] = aw * by - ax * bz + ay * bw + az * bx;
    mundo[m + 2] = aw * bz + ax * by - ay * bx + az * bw;
    mundo[m + 3] = aw * bw - ax * bx - ay * by - az * bz;
    const d = girar(mundo, p, o.x, o.y, o.z);
    mundo[m + 4] = mundo[p + 4]! + d.x;
    mundo[m + 5] = mundo[p + 5]! + d.y;
    mundo[m + 6] = mundo[p + 6]! + d.z;
  }
  const m = junta * 7;
  const d = girar(mundo, m, x, y, z);
  return { x: mundo[m + 4]! + d.x, y: mundo[m + 5]! + d.y, z: mundo[m + 6]! + d.z };
}
