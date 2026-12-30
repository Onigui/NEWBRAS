/**
 * A bola que bate no braço. O contato é de verdade: a bola contra o osso do braço, onde ele está naquele
 * instante. Depois o juiz decide pela Regra 12: nem todo toque é infração. Braço junto do corpo, ou
 * aberto por causa do próprio movimento, segue; braço que deixa o corpo maior sem motivo é falta.
 */
import type { Corpo } from "./corpo";
import type { Jogador3, Jogo3D } from "./jogo3d";
import { dist, limita, type V3 } from "./vetor";

/** A bola encosta no braço a esta distância do osso (raio da bola mais a grossura do braço). */
const ENCOSTA = 0.155;
/** Ombro, cotovelo (as juntas) de cada braço. O começo do braço é a linha de baixo da axila. */
const BRACOS = [
  [3, 4],
  [5, 6],
] as const;

export interface ToqueNoBraco {
  /** O ponto do braço que a bola acertou. */
  ponto: V3;
  /** Quanto ele está longe do corpo (0 colado, 1 bem aberto). */
  aberto: number;
  /** A mão está acima do ombro. */
  noAlto: boolean;
}

function maisPerto(p: V3, a: V3, b: V3): { d: number; q: V3 } {
  const [x, y, z] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const t = limita(
    ((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (x * x + y * y + z * z),
    0,
    1,
  );
  const q = { x: a.x + x * t, y: a.y + y * t, z: a.z + z * t };
  return { d: Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), q };
}

/** A bola, que foi de `antes` até `agora` neste passo, encostou num braço dele? */
export function tocaNoBraco(c: Corpo, antes: V3, agora: V3): ToqueNoBraco | null {
  if (agora.z < 0.4 || agora.z > 2.6 || dist(c, agora) > 1.05) return null;
  const meio = {
    x: (antes.x + agora.x) / 2,
    y: (antes.y + agora.y) / 2,
    z: (antes.z + agora.z) / 2,
  };
  let melhor = ENCOSTA;
  let toque: ToqueNoBraco | null = null;
  for (const [ombro, cotovelo] of BRACOS) {
    const axila = c.junta(ombro, 0, 0, -0.12);
    const dobra = c.junta(cotovelo);
    const mao = c.junta(cotovelo, 0, 0, -0.3);
    for (const p of [agora, meio])
      for (const [a, b] of [
        [axila, dobra],
        [dobra, mao],
      ] as const) {
        const { d, q } = maisPerto(p, a, b);
        if (d >= melhor) continue;
        melhor = d;
        const peito = c.junta(1, 0, 0, 0.3);
        toque = {
          ponto: q,
          aberto: limita((Math.hypot(mao.x - peito.x, mao.y - peito.y) - 0.3) / 0.32, 0, 1),
          noAlto: mao.z > c.junta(ombro).z + 0.05,
        };
      }
  }
  return toque;
}

/** O cuidado com o braço (0 a 1): frieza, domínio e reação. */
export const cuidadoComOBraco = (j: Jogador3): number =>
  limita(0.35 + 0.28 * j.notas.frieza + 0.3 * j.notas.tecnica + 0.27 * j.notas.reacao, 0.35, 0.97);

/** Ele tira o braço a tempo? Bola que vem de perto, desviada ou de surpresa, quase nunca dá. */
export function tiraOBraco(g: Jogo3D, j: Jogador3): boolean {
  const faz = g.t - g.ultimoEm;
  const tempo = g.ultimo === j.i ? 0.95 : limita(0.2 + faz * 1.6, 0.2, 1);
  return g.rng.chance(cuidadoComOBraco(j) * tempo);
}

/**
 * É infração? O braço aberto conta contra ele; o movimento natural de quem corre ou salta e a bola que veio
 * de muito perto contam a favor. Sem sorteio: o mesmo lance dá sempre a mesma decisão.
 */
export function ehInfracao(g: Jogo3D, j: Jogador3, m: ToqueNoBraco): boolean {
  const c = j.corpo;
  const meuToque = g.ultimo === j.i;
  const surpresa = !meuToque && g.t - g.ultimoEm < 0.22 ? 0.35 : 0;
  const natural = c.noSalto > 0.05 ? 0.2 : c.velocidade > 2.5 ? 0.25 : 0;
  // A bola que sobe do próprio corpo para o braço pesa menos, a não ser com o braço bem aberto.
  const doCorpo = meuToque ? 0.2 : 0;
  const nele =
    !meuToque && (g.ultimoToque === "chute" || g.ultimoToque === "cruzamento") ? 0.15 : 0;
  return m.aberto + (m.noAlto ? 0.5 : 0) + nele - surpresa - natural - doCorpo >= 0.5;
}
