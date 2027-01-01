/**
 * A passada de quem está solto (andando, trotando ou no pique), lida de gravações de gente
 * de verdade em várias velocidades (`passada.dados.ts`): pés, quadril, tronco, cabeça e braços vêm do mesmo
 * passo, por isso andam juntos. Entre duas velocidades, mistura. O pé de apoio fica preso no chão, e por
 * cima entram a arrancada, a freada, a curva e o olhar.
 */
import { type Pose } from "./clipes";
import { CICLOS, COLUNAS, QUADROS } from "./passada.dados";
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
  /** Quanto o tronco e, além dele, a cabeça viram para a bola (rad). */
  tronco: number;
  cabeca?: number;
  /** O jeito de correr de cada um (-1 a 1): braço mais solto ou mais fechado, ombro que gira mais ou menos. */
  estilo?: number;
  /** A ginga: para que lado o corpo finge que vai (1 esquerda, -1 direita) e o quanto (0 a 1). */
  ginga?: { lado: number; k: number } | null;
  /** Ombro com ombro: de que lado está o rival (1 esquerda, -1 direita), vezes o quanto encosta (0 a 1). */
  ombro?: number;
  /** O pé que vai buscar a bola: qual, onde (à frente e à esquerda, m) e o quanto (0 a 1). */
  /** O pé cravado no chão em que ele gira (à frente e à esquerda, m), e quanto do giro já foi (0 a 1). */
  crava?: { pe: 0 | 1; frente: number; lado: number; u: number } | null | undefined;
  busca?: { pe: 0 | 1; frente: number; lado: number; alto: number; k: number } | null;
}

/** Entre que ciclos gravados cai a velocidade `v`, e quanto do segundo. */
function entre(v: number): [(typeof CICLOS)[number], (typeof CICLOS)[number], number] {
  let i = 0;
  while (i < CICLOS.length - 2 && v > CICLOS[i + 1]!.v) i++;
  const [a, b] = [CICLOS[i]!, CICLOS[i + 1]!];
  return [a, b, limita((v - a.v) / (b.v - a.v), 0, 1)];
}

/** O tamanho do passo a cada velocidade (m): curto andando, longo no pique. */
export function passoDe(v: number): number {
  const [a, b, t] = entre(v);
  // Mais devagar que a caminhada mais lenta, o passo encolhe.
  return (mistura(a.ciclo, b.ciclo, t) / 2) * limita(0.35 + (0.65 * v) / CICLOS[0]!.v, 0.35, 1);
}
/** Quanto a passada avança por segundo (rad). */
export const cadencia = (v: number) => (Math.PI * v) / passoDe(Math.max(v, 0.25));

const TABELAS = new Map(CICLOS.map((c) => [c, Float64Array.from(c.t, (x) => x / 1000)]));
const linha = new Float64Array(COLUNAS);
/**
 * Lê a passada gravada: velocidade `v` e ponto `c` do ciclo (0 a 1, com o pé pousando em 0). Do outro lado
 * do corpo (`so`), só interessam o pé e o braço.
 */
