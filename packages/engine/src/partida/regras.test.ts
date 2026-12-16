import { describe, expect, it } from "vitest";
import { Partida } from "./motor";
import { timeDeTeste } from "./teste-utils";

/** Segue uma partida segundo a segundo, guardando o quadro de cada um. */
function segundos(semente: string, minutos = 90) {
  const p = new Partida({ semente, casa: timeDeTeste("A", 70), fora: timeDeTeste("B", 70) });
  const quadros: { q: ReturnType<Partida["instantaneo"]>; parado: boolean }[] = [];
  for (let k = 0; k < minutos * 60 && !p.terminada; k++) {
    p.avancar(1);
    quadros.push({ q: p.instantaneo(), parado: p.jogoParado });
  }
  return quadros;
}

const porTime = 11;
const ladoDe = (i: number) => (i < porTime ? "casa" : "fora");
const pos = (q: { posicoes: readonly number[] }, i: number) =>
  [q.posicoes[i * 2]!, q.posicoes[i * 2 + 1]!] as const;

describe("regras e jeito de jogar (monitor)", () => {
  const jogos = ["regra-1", "regra-2", "regra-3"].map((s) => segundos(s));

  it("goleiro não segura a bola nas mãos por mais de 8 segundos", () => {
    let seguras = 0;
    for (const jogo of jogos) {
      let seguidos = 0;
      for (const { q } of jogo) {
        seguidos = q.maos ? seguidos + 1 : 0;
        if (seguidos === 1) seguras++;
        expect(seguidos).toBeLessThanOrEqual(8);
      }
    }
    expect(seguras).toBeGreaterThan(5);
  });

  it("recuo de bola e tiro de meta: o goleiro não usa as mãos", () => {
    for (const jogo of jogos) {
      let ultimo: number | null = null;
      for (let k = 1; k < jogo.length; k++) {
        const { q } = jogo[k]!;
        const antes = jogo[k - 1]!.q;
        if (q.maos && !antes.maos && q.dono !== null) {
          // Pegou com as mãos: a bola vinha de um adversário (chute, cruzamento, passe errado).
          expect(ultimo === null || ladoDe(ultimo) !== ladoDe(q.dono)).toBe(true);
          // E está dentro da área dele, nunca fora.
          expect(q.dono % porTime).toBe(0);
        }
        if (q.dono !== null) ultimo = q.dono;
      }
    }
  });

  it("quem está com a bola não fica parado esperando a marcação chegar", () => {
    let comBola = 0;
    let parados = 0;
    for (const jogo of jogos)
      for (let k = 2; k < jogo.length; k++) {
        const { q, parado } = jogo[k]!;
        const a = jogo[k - 1]!.q;
        const b = jogo[k - 2]!.q;
        const d = q.dono;
        // Só com a bola rolando e o mesmo dono há 3 segundos (passou o tempo de dominar).
        if (parado || d === null || q.maos || a.dono !== d || b.dono !== d) continue;
        const [x0, y0] = pos(a, d);
        const [x1, y1] = pos(q, d);
        // Um adversário chegando, e ninguém mais perto que 8 m (perto, ele protege a bola).
        let chegando = false;
        let colado = false;
        for (let o = 0; o < porTime * 2; o++) {
          if (ladoDe(o) === ladoDe(d)) continue;
          const [ox, oy] = pos(q, o);
          const [ax, ay] = pos(a, o);
          const agora = Math.hypot(ox - x1, oy - y1);
          // Ainda longe (com espaço para avançar), mas vindo: esperar parado é o que não pode.
          if (agora > 8 && agora < 16 && agora < Math.hypot(ax - x0, ay - y0) - 0.3)
            chegando = true;
        }
        for (let o = 0; o < porTime * 2; o++) {
          if (ladoDe(o) === ladoDe(d)) continue;
          const [ox, oy] = pos(q, o);
          if (Math.hypot(ox - x1, oy - y1) <= 8) colado = true;
        }
        if (!chegando || colado) continue;
        comBola++;
        if (Math.hypot(x1 - x0, y1 - y0) < 0.2) parados++;
      }
    expect(comBola).toBeGreaterThan(30);
    // Antes da correção (16/12), 98% desses segundos eram parados; agora uns 12% (perto da linha
    // de fundo ou da lateral, onde não há para onde avançar).
    expect(parados / comBola).toBeLessThan(0.2);
  });
});
