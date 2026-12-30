/** O braço que aponta: por cima de qualquer movimento, no jogo, nas cenas e na comemoração. */
import type { Pose } from "./clipes";
import { limita, mistura, rumoDe, volta, type V2, type V3 } from "./vetor";

/** O ombro e o cotovelo de cada braço. */
const BRACOS = { direito: [5, 6], esquerdo: [3, 4] } as const;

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

/** Até onde o ombro deixa o braço ir, medido da frente do peito (rad): cruzando o corpo e para trás. */
const CRUZA = 0.75;
const ABRE = 1.75;
/** O braço no alto, colado à cabeça, passa muito pouco da linha do ombro para trás. */
const ATRAS_NO_ALTO = 0.06;

/** O braço que alcança melhor a direção `para` (no campo) para quem olha para o rumo `frente`. */
export const bracoPara = (frente: number, para: V2): keyof typeof BRACOS =>
  volta(rumoDe(para.x, para.y) - frente) > 0 ? "esquerdo" : "direito";

/**
 * Traz a direção para dentro do que um ombro de verdade alcança. No quadro do peito, `v` é (esquerda dele,
 * costas, cima); `fora` é +1 no braço esquerdo e -1 no direito.
 */
export function noAlcance(v: V3, fora: 1 | -1): V3 {
  const plano = Math.hypot(v.x, v.y);
  if (plano < 1e-3) return { x: fora * 0.08, y: -0.08, z: Math.sign(v.z || 1) };
  // 0 é a frente; positivo, para o lado de fora.
  const a = Math.atan2(v.x * fora, -v.y);
  const meio = (ABRE - CRUZA) / 2;
  const longe = limita(volta(a - meio), -(ABRE + CRUZA) / 2, (ABRE + CRUZA) / 2);
  const b = meio + longe;
  let x = Math.sin(b) * plano * fora;
  let y = -Math.cos(b) * plano;
  // Quanto mais alto, menos ele vai para trás.
  if (v.z > 0) y = Math.min(y, mistura(plano * 0.2, ATRAS_NO_ALTO, limita(v.z * 1.6, 0, 1)));
  const n = Math.hypot(x, y, v.z) || 1;
  x /= n;
  y /= n;
  return { x, y, z: v.z / n };
}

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
  const fora = braco === "esquerdo" ? 1 : -1;
  const peito = vezes(daPose(pose, 0), daPose(pose, 1));
  const d = noAlcance(girar([-peito[0], -peito[1], -peito[2], peito[3]], noClipe), fora);
  // Primeiro o braço abre para o lado certo, depois sobe: assim ele nunca passa por trás da cabeça.
  const sobe = Math.acos(limita(-d.z, -1, 1));
  const plano = Math.hypot(d.x, d.y) || 1;
  const [ombro, cotovelo] = BRACOS[braco];
  const m = Math.sin(sobe / 2);
  // O eixo é horizontal, atravessado à direção para onde ele sobe.
  const alvo: Quat = [(d.y / plano) * m, (-d.x / plano) * m, 0, Math.cos(sobe / 2)];
  levar(pose, ombro, alvo, k);
  // Quem cruza o braço na frente do peito dobra um pouco o cotovelo.
  const cruza = limita((-d.x * fora - 0.1) / 0.5, 0, 1);
  levar(pose, cotovelo, [-Math.sin(0.06 + 0.2 * cruza), 0, 0, Math.cos(0.06 + 0.2 * cruza)], k);
}
