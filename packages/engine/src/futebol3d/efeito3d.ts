/**
 * Bicicleta, voleio e peixinho. Não caem do céu: ele vê a bola alta chegando perto do gol, decide se
 * arrisca (pela confiança dele e pelo que o técnico pediu) e se prepara para o gesto. Na bicicleta,
 * espera de costas para o gol; no voleio, ataca a bola de lado; no peixinho, corre para o gol e mergulha.
 */
import { alcanceDaCabeca, encontroDoGoleiro, queda } from "./alto3d";
import { nivel } from "./atributos3d";
import { LINHA, TRAVE } from "./bola";
import { clipesDoTipo } from "./clipes";
import type { JeitoDeTocar } from "./corpo";
import { outro, type EventoDoJogo, type Jogador3, type Jogo3D } from "./jogo3d";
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
 * A corrida do voleio até a bola: de quantos metros, quanto tempo leva, e o ângulo dela com a direção do
 * gol (o movimento sai para o lado do corpo).
 */
const CORRIDA = { metros: 2.7, tempo: 0.82, angulos: [0.63, -0.63, 1.5, -1.5] };

/** O mergulho do peixinho: quanto ele anda no ar até a testa achar a bola (m) e em quanto tempo (s). */
const MERGULHO = (() => {
  const c = clipesDoTipo("chute").find((q) => GESTOS.peixinho.nome.test(q.nome))!;
  const { x, y, quadro } = c.toque!;
  return { metros: Math.hypot(x, y), tempo: quadro / 100, embalo: Math.hypot(c.vx0, c.vy0) };
})();

/** De onde ele salta para o peixinho, vindo de onde está: só se já corre para a bola, de frente para o gol. */
function saltoDoPeixinho(
  g: Jogo3D,
  j: Jogador3,
  p: V2,
  t: number,
): { de: V2; custo: number } | null {
  const c = j.corpo;
  const gol = g.golDe(j.time);
  const rumo = rumoDe(p.x - c.x, p.y - c.y);
  const torto = Math.abs(volta(rumo - rumoDe(gol.x - p.x, gol.y - p.y)));
  if (torto > 0.6) return null;
  const u = doRumo(rumo);
  const de = { x: p.x - u.x * MERGULHO.metros, y: p.y - u.y * MERGULHO.metros };
  const corre = dist(c, p) - MERGULHO.metros;
  const resta = t - MERGULHO.tempo;
  // Precisa de chão para embalar, e de tempo para chegar.
  if (corre < 1.6 || resta < 0.15) return null;
  const v = corre / resta;
  // Devagar não se mergulha; e além do pique dele, não chega.
  if (v < MERGULHO.embalo * 0.55 || v > c.fisico.maxima * 0.86) return null;
  return { de, custo: 0.35 + 0.3 * torto };
}
export const ORDEM_DOS_GESTOS: readonly Gesto[] = ["bicicleta", "voleio", "peixinho"];

/** Com que gesto saiu este chute (`undefined`: um chute comum). */
export function gestoDoChute(
  eventos: readonly EventoDoJogo[],
  chute: EventoDoJogo,
): Gesto | undefined {
  const e = eventos.findLast(
    (q) => q.tipo === "efeito" && q.jogador === chute.jogador && q.t <= chute.t,
  );
  return e && chute.t - e.t < 0.7 ? ORDEM_DOS_GESTOS[e.valor ?? 0] : undefined;
}

/** O movimento é de bicicleta, voleio ou peixinho. */
export const ehDeEfeito = (nome: string) => /bicycle|zidane|air_left|headerdive/.test(nome);

/** O quanto ele tem para a jogada de efeito (0 a 1): voleio, agilidade, impulsão e frieza. */
export function talentoParaEfeito(j: Jogador3): number {
  const n = j.notas;
  const q = 0.5 * n.voleio + 0.2 * n.agilidade + 0.15 * n.impulsao + 0.15 * n.frieza;
  return q + 0.06 * nivel(j, "finalizacaoDePrimeira");
}

/**
 * O zagueiro sobe de cabeça e a bola ainda vai descer até quem arma o gesto: a chance de ela passar por
 * ele. De um lado, o talento de quem arrisca; do outro, o tempo de bola, a impulsão e a marcação.
 */
