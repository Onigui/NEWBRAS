import { describe, expect, it } from "vitest";
import { queda } from "./alto3d";
import { cansar, maximaDe, type NotasDoCorpo } from "./atributos3d";
import { mirar } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D, type Jogador3 } from "./jogo3d";
import { dist } from "./vetor";

const novo = (semente: string) =>
  new Jogo3D({
    diaNormal: true,
    neutro: true,
    semente,
    casa: timeDeExibicao("Rubro", 80, "4-3-3"),
    fora: timeDeExibicao("Celeste", 80, "4-4-2"),
  });

/** Deixa um jogador com estas notas, sem especialidade nenhuma. */
function feito(j: Jogador3, notas: Partial<NotasDoCorpo>, altura = 1.8) {
  Object.assign(j.base, notas);
  Object.assign(j.notas, j.base);
  j.esp = {};
  j.corpo.fisico.altura = altura;
}

/** A bola longa cai entre dois jogadores a `da` e `db` metros dela. Devolve quantas o primeiro ganha. */
function duelos(a: Partial<NotasDoCorpo>, b: Partial<NotasDoCorpo>, alturas = [1.8, 1.8], n = 40) {
  const igual = { impulsao: 0.5, cabeca: 0.5, forca: 0.5, velocidade: 0.5, arranque: 0.5 };
  let ganhou = 0;
  let disputas = 0;
  for (let k = 0; k < n; k++) {
    const g = novo(`duelo-${k}`);
    g.avancar(3);
    const [x, y] = [g.jogadores[5]!, g.jogadores[17]!];
    for (const j of g.jogadores)
      if (j !== x && j !== y) j.corpo.colocar(j.time ? 45 : -45, -30 + 3 * (j.i % 11), 0);
    feito(x, { ...igual, ...a }, alturas[0]);
    feito(y, { ...igual, ...b }, alturas[1]);
    const lado = k % 2 ? 1 : -1;
    x.corpo.colocar(0.3, -5 * lado, 0);
    y.corpo.colocar(-0.3, 5 * lado, 0);
    g.bola.p = { x: k % 4 < 2 ? -38 : 38, y: 0, z: 0.11 };
    g.bola.tocar(mirar(g.bola.p, { x: 0, y: 0, z: 1.6 }, 20));
    g.ultimo = g.destinatario = -1;
    g.posse = (k % 2) as 0 | 1;
    const de = g.eventos.length;
    let quem: number | undefined;
    for (const ate = g.t + 4; g.t < ate && quem === undefined;) {
      g.umPasso();
      quem = g.eventos.slice(de).find((e) => e.jogador === 5 || e.jogador === 17)?.jogador;
    }
    if (quem === 5) ganhou++;
    if (g.eventos.slice(de).some((e) => e.tipo === "disputa")) disputas++;
  }
  return { ganhou: ganhou / n, disputas: disputas / n };
}

