/**
 * O time como bloco: comprimento e largura saem da tática, e o bloco inteiro anda com a bola. A vaga
 * da formação diz só o lugar de cada um DENTRO do bloco; por isso as linhas ficam perto umas das
 * outras, quem tem a bola tem para quem tocar, e quem defende não deixa buraco no meio.
 *
 * As medidas saíram do radar de partidas do FC 26 e do PES 2021 com a máquina dos dois lados: os vinte
 * de linha cabem em uns 36 x 44 m, a zaga sobe até o meio quando a bola está longe, e quem defende é
 * tão largo quanto quem ataca (`docs/ESTUDO-YOUTUBE.md`).
 *
 * Quadro do time: o próprio gol em x = 0, atacando para x = 105; y de 0 a 68.
 */
import type { Comportamento } from "../partida/funcoes";
import type { Vaga } from "../partida/formacoes";
import type { Instrucoes } from "../partida/tatica";
import { COMPRIMENTO, LARGURA, type SituacaoDoTime as Situacao } from "../tempo-real/forma";
import { desvioPessoal, type Personalidade } from "../tempo-real/personalidade";
import { limita, mistura, type V2 } from "./vetor";

const MEIO = LARGURA / 2;
/**
 * Até onde a última linha sobe: o meio do campo. Dali para a frente não há impedimento, e cada metro a mais
 * só aumenta o campo livre nas costas dela.
 */
const TETO_DA_LINHA = COMPRIMENTO / 2 - 2;

export interface Bloco {
  /** Onde fica a última linha. */
  fundo: number;
  /** Da última linha até o mais adiantado. */
  comprimento: number;
  /** Quanto da largura da formação o time usa, e quanto o bloco desliza para o lado da bola. */
  largura: number;
  desliza: number;
}

/** O bloco do time agora, pela bola, pela fase e pelo que o técnico pediu. */
export function blocoDoTime(inst: Instrucoes, s: Situacao): Bloco {
  const b = s.bola.x;
  const especiais = (s.especiais?.comBola ?? []) as string[];
  if (s.fase === "ataque") {
    // Com a bola, a zaga sobe junto e segura a sobra; a frente do time estica para dar opção.
    return {
      fundo: Math.min(
        limita(13 + b * 0.55, 11, 58) + 3 * inst.linha,
        TETO_DA_LINHA + 2 + 2 * inst.linha,
      ),
      comprimento: limita(26 + b * 0.05, 26, 31) - (especiais.includes("toque-curto") ? 4 : 0),
      largura: 0.72 + 0.14 * inst.largura,
      desliza: 0.14,
    };
  }
  // Cansado, o time não sustenta a pressão no alto; com a bola descoberta, a linha recua.
  const folego = limita(((s.gas ?? 1) - 0.3) / 0.3, 0, 1);
  const alto = inst.bloco === 1 ? folego * (s.bolaDescoberta ? 0.4 : 1) : inst.bloco;
  const piso = inst.linha === -1 ? 12 : inst.linha === 1 && !s.bolaDescoberta ? 17 : 14;
  const sobe = 0.66 + (alto > 0 ? 0.13 : 0.2) * alto;
  const teto = 51 + (alto > 0 ? 8 : 13) * alto;
  const armada =
    !s.bolaDescoberta && ((s.especiais?.semBola ?? []) as string[]).includes("impedimento");
  const linha = 4 * inst.linha * (s.bolaDescoberta && inst.linha > 0 ? 0 : 1);
  return {
    fundo: Math.max(
      Math.min(piso, b - 1),
      Math.min(
        limita(piso + (b - 20) * sobe, piso, teto) +
          (b > 26 ? linha + (armada ? 3 : 0) - (s.bolaDescoberta ? 4 : 0) : 0),
        Math.max(b - 3, piso),
        TETO_DA_LINHA,
      ),
    ),
    comprimento: 31 + (alto < 0 ? 5 : 2) * alto,
    largura: inst.fechar === "meio" ? 0.82 : inst.fechar === "pontas" ? 1.14 : 1,
    desliza: 0.25,
  };
}

/** O lugar de um jogador dentro do bloco. `faixa`: o mais recuado e o mais adiantado da formação. */
export function lugarNoBloco(
  vaga: Vaga,
  faixa: { min: number; max: number },
  comp: Comportamento,
  inst: Instrucoes,
  s: Situacao,
  pessoal: { id: string; p: Personalidade; t: number },
): V2 {
  const { bola, fase } = s;
  const bloco = blocoDoTime(inst, s);
  const u = limita((vaga.x - faixa.min) / Math.max(1, faixa.max - faixa.min), 0, 1);
  const lado = Math.sign(vaga.y - MEIO);
  let x = bloco.fundo + u * bloco.comprimento;
  let y = MEIO + (vaga.y - MEIO) * bloco.largura + (bola.y - MEIO) * bloco.desliza;
  const zaga = vaga.posicao === "Z" || (vaga.posicao === "L" && fase === "defesa");
  if (fase === "ataque") {
    const com = (s.especiais?.comBola ?? []) as string[];
    // Os laterais sobem para apoiar; a função adianta ou segura cada um.
    if (vaga.posicao === "L") x += 5;
    x += comp.avanco * 0.75 + (bola.x > 70 ? comp.avancoFinal : 0);
    y += lado * comp.largura;
    if (comp.chegada && bola.x > 75) x = Math.max(x, bola.x + 4);
    if (s.contraAtaque && (vaga.posicao === "M" || vaga.posicao === "A")) x += 10;
    if (vaga.posicao === "L") {
      if (com.includes("laterais-por-dentro")) {
        y += (MEIO - y) * 0.45;
        x -= 2;
      } else if (com.includes("ultrapassagem") && bola.x > 55 && Math.sign(bola.y - MEIO) === lado)
        x += 8;
    }
    if (com.includes("toque-curto")) y += (bola.y - y) * 0.12;
    if (comp.linha) x = Math.max(x, s.linhaDoAdversario - 0.6);
    if (comp.recua > 0) x = Math.min(x, s.linhaDoAdversario - comp.recua);
    // O atacante espeta a zaga, mas não some do jogo: longe demais da bola, ele volta para ajudar.
    if (vaga.posicao === "A") x = Math.min(x, Math.max(bola.x + 34, bloco.fundo + 30));
  } else {
    x += comp.defesa * 0.6;
    if (inst.bloco === -1 && bola.x < 45) {
      // Bloco baixo com a bola perto: os meias descem para a frente da área.
      if (vaga.posicao === "M") x = Math.min(x, Math.max(18, bola.x - 3));
      y += (MEIO - y) * 0.12;
    }
    // Quem é do ataque não vira zagueiro: fica de saída na frente do bloco.
    if (vaga.posicao === "A") x = Math.max(x, mistura(24, 34, limita((bola.x - 8) / 20, 0, 1)));
    if (zaga)
      x = Math.max(Math.min(x, Math.max(bola.x - 3, bloco.fundo)), Math.min(11, bola.x - 1));
  }
  const d = desvioPessoal(pessoal.id, pessoal.p, pessoal.t);
  x += comp.linha && fase === "ataque" ? Math.min(0, d.x) : d.x;
  y += d.y;
  return { x: limita(x, 3, COMPRIMENTO - 3), y: limita(y, 2, LARGURA - 2) };
}
