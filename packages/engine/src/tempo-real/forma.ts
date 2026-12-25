/**
 * Motor em tempo real (17p), etapa 2: o movimento sem a bola pela tática. Cada jogador sai da
 * vaga da formação (quadro de ataque: o próprio gol em x = 0, atacando para x = 105) e se desloca
 * com a bola, com a fase (atacando ou defendendo) e com o que a função e as instruções pedem:
 * laterais e alas sobem no ataque, pontas abrem, volantes cobrem, o centroavante joga no limite do
 * impedimento, a linha alta adianta a zaga e o bloco baixo recua o time todo.
 */
import type { Comportamento } from "../partida/funcoes";
import type { Vaga } from "../partida/formacoes";
import type { Especiais, Instrucoes } from "../partida/tatica";
import type { Vetor } from "./fisica";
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
  /**
   * Bola descoberta: o adversário está com ela livre, sem ninguém em cima, do meio para a frente,
   * podendo lançar nas costas da zaga. A linha recua e o bloco alto afrouxa (bola coberta, a linha
   * sobe; descoberta, recua).
   */
  bolaDescoberta?: boolean;
  /** Acabou de recuperar a bola com a ordem de contra-atacar: meias e atacantes disparam. */
  contraAtaque?: boolean;
  /** A energia média do time (0 a 1): cansado, o bloco alto não se sustenta. */
  gas?: number;
  /** As instruções especiais do time (laterais por dentro, ultrapassagem, toque curto, linha armada). */
  especiais?: Especiais;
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
    // Contra-ataque: logo depois de recuperar, meias e atacantes correm para a frente.
    if (s.contraAtaque && (vaga.posicao === "M" || vaga.posicao === "A")) x += 14;
    // Especiais com a bola: o lateral por dentro vira meia; a ultrapassagem passa o ponta do lado
    // da bola; o toque curto aproxima todo mundo de quem está com ela.
    const com = (s.especiais?.comBola ?? []) as string[];
    if (vaga.posicao === "L") {
      if (com.includes("laterais-por-dentro")) {
        y += (MEIO_Y - y) * 0.45;
        x -= 2;
      } else if (
        com.includes("ultrapassagem") &&
        bola.x > 55 &&
        Math.sign(bola.y - MEIO_Y) === Math.sign(vaga.y - MEIO_Y)
      )
        x += 8;
    }
    if (com.includes("toque-curto")) {
      x += (bola.x - x) * 0.1;
      y += (bola.y - y) * 0.15;
    }
  } else {
    x += comp.defesa;
    // Bloco: baixo recua o time todo, alto adianta. No bloco baixo, o atacante recua pouco e fica
    // como saída para o contra-ataque (antes recuava junto, e na recuperação não havia ninguém na
    // frente). Com a bola descoberta, o bloco alto afrouxa.
    // (±6 m: com 10 a 12 m, como era, o bloco alto com a linha alta sufocava o adversário.)
    const folego = limitar(((s.gas ?? 1) - 0.3) / 0.3, 0, 1);
    const alto = (s.bolaDescoberta ? 2 : 6) * folego;
    x += inst.bloco === -1 ? (vaga.posicao === "A" ? -2 : -6) : inst.bloco === 1 ? alto : 0;
    // Compacto e deslizando para o lado da bola.
    // Fechar o meio aperta o time no centro; fechar as pontas abre.
    const aperta = inst.fechar === "meio" ? 0.66 : inst.fechar === "pontas" ? 0.9 : 0.78;
    y = MEIO_Y + (vaga.y - MEIO_Y) * aperta + (bola.y - MEIO_Y) * 0.35;
    // O bloco baixo com a bola perto do gol: os meias descem para a frente da área e o time fecha.
    // É o que ele tem de bom: pouco espaço entre as linhas e muita gente na frente do gol (antes
    // ele só recuava, e cedia mais chances do que o time normal).
    if (inst.bloco === -1 && bola.x < 45) {
      if (vaga.posicao === "M") x = Math.min(x, Math.max(18, bola.x - 3));
      y += (MEIO_Y - y) * 0.12;
    }
  }
  // A zaga (zagueiros e laterais quando defende) segue a altura da linha.
  if (vaga.posicao === "Z" || (vaga.posicao === "L" && fase === "defesa")) {
    // Com a bola descoberta, a zaga recua uns metros para não tomar a bola nas costas (antes a
    // linha alta ficava alta o tempo todo, e o adversário nunca tinha espaço).
    const recua = s.bolaDescoberta && fase === "defesa" ? (inst.linha === 1 ? -9 : -5) : 0;
    // Linha de impedimento armada: a zaga joga uns metros mais adiantada, para deixar o atacante
    // impedido (com a bola descoberta, recua do mesmo jeito).
    const armada =
      fase === "defesa" &&
      !s.bolaDescoberta &&
      (s.especiais?.semBola as string[] | undefined)?.includes("impedimento")
        ? 3
        : 0;
    const ajuste = (inst.linha === -1 ? -5 : inst.linha === 1 ? 5 : 0) + recua + armada;
    x += ajuste;
    // A linha não desce além do piso (12 m do gol na linha baixa, 14 na normal, 18 na alta) a
    // não ser que a bola chegue mais perto que isso. Antes, bloco baixo com linha baixa somava
    // e a zaga ia parar na linha do gol: o atacante recebia na pequena área.
    const piso = inst.linha === -1 ? 12 : inst.linha === 1 && !s.bolaDescoberta ? 18 : 14;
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

/** Velocidade (m/s) pela distância até o lugar, com o jogo correndo e na transição. */
const PASSADA: readonly (readonly [number, number])[] = [
  [0.5, 0],
  [2, 1.4],
  [4, 2.2],
  [7, 3.5],
  [11, 4.3],
  [14, 6],
];
const NA_TRANSICAO: readonly (readonly [number, number])[] = [
  [0.5, 0],
  [2, 2],
  [4.5, 4.2],
  [7, 10],
];

/**
 * A velocidade de quem vai para o lugar (m/s): perto, ajusta andando; um pouco longe, trota; longe,
 * corre. Na transição (o time acabou de ganhar ou perder a bola) quem precisa chegar vai no pique.
 * Cresce aos poucos com a distância: com degraus (andar, trotar, correr), quem ficava em cima de um
 * deles corria, freava e corria de novo, várias vezes por segundo.
 */
export function ritmoAte(distancia: number, transicao: boolean): number {
  const curva = transicao ? NA_TRANSICAO : PASSADA;
  let [d0, v0] = curva[0]!;
  if (distancia <= d0) return 0;
  for (const [d, v] of curva) {
    if (distancia <= d) return v0 + ((v - v0) * (distancia - d0)) / Math.max(0.01, d - d0);
    [d0, v0] = [d, v];
  }
  return v0;
}
