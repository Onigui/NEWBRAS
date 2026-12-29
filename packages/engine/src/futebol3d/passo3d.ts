/**
 * Andar. A biblioteca de movimentos só tem corrida: abaixo de uns 3 m/s ninguém tinha passo, e por isso
 * quem estava longe do lance corria, freava agachado e congelava. Aqui ficam a postura reta e a passada
 * de caminhada, postas por cima do corpo parado. Servem ao jogo e às cenas fora dele.
 */
import { olharDe, type Pose } from "./clipes";
import { limita } from "./vetor";

/** O giro no eixo que atravessa o corpo: positivo joga a ponta para trás (ele olha para -y no clipe). */
function dobrar(p: Pose, junta: number, graus: number, k: number) {
  const q = 3 + junta * 4;
  const m = (graus * Math.PI) / 360;
  const alvo = [Math.sin(m), 0, 0, Math.cos(m)];
  const s = p[q]! * alvo[0]! + p[q + 3]! * alvo[3]! < 0 ? -1 : 1;
  let n = 0;
  for (let i = 0; i < 4; i++) {
    p[q + i] = p[q + i]! * (1 - k) + alvo[i]! * s * k;
    n += p[q + i]! ** 2;
  }
  n = Math.sqrt(n);
  for (let i = 0; i < 4; i++) p[q + i] = p[q + i]! / n;
}

/**
 * Longe do lance ninguém fica agachado, pronto para arrancar: pernas esticadas e tronco reto. `k` (0 a
 * 1) é o quanto: perto da bola ele fica no meio do caminho.
 */
export function emPe(p: Pose, k = 1) {
  if (k <= 0) return;
  const gira = olharDe(p, 3) / 2;
  const alvo = [0, 0, Math.sin(gira), Math.cos(gira)];
  const s = p[5]! * alvo[2]! + p[6]! * alvo[3]! < 0 ? -1 : 1;
  let n = 0;
  for (let i = 0; i < 4; i++) {
    p[3 + i] = p[3 + i]! * (1 - k) + alvo[i]! * s * k;
    n += p[3 + i]! ** 2;
  }
  n = Math.sqrt(n);
  for (let i = 0; i < 4; i++) p[3 + i] = p[3 + i]! / n;
  for (const j of [7, 8, 9, 10, 11, 12]) dobrar(p, j, 0, k);
  dobrar(p, 1, 0, 0.8 * k);
  p[2] = p[2]! * (1 - k) - 0.012 * k;
}

/**
 * A passada `f` (rad) da caminhada, a `v` m/s. `k` (0 a 1) é o quanto ele está andando. As pernas e os
 * braços balançam por cima da pose parada.
 */
export function caminhada(p: Pose, f: number, k: number, v: number) {
  if (k < 0.01) return;
  const abre = 17 + 4.5 * Math.min(2.6, v);
  for (const [lado, fase] of [
    [0, 0],
    [1, Math.PI],
  ] as const) {
    const s = Math.sin(f + fase);
    const c = Math.cos(f + fase);
    const coxa = -(abre * s + 4);
    const joelho = 7 + 46 * Math.max(0, Math.cos(f + fase - 0.35)) ** 1.6;
    const perna = lado ? 10 : 7;
    dobrar(p, perna, coxa, k);
    dobrar(p, perna + 1, joelho, k);
    // O pé fica quase chato no chão e aponta para baixo quando sai dele.
    dobrar(p, perna + 2, -(coxa + joelho) * 0.72 + 9 * Math.max(0, -s) * (c > 0 ? 1 : 0), k);
    // O braço vai com a perna do outro lado.
    const braco = lado ? 5 : 3;
    dobrar(p, braco, abre * 0.72 * s, k);
    dobrar(p, braco + 1, -16 - 8 * Math.max(0, -s), k);
  }
  p[2] = p[2]! * (1 - k) + (-0.022 - 0.016 * Math.cos(2 * f)) * k;
}

/** Radianos de passada por metro: um passo a cada 73 cm. */
export const PASSADA = 4.3;
/** Até que velocidade se anda; daí para cima, corre (m/s). */
export const ANDANDO = 2.7;
/** Quem vem trotando até esta velocidade e quer andar já troca de passo (m/s): sem isso ele não parava de trotar. */
export const TROTE = 3.6;
/** O quanto a passada aparece nesta velocidade (0 a 1). */
export const quantoAnda = (v: number) => limita(v / 1.1, 0, 1);
