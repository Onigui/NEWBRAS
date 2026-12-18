/**
 * Instruções individuais no motor em tempo real (as mesmas do motor de lances, até 3 por
 * jogador): a parte de posição e de gosto entra no comportamento da função; o resto (pressão,
 * bote, passe, chute de fora e voltar para marcar) é lido na hora do lance.
 */
import type { InstrucoesIndividuais } from "../partida/individuais";
import type { Comportamento } from "../partida/funcoes";

export function comportamentoComIndividuais(
  base: Comportamento,
  ind: InstrucoesIndividuais,
): Comportamento {
  const c: Comportamento = { ...base };
  // Ficar aberto ou fechar por dentro (com a bola).
  if (ind.posicao === 1) {
    c.largura = Math.max(c.largura, 0) + 8;
    c.corta = [0, 0.05];
  } else if (ind.posicao === -1) {
    c.largura = Math.min(c.largura, 0) - 8;
    c.corta = [Math.max(0.35, c.corta[0]), Math.max(0.6, c.corta[1])];
  }
  // Mais atrás ou pisando na área.
  if (ind.avanco) {
    c.avanco += 5 * ind.avanco;
    c.avancoFinal += 5 * ind.avanco;
    c.chegada = ind.avanco === 1 ? true : false;
  }
  if (ind.drible) c.drible *= ind.drible === 1 ? 1.6 : 0.45;
  if (ind.passe) c.profundidade *= ind.passe === 1 ? 1.5 : 0.5;
  if (ind.bote) c.bote *= ind.bote === 1 ? 1.35 : 0.72;
  return c;
}
