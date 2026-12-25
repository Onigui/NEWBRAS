/** Times inventados para ver e medir a partida com corpo sem abrir uma carreira. */
import type { Tatica } from "../partida/tatica";
import { gerarAtributos, type Lado, type Posicao } from "@newbras/data";
import { escalacaoAutomatica } from "../partida/escalacao";
import type { Formacao } from "../partida/formacoes";
import type { JogadorPartida, TimePartida } from "../partida/tipos";

const ELENCO: readonly (readonly [Posicao, Lado])[] = [
  ["G", "C"],
  ["L", "D"],
  ["L", "E"],
  ["Z", "C"],
  ["Z", "C"],
  ["Z", "C"],
  ["M", "C"],
  ["M", "C"],
  ["M", "C"],
  ["M", "D"],
  ["M", "E"],
  ["A", "C"],
  ["A", "C"],
  ["A", "D"],
  ["A", "E"],
];

export function timeDeExibicao(
  nome: string,
  forca: number,
  formacao: Formacao = "4-4-2",
  tatica?: Tatica,
): TimePartida {
  const jogadores = ELENCO.map(([posicao, lado], i): JogadorPartida => {
    const id = `${nome}-${i}`;
    const atributos = gerarAtributos({ semente: id, posicao, forca });
    return { id, nome: `${nome} ${i + 1}`, posicao, lado, forca, atributos };
  });
  return {
    id: nome,
    nome,
    jogadores,
    escalacao: escalacaoAutomatica(jogadores, formacao),
    cpu: true,
    ...(tatica && { tatica }),
  };
}
