/**
 * A bola pelo alto. Ela desce, e quem a alcança mais em cima toca antes: não há sorteio de quem ganha.
 * O alcance de cada um sai da altura, da impulsão, do embalo com que chega, do tempo de bola e do corpo
 * a corpo; e só disputa quem chega ao lugar a tempo. Por isso um baixinho bem colocado e com espaço para
 * correr ganha de um gigante parado no lugar errado.
 */
import { nivel } from "./atributos3d";
import { PASSO } from "./bola";
import type { Jogador3, Jogo3D, Lado } from "./jogo3d";
import { dist, limita, type V2, type V3 } from "./vetor";

export interface Disputa {
  /** Quando o melhor dos dois alcança a bola (s de jogo) e onde. */
  em: number;
  ponto: V3;
  /** Quem sobe de cada time. */
  quem: [number, number];
  /** O erro de tempo de cada um neste lance (s): saltar cedo ou tarde tira altura. */
  erro: [number, number];
  /** A velocidade com que cada um chegou para saltar (m/s). */
  embalo: [number, number];
  /** Os dois times foram na bola. */
  dividida: boolean;
}

/** Quanto ele sobe (m), sem contar o corpo a corpo. `embalo`: a velocidade com que chega (m/s). */
export function saltoDe(j: Jogador3, embalo: number): number {
  const corrida = limita(embalo / 4.5, 0, 1);
  return (0.24 + 0.4 * j.notas.impulsao) * (0.78 + 0.22 * corrida) * (0.82 + 0.18 * j.gas);
}

/** Até que altura a testa dele chega (m). */
export function alcanceDaCabeca(j: Jogador3, embalo: number): number {
  return j.corpo.fisico.altura - 0.06 + saltoDe(j, embalo);
}

/**
 * Até que altura as mãos do goleiro chegam (m). De braço esticado e saltando ele passa de qualquer
 * testa: o mais alto dos cabeceadores fica uns 20 cm abaixo do pior dos goleiros.
 */
export function alcanceDasMaos(j: Jogador3): number {
  return j.corpo.fisico.altura * 1.33 + 0.2 + 0.26 * j.notas.saida;
}

/** O primeiro ponto da queda em que o goleiro chega na bola com as mãos. `atraso`: o que ele demora a mais. */
export function encontroDoGoleiro(g: Jogo3D, j: Jogador3, atraso = 0): { t: number; p: V3 } | null {
  const alcance = alcanceDasMaos(j);
  for (let t = 0.05; t <= 2.6; t += 0.05) {
    const p = g.bola.prever(t);
    if (p.z > alcance || p.z < 1.1) continue;
    if (Math.abs(p.x) > 52.5) return null;
    if (j.corpo.tempoAte(p) + atraso <= t) return { t, p };
  }
  return null;
}

/** Quando o rival que sobe alcança a bola com a testa (s daqui a pouco). */
export function rivalNoAlto(g: Jogo3D, time: Lado): number {
  const o = g.jogadores[g.disputa?.quem[1 - time] ?? -1];
  if (!o) return 9;
  const q = queda(g, alcanceDaCabeca(o, 4));
  return q ? Math.max(q.t, o.corpo.tempoAte(q.p) - 0.2) : 9;
}

/** Quando (daqui a quantos segundos) e onde a bola passa, descendo, por uma altura. */
export function queda(g: Jogo3D, altura: number, ate = 3.4): { t: number; p: V3 } | null {
  const b = g.bola;
  let antes = b.p.z;
  for (let t = 0.05; t <= ate; t += 0.05) {
    const p = b.prever(t);
    if (p.z < antes && p.z <= altura && antes > altura) return { t, p };
    antes = p.z;
  }
  return null;
}

/** O embalo que ele consegue ter ao chegar no ponto. */
function embaloAte(j: Jogador3, p: V2, t: number): number {
  const sobra = t - j.corpo.tempoAte(p);
  const d = dist(j.corpo, p);
  // Com tempo ele toma distância; em cima da hora, chega correndo se vem de longe.
  return sobra > 0.5 ? 4 : limita(d * 1.4, 0, 5);
}

