/**
 * Bicicleta, voleio e peixinho. Não caem do céu: ele vê a bola alta chegando perto do gol, decide se
 * arrisca (pela confiança dele e pelo que o técnico pediu) e se prepara para o gesto. Na bicicleta,
 * espera de costas para o gol; no voleio, ataca a bola de lado; no peixinho, corre para o gol e mergulha.
 */
import { queda } from "./alto3d";
import { nivel } from "./atributos3d";
import { LINHA, TRAVE } from "./bola";
import type { JeitoDeTocar } from "./corpo";
import type { Jogador3, Jogo3D } from "./jogo3d";
import { dist, doRumo, limita, rumoDe, volta, type V2 } from "./vetor";

export type Gesto = "bicicleta" | "voleio" | "peixinho";

export interface Efeito {
  /** Para qual bola (o instante do último toque) ele já pensou nisso. */
  bola: number;
  gesto: Gesto | null;
  /** Quando e onde ele quer bater. */
  em: number;
  ponto: V2;
  /** De onde ele parte para a bola (no voleio e no peixinho). */
  de: V2;
}

/** Como cada gesto pega a bola: a altura no toque (m), o quanto ainda sobe e os movimentos. */
const GESTOS: Record<Gesto, { altura: number; ate: number; sobe: number; nome: RegExp }> = {
  bicicleta: { altura: 1.92, ate: 1.95, sobe: 0.3, nome: /bicycle/ },
  voleio: { altura: 1, ate: 1.2, sobe: 0.2, nome: /zidane|air_left/ },
  peixinho: { altura: 1.08, ate: 1.2, sobe: 0.15, nome: /headerdive/ },
};
/**
 * A corrida até a bola: de quantos metros, quanto tempo leva, e o ângulo dela com a direção do gol. O
 * movimento do voleio sai para o lado do corpo; o do peixinho, para a frente.
 */
const CORRIDA = {
  voleio: { metros: 2.7, tempo: 0.82, angulos: [0.63, -0.63, 1.5, -1.5] },
  peixinho: { metros: 4.6, tempo: 1.02, angulos: [0, 0.25, -0.25] },
};
export const ORDEM_DOS_GESTOS: readonly Gesto[] = ["bicicleta", "voleio", "peixinho"];

/** O quanto ele tem para a jogada de efeito (0 a 1): voleio, agilidade, impulsão e frieza. */
export function talentoParaEfeito(j: Jogador3): number {
  const n = j.notas;
  const q = 0.5 * n.voleio + 0.2 * n.agilidade + 0.15 * n.impulsao + 0.15 * n.frieza;
  return q + 0.06 * nivel(j, "finalizacaoDePrimeira");
}

/** O gesto que a bola e o corpo permitem, ou `null`. */
function gestoPossivel(g: Jogo3D, j: Jogador3): Omit<Efeito, "bola"> | null {
  const c = j.corpo;
  const gol = g.golDe(j.time);
  let melhor: Omit<Efeito, "bola"> | null = null;
  let menor = Infinity;
  for (const gesto of ORDEM_DOS_GESTOS) {
    const q = queda(g, GESTOS[gesto].altura, 2);
    if (!q || q.t < 0.42 || dist(q.p, gol) > 15 || Math.abs(q.p.y) > 11) continue;
    const p = { x: q.p.x, y: q.p.y };
    let de: V2 = p;
    let custo: number;
    if (gesto === "bicicleta") {
      // Precisa chegar, parar e ficar de costas.
      if (q.t - c.tempoAte(p) < 0.45 + 0.1 * dist(c, p)) continue;
      custo = 0.5;
    } else {
      const { metros, tempo, angulos } = CORRIDA[gesto];
      const aoGol = rumoDe(gol.x - p.x, gol.y - p.y);
      custo = Infinity;
      for (const a of angulos) {
        const u = doRumo(aoGol + a);
        const largada = { x: p.x - u.x * metros, y: p.y - u.y * metros };
        const sobra = q.t - tempo - c.tempoAte(largada);
        if (sobra < 0 || Math.abs(largada.x) > LINHA - 0.5) continue;
        const x = 0.25 * dist(c, largada) + 0.2 * Math.abs(a) + (gesto === "peixinho" ? 0.1 : 0);
        if (x < custo) {
          custo = x;
          de = largada;
        }
      }
      if (custo === Infinity) continue;
    }
    if (custo < menor) {
      menor = custo;
      melhor = { gesto, em: g.t + q.t, ponto: p, de };
    }
  }
  return melhor;
}

