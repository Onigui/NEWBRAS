/**
 * A passada de quem está solto (andando, trotando ou no pique), calculada a cada instante em vez de
 * tirada de um gesto pronto. O pé de apoio fica preso no chão e anda para trás na mesma velocidade em
 * que o corpo vai para a frente; o outro balança por cima da grama até o próximo passo. O tronco inclina
 * na arrancada, na freada e na curva, e os braços vão contra as pernas.
 */
import { type Pose } from "./clipes";
import { limita, mistura } from "./vetor";

/** Quadril, coxa e canela do boneco (m). */
export const QUADRIL = 0.95;
const COXA = 0.42;
const CANELA = 0.44;
/** Do tornozelo ao chão, com o pé chato (m). */
export const TORNOZELO = 0.1;
const GRAU = Math.PI / 180;

/** Como o corpo está indo. As distâncias são de um corpo de 1,83 m. */
export interface Andamento {
  /** Em que ponto do passo ele está (rad; duas passadas por volta). */
  fase: number;
  /** Velocidade (m/s) e quanto a passada aparece (0 parado, 1 andando). */
  v: number;
  k: number;
  /** Para onde ele vai em relação ao quadril (rad): de lado e de costas as pernas acompanham. */
  desvio: number;
  /** Aceleração para a frente e para a direita de quem corre (m/s²). */
  arranca: number;
  curva: number;
  /** Quanto está abaixado, pronto para sair (0 a 1). */
  baixo: number;
  /** Quanto o tronco e a cabeça viram para a bola (rad). */
  tronco: number;
  /** O pé que vai buscar a bola: qual, onde (à frente e à esquerda, m) e o quanto (0 a 1). */
  busca?: { pe: 0 | 1; frente: number; lado: number; alto: number; k: number } | null;
}

/** O tamanho do passo a cada velocidade (m): curto andando, longo no pique. */
export function passoDe(v: number): number {
  if (v < 2.2) return 0.46 + 0.2 * v;
  if (v < 3.4) return mistura(0.9, 1.16, (v - 2.2) / 1.2);
  return 1.16 + 0.2 * (v - 3.4);
}
/** Quanto a passada avança por segundo (rad). */
export const cadencia = (v: number) => (Math.PI * v) / passoDe(Math.max(v, 0.25));

export type Q = [number, number, number, number];
export const vezes = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const emX = (a: number): Q => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
export const emY = (a: number): Q => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
export const emZ = (a: number): Q => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];

export function por(p: Pose, junta: number, alvo: Q, k: number) {
  const q = 3 + junta * 4;
  let s = 0;
  for (let i = 0; i < 4; i++) s += p[q + i]! * alvo[i]!;
  const sinal = s < 0 ? -1 : 1;
  let n = 0;
  for (let i = 0; i < 4; i++) {
    p[q + i] = p[q + i]! * (1 - k) + alvo[i]! * sinal * k;
    n += p[q + i]! ** 2;
  }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < 4; i++) p[q + i] = p[q + i]! / n;
}

interface Pe {
  /** À frente do quadril, para o lado, e a altura do tornozelo (m). */
  frente: number;
  alto: number;
  /** A ponta para baixo (rad). */
  ponta: number;
}
const suave = (t: number) => t * t * (3 - 2 * t);

/** Quanto do ciclo cada pé passa no chão: mais da metade andando, bem menos correndo. */
function apoio(v: number): { parte: number; atras: number; frente: number } {
  const corre = limita((v - 2.1) / 1.1, 0, 1);
  const L = passoDe(v);
  // O alcance da perna manda: na frente do corpo o pé pousa perto, e sai lá atrás.
  const total = mistura(Math.min(1.24 * L, 0.9), 0.7 + 0.022 * v, corre);
  const frente = total * mistura(0.46, 0.34, corre);
  return { parte: total / (2 * L), atras: total - frente, frente };
}

