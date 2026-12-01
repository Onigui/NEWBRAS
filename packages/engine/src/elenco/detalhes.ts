/**
 * Os sub-atributos do jogador na ficha: os que saem dos atributos (ver `detalhesDosAtributos` em
 * @newbras/data), a frieza (personalidade, a mesma da cobrança de pênalti e da liderança) e as
 * notas de bola parada (as mesmas que escolhem os cobradores).
 */
import {
  alturaDoJogador,
  detalhesDosAtributos,
  especialidadesDosDetalhes,
  type Especialidades,
  notasDoCartao,
  type Detalhes,
  type Jogador,
  type NotaDoCartao,
} from "@newbras/data";
import { idadeEm } from "../evolucao";
import { friezaDoJogador, notaDeCobranca } from "../partida/cobrancas";

/** Todos os sub-atributos do jogador (com a data, entram os ajustes da idade). */
export function detalhesDoJogador(j: Jogador, data?: string): Detalhes {
  const idade = data ? idadeEm(j.nascimento, data) : undefined;
  const cravados = j.detalhes ?? {};
  const r = detalhesDosAtributos(
    j.id,
    j.posicao,
    j.atributos,
    idade,
    alturaDoJogador(j).cm,
    cravados,
  );
  r.frieza = friezaDoJogador(j, data);
  if (j.posicao !== "G") {
    const p = { id: j.id, atributos: j.atributos, forca: j.forca, frieza: r.frieza };
    r.cobrancaDeFalta = cravados.cobrancaDeFalta ?? notaDeCobranca(p, "faltas");
    r.batidaDePenalti = cravados.batidaDePenalti ?? notaDeCobranca(p, "penaltis");
  }
  return r;
}

/** As 6 notas do cartão do jogador. */
export function notasDoJogador(j: Jogador, data?: string): Record<NotaDoCartao, number> {
  return notasDoCartao(j.posicao, detalhesDoJogador(j, data));
}

/**
 * Especialidades do jogador na data, pelos sub-atributos de base (sem a forma do dia). Com as que
 * ele tinha, vale a histerese: só perde o nível ao cair 2 pontos abaixo do corte.
 */
export function especialidadesDoJogador(
  j: Jogador,
  data?: string,
  anteriores?: Especialidades,
): Especialidades {
  return especialidadesDosDetalhes(j.posicao, detalhesDoJogador(j, data), anteriores);
}
