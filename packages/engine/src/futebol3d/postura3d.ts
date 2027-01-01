/**
 * O corpo à vontade: quem espera de pé muda o peso de uma perna para a outra, põe as mãos na cintura ou
 * para trás, abaixa a cabeça, bate palmas, pula abraçado com o time. Vai por cima da passada e serve às
 * cenas fora do lance e à bola parada.
 */
import type { Pose } from "./clipes";
import { MAO_DIREITA, MAO_ESQUERDA, pontoDaJunta } from "./esqueleto";
import { emX, emY, emZ, por, porPerna, QUADRIL, TORNOZELO, vezes, type Q } from "./passada3d";
import { limita, type V3 } from "./vetor";

export type Jeito = "solto" | "cintura" | "para-tras" | "maos-na-cabeca";

/** A direção de cada parte do braço no quadro do peito: para fora, para a frente e para cima. */
export interface Braco {
  umero: V3;
  antebraco: V3;
}
const v = (fora: number, frente: number, cima: number): V3 => ({ x: fora, y: frente, z: cima });
const BRACOS: Record<Exclude<Jeito, "solto">, Braco> = {
  cintura: { umero: v(0.62, -0.22, -0.75), antebraco: v(-0.62, 0.34, -0.7) },
  "para-tras": { umero: v(0.2, -0.45, -0.87), antebraco: v(-0.78, -0.14, -0.6) },
  "maos-na-cabeca": { umero: v(0.72, 0.3, 0.62), antebraco: v(-0.92, -0.12, 0.36) },
};

const inverso = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
function girar(q: Q, a: V3): V3 {
  const [x, y, z] = vezes(vezes(q, [a.x, a.y, a.z, 0]), inverso(q));
  return { x, y, z };
}
/** O giro mais curto do osso caído (0, 0, -1) até a direção `d`. */
function ate(d: V3): Q {
  const n = Math.hypot(d.x, d.y, d.z) || 1;
  const w = 1 - d.z / n;
  if (w < 1e-4) return [1, 0, 0, 0];
  const m = Math.hypot(d.y / n, d.x / n, w);
  return [d.y / n / m, -d.x / n / m, 0, w / m];
}

/** Põe um braço dobrado na pose: para onde vai a parte de cima e a de baixo, no quadro do peito. */
export function porBraco(p: Pose, braco: "direito" | "esquerdo", b: Braco, k: number) {
  if (k <= 0) return;
  const s = braco === "esquerdo" ? 1 : -1;
  const ombro = ate({ x: b.umero.x * s, y: -b.umero.y, z: b.umero.z });
  const a = girar(inverso(ombro), {
    x: b.antebraco.x * s,
    y: -b.antebraco.y,
    z: b.antebraco.z,
  });
  por(p, s > 0 ? 3 : 5, ombro, k);
  por(p, s > 0 ? 4 : 6, ate(a), k);
}

/**
 * Parado, à vontade, no instante `t` (s): o quadril vai devagar para cima de uma perna e a outra relaxa.
 * `k` (0 a 1) é o quanto; andando, some.
 */
export function aVontade(p: Pose, t: number, jeito: Jeito, k: number) {
  if (k <= 0) return;
  // Troca de perna a cada poucos segundos e fica um tempo em cada uma.
  const lado = Math.tanh(2.6 * Math.sin(t * 0.62));
  const respira = Math.sin(t * 1.7);
  const vai = 0.045 * lado;
  const cai = 0.05 * lado;
  const desce = 0.022;
  p[2] = p[2]! * (1 - k) - desce * k;
  por(p, 0, vezes(emZ(0.05 * Math.sin(t * 0.37)), emY(cai)), k);
  for (const l of [0, 1] as const) {
    const fora = l ? -1 : 1;
    // A perna solta fica um pouco à frente, com o joelho dobrado.
    const solta = Math.max(0, -lado * fora);
    porPerna(
      p,
      l,
      {
        x: fora * 0.03 - vai + cai * 0.9,
        y: 0.07 * solta - 0.01,
        desce: QUADRIL - desce - TORNOZELO - 0.02 * solta,
      },
      0.04 + 0.1 * solta,
      0,
      k,
    );
    const braco = l ? "direito" : "esquerdo";
    if (jeito === "solto")
      porBraco(
        p,
        braco,
        {
          umero: v(0.17 + 0.02 * respira, 0.02 - 0.05 * lado * fora, -1),
          antebraco: v(0.02, 0.2, -1),
        },
        k,
      );
    else porBraco(p, braco, BRACOS[jeito], k);
  }
  // O tronco compensa o quadril, e o peito abre quando ele respira.
  por(p, 1, vezes(emY(-cai * 1.3), emX(0.02 - 0.015 * respira)), k);
}

/** O braço junto do corpo, para a bola não bater nele: parado, para trás; andando, só colado. */
export function recolherBracos(p: Pose, parado: boolean, k: number) {
  const b = parado
    ? BRACOS["para-tras"]
    : { umero: v(0.08, -0.12, -1), antebraco: v(-0.12, 0.45, -0.75) };
  for (const braco of ["direito", "esquerdo"] as const) porBraco(p, braco, b, k * 0.9);
}

const PEITO = 1;
const BRACO = 0.33;
/** Do cotovelo ao meio da luva. */
const ATE_A_LUVA = 0.27;
/** Do centro da bola à luva que encosta nela. */
const NA_BOLA = 0.12;

