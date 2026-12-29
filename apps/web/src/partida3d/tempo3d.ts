/** A hora e o tempo de cada partida, e o que isso faz com o gramado. */
import type { Piso } from "@newbras/engine/futebol3d";
import type { Ambiente } from "./materia3d";

export type Hora = Ambiente["hora"];
export type Tempo = Ambiente["tempo"];
export const HORAS: readonly Hora[] = ["dia", "tarde", "noite"];
export const TEMPOS: readonly Tempo[] = ["limpo", "chuva", "neblina", "neve"];

/** Quanto cada tempo aparece quando ninguém escolhe. */
const VEZES: Record<Tempo, number> = { limpo: 62, chuva: 22, neblina: 9, neve: 7 };

/** Um número de 0 a 1 que sai sempre igual para a mesma partida. */
function dado(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** O que a pessoa escolheu, e o resto sorteado pela semente da partida. */
export function ambienteDaPartida(
  semente: string,
  { hora, tempo }: { hora?: Hora | null; tempo?: Tempo | null } = {},
): Ambiente {
  let resta = dado(`tempo-${semente}`) * 100;
  const sorteado = TEMPOS.find((t) => (resta -= VEZES[t]) < 0) ?? "limpo";
  return {
    hora: hora ?? HORAS[Math.floor(dado(`hora-${semente}`) * HORAS.length)]!,
    tempo: tempo ?? sorteado,
  };
}

export function pisoDoTempo(tempo: Tempo): Piso {
  return tempo === "chuva" ? "molhado" : tempo === "neve" ? "neve" : "seco";
}