/** Pensa uma vez por bola se arrisca; arriscando, vai para o lugar do gesto. `true`: está nele. */
export function prepararEfeito(g: Jogo3D, j: Jogador3, vaiNela: boolean): boolean {
  const e = j.efeito;
  const c = j.corpo;
  const bola = Math.round(g.ultimoEm * 100);
  if (e.bola !== bola) {
    const daVez = vaiNela || g.disputa?.quem[j.time] === j.i;
    if (!daVez || g.ultimo === j.i || g.bola.p.z < 0.9 || dist(c, g.golDe(j.time)) > 20)
      return false;
    const plano = gestoPossivel(g, j);
    if (!plano) return false;
    const q = talentoParaEfeito(j);
    const pede = j.ind.efeito ?? 0;
    // O peixinho é o mais simples dos três; a bicicleta, só para quem tem.
    const facil = plano.gesto === "peixinho" ? 0.2 : plano.gesto === "voleio" ? 0.08 : -0.15;
    const quer =
      pede < 0
        ? 0
        : pede > 0
          ? limita((q + facil - 0.25) * 1.1, 0.05, 0.85)
          : limita((q + facil - 0.5) * 0.75, 0, 0.4);
    j.efeito = { ...plano, bola, gesto: g.rng.chance(quer) ? plano.gesto : null };
    if (!j.efeito.gesto) return false;
  }
  const { gesto, em, ponto, de } = j.efeito;
  if (!gesto || g.t > em + 0.1) return false;
  const gol = g.golDe(j.time);
  if (gesto === "bicicleta") {
    // De costas para o gol, parado, com a bola vindo por cima.
    const fora = { x: ponto.x - Math.sign(gol.x) * 0.25, y: ponto.y };
    const falta = dist(c, fora);
    c.irPara(fora, limita(0.12 + falta * 0.25, 0.15, 1));
    if (falta < 0.8) c.olhar = rumoDe(-Math.sign(gol.x), 0);
  } else if (em - g.t > CORRIDA[gesto].tempo) {
    // Toma distância, de frente para onde vai correr.
    const falta = dist(c, de);
    c.irPara(de, limita(0.15 + falta * 0.2, 0.2, 1));
    if (falta < 0.6) c.olhar = rumoDe(ponto.x - de.x, ponto.y - de.y);
  } else {
    const falta = dist(c, ponto);
    const u = { x: ponto.x - de.x, y: ponto.y - de.y };
    const n = Math.hypot(u.x, u.y) || 1;
    c.irPara(
      { x: ponto.x + (u.x / n) * 1.5, y: ponto.y + (u.y / n) * 1.5 },
      limita((1.25 * falta) / Math.max(0.1, em - g.t) / c.fisico.maxima, 0.35, 1),
    );
  }
  return true;
}

/** Arma o gesto quando a bola chega na altura dele. `true`: ele não faz mais nada com esta bola. */
export function tentarEfeito(g: Jogo3D, j: Jogador3): boolean {
  const { gesto, em, bola } = j.efeito;
  if (!gesto || bola !== Math.round(g.ultimoEm * 100) || g.t > em + 0.1) return false;
  const gol = g.golDe(j.time);
  const { nome, ate, sobe } = GESTOS[gesto];
  const direcao = rumoDe(gol.x - j.efeito.ponto.x, gol.y - j.efeito.ponto.y);
  let melhor: JeitoDeTocar | null = null;
  for (const tipo of ["chute", "lancamento"] as const) {
    const jeito = j.corpo.jeitoDeTocar(g.bola, {
      tipos: [tipo],
      direcao,
      alcance: 0.55 + 0.25 * j.notas.agilidade,
      ritmos: [0.9, 1, 1.15, 1.3],
      alcancaAte: ate + sobe * j.notas.impulsao,
      filtro: (q) => nome.test(q.nome),
    });
    if (!jeito || jeito.saida === null || Math.abs(volta(jeito.saida - direcao)) > 0.75) continue;
    if (jeito.custo < 2.3 && (!melhor || jeito.custo < melhor.custo)) melhor = jeito;
  }
  if (melhor) {
    const y = (g.rng.chance(0.5) ? 1 : -1) * (TRAVE - 0.9);
    const alvo = { x: Math.sign(gol.x) * LINHA, y, z: g.rng.float(0.4, 1.7) };
    j.intencao = { tipo: "chute", alvo };
    j.corpo.executar(melhor);
    j.efeito = { ...j.efeito, gesto: null };
    g.evento("efeito", j.i, { valor: ORDEM_DOS_GESTOS.indexOf(gesto) });
    return true;
  }
  // Ainda não é a hora: espera por ela, sem subir de cabeça antes.
  return g.t < em - 0.12;
}
