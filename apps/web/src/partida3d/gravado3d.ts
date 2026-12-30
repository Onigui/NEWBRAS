/** Toca os gestos gravados de gente de verdade (`gravados.dados.ts`) na pose do motor. */
import { POR_QUADRO, type Pose, type V2 } from "@newbras/engine/futebol3d";
import { GRAVADOS, POR_SEGUNDO } from "./gravados.dados";

export type Gravado = keyof typeof GRAVADOS;
/** Os jeitos de esperar em pé; estes se repetem sem emenda. */
export const ESPERAS = ["espera1", "espera2", "espera3", "espera4", "espera5"] as const;
const repete = new Set<Gravado>(ESPERAS);
/** No espelho, o osso de um lado vira o do outro. */
const PAR = [0, 1, 2, 5, 6, 3, 4, 10, 11, 12, 7, 8, 9];

/**
 * Põe na pose o instante `t` (s) da gravação, por cima do que havia, e diz para onde ela levou o corpo.
 * `espelho` troca os lados: o mesmo gesto parece outro.
 */
export function gesto(nome: Gravado, t: number, pose: Pose, espelho = false, k = 1): V2 {
  const d: readonly number[] = GRAVADOS[nome];
  const n = d.length / POR_QUADRO;
  const volta = repete.has(nome);
  let f = Math.max(0, t) * POR_SEGUNDO;
  f = volta ? f % n : Math.min(f, n - 1.001);
  const i = Math.floor(f);
  const [a, b] = [i * POR_QUADRO, (volta ? (i + 1) % n : i + 1) * POR_QUADRO];
  const m = f - i;
  const le = (c: number) => (d[a + c]! * (1 - m) + d[b + c]! * m) / 1000;
  pose[2] = pose[2]! * (1 - k) + le(2) * k;
  for (let j = 0; j < PAR.length; j++) {
    const de = 3 + (espelho ? PAR[j]! : j) * 4;
    const s = espelho ? -1 : 1;
    const q = [le(de), s * le(de + 1), s * le(de + 2), le(de + 3)];
    const em = 3 + j * 4;
    let igual = 0;
    for (let c = 0; c < 4; c++) igual += q[c]! * pose[em + c]!;
    const sinal = igual < 0 ? -1 : 1;
    let soma = 0;
    for (let c = 0; c < 4; c++) {
      pose[em + c] = pose[em + c]! * (1 - k) + sinal * q[c]! * k;
      soma += pose[em + c]! ** 2;
    }
    soma = Math.sqrt(soma) || 1;
    for (let c = 0; c < 4; c++) pose[em + c] = pose[em + c]! / soma;
  }
  return { x: (espelho ? -1 : 1) * le(0) * k, y: le(1) * k };
}
