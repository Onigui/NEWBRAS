import { describe, expect, it } from "vitest";
import { Rng } from "../rng";
import type { OpcoesPartida } from "../partida/tipos";
import { Bancada } from "./bancada3d";
import { BOTOES, Controle, type BotaoDoControle } from "./controle3d";
import { timeDeExibicao } from "./elencos";
import { GravadorDaPartida, reviver } from "./gravacao3d";
import type { Jogador3 } from "./jogo3d";
import { Partida3D } from "./oficial3d";
import { dist } from "./vetor";

/** O time da casa na mão, com a bola no pé de um meia e ninguém por perto. */
function livre(x = 0, y = 0, nota = 80) {
  const b = new Bancada("controle", nota);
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

  it("vira com a bola na hora: meia-volta no pique em menos de um segundo", () => {
    const { b, m, mandar } = livre(-15, 0, 99);
    mandar(1, 0, "correr");
    b.rodar(1.6, () => undefined);
    mandar(-1, 0, "correr");
    const t0 = b.g.t;
    b.rodar(1.5, () => (b.q({ x: m.corpo.vx, y: m.corpo.vy }).x < -2 ? true : undefined));
    expect(b.g.t - t0).toBeLessThan(0.95);
    expect(dist(b.g.bola.p, m.corpo)).toBeLessThan(1.4);
  });

  it("com tudo no máximo, corre com a bola tanto quanto sem ela", () => {
    const { b, m, mandar } = livre(-35, 0, 99);
    mandar(1, 0, "correr");
    b.rodar(3.5, () => undefined);
    expect(m.corpo.velocidade).toBeGreaterThan(m.corpo.fisico.maxima * 0.95);
    expect(dist(b.g.bola.p, m.corpo)).toBeLessThan(1.4);
  });

  it("o passe sai logo depois de soltar o botão, para a frente ou para o lado", () => {
    for (const nota of [70, 99])
      for (const lado of [0, 1]) {
        const { b, m, mandar } = livre(-5, 0, nota);
        b.por(b.quem(0, "A"), lado ? { x: 2, y: 13 } : { x: 12, y: 0 });
        mandar(1, 0, "correr");
        b.rodar(0.8, () => undefined);
        mandar(lado ? 0 : 1, lado, "passe");
        b.rodar(0.1, () => undefined);
        mandar(lado ? 0 : 1, lado);
        const t0 = b.g.t;
        b.rodar(1.5, () => (b.g.ultimo === m.i && b.g.ultimoToque === "passe") || undefined);
        expect(b.g.t - t0).toBeLessThan(0.6);
      }
  });

  it("sem ninguém no rumo pedido, a bola vai para onde ela apontou", () => {
    const { b, mandar } = livre(0, 0, 99);
    for (const j of b.g.doTime(0))
      if (j !== b.quem(0, "M") && !j.goleiro)
        b.por(j, { x: -20 - (j.i % 4) * 4, y: (j.i % 7) * 5 - 15 });
    mandar(0, 1, "passe");
    b.rodar(0.25, () => undefined);
    mandar(0, 1);
    b.rodar(1.2, () => b.g.ultimoToque === "passe" || undefined);
    const v = b.q(b.g.bola.v);
    expect(v.y).toBeGreaterThan(4);
    expect(Math.abs(v.x)).toBeLessThan(v.y * 0.35);
  });

  /** Chuta de `x` com estes botões junto, e diz quando saiu, com que força e a que altura passou no goleiro. */
  function chutar(x: number, ...junto: BotaoDoControle[]) {
    const { b, m, mandar } = livre(x, 2, 90);
    mandar(1, 0);
    b.rodar(0.5, () => undefined);
    mandar(0.7, 0.7, "chute", ...junto);
    b.rodar(0.3, () => undefined);
    mandar(0.7, 0.7);
    const t0 = b.g.t;
    b.rodar(2, () => (b.g.ultimo === m.i && b.g.ultimoToque === "chute") || undefined);
    const { x: vx, y: vy } = b.g.bola.v;
    const r = { b, m, espera: b.g.t - t0, forca: Math.hypot(vx, vy), alto: 0 };
    b.rodar(1, () => void (r.alto = Math.max(r.alto, b.g.bola.p.z)));
    return r;
  }

  it("L1 e R1 com o chute: o superchute demora mais e sai muito mais forte", () => {
    const normal = chutar(30);
    const pancada = chutar(30, "troca", "correr");
    expect(pancada.forca).toBeGreaterThan(normal.forca * 1.2);
    expect(pancada.espera).toBeGreaterThan(normal.espera + 0.15);
    expect(pancada.espera).toBeLessThan(0.9);
  });

  it("L1 com o chute: a cavadinha sobe por cima do goleiro, devagar", () => {
    const cavada = chutar(36, "troca");
    expect(cavada.alto).toBeGreaterThan(2.6);
    expect(cavada.forca).toBeLessThan(chutar(36).forca * 0.7);
  });

  it("a especialidade usada no lance fica anotada, com o nível, e quem não a tem não mostra nada", () => {
    const com = (esp: Jogador3["esp"]) => {
      const { b, m, mandar } = livre(28, 2, 90);
      m.esp = esp;
      mandar(1, 0);
      b.rodar(0.5, () => undefined);
      mandar(0.7, 0.7, "chute", "troca", "correr");
      b.rodar(0.3, () => undefined);
      mandar(0.7, 0.7);
      b.rodar(2, () => (b.g.ultimo === m.i && b.g.ultimoToque === "chute") || undefined);
      return m.habilidade;
    };
    expect(com({ bomba: 3 })).toMatchObject({ qual: "bomba", nivel: 3 });
    expect(com({})).toBeNull();
  });

  it("dois toques no correr jogam a bola na frente, e ele arranca atrás dela", () => {
    const { b, m, c, mandar } = livre(-20, 0, 90);
    mandar(1, 0, "correr");
    b.rodar(1.5, () => undefined);
    mandar(1, 0);
    b.rodar(0.06, () => undefined);
    mandar(1, 0, "correr");
    b.rodar(0.08, () => undefined);
    mandar(1, 0);
    b.rodar(0.06, () => undefined);
    mandar(1, 0, "correr");
    let longe = 0;
    b.rodar(1, () => void (longe = Math.max(longe, dist(b.g.bola.p, m.corpo))));
    expect(longe).toBeGreaterThan(2);
    expect(c.cursor).toBe(m.i);
    b.rodar(3, () => (dist(b.g.bola.p, m.corpo) < 1 ? true : undefined));
    expect(dist(b.g.bola.p, m.corpo)).toBeLessThan(1);
  });

  /** Eles com a bola parada no meio, e a nossa fila do mais perto dela para o mais longe. */
  function marcando() {
    const r = livre(0);
    const { b, mandar } = r;
    const o = b.quem(1, "M");
    b.por(o, { x: 0, y: 0 }, { x: -52, y: 0 });
    b.noPe(o);
    mandar(0, 0);
    b.rodar(0.05, () => undefined);
    const fila = () =>
      b.g
        .doTime(0)
        .filter((j) => !j.goleiro)
        .sort((p, q) => dist(p.corpo, b.g.bola.p) - dist(q.corpo, b.g.bola.p));
    const aperta = () => {
      mandar(0, 0, "troca");
      b.rodar(0.02, () => undefined);
      mandar(0, 0);
      b.rodar(0.02, () => undefined);
    };
    return { ...r, fila, aperta };
  }

  it("trocar: o mais perto da bola, depois o segundo, e de volta ao primeiro", () => {
    const { b, c, fila, aperta } = marcando();
    c.cursor = b.quem(0, "A").i;
    aperta();
    expect(c.cursor).toBe(fila()[0]!.i);
    aperta();
    expect(c.cursor).toBe(fila()[1]!.i);
    aperta();
    expect(c.cursor).toBe(fila()[0]!.i);
  });

  it("a alavanca da direita escolhe quem está daquele lado de quem ela controla", () => {
    const { b, c } = marcando();
    const eu = b.quem(0, "M");
    c.cursor = eu.i;
    const de = b.q(eu.corpo);
    const [acima, abaixo] = b.g.doTime(0).filter((j) => !j.goleiro && j !== eu);
    b.por(acima!, { x: de.x, y: de.y + 7 });
    b.por(abaixo!, { x: de.x, y: de.y - 7 });
    for (const [k, j] of b.g
      .doTime(0)
      .filter((q) => q !== eu && q !== acima && q !== abaixo)
      .entries())
      if (!j.goleiro) b.por(j, { x: de.x - 25, y: k * 3 - 12 });
    const p = b.noCampo({ x: 0, y: 1 });
    c.mandar({ x: 0, y: 0, dx: p.x, dy: p.y, botoes: [] });
    b.g.umPasso();
    expect(c.cursor).toBe(acima!.i);
  });

  it("no escanteio deles ele leva o jogador para onde quer, respeitando a distância", () => {
    const { b, c, mandar } = livre(0);
    const { g } = b;
    g.arbitro.parar("escanteio", 1, b.noCampo({ x: -52.5, y: 34 }));
    for (let k = 0; k < 900 && !g.arbitro.parada?.arrumada; k++) g.umPasso();
    g.umPasso();
    const j = g.jogadores[c.cursor]!;
    expect(j.time).toBe(0);
    const antes = { ...b.q(j.corpo) };
    mandar(1, 0, "correr");
    for (let k = 0; k < 120 && g.arbitro.parada; k++) g.umPasso();
    expect(b.q(j.corpo).x - antes.x).toBeGreaterThan(3);
    // Em cima de quem bate ele não chega.
    mandar(-1, 1, "correr");
    for (let k = 0; k < 400 && g.arbitro.parada; k++) {
      g.umPasso();
      if (g.arbitro.parada) expect(dist(j.corpo, g.arbitro.parada.ponto)).toBeGreaterThan(8.6);
    }
  });

  it("a bola parada é dela: o juiz espera, e a cobrança sai quando ela pede", () => {
    for (const tipo of ["escanteio", "lateral", "falta", "meta"] as const) {
      const { b, c, mandar } = livre(0);
      const { g } = b;
      mandar(0, 0);
      const ponto = {
        escanteio: { x: 52.5, y: 34 },
        lateral: { x: 10, y: 34 },
        falta: { x: 12, y: 5 },
        meta: { x: -47, y: 5 },
      }[tipo];
      g.arbitro.parar(tipo, 0, b.noCampo(ponto));
      for (let k = 0; k < 2500 && !g.arbitro.parada?.apito; k++) g.umPasso();
      const p = g.arbitro.parada!;
      expect(p.apito, tipo).not.toBeNull();
      for (let k = 0; k < 500; k++) g.umPasso();
      expect(g.arbitro.parada, `${tipo}: a máquina bateu sozinha`).toBe(p);
      if (tipo !== "meta") expect(c.cursor).toBe(p.cobrador);
      mandar(0.2, tipo === "falta" || tipo === "meta" ? 0.9 : -1, "passe");
      for (let k = 0; k < 15; k++) g.umPasso();
      mandar(0.2, tipo === "falta" || tipo === "meta" ? 0.9 : -1);
      for (let k = 0; k < 300 && g.arbitro.parada; k++) g.umPasso();
      expect(g.arbitro.parada, `${tipo}: a cobrança não saiu`).toBeNull();
    }
  }, 60_000);

  it("recuou para o goleiro: é ela quem joga com ele", () => {
    const { b, m, c, mandar } = livre(-30, 0);
    const gk = b.g.goleiroDe(0)!;
    for (const o of b.g.doTime(1))
      if (!o.goleiro) b.por(o, { x: 10 + (o.i % 3) * 3, y: (o.i % 9) * 6 - 24 });
    b.por(gk, { x: -47, y: 0 }, { x: 0, y: 0 });
    b.passe(m, gk, 9);
    mandar(0, 0);
    b.rodar(2.2, () => undefined);
    expect(c.cursor).toBe(gk.i);
    expect(b.g.ultimo).toBe(gk.i);
    expect(b.g.naMao).toBe(-1);
    const de = b.q(gk.corpo);
    mandar(0, 1);
    b.rodar(1.2, () => undefined);
    expect(b.q(gk.corpo).y - de.y).toBeGreaterThan(1.5);
    expect(dist(b.g.bola.p, gk.corpo)).toBeLessThan(1.6);
  });

  it("no pênalti contra, o goleiro pula para o lado que ela escolher", () => {
    for (const lado of [1, -1]) {
      const { b, mandar } = livre(0);
      const { g } = b;
      const gk = g.goleiroDe(0)!;
      g.arbitro.parar("penalti", 1, b.noCampo({ x: -41.5, y: 0 }));
      mandar(0, lado);
      for (let k = 0; k < 3000 && g.arbitro.parada; k++) g.umPasso();
      for (let k = 0; k < 45; k++) g.umPasso();
      expect(b.q(gk.corpo.junta(1)).y * lado).toBeGreaterThan(0.5);
    }
  }, 60_000);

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
          ...(r.chance(0.1) && { dx: r.float(-1, 1), dy: r.float(-1, 1) }),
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
