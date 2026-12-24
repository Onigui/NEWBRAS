import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import type { TipoDeGesto } from "../tempo-real/partida";
import { PartidaTR } from "../tempo-real/oficial";
import { Interprete } from "./interprete";

/** Quantos segundos do relógio o motor anda à frente da tela, como na partida ao vivo. */
const ADIANTE = 5;

/** Passa uma partida de verdade pelo intérprete, a 60 quadros por segundo de ação. */
function passar(segundos: number, semente = "interprete") {
  const p = new PartidaTR({
    semente,
    casa: timeDeTeste("A", 80),
    fora: timeDeTeste("B", 76),
  });
  const it3d = new Interprete(22, {
    altura: (i) => 1.74 + (i % 7) * 0.03,
    goleiro: (i) => i % 11 === 0,
  }).medir();
  const fila: ReturnType<PartidaTR["instantaneo"]>[] = [];
  let antes = p.instantaneo();
  let atual = antes;
  const noMotor = new Map<TipoDeGesto, number>();
  let visto = -1;
  let soma = 0;
  let maior = 0;
  let vezes = 0;
  for (let s = 0; s < segundos; s++) {
    while (fila.length <= ADIANTE) {
      p.avancar(1);
      fila.push(p.instantaneo());
    }
    antes = atual;
    atual = fila.shift()!;
    for (let k = 1; k <= 7; k++) {
      const f = k / 7;
      const entre = (a: number, b: number) => (Math.abs(b - a) > 2.5 ? b : a + (b - a) * f);
      const t = antes.tr + (atual.tr - antes.tr) * f;
      it3d.avancar(
        t,
        {
          posicoes: atual.posicoes.map((b, i) => entre(antes.posicoes[i]!, b)),
          dono: atual.dono,
          ...(atual.maos ? { maos: true } : {}),
        },
        {
          x: entre(antes.bola[0], atual.bola[0]),
          y: entre(antes.bola[1], atual.bola[1]),
          z: antes.altura + (atual.altura - antes.altura) * f,
        },
        p.gestos,
      );
      for (const g of p.gestos)
        if (g.n > visto && g.t <= t - 0.05) {
          visto = g.n;
          noMotor.set(g.tipo, (noMotor.get(g.tipo) ?? 0) + 1);
        }
      for (const a of it3d.atores) {
        if (!a.presente) continue;
        const d = Math.hypot(a.corpo.x - a.alvo.x, a.corpo.y - a.alvo.y);
        soma += d;
        maior = Math.max(maior, d);
        vezes++;
      }
    }
  }
  return { it3d, noMotor, media: soma / vezes, maior };
}

describe("intérprete da partida em 3D", () => {
  const r = passar(900);
  const feitos = (tipo: TipoDeGesto) => r.it3d.toques.filter((q) => q.tipo === tipo);

  it("todo passe, chute e domínio do motor vira um movimento, com o pé na bola", () => {
    for (const tipo of ["passe", "chute", "dominio"] as const) {
      const quantos = r.noMotor.get(tipo) ?? 0;
      expect(quantos).toBeGreaterThan(0);
      const f = feitos(tipo);
      expect(f.length).toBeGreaterThanOrEqual(quantos * 0.95);
      const erros = f.map((q) => q.erro).sort((a, b) => a - b);
      expect(erros[Math.floor(erros.length / 2)]).toBeLessThan(0.05);
      // A bola que chega na altura do peito não tem movimento próprio: o domínio fica um pouco longe.
      expect(erros[Math.floor(erros.length * 0.9)]).toBeLessThan(tipo === "dominio" ? 0.4 : 0.15);
    }
  });

  it("os movimentos passam perto da velocidade natural", () => {
    const taxas = r.it3d.toques.map((q) => q.taxa).sort((a, b) => a - b);
    expect(taxas[Math.floor(taxas.length * 0.1)]).toBeGreaterThan(0.7);
    expect(taxas[Math.floor(taxas.length * 0.9)]).toBeLessThan(1.4);
  });

  it("o corpo fica onde o motor diz que o jogador está", () => {
    expect(r.media).toBeLessThan(0.3);
    expect(r.maior).toBeLessThan(7.5);
  });

  it("a mesma partida mostra os mesmos corpos", () => {
    const a = passar(120, "igual").it3d.atores.map((q) => [q.corpo.x, q.corpo.y, ...q.corpo.pose]);
    const b = passar(120, "igual").it3d.atores.map((q) => [q.corpo.x, q.corpo.y, ...q.corpo.pose]);
    expect(a).toEqual(b);
  });

  it("com o relógio parado depois do gol, quem marcou comemora e ninguém congela", () => {
    const { it3d } = passar(60, "festa");
    const antes = it3d.atores.map((a) => Float32Array.from(a.corpo.pose));
    const time = Array.from({ length: 11 }, (_, i) => i);
    for (let k = 0; k < 180; k++) it3d.respirar(1 / 60, { autor: 9, time });
    it3d.atores.forEach((a, i) => {
      expect(a.corpo.pose.some((v, k) => Math.abs(v - antes[i]![k]!) > 0.01)).toBe(true);
    });
    // Os companheiros chegaram mais perto de quem marcou do que os adversários.
    const autor = it3d.atores[9]!.corpo;
    const longe = (i: number) =>
      Math.hypot(it3d.atores[i]!.corpo.x - autor.x, it3d.atores[i]!.corpo.y - autor.y);
    const media = (l: number[]) => l.reduce((s, i) => s + longe(i), 0) / l.length;
    expect(media([5, 6, 7, 8, 10])).toBeLessThan(media([12, 13, 14, 15, 16]));
  });
});
