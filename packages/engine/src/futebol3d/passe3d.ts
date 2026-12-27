/**
 * A leitura do passe na partida com corpo. Antes de tocar, o jogador imagina a bola rolando (com o
 * mesmo atrito da grama de verdade) e compara, ponto a ponto do caminho, quando ela passa e quando
 * cada adversário chegaria ali. O que ele imagina é o que ele executa: a força e o ponto que saem
 * daqui são os do chute. Sem isso ele achava livre um companheiro que não estava.
 */
import { disfarceDe, reacaoDe } from "./atributos3d";
import { forcaDoPasse } from "./bola";
import type { Jogador3 } from "./jogo3d";
import { dist, limita, type V2 } from "./vetor";

/** Quanto a bola anda rolando, por força inicial (m/s) e tempo (de 0,05 em 0,05 s). */
const DT = 0.05;
const FORTE = 28;
const ROLA: Float32Array[] = [];
function rola(v0: number): Float32Array {
  const k = Math.round(limita(v0, 1, FORTE) * 2);
  let l = ROLA[k];
  if (!l) {
    l = new Float32Array(100);
    let v = k / 2;
    let x = 0;
    for (let n = 1; n < l.length; n++) {
      for (let m = 0; m < 5; m++) {
        x += v * 0.01;
        v = Math.max(0, v - (0.75 + 0.16 * v + 0.0105 * v * v) * 0.01);
      }
      l[n] = x;
    }
    ROLA[k] = l;
  }
  return l;
}
/** Em quanto tempo a bola rolada com `v0` percorre `d` metros (9: não chega). */
export function tempoRolando(v0: number, d: number): number {
  const l = rola(v0);
  let n = 1;
  while (n < l.length && l[n]! < d) n++;
  if (n >= l.length) return 9;
  const a = l[n - 1]!;
  return (n - 1 + (d - a) / Math.max(0.001, l[n]! - a)) * DT;
}

export interface Leitura {
  ponto: V2;
  alto: boolean;
  /** Velocidade com que a bola sai (rasteira) ou voa (alta). */
  rapidez: number;
  tempo: number;
  /** A chance de chegar no companheiro, do jeito que o campo está agora. */
  chance: number;
}

/** Quanto do tempo de armar o passe o marcador aproveita: ele fecha a linha, mas não adivinha tudo. */
const ADIANTA = 0.55;
const curva = (x: number) => 1 / (1 + Math.exp(-x));

/**
 * O quanto a bola rasteira de `de` até `p` escapa dos adversários (s de folga no pior ponto).
 * `demora`: quanto falta para o pé bater nela; nesse tempo o marcador já anda.
 */
function escapa(
  de: V2,
  p: V2,
  v0: number,
  fim: number,
  deles: readonly Jogador3[],
  demora = 0,
  pe = 0.5,
): number {
  const d = dist(de, p);
  const n = Math.max(3, Math.ceil(d / 1.4));
  const u = { x: (p.x - de.x) / d, y: (p.y - de.y) / d };
  const tempos: number[] = [];
  for (let k = 1; k <= n; k++)
    tempos.push(k === n ? fim : Math.min(fim, tempoRolando(v0, (d * k) / n)));
  let pior = 9;
  for (const o of deles) {
    const c = o.corpo;
    const ao = limita((c.x - de.x) * u.x + (c.y - de.y) * u.y, 0, d);
    const longe = Math.hypot(c.x - de.x - u.x * ao, c.y - de.y - u.y * ao);
    // Quem vem apertar chega colado antes de o pé bater: a bola precisa passar ao lado dele.
    const vem = Math.hypot(c.x - de.x, c.y - de.y);
    if (vem < 5.5 && !c.deitado) {
      const anda = Math.max(0, Math.min(vem - 0.75, 0.3 + demora * 5.5)) / vem;
      const x = (c.x - de.x) * (1 - anda);
      const y = (c.y - de.y) * (1 - anda);
      const naFrente = x * u.x + y * u.y;
      const lado = Math.abs(x * u.y - y * u.x);
      if (naFrente > 0.15 && naFrente < d) pior = Math.min(pior, (lado - 0.62) * 0.45);
    }
    // Nem no pique ele chega perto do caminho.
    if (longe - 1 > (fim + 0.6) * 8) continue;
    const caido = c.deitado ? 1.2 : 0;
    const reage = reacaoDe(0.45 * o.notas.reacao + 0.55 * o.notas.marcacao) + disfarceDe(pe);
    for (let k = 1; k <= n; k++) {
      const q = { x: de.x + (u.x * d * k) / n, y: de.y + (u.y * d * k) / n };
      const f = c.tempoAte(q) + reage + caido - tempos[k - 1]! - ADIANTA * demora;
      if (f < pior) pior = f;
    }
  }
  return pior;
}

