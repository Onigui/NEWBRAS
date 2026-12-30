/**
 * As comemorações de gol. Cada uma tem o seu tempo, e o jogo espera ela acabar (a tela pode pular).
 * Aqui fica o que o autor do gol faz a cada instante: para onde corre, o que os braços fazem, e onde
 * ele para para a torcida e os companheiros chegarem.
 */
import type { IdDaComemoracao } from "@newbras/data";
import { LATERAL, LINHA } from "./bola";
import type { Pose } from "./clipes";
import type { Jogador3 } from "./jogo3d";
import { apontar } from "./gesto3d";
import { porBraco, type Braco } from "./postura3d";
import { limita, type V2, type V3 } from "./vetor";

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
/** Para onde cada braço aponta, esticado; ou, no quadro do peito, como ele fica dobrado. */
interface Bracos {
  direito?: V3 | Braco;
  esquerdo?: V3 | Braco;
}
/** Um braço dobrado: a parte de cima e a de baixo, para fora, para a frente e para cima. */
const dobrado = (cima: [number, number, number], baixo: [number, number, number]): Braco => ({
  umero: { x: cima[0], y: cima[1], z: cima[2] },
  antebraco: { x: baixo[0], y: baixo[1], z: baixo[2] },
});
const CORACAO = dobrado([0.35, 0.62, -0.62], [-0.74, 0.42, 0.62]);
const SILENCIO = dobrado([0.3, 0.72, -0.42], [-0.62, -0.38, 0.7]);
const CRUZADO = dobrado([0.22, 0.42, -0.88], [-0.93, 0.34, 0.2]);
const CRUZADO_POR_CIMA = dobrado([0.26, 0.52, -0.82], [-0.95, 0.24, 0.12]);
const NO_PEITO = dobrado([0.36, 0.34, -0.86], [-0.88, 0.06, 0.46]);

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
  {
    id: "coracao",
    dura: 11,
    corre: ({ s, y }) => ({ x: s * (LINHA - 5), y: y * 22 }),
    ritmo: 0.82,
    bracos: { correndo: PUNHO, parado: { direito: CORACAO, esquerdo: CORACAO } },
    salta: false,
  },
  {
    id: "silencio",
    dura: 10.5,
    corre: ({ s, y }) => ({ x: s * (LINHA - 3), y: y * 27 }),
    ritmo: 0.66,
    bracos: { correndo: { direito: SILENCIO }, parado: { direito: SILENCIO } },
    salta: false,
  },
  {
    id: "bracos-cruzados",
    dura: 10.5,
    corre: ({ s, y }) => ({ x: s * (LINHA - 8), y: y * 24 }),
    ritmo: 0.72,
    bracos: { correndo: null, parado: { direito: CRUZADO, esquerdo: CRUZADO_POR_CIMA } },
    salta: false,
  },
  {
    id: "mao-no-peito",
    dura: 11,
    corre: ({ s, y }) => ({ x: s * (LINHA - 4), y: y * 18 }),
    ritmo: 0.78,
    bracos: {
      correndo: { direito: NO_PEITO },
      parado: { direito: NO_PEITO, esquerdo: { x: 0.15, y: 0.35, z: 1 } },
    },
    salta: false,
  },
];

/** A comemoração de cada um: sempre a mesma, até ele escolher outra. */
export function comemoracaoDe(j: {
  id: string;
  dados: Pick<Jogador3["dados"], "aparencia">;
}): Comemoracao {
  const quis = j.dados.aparencia?.comemoracao;
  const escolhida = quis && COMEMORACOES.find((c) => c.id === quis);
  if (escolhida) return escolhida;
  let h = 7;
  for (let k = 0; k < j.id.length; k++) h = (h * 33 + j.id.charCodeAt(k)) % 100_003;
  return COMEMORACOES[h % COMEMORACOES.length]!;
}

/** Põe os braços da comemoração por cima do corpo; `k` (0 a 1) é o quanto já levantaram. */
export function porBracos(j: Jogador3, b: Bracos | null, k: number) {
  if (!b || k <= 0) return;
  const c = j.corpo;
  bracosNaPose(c.pose, c.rumo, c.frente, b, k);
}

/** O mesmo, em qualquer pose: também serve ao editor de aparência. */
export function bracosNaPose(pose: Pose, rumo: number, frente: number, b: Bracos, k: number) {
  const f = { x: Math.sin(frente), y: -Math.cos(frente) };
  for (const lado of ["direito", "esquerdo"] as const) {
    const p = b[lado];
    if (!p) continue;
    if ("umero" in p) {
      porBraco(pose, lado, p, k);
      continue;
    }
    // Do quadro dele para o campo: à frente, à esquerda e para cima.
    apontar(pose, rumo, { x: f.x * p.x - f.y * p.y, y: f.y * p.x + f.x * p.y, z: p.z }, k, lado);
  }
}