function ler(v: number, c: number, so = false): Float64Array {
  const [ca, cb, t] = entre(v);
  const a = TABELAS.get(ca)!;
  const b = TABELAS.get(cb)!;
  const x = (c - Math.floor(c)) * QUADROS;
  const i = Math.floor(x) % QUADROS;
  const n = (i + 1) % QUADROS;
  const f = x - Math.floor(x);
  const [ai, bi] = [(1 - t) * (1 - f), (1 - t) * f];
  const [ci, di] = [t * (1 - f), t * f];
  const [i0, n0] = [i * COLUNAS, n * COLUNAS];
  for (let k = 0; k < COLUNAS; k++) {
    if (so && k === 4) k = 18;
    linha[k] = a[i0 + k]! * ai + a[n0 + k]! * bi + b[i0 + k]! * ci + b[n0 + k]! * di;
  }
  return linha;
}
const quat = (l: Float64Array, k: number): Q => {
  const n = Math.hypot(l[k]!, l[k + 1]!, l[k + 2]!, l[k + 3]!) || 1;
  return [l[k]! / n, l[k + 1]! / n, l[k + 2]! / n, l[k + 3]! / n];
};
/** O mesmo giro do outro lado do corpo. */
const noEspelho = (q: Q): Q => [q[0], -q[1], -q[2], q[3]];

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
  // Na arrancada o corpo vai à frente dos pés; na freada ele senta e os pés passam à frente.
  const freia = Math.max(0, -m.arranca) / 8;
  const sai = Math.max(0, m.arranca) / 9;
  const inclina =
    limita(Math.atan(m.arranca / 9.8) * (m.arranca > 0 ? 0.72 : 0.42), -0.3, 0.5) +
    9 * m.baixo * (1 - 0.5 * corre) * (1 - Math.min(1, sai)) * GRAU;
  // O corte: quem muda de direção em velocidade senta no pé de fora e abre os braços.
  const corta = limita((Math.abs(m.curva) - 4) / 6, 0, 1) * corre;
  const finge = m.ginga?.k ?? 0;
  const paraLa = finge * (m.ginga?.lado ?? 0);
  const deita =
    limita(Math.atan(m.curva / 9.8) * 0.72, -0.36, 0.36) - 0.27 * paraLa - 0.08 * (m.ombro ?? 0);
  const ciclos = [cicloDoPe(m.fase, 0), cicloDoPe(m.fase, 1)] as const;
  const cd = Math.cos(m.desvio);
  const sd = Math.sin(m.desvio);
  // Devagar demais para a gravação mais lenta, o passo encolhe junto.
  const curto = limita(0.35 + (0.65 * v) / CICLOS[0]!.v, 0.35, 1);

  const l = ler(v, ciclos[0]);
  const altura =
    l[4]! * mistura(1, curto, 0.5) -
    0.045 * m.baixo * (1 - 0.4 * corre) -
    0.11 * Math.min(1, freia) -
    0.06 * Math.max(corta, finge) -
    0.03 * Math.min(1, sai) -
    (m.crava ? 0.15 * Math.sin(Math.PI * limita(0.2 + 0.7 * m.crava.u, 0, 1)) : 0) -
    // Quem deita para dentro da curva gira em volta do pé, não do quadril.
    QUADRIL * (1 - Math.cos(deita));
  const quadril = vezes(emY(-deita), vezes(emX(inclina * 0.5), quat(l, 6)));
  const estilo = m.estilo ?? 0;
  const gravado = quat(l, 10);
  // O giro do peito é o que mais distingue uma corrida da outra.
  const peito = vezes(emZ(2 * Math.atan2(gravado[2], gravado[3]) * 0.35 * estilo), gravado);
  const cabeca = quat(l, 14);
  const bracos: [Q, number][] = [[quat(l, 18), l[22]!]];
  const pes = [[l[0]!, l[1]!, l[2]!, l[3]!]];
  const d = ler(v, ciclos[1], true);
  bracos.push([noEspelho(quat(d, 18)), d[22]!]);
  pes.push([d[0]!, -d[1]!, d[2]!, d[3]!]);

  p[2] = p[2]! * (1 - k) + altura * k;
  por(p, 0, quadril, k);
  const h = QUADRIL + altura;
  for (const lado of [0, 1] as const) {
    const f = pes[lado]!;
    const base = lado ? -0.087 : 0.087;
    // Para onde a perna balança (a esquerda é x positivo). O corpo que freia deixa os pés à frente.
    const vai = f[0]! * curto + 0.17 * Math.min(1, freia) * cd - 0.2 * Math.min(1, sai);
    let y = vai * cd;
    let x = vai * sd + (f[1]! - base) * Math.abs(cd) + base * 0.9 * Math.abs(sd);
    let alto = TORNOZELO + (f[2]! - TORNOZELO) * mistura(1, curto, 0.6);
    let ponta = f[3]! * Math.abs(cd);
    const b = m.busca;
    if (b?.pe === lado && b.k > 0) {
      y = mistura(y, b.frente, b.k);
      x = mistura(x, b.lado - base, b.k);
      alto = mistura(alto, TORNOZELO + b.alto, b.k);
      ponta = mistura(ponta, 0.12, b.k);
    }
    const c = m.crava;
    if (c) {
      if (c.pe === lado) {
        y = c.frente;
        x = c.lado - base;
        alto = TORNOZELO;
        ponta = 0;
      } else {
        // O outro pé sai do chão e vai na frente, já para o lado novo.
        y = mistura(-0.16, 0.32, c.u);
        x = base * 0.5;
        alto = TORNOZELO + 0.13 * Math.sin(Math.PI * c.u);
        ponta = 0.25 * Math.sin(Math.PI * c.u);
      }
    }
    // O pé fica onde está no chão, qualquer que seja o giro do quadril.
    porPernaNoMundo(p, lado, quadril, { x: x + base, y, z: alto - h }, deita, ponta, k);
  }
  // O peito fica mais em pé do que as pernas na curva, e a cabeça quase não deita.
  const olha = limita(m.tronco + 0.4 * paraLa, -0.7, 0.7);
  por(p, 1, vezes(emZ(olha), vezes(emY(deita * 0.35), vezes(emX(inclina * 0.5), peito))), k);
  por(
    p,
    2,
    vezes(
      emZ(limita(m.cabeca ?? m.tronco * 0.6, -0.95, 0.95)),
      vezes(emY(deita * 0.45), vezes(emX(-inclina * 0.85), cabeca)),
    ),
    k,
  );
  // Equilíbrio: na curva fechada e na freada os braços abrem um pouco.
  const abre =
    (11 * Math.min(1, Math.abs(m.curva) / 10 + freia * 0.8) + 24 * Math.max(corta, 0.9 * finge)) *
    GRAU;
  for (const lado of [0, 1] as const) {
    const [ombro, cotovelo] = bracos[lado]!;
    const braco = lado ? 5 : 3;
    // O braço do lado do rival sai do corpo e segura o espaço.
    const solto = 0.07 * estilo + 0.55 * Math.max(0, (m.ombro ?? 0) * (lado ? -1 : 1));
    por(p, braco, vezes(emY(lado ? abre + solto : -abre - solto), ombro), k);
    por(p, braco + 1, emX(-cotovelo * (1 - 0.14 * estilo)), k);
  }
}