/** Quem dos adversários chega primeiro num ponto (s). */
function chegam(p: V2, deles: readonly Jogador3[]): number {
  let t = 9;
  for (const o of deles)
    if (Math.abs(o.corpo.x - p.x) < 24 && Math.abs(o.corpo.y - p.y) < 24)
      t = Math.min(t, o.corpo.tempoAte(p) + (o.corpo.deitado ? 1.2 : 0));
  return t;
}

/** O passe no chão de `de` para `m`, `frente` metros adiante dele na direção `u`. */
export function passeRasteiro(
  de: V2,
  m: Jogador3,
  deles: readonly Jogador3[],
  frente: V2,
  firme: boolean,
  demora = 0,
  /** O passe de quem toca (0 a 1): o bom bate mais firme, e ela chega redonda do mesmo jeito. */
  pe = 0.5,
): Leitura {
  const c = m.corpo;
  let tempo = limita(dist(de, c) / 13, 0.25, 1.8);
  let ponto: V2 = c;
  let rapidez = 10;
  for (let k = 0; k < 3; k++) {
    const t = Math.min(tempo + demora, 1.2);
    ponto = { x: c.x + c.vx * t * 0.85 + frente.x, y: c.y + c.vy * t * 0.85 + frente.y };
    const d = dist(de, ponto);
    // De perto, redonda; de longe, firme, para ninguém chegar antes.
    const chegada =
      (firme ? 7.6 + 1.8 * pe : 5.3 + 1.4 * pe) + limita((d - 10) / 12, 0, 1) * (0.8 + 1.8 * pe);
    rapidez = Math.min(FORTE - 1, forcaDoPasse(d, chegada));
    tempo = tempoRolando(rapidez, d);
  }
  const meu = Math.max(0, c.tempoAte(ponto) - demora);
  const fim = Math.max(tempo, meu);
  const sobra = escapa(de, ponto, rapidez, fim, deles, demora, pe);
  // Se ele chega bem depois da bola, ela passa e foge.
  const atraso = Math.max(0, meu - tempo - 0.25);
  const chance = curva((sobra + 0.07) / 0.17) * Math.exp(-1.6 * atraso) * (firme ? 0.97 : 1);
  return { ponto, alto: false, rapidez, tempo: fim, chance };
}

/** O passe por cima: ninguém corta no caminho, mas a queda é disputada e difícil de dominar. */
export function passePeloAlto(
  de: V2,
  m: Jogador3,
  deles: readonly Jogador3[],
  frente: V2,
): Leitura {
  const c = m.corpo;
  let ponto: V2 = c;
  let rapidez = 14;
  let tempo = 1;
  for (let k = 0; k < 2; k++) {
    const t = Math.min(tempo, 1.6);
    ponto = { x: c.x + c.vx * t * 0.85 + frente.x, y: c.y + c.vy * t * 0.85 + frente.y };
    const d = dist(de, ponto);
    rapidez = limita(9 + d * 0.36, 12, 24);
    tempo = (d / rapidez) * 1.08;
  }
  const meu = c.tempoAte(ponto);
  const fim = Math.max(tempo, meu);
  // Um pouco antes da queda a bola já está na altura da cabeça de quem marca.
  const d = dist(de, ponto) || 1;
  const antes = {
    x: ponto.x - ((ponto.x - de.x) / d) * 2.5,
    y: ponto.y - ((ponto.y - de.y) / d) * 2.5,
  };
  const sobra = Math.min(chegam(ponto, deles) - fim, chegam(antes, deles) - (fim - 0.1));
  const atraso = Math.max(0, meu - tempo - 0.3);
  // Sozinho de verdade, ele tem tempo de matar a bola: é a virada de jogo para o lado vazio.
  const calma = 0.7 + 0.22 * limita((sobra - 0.3) / 0.9, 0, 1);
  const chance = calma * curva((sobra - 0.02) / 0.4) * Math.exp(-1.3 * atraso);
  return { ponto, alto: true, rapidez, tempo: fim, chance };
}

/** A chance de um passe no chão chegar em alguém parado em `p` (para quem procura onde receber). */
export function chanceNoPonto(de: V2, p: V2, deles: readonly Jogador3[]): number {
  const d = dist(de, p);
  if (d < 2) return 0.5;
  const v0 = Math.min(FORTE - 1, forcaDoPasse(d, 6));
  return curva((escapa(de, p, v0, tempoRolando(v0, d), deles) + 0.1) / 0.18);
}
