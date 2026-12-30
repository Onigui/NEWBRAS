/** Contas pequenas de vetor e ângulo da partida em 3D: x ao longo do campo, y na largura, z para cima. */

export interface V2 {
  x: number;
  y: number;
}
export interface V3 extends V2 {
  z: number;
}

export const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t;
export const dist = (a: V2, b: V2) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
/** Diferença de ângulo de -π a π. */
export const volta = (a: number) => {
  const d = a % (2 * Math.PI);
  return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d;
};
export const gira = (x: number, y: number, a: number): V2 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: x * c - y * s, y: x * s + y * c };
};
/** O giro que leva o -Y das animações para a direção (x, y). */
export const rumoDe = (x: number, y: number) => Math.atan2(x, -y);
/** A direção para onde aponta um giro: o contrário de `rumoDe`. */
export const doRumo = (a: number): V2 => ({ x: Math.sin(a), y: -Math.cos(a) });
