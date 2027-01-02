import { describe, expect, it } from "vitest";
import { Rng } from "../rng";
import type { OpcoesPartida } from "../partida/tipos";
import { Bancada } from "./bancada3d";
import { BOTOES, Controle, type BotaoDoControle } from "./controle3d";
import { timeDeExibicao } from "./elencos";
import { GravadorDaPartida, reviver } from "./gravacao3d";
import { Partida3D } from "./oficial3d";
import { dist } from "./vetor";

/** O time da casa na mão, com a bola no pé de um meia e ninguém por perto. */
function livre(x = 0, y = 0) {
  const b = new Bancada("controle", 80);
  b.armar({ x, y });
  const m = b.quem(0, "M", { x, y });
  b.por(m, { x, y }, { x: 52, y }, 3);
  for (const o of b.g.doTime(1))
    if (!o.goleiro) b.por(o, { x: x - 20 - (o.i % 3) * 3, y: (o.i % 9) * 6 - 24 });
  b.por(b.quem(1, "Z"), { x: 46, y: 24 });
  b.noPe(m);
  const c = (b.g.controle = new Controle(b.g, 0));
  const mandar = (ax: number, ay: number, ...botoes: BotaoDoControle[]) => {
    const p = b.noCampo({ x: ax, y: ay });
    c.mandar({ x: p.x, y: p.y, botoes });
  };
  return { b, m, c, mandar };
}

describe("o time na mão da pessoa", () => {
  it("a alavanca leva a bola, e correr leva mais depressa", () => {
    const anda = (...botoes: BotaoDoControle[]) => {
      const { b, m, c, mandar } = livre(-10);
      mandar(1, 0, ...botoes);
      b.rodar(2.5, () => undefined);
      expect(c.cursor).toBe(m.i);
      expect(dist(b.g.bola.p, m.corpo)).toBeLessThan(2);
      return b.q(m.corpo).x;
    };
    const trote = anda();
    expect(trote).toBeGreaterThan(-3);
    expect(anda("correr")).toBeGreaterThan(trote + 1.5);
  });

  it("solta a alavanca e ele para com a bola no pé", () => {
    const { b, m, mandar } = livre(-10);
    mandar(1, 0);
    b.rodar(1, () => undefined);
    mandar(0, 0);
    b.rodar(1.8, () => undefined);
    expect(m.corpo.velocidade).toBeLessThan(1.6);
    expect(dist(b.g.bola.p, m.corpo)).toBeLessThan(1.6);
  });

  it("passa para o companheiro da direção pedida, e o cursor vai com a bola", () => {
    const { b, m, c, mandar } = livre(-5, -5);
    const a = b.quem(0, "A");
    b.por(a, { x: 6, y: 3 }, { x: -5, y: -5 });
    mandar(0.8, 0.6, "passe");
    b.rodar(0.1, () => undefined);
    mandar(0.8, 0.6);
    const { r } = b.rodar(1.5, () =>
      b.g.ultimoToque === "passe" && b.g.ultimo === m.i ? true : undefined,
    );
    expect(r).toBe(true);
    expect(b.g.destinatario).toBe(a.i);
    b.rodar(0.05, () => undefined);
    expect(c.cursor).toBe(a.i);
  });

  it("chuta no canto pedido", () => {
    for (const lado of [1, -1]) {
      const { b, mandar } = livre(36, 0);
      mandar(0.9, 0.5 * lado, "chute");
      b.rodar(0.25, () => undefined);
      mandar(0.9, 0.5 * lado);
      const { r } = b.rodar(1.5, () => (b.g.ultimoToque === "chute" ? true : undefined));
      expect(r).toBe(true);
      const [p, v] = [b.q(b.g.bola.p), b.q(b.g.bola.v)];
      expect((p.y + (v.y * (52.5 - p.x)) / v.x) * lado).toBeGreaterThan(1);
    }
  });

  it("sem a bola, trocar passa para outro mais perto dela", () => {
    const { b, c, mandar } = livre(0);
    const o = b.quem(1, "M");
    b.por(o, { x: 0, y: 0 }, { x: -52, y: 0 });
    b.noPe(o);
    mandar(0, 0);
    b.rodar(0.1, () => undefined);
    const antes = c.cursor;
    mandar(0, 0, "troca");
    b.rodar(0.05, () => undefined);
    expect(c.cursor).not.toBe(antes);
  });

  it("a partida jogada é revivida igual, com os mesmos comandos", () => {
    const opcoes = {
      semente: "gravada",
      casa: timeDeExibicao("Rubro", 75, "4-3-3"),
      fora: { ...timeDeExibicao("Celeste", 75, "4-4-2"), cpu: true },
      neutro: true,
    } as OpcoesPartida;
    const partida = new Partida3D(opcoes);
    const c = partida.assumir("casa");
    const g = new GravadorDaPartida(partida, opcoes, "casa");
    const r = new Rng("dedos");
    for (let k = 0; k < 9000; k++) {
      if (k % 23 === 0)
        c.mandar({
          x: r.float(-1, 1),
          y: r.float(-1, 1),
          botoes: BOTOES.filter(() => r.chance(0.18)),
        });
      if (k === 4000) partida.mudarInstrucoes("casa", { pressao: "pesada" });
      if (k === 5000) g.marcar();
      partida.jogo.umPasso();
    }
    const gravada = JSON.parse(JSON.stringify(g.gravacao("teste", ""))) as ReturnType<
      typeof g.gravacao
    >;
    expect(gravada.marcas).toHaveLength(1);
    expect(gravada.comandos.length).toBeGreaterThan(100);
    const de = reviver(gravada);
    while (de.passo());
    expect(de.jogo.passo).toBe(9000);
    expect(de.desvio).toBe(-1);
    expect(de.partida.placar).toEqual(partida.placar);
  }, 60_000);
});
