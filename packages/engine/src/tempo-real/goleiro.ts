/**
 * O goleiro no motor em tempo real: a conta de cada defesa, em metros e segundos de verdade.
 *
 * No chute, o goleiro reage, se joga e chega (ou não) na bola. Quem decide é o tempo que ele tem, a
 * distância até onde a bola passa e o quanto ele alcança. A bola que entra passa longe das mãos dele
 * (ou desvia nelas); antes ela atravessava o corpo do goleiro parado.
 */
import { moverBola, type Bola, type Vetor } from "./fisica";

/** O que o goleiro faz na bola: decide a animação e o que sobra do lance. */
export type GestoDoGoleiro =
  "mergulho" | "agarra" | "agarra-alto" | "rasteira" | "espalma" | "saida";

/** A defesa em andamento: calculada na hora do chute, resolvida quando a bola chega nele. */
export interface PlanoDeDefesa {
  /** O goleiro. */
  g: number;
  /** O chute (o instante em que saiu), para largar o plano se o lance mudou. */
  chuteEm: number;
  /** Quando ele começa a se mexer e quando a bola passa por ele. */
  reage: number;
  contato: number;
  /** Onde a bola passa por ele, e com que velocidade. */
  ponto: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  gesto: GestoDoGoleiro;
  /** Para que lado do campo ele vai (-1, 0 ou 1, no eixo da linha do gol). */
  lado: -1 | 0 | 1;
  desfecho: "agarra" | "espalma" | "desvia" | "passa";
  /** Quanto ele se esticou, de 0 (no corpo) a 1 (no limite do alcance). */
  esticada: number;
}

/** O corpo do goleiro no ar e no chão: de onde sai, onde cai e até quando fica no chão. */
export interface Voo {
  de: Vetor;
  para: Vetor;
  inicio: number;
  fim: number;
  levanta: number;
}

/**
 * Onde a bola passa mais perto do goleiro e onde cruza a linha do gol. (O ponto mais perto vale também
 * no chute de ângulo fechado, que corre quase paralelo à linha: medindo só na linha do goleiro, a
 * bola atravessava quem estava fechando a trave.)
 */
export function caminhoDoChute(
  bola: Bola,
  goleiro: Vetor,
  xDoGol: number,
  escala = 1,
): {
  noGoleiro: { t: number; b: Bola };
  noGol: { t: number; y: number; z: number } | null;
} {
  const b = { ...bola };
  const h = 0.02;
  const sinal = Math.sign(xDoGol - bola.x) || 1;
  let noGoleiro = { t: 0, b: { ...b } };
  let perto = Math.hypot(b.x - goleiro.x, b.y - goleiro.y);
  for (let t = h; t < 3; t += h) {
    const antes = { ...b };
    moverBola(b, h, escala);
    if (b.vx * sinal < 0.5) break;
    const noMeio = (f: number) => ({
      ...b,
      x: antes.x + (b.x - antes.x) * f,
      y: antes.y + (b.y - antes.y) * f,
      z: antes.z + (b.z - antes.z) * f,
    });
    const passou = (b.x - xDoGol) * sinal >= 0;
    const naLinha = passou ? (xDoGol - antes.x) / (b.x - antes.x || 1e-6) : 1;
    // O ponto do trecho mais perto do goleiro, sem passar da linha do gol.
    const dx = b.x - antes.x;
    const dy = b.y - antes.y;
    const f = Math.max(
      0,
      Math.min(
        naLinha,
        ((goleiro.x - antes.x) * dx + (goleiro.y - antes.y) * dy) / (dx * dx + dy * dy || 1e-6),
      ),
    );
    const ponto = noMeio(f);
    const d = Math.hypot(ponto.x - goleiro.x, ponto.y - goleiro.y);
    if (d < perto) {
      perto = d;
      noGoleiro = { t: t - h + h * f, b: ponto };
    }
    if (passou) {
      const { y, z } = noMeio(naLinha);
      return { noGoleiro, noGol: { t: t - h + h * naLinha, y, z } };
    }
  }
  return { noGoleiro, noGol: null };
}

/** O que o goleiro tem para a defesa (notas de 0 a 100). */
export interface NotasDoGoleiro {
  reflexo: number;
  elasticidade: number;
  colocacao: number;
}

/** Tempo até o corpo sair do lugar (s): de 0,15 (reflexo 100) a 0,29 (reflexo 0). */
export const tempoDeReagir = (n: NotasDoGoleiro) => 0.29 - 0.14 * (n.reflexo / 100);

