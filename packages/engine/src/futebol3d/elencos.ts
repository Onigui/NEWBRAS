/** Os dois times do teste em 3D: nomes inventados e notas que aparecem em campo. */
import type { Atleta, Notas, Papel } from "./partida3d";

const N = (
  velocidade: number,
  agilidade: number,
  tecnica: number,
  passe: number,
  chute: number,
  visao: number,
  desarme: number,
  posicao: number,
  reflexo = 20,
): Notas => ({ velocidade, agilidade, tecnica, passe, chute, visao, desarme, posicao, reflexo });
const A = (nome: string, numero: number, papel: Papel, altura: number, notas: Notas): Atleta => ({
  nome,
  numero,
  papel,
  altura,
  notas,
});

export const ATAQUE: readonly Atleta[] = [
  A("Dario", 8, "meia", 1.79, N(76, 78, 84, 88, 78, 88, 68, 78)),
  A("Bruno Sá", 5, "meia", 1.84, N(74, 72, 80, 86, 72, 82, 78, 80)),
  A("Yuri", 7, "ponta", 1.74, N(93, 92, 90, 80, 82, 80, 45, 74)),
  A("Caetano", 11, "ponta", 1.77, N(91, 86, 86, 82, 80, 78, 48, 72)),
  A("Murilo", 9, "atacante", 1.86, N(86, 80, 82, 74, 92, 80, 42, 90)),
  A("Téo", 10, "meia", 1.75, N(82, 90, 94, 92, 86, 94, 50, 84)),
];
export const DEFESA: readonly Atleta[] = [
  A("Falcone", 1, "goleiro", 1.92, N(62, 78, 50, 60, 30, 70, 30, 84, 86)),
  A("Ivo", 3, "zagueiro", 1.89, N(76, 68, 60, 66, 40, 70, 84, 86)),
  A("Régis", 4, "zagueiro", 1.91, N(72, 64, 58, 64, 42, 68, 86, 84)),
  A("Nando", 2, "lateral", 1.78, N(86, 80, 72, 74, 50, 70, 80, 78)),
  A("Wesley", 6, "lateral", 1.76, N(88, 82, 74, 74, 52, 72, 78, 76)),
  A("Otto", 14, "volante", 1.83, N(78, 74, 72, 78, 62, 76, 84, 82)),
  A("Marlon", 15, "volante", 1.81, N(80, 76, 70, 74, 58, 72, 80, 78)),
];
