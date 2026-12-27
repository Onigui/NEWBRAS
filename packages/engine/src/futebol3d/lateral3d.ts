/**
 * O lateral como cena própria: cinco companheiros se oferecem, cada um num lugar que faz sentido
 * (perto na frente, perto atrás, por dentro, na linha e a volta), se mexem para sair do marcador, e
 * quem cobra espera alguém ficar livre. Quadro do time: atacando para x positivo.
 */
import type { Jogador3 } from "./jogo3d";
import { dist, limita, type V2 } from "./vetor";

interface Colega {
  j: Jogador3;
  x: number;
  y: number;
}

/** Quem se oferece e onde, com a bola em `b` (na linha lateral). */
export function quemSeOferece(
  colegas: readonly Colega[],
  base: ReadonlyMap<number, V2>,
  b: V2,
): Map<number, V2> {
  const l = Math.sign(b.y) || 1;
  const lugares: { p: V2; serve: (j: Jogador3) => number }[] = [
    { p: { x: b.x + 6.5, y: b.y - l * 5 }, serve: (j) => (j.vaga.posicao === "Z" ? 14 : 0) },
    { p: { x: b.x - 7.5, y: b.y - l * 5.5 }, serve: (j) => (j.vaga.posicao === "A" ? 10 : 0) },
    { p: { x: b.x + 1, y: b.y - l * 12.5 }, serve: (j) => (j.vaga.posicao === "Z" ? 10 : 0) },
    { p: { x: b.x + 14.5, y: b.y - l * 3 }, serve: (j) => (j.vaga.posicao === "A" ? -4 : 3) },
    { p: { x: b.x - 14, y: b.y - l * 13 }, serve: (j) => (j.vaga.posicao === "A" ? 20 : 0) },
  ];
  const quem = new Map<number, V2>();
  for (const { p, serve } of lugares) {
    if (Math.abs(p.x) > 49) continue;
    let melhor: Colega | null = null;
    let menor = 34;
    for (const c of colegas) {
      if (quem.has(c.j.i)) continue;
      const x = dist(base.get(c.j.i)!, p) + serve(c.j);
      if (x < menor) {
        menor = x;
        melhor = c;
      }
    }
    if (melhor) quem.set(melhor.j.i, p);
  }
  return quem;
}

/**
 * A chance de o arremesso chegar em `m` (0 a 1) e onde: no pé dele, contando para onde ele corre e
 * quanto o rival mais perto anda enquanto a bola voa.
 */
export function chanceDoArremesso(
  de: V2,
  m: Jogador3,
  rivais: readonly Jogador3[],
): { ponto: V2; chance: number } {
  const c = m.corpo;
  // Do gesto até a bola sair passa meio segundo.
  let voa = 0.5 + dist(de, c) / 11;
  let ponto: V2 = c;
  for (let k = 0; k < 2; k++) {
    const t = Math.min(voa, 1.1) * 0.85;
    ponto = { x: c.x + c.vx * t, y: c.y + c.vy * t };
    voa = 0.5 + dist(de, ponto) / 11;
  }
  const d = dist(de, ponto) || 1;
  const u = { x: (ponto.x - de.x) / d, y: (ponto.y - de.y) / d };
  let sobra = 9;
  for (const o of rivais) {
    const q = o.corpo;
    const alcanca = Math.max(0, voa - 0.4) * 4.6;
    sobra = Math.min(sobra, dist(q, ponto) - alcanca);
    // Quem está no caminho, perto da queda, corta de cabeça ou de peito.
    const ao = (q.x - de.x) * u.x + (q.y - de.y) * u.y;
    if (ao > 1 && ao < d) {
      const lado = Math.abs((q.x - de.x) * u.y - (q.y - de.y) * u.x);
      sobra = Math.min(sobra, lado - 0.7 + (ao < d * 0.45 ? 0.8 : 0) - alcanca * 0.35);
    }
  }
  const curto = limita((d - 3) / 2, 0, 1);
  return { ponto, chance: curto / (1 + Math.exp(-(sobra - 0.35) / 0.4)) };
}