/** O alcance dele neste lance: o tempo de bola e o corpo do outro contam. */
export function alcanceNoLance(g: Jogo3D, j: Jogador3, d: Disputa): number {
  const c = j.corpo;
  const erro = d.erro[j.time];
  const outro = g.jogadores[d.quem[1 - j.time]!];
  const salto = saltoDe(j, d.embalo[j.time]);
  // Fora do tempo, a testa não está no ponto mais alto quando a bola chega.
  const noTempo = 1 - limita((erro / 0.32) ** 2, 0, 0.8);
  let corpo = 0;
  if (outro && dist(outro.corpo, c) < 1.4) {
    const f = j.notas.forca - outro.notas.forca;
    // Quem está entre o rival e a bola tem a frente: o de trás sobe torto.
    const dBola = dist(c, d.ponto) - dist(outro.corpo, d.ponto);
    corpo = limita(0.045 * f - 0.07 * dBola, -0.14, 0.05);
    // O outro o segura com o corpo para matar a bola: ele quase não sai do chão.
    if (outro.escora && outro.escoraEm === g.ultimoEm && !outro.sobe) corpo -= 0.24 - 0.1 * f;
  }
  // Na própria área, o dono dela; no ataque, o cabeceador: cada um tira o que o outro tem a mais.
  const defende = g.naAreaDe(j.time, d.ponto, 2);
  const especial = 0.04 * nivel(j, defende ? "donoDaArea" : "cabeceador", outro);
  return c.fisico.altura - 0.06 + salto * noTempo + corpo + especial;
}

/** A chance de `j` preferir segurar `o` com o corpo a saltar com ele. */
function seguraria(j: Jogador3, o: Jogador3): number {
  const eu = 0.5 * j.notas.forca + 0.5 * j.notas.tecnica;
  const ele = 0.7 * o.notas.forca + 0.3 * o.notas.marcacao;
  // Quem sobe mais que o outro vai buscar a bola lá em cima; quem sobe menos é que precisa do corpo.
  const noAr =
    alcanceDaCabeca(j, 2.5) - alcanceDaCabeca(o, 2.5) + 0.2 * (j.notas.cabeca - o.notas.cabeca);
  return limita(0.5 + 0.9 * (eu - ele) - 2 * noAr, 0.05, 0.85);
}

/**
 * Dá para dominar esta bola em vez de saltar nela? Ele procura, do peito para baixo, a primeira altura em
 * que chega antes de alguém do outro time conseguir tocar. Se um marcador chega junto, ele pode segurá-lo
 * com o corpo e matar no peito assim mesmo: é força e domínio contra a força do outro, decidido uma vez
 * por bola. `null`: não dá, e ela se decide lá em cima.
 */
export function ondeDominar(g: Jogo3D, j: Jogador3): { t: number; p: V3 } | null {
  const alto = j.corpo.fisico.altura;
  let junto: { q: { t: number; p: V3 }; o: Jogador3 } | null = null;
  for (const altura of [0.8 * alto, 0.5 * alto, 0.25 * alto]) {
    const q = queda(g, altura);
    if (!q || Math.abs(q.p.x) > 52 || Math.abs(q.p.y) > 33.6) continue;
    if (j.corpo.tempoAte(q.p) > q.t + 0.15) continue;
    let deles: Jogador3 | null = null;
    let maos = false;
    for (const o of g.doTime(j.time ? 0 : 1)) {
      if (!o.ativo || o.fora || o.corpo.deitado || dist(o.corpo, q.p) > 16) continue;
      const goleiro = o.goleiro && g.naAreaDe(o.time, q.p);
      const la = queda(g, goleiro ? alcanceDasMaos(o) : alcanceDaCabeca(o, 2.5) - 0.08);
      if (!la || o.corpo.tempoAte(la.p) > la.t + 0.04) continue;
      deles = o;
      maos ||= goleiro;
    }
    if (!deles) return q;
    if (!maos) junto ??= { q, o: deles };
  }
  if (!junto) return null;
  const { q, o } = junto;
  if (j.escoraEm !== g.ultimoEm) {
    // Um dos dois segura, ou ninguém: decide-se para os dois de uma vez, e nunca os dois juntos.
    const [eu, ele] = [seguraria(j, o), seguraria(o, j)];
    const u = g.rng.float(0, 1);
    const meu = eu * (1 - ele / 2);
    j.escora = u < meu;
    o.escora = !j.escora && u < meu + ele * (1 - eu / 2);
    j.escoraEm = o.escoraEm = g.ultimoEm;
  }
  return j.escora ? q : null;
}

/** Está no meio de um salto para a bola, com o toque ainda por vir. */
export const saltando = (j: Jogador3 | undefined): boolean =>
  !!j && j.corpo.faltaParaTocar > 0 && /header/.test(j.corpo.clipe.nome);

/**
 * Os dois no ar: a bola é de quem está mais alto no ponto dela. Devolve `true` se `j` a perde para o
 * rival que sobe junto e a toca logo em seguida.
 */
