/**
 * Motor em tempo real (17p), etapa 2: o movimento sem a bola pela tática. Cada jogador sai da
 * vaga da formação (quadro de ataque: o próprio gol em x = 0, atacando para x = 105) e se desloca
 * com a bola, com a fase (atacando ou defendendo) e com o que a função e as instruções pedem:
 * laterais e alas sobem no ataque, pontas abrem, volantes cobrem, o centroavante joga no limite do
 * impedimento, a linha alta adianta a zaga e o bloco baixo recua o time todo.
 */
import type { Comportamento } from "../partida/funcoes";
import type { Vaga } from "../partida/formacoes";
import type { Instrucoes } from "../partida/tatica";
import type { Ritmo, Vetor } from "./fisica";
import { desvioPessoal, type Personalidade } from "./personalidade";

export const COMPRIMENTO = 105;
export const LARGURA = 68;
const MEIO_X = COMPRIMENTO / 2;
const MEIO_Y = LARGURA / 2;

/** Quanto cada posição acompanha a bola no sentido do comprimento (o goleiro quase nada). */
const ACOMPANHA: Readonly<Record<Vaga["posicao"], number>> = {
  G: 0.12,
  Z: 0.5,
  L: 0.55,
  M: 0.6,
  A: 0.5,
};

/** Quanto cada posição sobe a mais quando o time ataca (os laterais sobem para apoiar). */
const SOBE_NO_ATAQUE: Readonly<Record<Vaga["posicao"], number>> = {
  G: 0,
  Z: 4,
  L: 12,
  M: 6,
  A: 4,
};

export type Fase = "ataque" | "defesa";

export interface SituacaoDoTime {
  fase: Fase;
  /** A bola no quadro do time. */
  bola: Vetor;
  /**
   * Linha de impedimento do adversário no quadro do time (o penúltimo defensor deles). Quem joga
   * no limite (centroavante, ponta) fica em condição atrás dela.
   */
  linhaDoAdversario: number;
}

const limitar = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Para onde o jogador sem a bola vai agora, no quadro do time. */
export function alvoSemBola(
  vaga: Vaga,
  comp: Comportamento,
  inst: Instrucoes,
  s: SituacaoDoTime,
  /** O jeito do jogador: passeia em volta do lugar da tática (menos, se for disciplinado). */
  pessoal?: { id: string; p: Personalidade; t: number },
): Vetor {
  const { bola, fase } = s;
  if (vaga.posicao === "G") {
    // O goleiro acompanha pouco: sai um pouco com a linha e fica no meio do gol, puxando para a bola.
    const sai = comp.avanco > 0 ? 6 + comp.avanco : 6;
    // Com a bola perto do gol, fecha o ângulo: na linha entre a bola e o meio do gol, saindo mais
    // quanto mais longe a bola estiver (até uns 4 m).
    const dx = bola.x;
    const dy = bola.y - MEIO_Y;
    const d = Math.hypot(dx, dy);
    if (bola.x < 32 && d > 0.5) {
      const sair = limitar(0.8 + d * 0.16, 0.8, 4);
      return { x: (dx / d) * sair, y: MEIO_Y + (dy / d) * sair };
    }
    return {
      x: limitar(5 + (bola.x - MEIO_X) * ACOMPANHA.G, 2, sai + 6),
      y: limitar(MEIO_Y + (bola.y - MEIO_Y) * 0.15, MEIO_Y - 4, MEIO_Y + 4),
    };
  }
  let x = vaga.x + (bola.x - MEIO_X) * ACOMPANHA[vaga.posicao];
  let y: number;
  if (fase === "ataque") {
    x += SOBE_NO_ATAQUE[vaga.posicao] + comp.avanco + (bola.x > 70 ? comp.avancoFinal : 0);
    // Largura: aberto espalha o time; a função abre (ponta) ou fecha (ponta invertido) mais.
    const abre = 1 + 0.25 * inst.largura;
    const lado = Math.sign(vaga.y - MEIO_Y);
    y = MEIO_Y + (vaga.y - MEIO_Y) * abre + lado * comp.largura;
    // Quem chega na área entra na área quando a bola já está no último terço.
    if (comp.chegada && bola.x > 75) x = Math.max(x, bola.x + 4);
  } else {
    x += comp.defesa;
    // Bloco: baixo recua o time todo, alto adianta.
    x += inst.bloco === -1 ? -10 : inst.bloco === 1 ? 12 : 0;
    // Compacto e deslizando para o lado da bola.
    y = MEIO_Y + (vaga.y - MEIO_Y) * 0.78 + (bola.y - MEIO_Y) * 0.35;
  }
  // A zaga (zagueiros e laterais quando defende) segue a altura da linha.
  if (vaga.posicao === "Z" || (vaga.posicao === "L" && fase === "defesa")) {
    const ajuste = inst.linha === -1 ? -7 : inst.linha === 1 ? 8 : 0;
    x += ajuste;
    // A linha não desce além do piso (12 m do gol na linha baixa, 14 na normal, 18 na alta) a
    // não ser que a bola chegue mais perto que isso. Antes, bloco baixo com linha baixa somava
    // e a zaga ia parar na linha do gol: o atacante recebia na pequena área.
    const piso = inst.linha === -1 ? 12 : inst.linha === 1 ? 18 : 14;
    if (fase === "defesa") {
      x = Math.max(x, Math.min(piso, bola.x - 1));
      // Nunca fica atrás da bola mais que o necessário nem passa demais da bola na defesa.
      x = Math.min(x, Math.max(bola.x - 3, piso));
    }
  }
  // Quem joga no limite do impedimento fica em condição, logo atrás da linha deles.
  // (nem atrás dela esperando: encostado no último zagueiro, pronto para a bola nas costas).
  if (comp.linha && fase === "ataque") x = s.linhaDoAdversario - 0.6 - comp.recua;
  if (comp.recua > 0 && fase === "ataque") x = Math.min(x, s.linhaDoAdversario - comp.recua);
  if (pessoal) {
    const d = desvioPessoal(pessoal.id, pessoal.p, pessoal.t);
    // Quem joga na linha de impedimento não passeia para a frente (ficaria impedido).
    x += comp.linha && fase === "ataque" ? Math.min(0, d.x) : d.x;
    y += d.y;
  }
  return { x: limitar(x, 3, COMPRIMENTO - 3), y: limitar(y, 2, LARGURA - 2) };
}

/**
 * O ritmo de quem vai para o lugar: perto, ajusta andando; um pouco longe, trota; longe, corre.
 * Na transição (o time acabou de ganhar ou perder a bola) quem precisa chegar vai no pique.
 */
export function ritmoAte(distancia: number, transicao: boolean): Ritmo {
  if (distancia < 0.8) return "parado";
  if (transicao && distancia > 6) return "pique";
  if (distancia < 4) return "andar";
  if (distancia < 12) return "trote";
  return "correr";
}
