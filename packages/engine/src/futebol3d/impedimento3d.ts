/**
 * O impedimento como no VAR: vale a parte do corpo mais perto do gol, sem contar os braços, no instante
 * do passe. O juiz decide com esta conta, e o replay desenha as linhas com ela.
 */
import type { Jogador3, Jogo3D, Lado } from "./jogo3d";
import type { V3 } from "./vetor";

/** Junta, e até onde o corpo passa dela (m) no espaço da junta: testa, peito, quadril, joelhos e pontas dos pés. */
const PARTES: readonly (readonly [number, number, number, number, number])[] = [
  // junta, x, y, z, raio
  [2, 0, 0, 0.12, 0.1],
  [1, 0, 0, 0.35, 0.13],
  [0, 0, 0, 0, 0.12],
  [8, 0, 0, 0, 0.06],
  [11, 0, 0, 0, 0.06],
  [9, 0, -0.16, -0.05, 0.03],
  [12, 0, -0.16, -0.05, 0.03],
  [9, 0, 0.05, -0.05, 0.03],
  [12, 0, 0.05, -0.05, 0.03],
];

/** O ponto do corpo mais adiantado no sentido `s` (+1 ou -1) do campo. */
export function pontaDoCorpo(j: Jogador3, s: number): V3 {
  let melhor: V3 | null = null;
  for (const [junta, x, y, z, raio] of PARTES) {
    const p = j.corpo.junta(junta, x, y, z);
    p.x += s * raio;
    if (!melhor || p.x * s > melhor.x * s) melhor = p;
  }
  return melhor!;
}

/** As duas linhas de um impedimento, no instante do passe. */
export interface LinhasDoImpedimento {
  /** Quando a bola saiu do pé (s de jogo). */
  em: number;
  /** Para que lado o time ataca. */
  s: number;
  atacante: { i: number; p: V3 };
  /** Quem dá condição (-1: a própria bola, ou o meio do campo). */
  defensor: { i: number; p: V3 };
}

/** Quem do time está impedido agora, com as linhas de cada um. `passou`: quem tocou na bola. */
export function verImpedidos(g: Jogo3D, time: Lado, passou: number): LinhasDoImpedimento[] {
  const s = g.ataca[time];
  const deles = g
    .doTime(time === 0 ? 1 : 0)
    .map((o) => ({ i: o.i, p: pontaDoCorpo(o, s) }))
    .sort((a, b) => (b.p.x - a.p.x) * s);
  // O penúltimo defensor dá condição; se a bola ou o meio do campo estiver mais à frente, é ela que vale.
  let defensor = deles[1] ?? { i: -1, p: { x: 0, y: 0, z: 0 } };
  const { x, y, z } = g.bola.p;
  if (x * s > defensor.p.x * s) defensor = { i: -1, p: { x, y, z } };
  if (defensor.p.x * s < 0) defensor = { i: -1, p: { x: 0, y: 0, z: 0 } };
  return g
    .doTime(time)
    .filter((m) => m.i !== passou)
    .map((m) => ({ em: g.t, s, atacante: { i: m.i, p: pontaDoCorpo(m, s) }, defensor }))
    .filter((l) => (l.atacante.p.x - defensor.p.x) * s > 0.01);
}
