/**
 * As comemorações de gol. Cada uma tem o seu tempo, e o jogo espera ela acabar (a tela pode pular).
 * Aqui fica o que o autor do gol faz a cada instante: para onde corre, o que os braços fazem, e onde
 * ele para para a torcida e os companheiros chegarem.
 */
import { LATERAL, LINHA } from "./bola";
import type { Jogador3 } from "./jogo3d";
import { apontar } from "./gesto3d";
import { limita, type V2, type V3 } from "./vetor";

export type IdDaComemoracao =
  "bandeirinha" | "aviao" | "torcida" | "ceu" | "garcom" | "de-bracos-abertos";

export interface Comemoracao {
  id: IdDaComemoracao;
  /** Quanto dura, do gol até a bola voltar para o meio (s). */
  dura: number;
  /** Para onde ele corre, e em que passo (0 a 1). `s`: o lado do gol; `y`: o lado em que ele está. */
  corre: (o: { s: number; y: number; de: V2; passou: number; garcom: V2 | null }) => V2;
  ritmo: number;
  /** Os braços enquanto ele corre e depois de chegar (na frente dele é x, o lado esquerdo é y). */
  bracos: { correndo: Bracos | null; parado: Bracos | null };
  /** Chegando, dá o salto com o soco no ar. */
  salta: boolean;
}
interface Bracos {
  direito?: V3;
  esquerdo?: V3;
}

const ABERTOS: Bracos = { direito: { x: 0, y: -1, z: 0.12 }, esquerdo: { x: 0, y: 1, z: 0.12 } };
const PARA_CIMA: Bracos = {
  direito: { x: 0.15, y: -0.35, z: 1 },
  esquerdo: { x: 0.15, y: 0.35, z: 1 },
};
const PUNHO: Bracos = { direito: { x: 0.25, y: -0.2, z: 1 } };
const APONTA: Bracos = { direito: { x: 1, y: -0.1, z: 0.25 } };

export const COMEMORACOES: readonly Comemoracao[] = [
  {
    id: "bandeirinha",
    dura: 11,
    corre: ({ s, y }) => ({ x: s * (LINHA - 4), y: y * (LATERAL - 4) }),
    ritmo: 0.92,
    bracos: { correndo: PUNHO, parado: PARA_CIMA },
    salta: true,
  },
  {
    id: "aviao",
    dura: 11.5,
    // Uma curva larga, como quem plana, até perto da lateral.
    corre: ({ s, y, passou }) => {
      const k = limita(passou / 5, 0, 1);
      return { x: s * (LINHA - 10 - 12 * k), y: y * (14 + 14 * Math.sin(k * 1.6)) };
    },
    ritmo: 0.78,
    bracos: { correndo: ABERTOS, parado: ABERTOS },
    salta: false,
  },
  {
    id: "torcida",
    dura: 12,
    corre: ({ s, y }) => ({ x: s * (LINHA + 2.4), y: y * 15 }),
    ritmo: 0.88,
    bracos: { correndo: null, parado: PARA_CIMA },
    salta: true,
  },
  {
    id: "ceu",
    dura: 10,
    corre: ({ s, y }) => ({ x: s * (LINHA - 12), y: y * 20 }),
    ritmo: 0.6,
    bracos: { correndo: null, parado: PARA_CIMA },
    salta: false,
  },
  {
    id: "garcom",
    dura: 10,
    // O gol também é de quem deu o passe: aponta para ele e corre para o abraço.
    corre: ({ s, y, garcom }) => garcom ?? { x: s * (LINHA - 14), y: y * 22 },
    ritmo: 0.85,
    bracos: { correndo: APONTA, parado: null },
    salta: false,
  },
  {
    id: "de-bracos-abertos",
    dura: 11,
    corre: ({ s, y }) => ({ x: s * (LINHA - 6), y: y * 25 }),
    ritmo: 0.7,
    bracos: { correndo: null, parado: ABERTOS },
    salta: false,
  },
];

/** A comemoração de cada um: sempre a mesma, até ele escolher outra. */
export function comemoracaoDe(j: Jogador3): Comemoracao {
  let h = 7;
  for (let k = 0; k < j.id.length; k++) h = (h * 33 + j.id.charCodeAt(k)) % 100_003;
  return COMEMORACOES[h % COMEMORACOES.length]!;
}

/** Põe os braços da comemoração por cima do corpo; `k` (0 a 1) é o quanto já levantaram. */
export function porBracos(j: Jogador3, b: Bracos | null, k: number) {
  if (!b || k <= 0) return;
  const c = j.corpo;
  const f = { x: Math.sin(c.frente), y: -Math.cos(c.frente) };
  for (const lado of ["direito", "esquerdo"] as const) {
    const p = b[lado];
    if (!p) continue;
    // Do quadro dele para o campo: à frente, à esquerda e para cima.
    apontar(
      c.pose,
      c.rumo,
      { x: f.x * p.x - f.y * p.y, y: f.y * p.x + f.x * p.y, z: p.z },
      k,
      lado,
    );
  }
}
