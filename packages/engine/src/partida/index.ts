export * from "./campo";
export * from "./formacoes";
export * from "./formatos";
export * from "./tipos";
export * from "./tatica";
export * from "./planos";
export * from "./individuais";
export * from "./leitura";
export { casarVagas, previaDaTatica, type PreviaDaTatica } from "./previa";
export * from "./cobrancas";
export {
  encaixe,
  escalacaoAutomatica,
  notaNaVaga,
  papelNaVaga,
  vagasDaEscalacao,
  type OpcoesEscalacao,
} from "./escalacao";
export { COMPORTAMENTO, type Comportamento } from "./funcoes";
export { Partida, simularPartida, type GritoDoTecnico, type ReacaoAoGrito } from "./motor";
export { rotuloMinuto, textoDoEvento, type ContextoNarracao } from "./narracao";
export * from "./capitao";
