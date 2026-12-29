/** O braço que aponta: por cima de qualquer movimento, no jogo, nas cenas e na comemoração. */
import type { Pose } from "./clipes";
import type { V3 } from "./vetor";

/** O ombro e o cotovelo de cada braço. */
const BRACOS = { direito: [5, 6], esquerdo: [3, 4] } as const;
const DESCANSO: V3 = { x: 0, y: 0, z: -1 };

type Quat = [number, number, number, number];
const vezes = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const girar = (q: Quat, v: V3): V3 => {
  const [x, y, z] = vezes(vezes(q, [v.x, v.y, v.z, 0]), [-q[0], -q[1], -q[2], q[3]]);
  return { x, y, z };
};
const daPose = (p: Pose, j: number): Quat => {
  const q = 3 + j * 4;
  return [p[q]!, p[q + 1]!, p[q + 2]!, p[q + 3]!];
};
const levar = (p: Pose, j: number, alvo: Quat, k: number) => {
  const q = 3 + j * 4;
  const a = daPose(p, j);
  const s = a[0] * alvo[0] + a[1] * alvo[1] + a[2] * alvo[2] + a[3] * alvo[3] < 0 ? -1 : 1;
  const m = a.map((v, i) => v * (1 - k) + alvo[i]! * s * k);
  const n = Math.hypot(...m) || 1;
  for (let i = 0; i < 4; i++) p[q + i] = m[i]! / n;
};

/** Estica um braço na direção `para` (no campo), o quanto `k` (0 a 1) manda. */
export function apontar(
  pose: Pose,
  rumo: number,
  para: V3,
  k: number,
  braco: keyof typeof BRACOS = "direito",
) {
  if (k <= 0) return;
  const n = Math.hypot(para.x, para.y, para.z) || 1;
  const [c, s] = [Math.cos(-rumo), Math.sin(-rumo)];
  const noClipe = {
    x: (para.x * c - para.y * s) / n,
    y: (para.x * s + para.y * c) / n,
    z: para.z / n,
  };
  const peito = vezes(daPose(pose, 0), daPose(pose, 1));
  const d = girar([-peito[0], -peito[1], -peito[2], peito[3]], noClipe);
  // O giro mais curto do braço caído até lá.
  const w = 1 + DESCANSO.z * d.z;
  const q: Quat = w < 1e-4 ? [1, 0, 0, 0] : [-DESCANSO.z * d.y, DESCANSO.z * d.x, 0, w];
  const m = Math.hypot(...q);
  const [ombro, cotovelo] = BRACOS[braco];
  levar(pose, ombro, [q[0] / m, q[1] / m, q[2] / m, q[3] / m], k);
  levar(pose, cotovelo, [0, 0, 0, 1], k);
}