/** Onde está um pé no ponto `c` do ciclo dele (0 a 1): primeiro no chão, depois no ar. */
function pe(c: number, v: number, a: ReturnType<typeof apoio>): Pe {
  const corre = limita((v - 2.1) / 1.6, 0, 1);
  // No fim do apoio o calcanhar sobe e a ponta empurra o chão.
  const sobe = mistura(0.075, 0.12, corre);
  if (c < a.parte) {
    const t = c / a.parte;
    const sai = suave(limita((t - 0.55) / 0.45, 0, 1));
    const pousa = suave(limita(1 - t / 0.22, 0, 1));
    return {
      frente: mistura(a.frente, -a.atras, t),
      alto: TORNOZELO + sobe * sai,
      ponta: (52 * sai - mistura(16, 4, corre) * pousa) * GRAU,
    };
  }
  const t = (c - a.parte) / (1 - a.parte);
  // No ar: sai para trás com o embalo do chão, dobra o joelho e estica na frente para pousar.
  const m = (-(a.atras + a.frente) / a.parte) * (1 - a.parte) * mistura(0.32, 0.42, corre);
  const t2 = t * t;
  const t3 = t2 * t;
  const frente =
    (2 * t3 - 3 * t2 + 1) * -a.atras +
    (t3 - 2 * t2 + t) * m +
    (-2 * t3 + 3 * t2) * a.frente +
    (t3 - t2) * m;
  const calcanhar = mistura(0.05 + 0.03 * v, 0.1 + 0.058 * v, corre);
  const sobeAte = Math.sin(Math.PI * t ** 0.8) ** 1.15;
  return {
    frente,
    alto: TORNOZELO + sobe * (1 - suave(limita(t / 0.7, 0, 1))) + calcanhar * sobeAte,
    ponta: (mistura(52, -12, suave(limita(t / 0.75, 0, 1))) + 8 * sobeAte) * GRAU,
  };
}

/** Em que ponto do ciclo está cada pé (0 esquerdo, 1 direito). */
export const cicloDoPe = (fase: number, lado: 0 | 1) => {
  const c = fase / (2 * Math.PI) + (lado ? 0.5 : 0);
  return c - Math.floor(c);
};

/** Duas barras até o tornozelo, com o joelho para a frente. */
export function porPerna(
  p: Pose,
  lado: 0 | 1,
  onde: { x: number; y: number; desce: number },
  ponta: number,
  quadril: number,
  k: number,
) {
  const abre = Math.atan2(onde.x, onde.desce);
  const reto = Math.hypot(onde.x, onde.desce);
  const d = limita(Math.hypot(reto, onde.y), 0.3, COXA + CANELA - 0.008);
  const rumo = Math.atan2(onde.y, reto);
  const A = Math.acos(limita((COXA * COXA + d * d - CANELA * CANELA) / (2 * COXA * d), -1, 1));
  const K =
    Math.PI -
    Math.acos(limita((COXA * COXA + CANELA * CANELA - d * d) / (2 * COXA * CANELA), -1, 1));
  const coxa = -(rumo + A);
  const perna = lado ? 10 : 7;
  por(p, perna, vezes(emY(-abre), emX(coxa - quadril)), k);
  por(p, perna + 1, emX(K), k);
  por(p, perna + 2, emX(ponta - (coxa + K)), k);
}

/** O goleiro que cresce na frente de quem vai chutar: pernas abertas, quadril baixo e braços abertos. */
export function crescer(p: Pose, k: number) {
  if (k <= 0) return;
  const desce = 0.2;
  const quadril = 0.2;
  p[2] = p[2]! * (1 - k) - desce * k;
  por(p, 0, emX(quadril), k);
  for (const lado of [0, 1] as const) {
    const fora = lado ? -1 : 1;
    porPerna(
      p,
      lado,
      { x: fora * 0.42, y: -0.02, desce: QUADRIL - desce - TORNOZELO },
      0.1,
      quadril,
      k,
    );
    por(p, lado ? 5 : 3, vezes(emY(-fora * 0.95), emX(-0.3)), k);
    por(p, lado ? 6 : 4, emX(-0.35), k);
  }
  por(p, 1, emX(0.22), k);
}

