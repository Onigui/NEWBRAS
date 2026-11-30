/**
 * Os sub-atributos do jogador na ficha: os que saem dos atributos (ver `detalhesDosAtributos` em
 * @newbras/data), a frieza (personalidade, a mesma da cobrança de pênalti e da liderança) e as
 * notas de bola parada (as mesmas que escolhem os cobradores).
 */
import {
  alturaDoJogador,
  detalhesDosAtributos,
  notasDoCartao,
  type Detalhes,
  type Jogador,
  type NotaDoCartao,
} from "@newbras/data";
import { idadeEm } from "../evolucao";
import { frieza, notaDeCobranca } from "../partida/cobrancas";

/** Todos os sub-atributos do jogador (com a data, entram os ajustes da idade). */
export function detalhesDoJogador(j: Jogador, data?: string): Detalhes {
  const idade = data ? idadeEm(j.nascimento, data) : undefined;
  const r = detalhesDosAtributos(j.id, j.posicao, j.atributos, idade, alturaDoJogador(j).cm);
  r.frieza = frieza(j.id, idade, j.estrela);
  if (j.posicao !== "G") {
    const p = { id: j.id, atributos: j.atributos, forca: j.forca, frieza: r.frieza };
    r.cobrancaDeFalta = notaDeCobranca(p, "faltas");
    r.batidaDePenalti = notaDeCobranca(p, "penaltis");
  }
  return r;
}

/** As 6 notas do cartão do jogador. */
export function notasDoJogador(j: Jogador, data?: string): Record<NotaDoCartao, number> {
  return notasDoCartao(j.posicao, detalhesDoJogador(j, data));
}
