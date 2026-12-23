import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import type { Vetor } from "./fisica";
import { COMPRIMENTO, LARGURA } from "./forma";
import { PartidaTempoReal, type Jogador } from "./partida";

/**
 * As regras das bolas paradas, conferidas no instante em que cada cobrança sai: escanteio e
 * lateral cobrados de fora do campo, adversário fora da área no tiro de meta, todo mundo fora da
 * área no pênalti, cada um no seu campo na saída, e a distância de cada cobrança.
 */
const MEIO_Y = LARGURA / 2;
const MEIO_X = COMPRIMENTO / 2;

type Cobranca = { tipo: string; lado: "casa" | "fora"; ponto: Vetor; cobrador: number };
type Privado = {
  cobranca: Cobranca | null;
  q(lado: "casa" | "fora", p: Vetor): Vetor;
  cobrar(): void;
  bola: { x: number; y: number };
};

/** Toda cobrança das partidas, com o que estava errado no instante em que ela saiu. */
function cobrancas(n = 12) {
  const erros: Record<string, string[]> = {};
  const total: Record<string, number> = {};
  for (let k = 0; k < n; k++) {
    const p = new PartidaTempoReal({
      semente: `regras-${k}`,
      casa: timeDeTeste("E1", 70),
      fora: timeDeTeste("D1", 70),
    });
    const pr = p as unknown as Privado;
    const cobrar = pr.cobrar.bind(p);
    pr.cobrar = () => {
      const c = pr.cobranca;
      if (c) conferir(p, pr, c, erros, total);
      cobrar();
    };
    while (!p.terminada) p.avancar(10);
  }
  return { erros, total };
}

function conferir(
  p: PartidaTempoReal,
  pr: Privado,
  c: Cobranca,
  erros: Record<string, string[]>,
  total: Record<string, number>,
) {
  total[c.tipo] = (total[c.tipo] ?? 0) + 1;
  const errado = (msg: string) => (erros[c.tipo] ??= []).push(`${p.t.toFixed(1)}: ${msg}`);
  const cobrador = p.todos[c.cobrador]!;
  const deles = p.times[c.lado === "casa" ? "fora" : "casa"].jogadores;
  const nossos = p.times[c.lado].jogadores;
  const d = (j: Jogador, v: Vetor) => Math.hypot(j.corpo.pos.x - v.x, j.corpo.pos.y - v.y);
  const naArea = (q: Vetor) => q.x > COMPRIMENTO - 16.5 && Math.abs(q.y - MEIO_Y) < 20.16;
  if (c.tipo === "lateral") {
    if (cobrador.corpo.pos.y > 0 && cobrador.corpo.pos.y < LARGURA)
      errado(`cobrador dentro do campo (y ${cobrador.corpo.pos.y.toFixed(2)})`);
    for (const o of deles)
      if (d(o, c.ponto) < 1.9) errado(`adversário a ${d(o, c.ponto).toFixed(1)} m`);
  }
  if (c.tipo === "escanteio") {
    const { x, y } = cobrador.corpo.pos;
    if (x > 0 && x < COMPRIMENTO && y > 0 && y < LARGURA)
      errado(`cobrador dentro do campo (${x.toFixed(2)}, ${y.toFixed(2)})`);
    for (const o of deles)
      if (d(o, c.ponto) < 8.5) errado(`adversário a ${d(o, c.ponto).toFixed(1)} m`);
  }
  if (c.tipo === "falta")
    for (const o of deles)
      if (!o.goleiro && d(o, c.ponto) < 8.5) errado(`adversário a ${d(o, c.ponto).toFixed(1)} m`);
  if (c.tipo === "meta") {
    // No quadro de quem bate, o gol dele é o x = 0: a área dele, espelhada.
    for (const o of deles) {
      const q = pr.q(c.lado, o.corpo.pos);
      // (Quem ainda está saindo, a menos de 1 m da linha da área, não conta.)
      if (q.x < 15.5 && Math.abs(q.y - MEIO_Y) < 19.2)
        errado(`adversário na área (${q.x.toFixed(1)})`);
    }
    const b = pr.q(c.lado, c.ponto);
    if (b.x > 5.6) errado(`bola fora da pequena área (${b.x.toFixed(1)})`);
  }
  if (c.tipo === "penalti") {
    for (const o of [...deles, ...nossos]) {
      if (o === cobrador) continue;
      const q = pr.q(c.lado, o.corpo.pos);
      if (o.goleiro && o.lado !== c.lado) {
        if (q.x < COMPRIMENTO - 0.6) errado(`goleiro fora da linha (${q.x.toFixed(1)})`);
        continue;
      }
      if (o.goleiro) continue;
      if (naArea(q) || d(o, c.ponto) < 9.15) errado(`jogador na área ou na meia-lua`);
    }
  }
  if (c.tipo === "saida") {
    for (const o of [...deles, ...nossos]) {
      if (o === cobrador) continue;
      const q = pr.q(o.lado, o.corpo.pos);
      if (q.x > MEIO_X + 0.3) errado(`jogador no campo do adversário (${q.x.toFixed(1)})`);
    }
    for (const o of deles)
      if (d(o, { x: MEIO_X, y: MEIO_Y }) < 9) errado(`adversário no círculo central`);
  }
}

