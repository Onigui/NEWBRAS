/**
 * A nota do jogador na partida (0,5 a 10, de meio em meio ponto), a mesma para os dois motores:
 * parte de 6 e soma o que ele fez.
 */
import type { EstatisticasJogador } from "./tipos";

type Feitos = Pick<
  EstatisticasJogador,
  | "gols"
  | "assistencias"
  | "chutes"
  | "chutesNoGol"
  | "passes"
  | "passesCertos"
  | "passesDecisivos"
  | "desarmes"
  | "interceptacoes"
  | "faltas"
  | "dribles"
  | "amarelos"
  | "vermelho"
  | "golsContra"
  | "defesas"
  | "golsSofridos"
  | "minutos"
>;

/** `familia`: a posição de base da função (G, Z, L, V, M, A). */
export function notaDoJogador(
  familia: string,
  e: Feitos,
  feitos: number,
  sofridos: number,
): number {
  let n = 6;
  n += 1.15 * e.gols + 0.7 * e.assistencias + 0.2 * e.chutesNoGol + 0.2 * e.passesDecisivos;
  // Chute para fora e passe errado descontam; passe certo soma pouco (volume não é nota).
  n -= 0.06 * (e.chutes - e.chutesNoGol);
  n += 0.006 * e.passesCertos - 0.05 * (e.passes - e.passesCertos);
  n += 0.1 * e.desarmes + 0.025 * e.interceptacoes - 0.1 * e.faltas;
  // Quem quase não participou do jogo não sai bem avaliado.
  const participacao = e.passes + e.desarmes + e.interceptacoes + e.chutes + e.dribles;
  if (familia !== "G" && e.minutos >= 60 && participacao < 20) n -= 0.4;
  n -= 0.5 * e.amarelos + (e.vermelho ? 2 : 0) + e.golsContra;
  if (familia === "G") {
    n += 0.35 * e.defesas - 0.45 * e.golsSofridos;
    if (e.golsSofridos === 0 && e.minutos >= 60) n += 0.6;
  } else if (familia === "Z" || familia === "L") {
    n -= 0.2 * e.golsSofridos;
    if (e.golsSofridos === 0 && e.minutos >= 60) n += 0.4;
  }
  n += feitos > sofridos ? 0.3 : feitos < sofridos ? -0.3 : 0;
  // Nota alta é rara: acima de 7, ela se aproxima de 10 sem chegar (um hat-trick com jogo bom
  // fica perto de 9,5; o 10 é raríssimo), como nas notas do futebol de verdade.
  if (n > 7) n = 7 + 3 * (1 - Math.exp(-(n - 7) / 2.5));
  if (e.minutos < 20) n = 6 + (n - 6) * (e.minutos / 20);
  return Math.max(0.5, Math.min(10, Math.round(n * 2) / 2));
}