/** Põe a passada na pose. O que já estava nela (o corpo parado) some conforme ele anda. */
export function passada(p: Pose, m: Andamento) {
  const { v } = m;
  const k = limita(m.k, 0, 1);
  const corre = limita((v - 2.1) / 1.6, 0, 1);
  const a = apoio(Math.max(v, 0.3));
  // O tronco vai para a frente na arrancada e para trás na freada; na curva o corpo todo deita para dentro.
  const inclina =
    (mistura(2, 6 + 0.9 * Math.max(0, v - 3), corre) + 9 * m.baixo * (1 - 0.5 * corre)) * GRAU +
    limita(m.arranca * 0.028, -0.3, 0.26);
  const deita = limita(Math.atan(m.curva / 9.8) * 0.8, -0.4, 0.4);
  const quadril = inclina * 0.4;
  // O corpo sobe e desce: correndo, mais baixo com o pé no chão; andando, o contrário.
  const meio = Math.cos(2 * (m.fase - Math.PI * a.parte));
  const altura =
    -mistura(0.02, 0.055, corre) -
    0.07 * m.baixo * (1 - 0.5 * corre) -
    Math.min(0.05, 0.12 * Math.max(0, -m.arranca / 9)) -
    QUADRIL * (1 - Math.cos(deita)) +
    mistura(0.016, -0.028 - 0.002 * v, corre) * meio * k;
  p[2] = p[2]! * (1 - k) + altura * k;
  // Quem deita para dentro da curva gira em volta do pé, não do quadril.
  por(p, 0, vezes(emY(-deita), emX(quadril)), k);
  const h = QUADRIL + altura;
  const cd = Math.cos(m.desvio);
  const sd = Math.sin(m.desvio);
  const passo = Math.sin(m.fase - Math.PI * a.parte + Math.PI / 2);
  for (const lado of [0, 1] as const) {
    const f = pe(cicloDoPe(m.fase, lado), v, a);
    // Para onde a perna balança, no quadro do quadril (a esquerda é x positivo).
    let y = f.frente * cd;
    let x = f.frente * sd;
    let alto = f.alto;
    let ponta = f.ponta * Math.abs(cd);
    const base = lado ? -0.087 : 0.087;
    // Correndo os pés pousam quase na mesma linha; de lado, eles abrem.
    x += base * mistura(-0.05, -0.55, corre) * Math.abs(cd) + base * 0.9 * Math.abs(sd);
    const b = m.busca;
    if (b?.pe === lado && b.k > 0) {
      y = mistura(y, b.frente, b.k);
      x = mistura(x, b.lado - base, b.k);
      alto = mistura(alto, TORNOZELO + b.alto, b.k);
      ponta = mistura(ponta, 0.12, b.k);
    }
    porPerna(p, lado, { x, y, desce: h - alto }, ponta, quadril, k);
  }
  // O tronco gira contra as pernas e olha para a bola.
  const contra = passo * mistura(5, 11, corre) * GRAU;
  por(
    p,
    1,
    vezes(emZ(limita(m.tronco, -0.75, 0.75) + contra), emX(inclina * 0.75 + 0.06 * m.baixo)),
    k,
  );
  por(p, 2, vezes(emZ(limita(m.tronco * 0.6, -0.8, 0.8) - contra), emX(-inclina * 0.9)), k);
  const balanca = mistura(10 + 9 * Math.min(v, 2.2), 30 + 2.4 * v, corre) * GRAU;
  const cotovelo = mistura(18, 82, corre) * GRAU;
  for (const lado of [0, 1] as const) {
    const vai = lado ? -passo : passo;
    const braco = lado ? 5 : 3;
    const fora = lado ? -1 : 1;
    // Equilíbrio: na curva fechada e na freada os braços abrem.
    const abre =
      (7 + 5 * corre + 9 * Math.min(1, Math.abs(m.curva) / 9 + Math.max(0, -m.arranca) / 8)) * GRAU;
    por(
      p,
      braco,
      vezes(emY(-fora * abre), emX(vai * balanca + mistura(0.02, 0.16, corre) - inclina)),
      k,
    );
    // O cotovelo fecha quando a mão vem à frente.
    por(
      p,
      braco + 1,
      vezes(emZ(-fora * 0.35 * corre), emX(-(cotovelo - vai * 16 * GRAU * corre))),
      k,
    );
  }
}
