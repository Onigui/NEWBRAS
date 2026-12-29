import { describe, expect, it } from "vitest";
import { mirar } from "./bola";
import { timePerfeito } from "./elencos";
import { Jogo3D } from "./jogo3d";
import { dist, rumoDe, volta } from "./vetor";

/** Com tudo no máximo, o que sair ruim é defeito do jogo. */
const novo = (semente: string) =>
  new Jogo3D({
    semente,
    diaNormal: true,
    neutro: true,
    casa: timePerfeito("Rubro", "4-3-3"),
    fora: timePerfeito("Celeste", "4-4-2"),
  });
/** Arma uma cobrança do time da casa e anda até a bola sair. */
function cobrar(semente: string, tipo: "escanteio" | "falta", x: number, y: number) {
  const g = novo(semente);
  g.avancar(3);
  g.arbitro.parar(tipo, 0, g.q(0, { x, y }));
  const barreira = () => g.arbitro.parada?.barreira ?? [];
  let quem: number[] = [];
  for (let k = 0; k < 2500 && g.arbitro.fase === "parada"; k++) {
    quem = [...barreira()];
    g.umPasso();
  }
  return { g, barreira: quem };
}

describe("partida com corpo: times com tudo no máximo", () => {
  it("quem leva a bola não passa dela, e ninguém a leva para o fundo do próprio campo", () => {
    let passou = 0;
    let fundo = 0;
    let tras = 0;
    let conduz = 0;
    let parado = 0;
    let n = 0;
    for (const semente of ["max-1", "max-2", "max-3"]) {
      const g = novo(semente);
      let atras = 0;
      while (!g.arbitro.acabou) {
        g.umPasso();
        if (g.passo % 10 || g.arbitro.fase !== "jogo") continue;
        for (const j of g.jogadores) {
          if (j.goleiro || !j.ativo) continue;
          n++;
          if (j.corpo.velocidade < 0.7) parado++;
        }
        const j = g.jogadores[g.ultimo];
        if (!j || j.goleiro || g.naMao >= 0 || g.ultimoToque !== "toque") {
          atras = 0;
          continue;
        }
        const c = j.corpo;
        const b = g.bola.p;
        const v = Math.max(0.1, c.velocidade);
        const naFrente = ((b.x - c.x) * c.vx + (b.y - c.y) * c.vy) / v;
        atras = naFrente < -0.25 && v > 1.8 && dist(c, b) > 0.7 ? atras + 1 : 0;
        if (atras === 3) passou++;
        const p = g.q(j.time, b);
        if (p.x < -17.5 && j.intencao?.tipo === "conduzir") {
          conduz++;
          if (g.q(j.time, { x: c.vx, y: 0 }).x < -1) tras++;
          if (p.x < -40) fundo++;
        }
      }
    }
    // Eram 11 por jogo antes da correção.
    expect(passou / 3).toBeLessThan(5);
    expect(tras / conduz).toBeLessThan(0.25);
    // Segundos por jogo com a bola no pé, colado na linha de fundo.
    expect(fundo / 30).toBeLessThan(6);
    expect(parado / n).toBeLessThan(0.17);
  }, 120_000);

  it("bola alta na pequena área é do goleiro: com as mãos ele ganha de qualquer cabeça", () => {
    let dele = 0;
    let cabeca = 0;
    for (let k = 0; k < 160; k++) {
      const { g } = cobrar(`canto-${k}`, "escanteio", 52.2, k % 2 ? 33.7 : -33.7);
      const gol = g.goleiroDe(1)!;
      // O batedor manda em cima do goleiro: a uns 5 m do gol, entre as traves.
      const onde = g.q(0, { x: 47.2, y: ((k % 5) - 2) * 1.6 });
      g.bola.tocar(mirar(g.bola.p, { ...onde, z: 1.8 }, 17));
      const de = g.eventos.length;
      const ate = g.t + 4;
      let toque;
      while (g.t < ate && !toque && g.arbitro.fase === "jogo") {
        g.umPasso();
        toque = g.eventos
          .slice(de)
          .find((e) => !["disputa", "efeito"].includes(e.tipo) && e.jogador >= 0);
      }
      if (!toque) continue;
      if (toque.jogador === gol.i) dele++;
      else if (g.jogadores[toque.jogador]!.time === 0) cabeca++;
    }
    // Medido em 200: ele fica com 84% a 87%.
    expect(dele).toBeGreaterThanOrEqual(160 * 0.77);
    expect(dele).toBeGreaterThan(cabeca * 3.4);
  }, 120_000);

  it("falta direta: a barreira salta com a batida", () => {
    let chutes = 0;
    let saltaram = 0;
    for (let k = 0; k < 10; k++) {
      const { g, barreira } = cobrar(`falta-${k}`, "falta", 30, 5);
      if (g.ultimoToque !== "chute") continue;
      chutes++;
      expect(barreira.length).toBeGreaterThan(2);
      let alto = 0;
      const ate = g.t + 0.6;
      while (g.t < ate) {
        g.umPasso();
        alto = Math.max(alto, ...barreira.map((i) => g.jogadores[i]!.corpo.noSalto));
      }
      if (alto > 0.35) saltaram++;
    }
    expect(chutes).toBeGreaterThan(3);
    expect(saltaram).toBe(chutes);
  }, 60_000);

  it("com a bola na mão do goleiro, ninguém vai para cima dele", () => {
    const g = novo("maos-2");
    g.avancar(6);
    const gol = g.goleiroDe(1)!;
    const s = g.ataca[1];
    gol.corpo.colocar(-s * 45, 0, 0);
    g.doTime(0)
      .filter((j) => !j.goleiro)
      .slice(-3)
      .forEach((j, k) => j.corpo.colocar(-s * (38 - k), k * 3 - 3, 0));
    g.ultimo = gol.i;
    g.posse = 1;
    g.naMao = gol.i;
    g.maosDesde = g.t;
    const perto = () => Math.min(...g.doTime(0).map((j) => dist(j.corpo, gol.corpo)));
    // Até ele soltar a bola, quem estava perto só se afasta.
    let menor = perto();
    let ultimo = menor;
    const de = g.t;
    while (g.naMao === gol.i && g.t < de + 2.2) {
      g.umPasso();
      ultimo = perto();
      menor = Math.min(menor, ultimo);
    }
    expect(g.t - de).toBeGreaterThan(0.8);
    expect(menor).toBeGreaterThan(5);
    expect(ultimo).toBeGreaterThan(8);
  });

  it("depois do rebote, o goleiro volta para o gol sem dar as costas para a bola", () => {
    const g = novo("rebote");
    g.avancar(6);
    const gol = g.goleiroDe(1)!;
    const s = g.ataca[1];
    for (const j of g.jogadores) if (j !== gol) j.corpo.colocar(s * (10 + j.i), j.i * 2 - 22, 0);
    gol.corpo.colocar(-s * 46, 3, rumoDe(s, 0));
    g.bola.p = { x: -s * 24, y: -14, z: 0.11 };
    g.bola.tocar({ x: 0, y: 0, z: 0 });
    let costas = 0;
    for (let k = 0; k < 150; k++) {
      g.umPasso();
      const c = gol.corpo;
      const b = g.bola.p;
      if (Math.abs(volta(c.frente - rumoDe(b.x - c.x, b.y - c.y))) > 1.9) costas++;
    }
    expect(costas).toBeLessThan(15);
  });

  it("o time com tudo no máximo goleia o que tem 50 em tudo", () => {
    const time = (nome: string, v: number) => {
      const t = timePerfeito(nome, "4-3-3");
      const tudo = <T extends object>(o: T) =>
        Object.fromEntries(Object.keys(o).map((k) => [k, v])) as T;
      return {
        ...t,
        jogadores: t.jogadores.map((j) => ({
          ...j,
          forca: v,
          atributos: tudo(j.atributos),
          detalhes: tudo(j.detalhes!),
        })),
      };
    };
    const placares = ["goleada-a", "goleada-b"].map((semente) => {
      const g = new Jogo3D({
        semente,
        diaNormal: true,
        neutro: true,
        casa: time("Rubro", 99),
        fora: time("Celeste", 50),
      });
      while (!g.arbitro.acabou && g.t < 1400) g.umPasso();
      return g.placar;
    });
    // Em 40 partidas, a média foi 10,1 x 0.
    for (const [forte, fraco] of placares) expect(forte - fraco).toBeGreaterThanOrEqual(4);
  }, 180_000);
});