export function perdeNoAlto(g: Jogo3D, j: Jogador3, d: Disputa): boolean {
  const o = g.jogadores[d.quem[1 - j.time]!];
  if (!o || !saltando(o) || o.corpo.faltaParaTocar > 0.16 || dist(o.corpo, j.corpo) > 1.6)
    return false;
  return alcanceNoLance(g, o, d) > alcanceNoLance(g, j, d) + g.rng.normal(0, 0.03);
}

/** Olha a bola no ar e escolhe quem sobe de cada time. */
export function verDisputa(g: Jogo3D): Disputa | null {
  const { bola, disputa: antes } = g;
  // Quem já está no ar segue nela até a bola passar.
  if (antes && g.t < antes.em + 0.25 && antes.quem.some((i) => saltando(g.jogadores[i])))
    return antes;
  if (g.naMao >= 0 || g.arbitro.fase !== "jogo") return null;
  if (bola.p.z < 1.5 && bola.v.z < 3) return null;
  const alta = queda(g, 2.25);
  if (!alta || alta.t < 0.08) return antes && antes.em > g.t - 0.1 ? antes : null;
  const quem: [number, number] = [-1, -1];
  let em = 9;
  let ponto = alta.p;
  for (const time of [0, 1] as Lado[]) {
    let nota = Infinity;
    // "Minha!": com o goleiro indo nela, o zagueiro não sobe junto e atrapalha.
    if (g.goleiroVai[time]) continue;
    for (const j of g.doTime(time)) {
      if (j.goleiro || j.corpo.deitado || dist(j.corpo, alta.p) > 28) continue;
      const embalo = embaloAte(j, alta.p, alta.t);
      const q = queda(g, alcanceDaCabeca(j, embalo)) ?? alta;
      const atraso = j.corpo.tempoAte(q.p) - q.t;
      // Quem já está ali embaixo não desiste por um passo.
      if (atraso > (antes?.quem[time] === j.i ? 0.6 : 0.2)) continue;
      // Entre os que chegam, sobe quem é bom nisso e está perto; quem já ia, continua.
      const x =
        dist(j.corpo, q.p) * 0.12 +
        Math.max(0, atraso + 0.4) * 2 -
        0.8 * j.notas.cabeca -
        1.6 * (alcanceDaCabeca(j, embalo) - 2.1) -
        (j.i === g.destinatario ? 0.9 : 0) -
        (antes?.quem[time] === j.i ? 0.8 : 0);
      if (x < nota) {
        nota = x;
        quem[time] = j.i;
        if (q.t < em) {
          em = q.t;
          ponto = q.p;
        }
      }
    }
  }
  if (quem[0] < 0 && quem[1] < 0) return null;
  const mesma = antes && antes.quem[0] === quem[0] && antes.quem[1] === quem[1];
  const erro = (k: Lado): number => {
    if (antes && antes.quem[k] === quem[k]) return antes.erro[k];
    const j = g.jogadores[quem[k]];
    return j ? g.rng.normal(0, 0.05 + 0.13 * (1 - j.notas.cabeca)) : 0;
  };
  return {
    em: g.t + em,
    ponto,
    quem,
    erro: mesma ? antes.erro : [erro(0), erro(1)],
    embalo: [0, 1].map((k) => g.jogadores[quem[k]!]?.corpo.velocidade ?? 0) as [number, number],
    dividida: (quem[0] >= 0 && quem[1] >= 0) || !!antes?.dividida,
  };
}

/** Onde ele deve estar agora para saltar na hora certa, com embalo. */
export function caminhoDoSalto(g: Jogo3D, j: Jogador3, d: Disputa): { p: V2; v: number } {
  const c = j.corpo;
  const meu = queda(g, alcanceDaCabeca(j, 4)) ?? { t: Math.max(PASSO, d.em - g.t), p: d.ponto };
  const falta = dist(c, meu.p);
  const n = falta || 1;
  // Toma distância enquanto há tempo; depois ataca a bola, na hora certa para o arranque dele.
  const sai = c.tempoAte(meu.p) + 0.42;
  const recuo = meu.t > sai ? limita((meu.t - sai) * 4, 0, 2) : 0;
  const p = {
    x: meu.p.x + ((c.x - meu.p.x) / n) * Math.min(recuo, falta),
    y: meu.p.y + ((c.y - meu.p.y) / n) * Math.min(recuo, falta),
  };
  return { p, v: Math.max(1.6, (1.15 * (falta - recuo)) / Math.max(0.12, meu.t - 0.25)) };
}