describe("partida com corpo: os atributos valem", () => {
  it("bola no alto é disputa: iguais dividem, quem salta mais (ou é melhor nisso) ganha", () => {
    const iguais = duelos({}, {}, [1.8, 1.8], 80);
    // Nem toda bola alta acaba em dois no ar: às vezes um segura o outro com o corpo e mata no peito.
    expect(iguais.disputas).toBeGreaterThan(0.43);
    expect(iguais.ganhou).toBeGreaterThan(0.3);
    expect(iguais.ganhou).toBeLessThan(0.7);
    expect(duelos({ impulsao: 0.95 }, { impulsao: 0.25 }).ganhou).toBeGreaterThan(0.7);
    // O baixo que salta e tem tempo de bola ganha do alto que não tem.
    const bom = { impulsao: 0.95, cabeca: 0.95 };
    const ruim = { impulsao: 0.15, cabeca: 0.15 };
    expect(duelos(bom, ruim, [1.73, 1.9]).ganhou).toBeGreaterThan(0.6);
  }, 90000);

  it("o rápido corre mais que o lento, e o cansado corre menos que o inteiro", () => {
    const g = novo("cansaco");
    const [lento, rapido] = [g.jogadores[2]!, g.jogadores[8]!];
    feito(lento, { velocidade: 0.1, folego: 0.2 });
    feito(rapido, { velocidade: 0.95, folego: 0.9 });
    // Dá uns 6 km/h: decide corrida, mas não decide o jogo sozinha.
    expect(maximaDe(0.95) - maximaDe(0.1)).toBeGreaterThan(1.5);
    for (const j of [lento, rapido]) {
      j.corpo.vx = maximaDe(j.base.velocidade);
      const antes = j.base.tecnica;
      for (let k = 0; k < 1800; k++) cansar(j, 0.1, 1);
      expect(j.corpo.fisico.maxima).toBeLessThan(maximaDe(j.base.velocidade) * 0.95);
      expect(j.notas.tecnica).toBeLessThanOrEqual(antes);
    }
    // Quem tem fôlego chega ao fim com mais gás.
    expect(rapido.gas).toBeGreaterThan(lento.gas + 0.1);
  });

  it("jogada de efeito: o craque arrisca, e com a ordem de evitar ninguém arrisca", () => {
    const tentativas = (q: number, efeito: -1 | 0 | 1) => {
      let n = 0;
      for (let k = 0; k < 40; k++) {
        const g = novo(`efeito-${k}`);
        g.avancar(3);
        const j = g.jogadores[9]!;
        feito(j, { voleio: q, agilidade: q, impulsao: q, frieza: q });
        j.ind = { efeito };
        for (const o of g.jogadores)
          if (o !== j && !(o.goleiro && o.time === 1))
            o.corpo.colocar(-20, -30 + 3 * (o.i % 11), 0);
        const s = g.ataca[0];
        const x = 42 + (k % 4);
        const y = -4 + (k % 9);
        j.corpo.colocar(x * s, y, k % 2 ? 0 : Math.PI);
        g.bola.p = { x: 43 * s, y: k % 2 ? 26 : -26, z: 0.11 };
        g.bola.tocar(mirar(g.bola.p, { x: (x + 0.4) * s, y, z: 1.5 }, 18));
        g.ultimo = 10;
        g.ultimoEm = g.posseEm = g.t;
        g.posse = 0;
        g.destinatario = 9;
        g.avancar(3);
        if (g.eventos.some((e) => e.tipo === "efeito" && e.jogador === 9)) n++;
      }
      return n;
    };
    expect(tentativas(0.95, -1)).toBe(0);
    const craque = tentativas(0.95, 1);
    expect(craque).toBeGreaterThan(4);
    expect(tentativas(0.1, 0)).toBe(0);
    expect(craque).toBeGreaterThan(tentativas(0.4, 1));
  }, 90000);

  it("pênalti: o goleiro adivinha o lado (às vezes erra), e batedor e goleiro bons fazem diferença", () => {
    const bater = (batedor: number, goleiro: number, n = 110) => {
      let gols = 0;
      let errou = 0;
      for (let k = 0; k < n; k++) {
        const g = novo(`penalti-${k}`);
        g.avancar(3);
        for (const j of g.jogadores) {
          if (j.time === 0) feito(j, { chute: batedor, frieza: batedor, potencia: batedor });
          else if (j.goleiro) feito(j, { reflexo: goleiro, agilidade: goleiro }, 1.9);
        }
        g.arbitro.parar("penalti", 0, { x: 41.5 * g.ataca[0], y: 0 });
        const de = g.eventos.length;
        for (const ate = g.t + 14; g.t < ate && !g.arbitro.penalti;) g.umPasso();
        if (g.arbitro.penalti?.palpite === "errado") errou++;
        g.avancar(1.5);
        if (g.eventos.slice(de).some((e) => e.tipo === "gol")) gols++;
      }
      return { gols: gols / n, errou: errou / n };
    };
    const craque = bater(0.95, 0.5);
    const ruim = bater(0.05, 0.5);
    expect(craque.gols).toBeGreaterThan(ruim.gols + 0.15);
    expect(craque.gols).toBeGreaterThan(0.65);
    expect(craque.errou).toBeGreaterThan(0.2);
    expect(bater(0.5, 0.1).gols).toBeGreaterThan(bater(0.5, 0.98).gols + 0.1);
  }, 180_000);

  it("escanteio: a bola não vai sempre no mesmo lugar nem no mesmo jogador", () => {
    const alvos = new Set<number>();
    const lados = [0, 0, 0];
    for (let k = 0; k < 24; k++) {
      const g = novo(`canto-${k}`);
      g.avancar(3);
      g.arbitro.parar("escanteio", 0, { x: 52.2 * g.ataca[0], y: 33.7 });
      const de = g.eventos.length;
      for (const ate = g.t + 20; g.t < ate;) {
        g.umPasso();
        if (g.eventos.slice(de).some((e) => e.tipo === "cobranca")) break;
      }
      alvos.add(g.destinatario);
      const cai = queda(g, 2);
      if (!cai) continue;
      const { y } = g.q(0, cai.p);
      lados[y > 2 ? 0 : y < -2 ? 2 : 1]!++;
    }
    expect(alvos.size).toBeGreaterThan(2);
    expect(Math.min(...lados)).toBeGreaterThan(1);
  }, 60000);

  it("o craque aparece: o time o procura e ele dribla mais que os outros", () => {
    const conta = { craque: { recebe: 0, dribla: 0 }, outros: { recebe: 0, dribla: 0 } };
    for (let k = 0; k < 24; k++) {
      const g = new Jogo3D({
        diaNormal: true,
        neutro: true,
        semente: `craque-${k}`,
        casa: timeDeExibicao("Rubro", 78, "4-3-3", undefined, 11),
        fora: timeDeExibicao("Celeste", 78, "4-4-2", undefined, 11),
      });
      g.avancar(260);
      const craque = (i: number) => /Craque/.test(g.jogadores[i]?.nome ?? "");
      for (const e of g.eventos) {
        if (e.tipo === "passe" && e.outro !== undefined)
          conta[craque(e.outro) ? "craque" : "outros"].recebe++;
        if (e.tipo === "drible") conta[craque(e.jogador) ? "craque" : "outros"].dribla++;
      }
    }
    // São 2 craques e 18 outros de linha.
    expect(conta.craque.recebe / 2).toBeGreaterThan((1.2 * conta.outros.recebe) / 18);
    expect(conta.craque.dribla / 2).toBeGreaterThan((3 * conta.outros.dribla) / 18);
  }, 240000);

  it("noção de perigo: apertado na própria área e sem passe, o zagueiro tira dali", () => {
    let tirou = 0;
    let entregou = 0;
    for (let k = 0; k < 16; k++) {
      const g = novo(`perigo-${k}`);
      g.avancar(3);
      const s = g.ataca[0];
      const z = g.jogadores[3]!;
      // O zagueiro mais fraco do mundo também sabe disso.
      feito(z, { visao: 0, passe: 0.1, tecnica: 0.1, posicao: 0 });
      for (const j of g.jogadores) {
        if (j.goleiro) continue;
        const f = j.i % 11;
        // Cada companheiro tem um adversário colado, entre ele e a bola.
        const p = { x: -20 + 3 * f, y: -28 + 5.4 * f };
        j.corpo.colocar((j.time ? p.x - 1.5 : p.x) * s, p.y, 0);
      }
      const onde = { x: -43 * s, y: (k % 5) - 2 };
      z.corpo.colocar(onde.x, onde.y, s > 0 ? 0 : Math.PI);
      g.jogadores[20]!.corpo.colocar(onde.x + 4 * s, onde.y + 1.5, s > 0 ? Math.PI : 0);
      g.jogadores[21]!.corpo.colocar(onde.x + 3.5 * s, onde.y - 2.5, s > 0 ? Math.PI : 0);
      g.bola.p = { x: onde.x + 0.5 * s, y: onde.y, z: 0.11 };
      g.bola.tocar({ x: 0, y: 0, z: 0 });
      g.ultimo = z.i;
      g.ultimoEm = g.posseEm = g.donoDesde = g.t;
      g.posse = 0;
      const de = g.eventos.length;
      g.avancar(2);
      const depois = g.eventos.slice(de);
      const primeira = depois.find((e) => e.tipo !== "toque");
      if (primeira?.jogador === z.i && primeira.tipo === "afastou") tirou++;
      if (depois.some((e) => e.tipo === "desarme" && dist(e, onde) < 8)) entregou++;
    }
    expect(tirou).toBeGreaterThan(10);
    expect(entregou).toBeLessThan(5);
  }, 60000);
});
