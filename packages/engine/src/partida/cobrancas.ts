/**
 * Nota de cobrança: o quanto o jogador bate bem cada bola parada, somando vários fundamentos e dois
 * traços de personalidade (o mesmo jogador, o mesmo traço, em qualquer carreira).
 *
 * - **Pênalti:** finalização (45%), frieza (25%), passe, a precisão do toque (15%), e chute de
 *   longe, a força do chute (15%).
 * - **Falta:** chute de longe (35%), finalização (20%), passe (20%), cruzamento, a curva na bola
 *   (15%), armação, a leitura da barreira (10%), mais o jeito para a bola parada.
 * - **Escanteio:** cruzamento (50%), passe (25%), armação (15%) e chute de longe (10%), mais o jeito
 *   para a bola parada.
 *
 * A frieza (o sangue-frio na hora decisiva) vem da idade, de ser estrela e de um traço sorteado pelo
 * id; o jeito para a bola parada, de −6 a +6, só do traço.
 */
import type { Atributo, Jogador } from "@newbras/data";
import { ehCraque } from "@newbras/data";
import { idadeEm } from "../evolucao";
import { Rng } from "../rng";
import type { Cobradores, JogadorPartida } from "./tipos";

export type TipoDeCobranca = keyof Cobradores;

/** O fundamento principal de cada cobrança (o que aparece ao lado do nome). */
export const FUNDAMENTO_PRINCIPAL: Record<TipoDeCobranca, Atributo> = {
  penaltis: "finalizacao",
  faltas: "chuteLonge",
  escanteios: "cruzamento",
};

/** Jeito para a bola parada, de −6 a +6, pelo id. */
export const jeitoParaBolaParada = (id: string): number =>
  Math.round(new Rng(`bola-parada:${id}`).float(-6, 6) * 10) / 10;

/**
 * Frieza, de 10 a 99: experiência (idade), estrela e o traço. Sem a idade (jogador montado à mão),
 * só o traço em volta de 55.
 */
export function frieza(id: string, idade?: number, estrela = false): number {
  const traco = new Rng(`frieza:${id}`).float(-15, 15);
  const experiencia = idade === undefined ? 0 : (Math.min(33, Math.max(18, idade)) - 24) * 2.2;
  return Math.max(10, Math.min(99, Math.round(55 + experiencia + (estrela ? 8 : 0) + traco)));
}

/** A frieza do jogador: a cravada pela planilha, quando houver; senão, a calculada. */
export function friezaDoJogador(
  j: Pick<Jogador, "id" | "nascimento" | "forca" | "forcaAuge" | "detalhes">,
  data?: string,
): number {
  return (
    j.detalhes?.frieza ?? frieza(j.id, data ? idadeEm(j.nascimento, data) : undefined, ehCraque(j))
  );
}

/** A nota de cobrança (0 a 100), sem condição, humor ou forma do dia. */
export function notaDeCobranca(
  j: Pick<JogadorPartida, "id" | "atributos" | "forca" | "frieza">,
  tipo: TipoDeCobranca,
): number {
  const a = (k: Atributo) => j.atributos[k] ?? j.forca * 0.35;
  const jeito = jeitoParaBolaParada(j.id);
  let v: number;
  if (tipo === "penaltis")
    v =
      0.45 * a("finalizacao") +
      0.25 * (j.frieza ?? frieza(j.id)) +
      0.15 * a("passe") +
      0.15 * a("chuteLonge");
  else if (tipo === "faltas")
    v =
      0.35 * a("chuteLonge") +
      0.2 * a("finalizacao") +
      0.2 * a("passe") +
      0.15 * a("cruzamento") +
      0.1 * a("armacao") +
      jeito;
  else
    v =
      0.5 * a("cruzamento") +
      0.25 * a("passe") +
      0.15 * a("armacao") +
      0.1 * a("chuteLonge") +
      jeito;
  return Math.max(1, Math.min(100, Math.round(v)));
}