/**
 * Até onde a mão do goleiro chega (m, para o lado), com `tempo` segundos depois de reagir: parado,
 * o braço e meio passo; jogando-se, o corpo voa até o limite da elasticidade.
 */
export function alcanceDaDefesa(n: NotasDoGoleiro, tempo: number): number {
  const parado = 0.6 + 0.3 * (n.colocacao / 100);
  // Sem tempo de reagir, a bola só não entra se bater nele.
  if (tempo <= 0) return 0.45;
  const velocidade = 3.4 + 2.2 * (n.elasticidade / 100);
  const maximo = 1.9 + 0.8 * (n.elasticidade / 100);
  // Com tempo (chute de longe), dá um ou dois passos antes de se jogar.
  const passos = Math.min(1.3, 2.2 * Math.max(0, tempo - 0.4));
  return Math.min(maximo, parado + velocidade * tempo) + passos;
}

/** Quanto falta para a mão chegar na bola que passa a `lateral` metros dele e a `z` de altura. */
export function distanciaDaMao(lateral: number, z: number): number {
  // Acima da cabeça e rente ao chão, a mesma distância custa mais.
  const alto = Math.max(0, z - 1.7) * 1.15;
  const baixo = z < 0.35 && lateral > 0.8 ? 0.2 : 0;
  return Math.hypot(lateral + baixo, alto);
}

/** O gesto pela posição da bola: no corpo, no alto, rasteira ou longe (o mergulho). */
export function gestoDaDefesa(lateral: number, z: number): GestoDoGoleiro {
  if (lateral >= 0.5) return "mergulho";
  if (z > 1.75) return "espalma";
  if (z < 0.45) return "rasteira";
  return "agarra";
}

/** Quanto tempo ele fica no chão ou se recompondo depois da bola (s). */
export function tempoNoChao(gesto: GestoDoGoleiro, n: NotasDoGoleiro): number {
  const base = {
    mergulho: 0.95,
    saida: 0.9,
    rasteira: 0.6,
    espalma: 0.4,
    agarra: 0.3,
    "agarra-alto": 0.3,
  }[gesto];
  return base * (1.15 - 0.3 * (n.reflexo / 100));
}

/**
 * Onde o goleiro se põe (no quadro do time dele, atacando para x crescente): na linha entre a bola e
 * o meio do gol, mais para a frente quanto mais longe está a bola. Com o atacante sozinho, sai para
 * fechar o ângulo. `saida` (0 a 100) diz o quanto ele se adianta.
 */
export function lugarDoGoleiro(
  bola: Vetor,
  meioY: number,
  meiaBoca: number,
  saida: number,
  sozinho: boolean,
): Vetor {
  const dx = Math.max(0.3, bola.x);
  const dy = bola.y - meioY;
  const d = Math.hypot(dx, dy);
  const ousadia = 0.7 + 0.6 * (saida / 100);
  let frente = Math.min(5, 0.6 + 0.11 * d) * ousadia;
  if (sozinho && d < 24) frente = Math.max(frente, Math.min(9, (24 - d) * 0.55 + 2) * ousadia);
  frente = Math.min(frente, Math.max(0.5, d - 2.2));
  return {
    x: Math.max(0.4, (dx / d) * frente),
    y: meioY + Math.max(-meiaBoca, Math.min(meiaBoca, (dy / d) * frente)),
  };
}

/**
 * Onde o goleiro espera a falta perto da área: um passo à frente da linha, cobrindo o canto que a
 * barreira não cobre. Quem se coloca mal erra a conta: fica adiantado (e toma por cobertura) e vai
 * demais para o canto dele, deixando aberto o da barreira.
 */
export function lugarDoGoleiroNaFalta(bola: Vetor, meioY: number, colocacao: number): Vetor {
  const d = Math.hypot(bola.x, bola.y - meioY);
  const erra = Math.max(0, (75 - colocacao) / 75);
  return {
    x: 0.5 + 0.03 * Math.min(36, d) + 2.6 * erra,
    y: meioY - ladoDaBarreira(bola, meioY) * (0.6 + 1.3 * erra),
  };
}

/** O lado do gol que a barreira cobre: o da trave mais perto da bola. */
export const ladoDaBarreira = (bola: Vetor, meioY: number): 1 | -1 => (bola.y < meioY ? -1 : 1);