/**
 * A perna que leva o tornozelo a um ponto dado no quadro do corpo (e não no do quadril, que gira e
 * inclina a cada passo). `alvo` sai do meio do quadril; `deita` é a inclinação da curva.
 */
function porPernaNoMundo(
  p: Pose,
  lado: 0 | 1,
  quadril: Q,
  alvo: { x: number; y: number; z: number },
  deita: number,
  ponta: number,
  k: number,
) {
  // Na curva, os dois pés vão para fora junto com a inclinação do corpo.
  const t = { x: alvo.x - Math.tan(deita) * alvo.z, y: -alvo.y, z: alvo.z };
  const inv: Q = [-quadril[0], -quadril[1], -quadril[2], quadril[3]];
  const r = vezes(vezes(inv, [t.x, t.y, t.z, 0]), quadril);
  const junta = lado ? -0.087 : 0.087;
  const [x, y, z] = [r[0] - junta, r[1], r[2] + 0.01];
  // A abertura da perna no quadro do quadril, e depois duas barras no plano dela.
  const abre = Math.atan2(x, -z);
  const reto = Math.hypot(x, z);
  const dist = limita(Math.hypot(reto, y), 0.3, COXA + CANELA - 0.004);
  const rumo = Math.atan2(-y, reto);
  const A = Math.acos(
    limita((COXA * COXA + dist * dist - CANELA * CANELA) / (2 * COXA * dist), -1, 1),
  );
  const K =
    Math.PI -
    Math.acos(limita((COXA * COXA + CANELA * CANELA - dist * dist) / (2 * COXA * CANELA), -1, 1));
  const coxa = -(rumo + A);
  const perna = lado ? 10 : 7;
  por(p, perna, vezes(emY(-abre), emX(coxa)), k);
  por(p, perna + 1, emX(K), k);
  // O pé aponta para onde a gravação manda, descontando o que o quadril já inclinou.
  const tomba = 2 * Math.atan2(quadril[0], quadril[3]);
  por(p, perna + 2, emX(ponta - (coxa + K) - tomba), k);
}