const menos = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const soma = (a: V3, b: V3, k: number): V3 => ({
  x: a.x + b.x * k,
  y: a.y + b.y * k,
  z: a.z + b.z * k,
});
const ponto = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const unidade = (a: V3): V3 => {
  const n = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / n, y: a.y / n, z: a.z / n };
};
/** O giro mais curto da direção `a` até a `b` (unitárias). */
function doisRumos(a: V3, b: V3): Q {
  const w = 1 + ponto(a, b);
  if (w < 1e-4) return [1, 0, 0, 0];
  const q = [a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x, w] as const;
  const n = Math.hypot(...q);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

/**
 * A luva do goleiro vai até a bola: dobra ou estica o braço para ela encostar em `bola` (no quadro do
 * corpo), com força `k` (0 a 1). O outro braço só acompanha se já estava indo junto.
 */
export function levarAsMaos(p: Pose, bola: V3, k: number) {
  if (k <= 0) return;
  const peito = pontoDaJunta(p, PEITO);
  const eixos = (
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ] as const
  ).map(([x, y, z]) => menos(pontoDaJunta(p, PEITO, x, y, z), peito));
  const noPeito = (d: V3): V3 => ({
    x: ponto(d, eixos[0]!),
    y: ponto(d, eixos[1]!),
    z: ponto(d, eixos[2]!),
  });
  const bracos = [MAO_ESQUERDA, MAO_DIREITA].map((mao) => {
    const luva = pontoDaJunta(p, mao, 0, 0, -ATE_A_LUVA);
    const longe = menos(luva, bola);
    return { mao, luva, longe: Math.hypot(longe.x, longe.y, longe.z) };
  });
  const perto = Math.min(bracos[0]!.longe, bracos[1]!.longe);
  for (const { mao, luva, longe } of bracos) {
    if (longe > perto && longe > 0.55) continue;
    const ombro = pontoDaJunta(p, mao - 1);
    const cotovelo = pontoDaJunta(p, mao);
    const ate = noPeito(menos(bola, ombro));
    const d = unidade(ate);
    const r = limita(Math.hypot(ate.x, ate.y, ate.z) - NA_BOLA, 0.14, (BRACO + ATE_A_LUVA) * 0.995);
    const umero = unidade(noPeito(menos(cotovelo, ombro)));
    const ante = unidade(noPeito(menos(luva, cotovelo)));
    // O cotovelo dobra para o lado em que já estava.
    const lado = soma(umero, d, -ponto(umero, d));
    const cos = limita((BRACO ** 2 + r ** 2 - ATE_A_LUVA ** 2) / (2 * BRACO * r), -1, 1);
    const u = unidade(
      soma({ x: d.x * cos, y: d.y * cos, z: d.z * cos }, unidade(lado), Math.sqrt(1 - cos * cos)),
    );
    const f = unidade(
      menos(soma({ x: 0, y: 0, z: 0 }, d, r), soma({ x: 0, y: 0, z: 0 }, u, BRACO)),
    );
    const i = 3 + (mao - 1) * 4;
    const q: Q = [p[i]!, p[i + 1]!, p[i + 2]!, p[i + 3]!];
    const e: Q = [p[i + 4]!, p[i + 5]!, p[i + 6]!, p[i + 7]!];
    const gira = doisRumos(umero, u);
    const novo = vezes(gira, q);
    const dobra = vezes(doisRumos(girar(gira, ante), f), vezes(novo, e));
    por(p, mao - 1, novo, k);
    por(p, mao, vezes(inverso(novo), dobra), k);
  }
}

/** A cabeça baixa de quem perdeu. */
export function cabisbaixo(p: Pose, k: number) {
  if (k <= 0) return;
  const atual: Q = [p[11]!, p[12]!, p[13]!, p[14]!];
  por(p, 2, vezes(atual, emX(0.62)), k);
  const peito: Q = [p[7]!, p[8]!, p[9]!, p[10]!];
  por(p, 1, vezes(peito, emX(0.1)), k);
}

/** Palmas; no alto, para a torcida. `t` em segundos. */
export function palmas(p: Pose, t: number, alto: number, k: number) {
  if (k <= 0) return;
  const abre = 0.5 + 0.5 * Math.sin(t * 15);
  for (const braco of ["direito", "esquerdo"] as const)
    porBraco(
      p,
      braco,
      {
        umero: v(0.42 + 0.12 * abre, 0.72, -0.42 + 0.95 * alto),
        antebraco: v(-0.62 + 0.5 * abre, 0.62 - 0.35 * alto, 0.42 + 0.5 * alto),
      },
      k,
    );
}

/** Pula no lugar: `alto` (m) é quanto os pés saem do chão agora; perto de zero, os joelhos amortecem. */
export function pulinho(p: Pose, alto: number, k: number) {
  if (k <= 0) return;
  const dobra = 0.09 * Math.max(0, 1 - alto / 0.07);
  p[2] = p[2]! * (1 - k) + (alto - dobra) * k;
  for (const l of [0, 1] as const) {
    const fora = l ? -1 : 1;
    const estica = Math.min(1, alto / 0.1);
    porPerna(
      p,
      l,
      { x: fora * 0.05, y: -0.05 * estica, desce: QUADRIL - TORNOZELO - dobra - 0.05 * estica },
      0.55 * estica,
      0,
      k,
    );
  }
}
