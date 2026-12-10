/**
 * Personalidade dos jogadores (17n, aprovada pelo dono em 10/12/2026): ambição, lealdade,
 * profissionalismo e temperamento, de 1 a 20. Sai do id (o mesmo jogador tem a mesma
 * personalidade em qualquer carreira), com um empurrão da estrela e do potencial na ambição.
 * Fica ao lado da liderança e da frieza, que já existiam.
 *
 * Onde pesa (só no clube do técnico, sem mexer no resto do mundo):
 * - **Profissionalismo:** quanto o treino rende para o jovem (de 75% a 125%).
 * - **Ambição e lealdade:** quem pede para sair, quem pede para jogar e quem pede aumento.
 * - **Temperamento:** quem puxa a briga no vestiário.
 */
import type { Jogador } from "@newbras/data";
import { Rng } from "../rng";

export interface Personalidade {
  ambicao: number;
  lealdade: number;
  profissionalismo: number;
  temperamento: number;
}

export type TracoDaPersonalidade = keyof Personalidade;

/** O que se destaca: o traço e se é alto ou baixo. */
export type DestaqueDaPersonalidade =
  | "ambicioso"
  | "acomodado"
  | "leal"
  | "pensa-na-carreira"
  | "profissional"
  | "pouco-dedicado"
  | "esquentado"
  | "tranquilo";

const limitar = (v: number) => Math.max(1, Math.min(20, Math.round(v)));

export function personalidadeDe(
  j: Pick<Jogador, "id" | "forca" | "potencial" | "estrela">,
): Personalidade {
  const rng = new Rng(`personalidade:${j.id}`);
  const ambicao = limitar(
    rng.normal(10.5, 3.5) +
      (j.estrela ? 2 : 0) +
      (j.potencial - j.forca >= 10 ? 1.5 : 0) +
      (j.potencial >= 85 ? 1.5 : 0),
  );
  const lealdade = limitar(rng.normal(10.5, 3.5) - (ambicao - 10) * 0.25);
  const profissionalismo = limitar(rng.normal(11, 3.5));
  const temperamento = limitar(rng.normal(9.5, 4));
  return { ambicao, lealdade, profissionalismo, temperamento };
}

/** Os traços que chamam atenção (16 ou mais, 5 ou menos), do mais forte para o mais fraco. */
export function destaquesDaPersonalidade(p: Personalidade): DestaqueDaPersonalidade[] {
  const todos: { d: DestaqueDaPersonalidade; peso: number }[] = [];
  const ver = (v: number, alto: DestaqueDaPersonalidade, baixo: DestaqueDaPersonalidade) => {
    if (v >= 16) todos.push({ d: alto, peso: v - 15 });
    else if (v <= 5) todos.push({ d: baixo, peso: 6 - v });
  };
  ver(p.profissionalismo, "profissional", "pouco-dedicado");
  ver(p.ambicao, "ambicioso", "acomodado");
  ver(p.lealdade, "leal", "pensa-na-carreira");
  ver(p.temperamento, "esquentado", "tranquilo");
  return todos.sort((a, b) => b.peso - a.peso).map((x) => x.d);
}

/** Quanto o treino rende para o jovem: de 0,75 (1) a 1,25 (20). */
export const fatorDoProfissionalismo = (p: Personalidade): number =>
  0.75 + ((p.profissionalismo - 1) / 19) * 0.5;

/** Chance de pedir para sair (com a moral baixa): o ambicioso pede mais; o leal, menos. */
export const fatorDeQuererSair = (p: Personalidade): number =>
  Math.max(0.3, Math.min(1.7, 1 + 0.04 * (p.ambicao - p.lealdade)));

/** Chance de cobrar minutos e de pedir aumento: sobe com a ambição. */
export const fatorDaAmbicao = (p: Personalidade): number =>
  Math.max(0.6, Math.min(1.4, 1 + 0.035 * (p.ambicao - 10)));
