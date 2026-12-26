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

/** Quem completa o banco: rende um pouco menos que os titulares. */
const BANCO: readonly (readonly [Posicao, Lado])[] = [
  ["G", "C"],
  ["L", "D"],
  ["L", "E"],
  ["Z", "C"],
  ["M", "C"],
  ["M", "D"],
  ["A", "C"],
];

export function timeDeExibicao(
  nome: string,
  forca: number,
  formacao: Formacao = "4-4-2",
  tatica?: Tatica,
  /** Quem do elenco é o craque (o índice): bem acima dos outros. Sem ele, todos têm a mesma força. */
  craque?: number,
  /** Os nomes do elenco, na ordem; com eles, o banco vem completo. */
  nomes?: readonly string[],
): TimePartida {
  const quem = nomes ? [...ELENCO, ...BANCO] : ELENCO;
  const jogadores = quem.map(([posicao, lado], i): JogadorPartida => {
    const id = `${nome}-${i}`;
    const dele = i === craque ? Math.min(97, forca + 16) : i < ELENCO.length ? forca : forca - 5;
    const atributos = gerarAtributos({ semente: id, posicao, forca: dele });
    const chama = nomes?.[i] ?? (i === craque ? `Craque do ${nome}` : `${nome} ${i + 1}`);
    return { id, nome: chama, posicao, lado, forca: dele, atributos };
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