describe("motor em tempo real: as regras das bolas paradas", () => {
  it("cada cobrança sai com todo mundo no lugar que a regra manda", () => {
    const { erros, total } = cobrancas();
    // Que tenha de tudo um pouco.
    for (const tipo of ["lateral", "escanteio", "falta", "meta", "saida"])
      expect(total[tipo] ?? 0, tipo).toBeGreaterThan(2);
    const resumo = Object.fromEntries(
      Object.entries(erros).map(([tipo, lista]) => [
        tipo,
        `${lista.length}: ${lista.slice(0, 3).join(" | ")}`,
      ]),
    );
    expect(resumo).toEqual({});
  }, 300000);

  it("pênalti: só o batedor e o goleiro na área", () => {
    const erros: Record<string, string[]> = {};
    const total: Record<string, number> = {};
    for (let k = 0; k < 4; k++) {
      const p = new PartidaTempoReal({
        semente: `regras-penalti-${k}`,
        casa: timeDeTeste("E1", 70),
        fora: timeDeTeste("D1", 70),
      });
      const pr = p as unknown as Privado;
      const cobrar = pr.cobrar.bind(p);
      pr.cobrar = () => {
        const c = pr.cobranca;
        if (c) conferir(p, pr, c, erros, total);
        cobrar();
      };
      p.avancar(60 + k * 30);
      p.apitar("penalti", k % 2 ? "fora" : "casa");
      p.avancar(30);
    }
    // (Os quatro apitados, e algum que aconteça no jogo.)
    expect(total.penalti).toBeGreaterThanOrEqual(4);
    expect(erros.penalti ?? []).toEqual([]);
  });
});

describe("motor em tempo real: o gol aparece na tela", () => {
  it("depois do gol, a bola fica no fundo da rede (atrás da linha, entre as traves) antes da saída", () => {
    let gols = 0;
    for (let k = 0; k < 6 && gols < 4; k++) {
      const p = new PartidaTempoReal({
        semente: `rede-${k}`,
        casa: timeDeTeste("E1", 75),
        fora: timeDeTeste("D1", 65),
      });
      let placar = 0;
      while (!p.terminada && gols < 4) {
        p.avancar(0.1);
        const agora = p.placar[0] + p.placar[1];
        if (agora === placar) continue;
        placar = agora;
        gols++;
        // Por 1 s depois do gol (9 s de relógio), a bola está dentro do gol.
        for (let s = 0; s < 10; s++) {
          const b = p.bola;
          expect(b.x < 0 || b.x > COMPRIMENTO, `x ${b.x.toFixed(2)}`).toBe(true);
          expect(Math.abs(b.y - MEIO_Y)).toBeLessThan(3.66);
          expect(p.cobranca).toBeNull();
          p.avancar(0.1);
        }
      }
    }
    expect(gols).toBeGreaterThan(2);
  }, 120000);
});