export function ganhaDoMarcador(j: Jogador3, m: Jogador3): number {
  const n = m.notas;
  const tira = 0.45 * n.cabeca + 0.25 * n.impulsao + 0.3 * n.desarme;
  return limita(0.36 + 1.25 * (talentoParaEfeito(j) - tira), 0.03, 0.88);
}

/** A chance de a bola chegar nele em `t` segundos sem ninguém deles (nem o goleiro) tirá-la antes. */
function chanceDeSobrar(g: Jogo3D, j: Jogador3, t: number): number {
  const deles = outro(j.time);
  // O goleiro só atrapalha se decidiu sair.
  const goleiro = g.goleiroDe(deles);
  const sai = g.goleiroVai[deles] && goleiro && encontroDoGoleiro(g, goleiro);
  if (sai && sai.t < t) return 0;
  // Só um deles sobe na bola: o que chega nela primeiro.
  let rival: Jogador3 | null = null;
  let antes = t;
  for (const o of g.doTime(deles)) {
    if (o.goleiro || o.corpo.deitado) continue;
    const q = queda(g, alcanceDaCabeca(o, 3));
    if (!q) continue;
    const chega = Math.max(q.t, o.corpo.tempoAte(q.p) - 0.1);
    if (chega < antes) {
      antes = chega;
      rival = o;
    }
  }
  return rival ? ganhaDoMarcador(j, rival) : 1;
}

/** O gesto que a bola e o corpo permitem, ou `null`. */
function gestoPossivel(g: Jogo3D, j: Jogador3): Omit<Efeito, "bola"> | null {
  const c = j.corpo;
  const gol = g.golDe(j.time);
  let melhor: Omit<Efeito, "bola"> | null = null;
  let menor = Infinity;
  for (const gesto of ORDEM_DOS_GESTOS) {
    // Cedo demais ele ainda não sabe quem vai na bola.
    const q = queda(g, GESTOS[gesto].altura, gesto === "bicicleta" ? 1.2 : 1.5);
    if (!q || q.t < 0.42 || dist(q.p, gol) > 15 || Math.abs(q.p.y) > 11) continue;
    const p = { x: q.p.x, y: q.p.y };
    let de: V2 = p;
    let custo: number;
    if (gesto === "bicicleta") {
      // Precisa chegar, parar e ficar de costas.
      if (q.t - c.tempoAte(p) < 0.45 + 0.1 * dist(c, p)) continue;
      custo = 0.5;
    } else if (gesto === "peixinho") {
      const salto = saltoDoPeixinho(g, j, p, q.t);
      if (!salto) continue;
      ({ de, custo } = salto);
    } else {
      const { metros, tempo, angulos } = CORRIDA;
      const aoGol = rumoDe(gol.x - p.x, gol.y - p.y);
      custo = Infinity;
      for (const a of angulos) {
        const u = doRumo(aoGol + a);
        const largada = { x: p.x - u.x * metros, y: p.y - u.y * metros };
        const sobra = q.t - tempo - c.tempoAte(largada);
        if (sobra < 0 || Math.abs(largada.x) > LINHA - 0.5) continue;
        const x = 0.25 * dist(c, largada) + 0.2 * Math.abs(a);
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
          : limita((q + facil - 0.5) * 0.95, 0, 0.5);
    // Não adianta armar o gesto se o zagueiro ou o goleiro tira a bola antes.
    const sobra = quer > 0 ? chanceDeSobrar(g, j, plano.em - g.t) : 0;
    j.efeito = { ...plano, bola, gesto: g.rng.chance(quer * sobra) ? plano.gesto : null };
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
  } else if (gesto === "peixinho") {
    // Chega embalado ao ponto do salto na hora de saltar.
    const resta = Math.max(0.05, em - g.t - MERGULHO.tempo);
    const u = doRumo(rumoDe(ponto.x - de.x, ponto.y - de.y));
    const falta = (de.x - c.x) * u.x + (de.y - c.y) * u.y;
    const v = Math.max(MERGULHO.embalo * 0.55, (falta / resta) * 1.12);
    c.irPara({ x: ponto.x, y: ponto.y }, limita(v / c.fisico.maxima, 0.2, 1));
  } else if (em - g.t > CORRIDA.tempo) {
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
