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

/** Os pesos da nota: cada motor conta as coisas num volume diferente. */
export interface PesosDaNota {
  gol: number;
  chuteNoGol: number;
  passeDecisivo: number;
  passeCerto: number;
  passeErrado: number;
  /** Quanto o passe do goleiro pesa (o chutão para frente erra muito e conta pouco). */
  passeDoGoleiro: number;
  desarme: number;
  interceptacao: number;
  defesa: number;
  golSofridoGoleiro: number;
  golSofridoDefensor: number;
  semSofrerDefensor: number;
  base: number;
  /** Ajuste da família (G, Z, L, V, M, A): o que a posição faz e o jogo não conta. */
  familia: Partial<Record<string, number>>;
}

/** Os pesos do motor de lances (o antigo, guardado nas Opções). */
export const PESOS_DE_LANCES: PesosDaNota = {
  gol: 1.15,
  chuteNoGol: 0.2,
  passeDecisivo: 0.2,
  passeCerto: 0.006,
  passeErrado: 0.05,
  passeDoGoleiro: 1,
  desarme: 0.1,
  interceptacao: 0.025,
  defesa: 0.35,
  golSofridoGoleiro: 0.45,
  golSofridoDefensor: 0.2,
  semSofrerDefensor: 0.4,
  base: 0,
  familia: {},
};

/**
 * Os pesos do motor em tempo real (19/12/2026), medidos em 360 jogos para cada posição ficar na
 * média do futebol de verdade (6,0 a 6,9, média 6,4):
 * - as interceptações são poucas e decidem (no motor de lances eram 13 por zagueiro);
 * - o passe errado pesa menos (o acerto de passe do motor novo é mais baixo) e o chutão do
 *   goleiro quase não conta;
 * - zagueiro e lateral ganham pelo trabalho que o jogo não conta (cortes, coberturas, bolas
 *   aéreas), e o atacante um pouco menos pelo chute no gol (o motor novo chuta mais no gol).
 */
export const PESOS_TEMPO_REAL: PesosDaNota = {
  gol: 1,
  chuteNoGol: 0.08,
  passeDecisivo: 0.15,
  passeCerto: 0.004,
  passeErrado: 0.025,
  passeDoGoleiro: 0.4,
  desarme: 0.15,
  interceptacao: 0.1,
  defesa: 0.25,
  golSofridoGoleiro: 0.45,
  golSofridoDefensor: 0.15,
  semSofrerDefensor: 0.3,
  base: 0.1,
  familia: { L: 0.5, Z: 0.3, A: -0.2 },
};

/**
 * Os pesos da partida com corpo (25/12/2026), medidos em 28 jogos entre times de 74 a 86: os do tempo
 * real, com o ajuste de cada posição refeito para todas ficarem perto de 6,4.
 */
export const PESOS_COM_CORPO: PesosDaNota = {
  ...PESOS_TEMPO_REAL,
  familia: { Z: 0.2, L: -0.05, V: -0.2, M: -0.15, A: 0 },
};

/** `familia`: a posição de base da função (G, Z, L, V, M, A). */
export function notaDoJogador(
  familia: string,
  e: Feitos,
  feitos: number,
  sofridos: number,
  w: PesosDaNota = PESOS_DE_LANCES,
): number {
  let n = 6;
  n += w.gol * e.gols + 0.7 * e.assistencias + w.chuteNoGol * e.chutesNoGol;
  n += w.passeDecisivo * e.passesDecisivos;
  // Chute para fora e passe errado descontam; passe certo soma pouco (volume não é nota).
  n -= 0.06 * (e.chutes - e.chutesNoGol);
  const passe = w.passeCerto * e.passesCertos - w.passeErrado * (e.passes - e.passesCertos);
  n += familia === "G" ? w.passeDoGoleiro * passe : passe;
  n += w.desarme * e.desarmes + w.interceptacao * e.interceptacoes - 0.1 * e.faltas;
  // Quem quase não participou do jogo não sai bem avaliado.
  const participacao = e.passes + e.desarmes + e.interceptacoes + e.chutes + e.dribles;
  if (familia !== "G" && e.minutos >= 60 && participacao < 20) n -= 0.4;
  n -= 0.5 * e.amarelos + (e.vermelho ? 2 : 0) + e.golsContra;
  if (familia === "G") {
    n += w.defesa * e.defesas - w.golSofridoGoleiro * e.golsSofridos;
    if (e.golsSofridos === 0 && e.minutos >= 60) n += 0.6;
  } else if (familia === "Z" || familia === "L") {
    n -= w.golSofridoDefensor * e.golsSofridos;
    if (e.golsSofridos === 0 && e.minutos >= 60) n += w.semSofrerDefensor;
  }
  n += feitos > sofridos ? 0.3 : feitos < sofridos ? -0.3 : 0;
  n += w.base + (w.familia[familia] ?? 0);
  // Nota alta é rara: acima de 7, ela se aproxima de 10 sem chegar (um hat-trick com jogo bom
  // fica perto de 9,5; o 10 é raríssimo), como nas notas do futebol de verdade.
  if (n > 7) n = 7 + 3 * (1 - Math.exp(-(n - 7) / 2.5));
  if (e.minutos < 20) n = 6 + (n - 6) * (e.minutos / 20);
  return Math.max(0.5, Math.min(10, Math.round(n * 2) / 2));
}
