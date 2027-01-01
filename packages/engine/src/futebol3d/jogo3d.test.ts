import { describe, expect, it } from "vitest";
import type { TipoDeParada } from "./arbitro3d";
import { LATERAL, LINHA, RAIO } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D, type Jogador3 } from "./jogo3d";
import { dist, type V2 } from "./vetor";

const novo = (semente: string) =>
  new Jogo3D({
    diaNormal: true,
    neutro: true,
    semente,
    casa: timeDeExibicao("Rubro", 80, "4-3-3"),
    fora: timeDeExibicao("Celeste", 80, "4-4-2"),
  });

/** Anda até a condição (ou o limite de segundos). Devolve se ela aconteceu. */
function ate(g: Jogo3D, quando: () => boolean, limite = 60): boolean {
  for (let k = 0; k < limite * 100; k++) {
    if (quando()) return true;
    g.umPasso();
  }
  return quando();
}
const jogando = (g: Jogo3D) => ate(g, () => g.arbitro.fase === "jogo");
const por = (j: Jogador3, p: V2) => j.corpo.colocar(p.x, p.y, 0);
const evento = (g: Jogo3D, tipo: string) => g.eventos.some((e) => e.tipo === tipo);
/** Deixa a bola parada num ponto, como se `quem` tivesse acabado de tocar nela. */
function bolaDe(g: Jogo3D, quem: Jogador3, p: V2) {
  g.naMao = -1;
  g.bola.p = { ...p, z: RAIO };
  g.bola.tocar({ x: 0, y: 0, z: 0 });
  g.ultimo = quem.i;
  g.ultimoEm = g.t;
  g.posse = quem.time;
}

describe("partida com corpo: 11 contra 11", () => {
  it("vai do apito inicial ao final sem salto da bola nem dos jogadores, e respeita as cobranças", () => {
    const vistas: Partial<Record<TipoDeParada, number>> = {};
    let chutes = 0;
    let passes = 0;
    for (const semente of ["regras-1", "regras-2", "regras-3"]) {
      const g = novo(semente);
      let bola = { ...g.bola.p };
      let reposicoes = g.reposicoes;
      let cortes = g.cortes;
      const antes = g.jogadores.map((j) => ({ x: j.corpo.x, y: j.corpo.y }));
      let maior = 0;
      let salto = 0;
      while (!g.arbitro.acabou && g.t < 800) {
        const p = g.arbitro.parada;
        const irregulares = p?.apito ? g.jogadores.filter((j) => g.arbitro.irregular(j)) : [];
        g.umPasso();
        if (p && g.arbitro.parada !== p && g.arbitro.fase === "jogo") {
          vistas[p.tipo] = (vistas[p.tipo] ?? 0) + 1;
          // Na hora do toque, todo mundo na distância (a paciência do juiz acaba em poucas).
          if (p.apito! - p.desde < 8)
            expect(
              irregulares.map((j) => [
                p.tipo,
                j.i,
                (p.apito! - p.desde).toFixed(1),
                dist(j.corpo, p.ponto).toFixed(2),
                j.corpo.velocidade.toFixed(1),
                g.t.toFixed(0),
              ]),
            ).toEqual([]);
        }
        const b = g.bola.p;
        if (g.reposicoes === reposicoes && g.cortes === cortes)
          salto = Math.max(salto, Math.hypot(b.x - bola.x, b.y - bola.y, b.z - bola.z));
        g.jogadores.forEach((j, i) => {
          const a = (antes[i] ??= { x: j.corpo.x, y: j.corpo.y });
          if (g.cortes === cortes) maior = Math.max(maior, dist(a, j.corpo));
          a.x = j.corpo.x;
          a.y = j.corpo.y;
        });
        bola = { ...b };
        reposicoes = g.reposicoes;
        cortes = g.cortes;
      }
      expect(g.arbitro.fase).toBe("fim");
      // A bola mais rápida anda uns 40 cm em 10 ms; o corpo, no máximo uns 17.
      expect(salto).toBeLessThan(0.5);
      expect(maior).toBeLessThan(0.18);
      passes += g.eventos.filter((e) => e.tipo === "passe").length;
      chutes += g.eventos.filter((e) => e.tipo === "chute" || e.tipo === "cabeceio").length;
    }
    // Na média: há jogo de mais condução e jogo de mais toque.
    expect(passes / 3).toBeGreaterThan(90);
    expect(chutes).toBeGreaterThan(15);
    for (const tipo of ["saida", "lateral", "meta", "escanteio", "falta"] as const)
      expect(vistas[tipo] ?? 0).toBeGreaterThan(0);
  }, 120000);

  it("mesma semente, mesmo jogo", () => {
    const [a, b] = [novo("igual"), novo("igual")];
    a.avancar(60);
    b.avancar(60);
    expect(a.eventos).toEqual(b.eventos);
    expect(a.jogadores.map((j) => j.corpo.x)).toEqual(b.jogadores.map((j) => j.corpo.x));
  });
});

describe("partida com corpo: as regras", () => {
  it("quem está na frente na hora do passe e toca na bola está impedido; do lateral, não", () => {
    for (const doLateral of [false, true]) {
      const g = novo("impedimento");
      jogando(g);
      const [passa, recebe] = g
        .doTime(0)
        .filter((j) => !j.goleiro)
        .slice(-2) as [Jogador3, Jogador3];
      const s = g.ataca[0];
      for (const j of g.doTime(1)) if (!j.goleiro) por(j, { x: s * 5, y: j.corpo.y });
      por(passa, { x: s * 10, y: 0 });
      por(recebe, { x: s * 32, y: 4 });
      bolaDe(g, passa, { x: s * 10, y: 0 });
      if (doLateral) {
        g.arbitro.parar("lateral", 0, { x: s * 10, y: LATERAL - 0.1 });
        g.arbitro.parada!.cobrador = passa.i;
        g.arbitro.parada!.apito = g.t;
      }
      g.arbitro.aoTocar(passa, doLateral ? "mao" : "passe");
      expect(g.arbitro.estaImpedido(recebe)).toBe(!doLateral);
      g.ultimo = passa.i;
      expect(g.arbitro.podeTocar(recebe, "toque")).toBe(doLateral);
      expect(evento(g, "impedimento")).toBe(!doLateral);
      if (!doLateral) {
        expect(g.arbitro.parada?.tipo).toBe("indireto");
        expect(g.arbitro.parada?.time).toBe(1);
      }
    }
  });

  it("a bola que sai: lateral, escanteio ou tiro de meta, conforme quem tocou por último", () => {
    const casos: [V2, 0 | 1, TipoDeParada, 0 | 1][] = [
      [{ x: 3, y: LATERAL + 0.3 }, 0, "lateral", 1],
      [{ x: LINHA + 0.3, y: 12 }, 0, "meta", 1],
      [{ x: LINHA + 0.3, y: 12 }, 1, "escanteio", 0],
      [{ x: -LINHA - 0.3, y: -9 }, 1, "meta", 0],
      [{ x: -LINHA - 0.3, y: -9 }, 0, "escanteio", 1],
    ];
    for (const [p, tocou, tipo, time] of casos) {
      const g = novo("linhas");
      jogando(g);
      bolaDe(g, g.doTime(tocou)[5]!, p);
      g.arbitro.verLinhas();
      expect(g.arbitro.parada).toMatchObject({ tipo, time });
    }
  });

  it("gol vale quando ela entra; direto do lateral, é tiro de meta", () => {
    for (const direto of [false, true]) {
      const g = novo("gol");
      jogando(g);
      const j = g.doTime(0)[9]!;
      if (direto) {
        g.arbitro.parar("lateral", 0, { x: 40, y: LATERAL - 0.1 });
        g.arbitro.parada!.cobrador = j.i;
        g.arbitro.parada!.apito = g.t;
        g.arbitro.aoTocar(j, "mao");
      }
      bolaDe(g, j, { x: LINHA + 0.3, y: 1 });
      g.arbitro.verLinhas();
      expect(g.placar).toEqual(direto ? [0, 0] : [1, 0]);
      expect(g.arbitro.fase).toBe(direto ? "parada" : "gol");
      if (direto) expect(g.arbitro.parada).toMatchObject({ tipo: "meta", time: 1 });
      else {
        // Depois da festa, sai quem levou.
        expect(ate(g, () => g.arbitro.parada?.tipo === "saida", 13)).toBe(true);
        expect(g.arbitro.parada?.time).toBe(1);
      }
    }
  });

  it("falta na área é pênalti, e só o batedor e o goleiro ficam lá dentro na cobrança", () => {
    const g = novo("penalti");
    jogando(g);
    const s = g.ataca[0];
    const atacante = g.doTime(0)[10]!;
    const zagueiro = g.doTime(1)[3]!;
    por(atacante, { x: s * 42, y: 3 });
    por(zagueiro, { x: s * 42.6, y: 3 });
    // Quem sofreu perdeu a bola: não há vantagem.
    bolaDe(g, zagueiro, { x: s * 20, y: 20 });
    g.arbitro.falta(zagueiro, atacante, { carrinho: true, porTras: false });
    expect(ate(g, () => g.arbitro.parada?.tipo === "penalti", 3)).toBe(true);
    const p = g.arbitro.parada!;
    expect(ate(g, () => g.arbitro.parada !== p || p.apito !== null, 20)).toBe(true);
    const dentro = g.jogadores.filter(
      (j) => !j.fora && !j.expulso && g.naAreaDe(1, j.corpo) && j.i !== p.cobrador && !j.goleiro,
    );
    expect(dentro.map((j) => j.i)).toEqual([]);
    expect(ate(g, () => g.arbitro.fase === "jogo", 8)).toBe(true);
    expect(g.eventos.filter((e) => e.t >= p.apito!).some((e) => e.tipo === "chute")).toBe(true);
  });

  it("com quem sofreu a falta livre na bola, o juiz dá a vantagem; sem ela, para", () => {
    for (const livre of [true, false]) {
      const g = novo("vantagem");
      jogando(g);
      const s = g.ataca[0];
      const [a, b] = [g.doTime(0)[9]!, g.doTime(0)[10]!];
      const z = g.doTime(1)[5]!;
      for (const j of g.doTime(1)) if (!j.goleiro) por(j, { x: -s * 30, y: j.corpo.y });
      por(a, { x: s * 10, y: 0 });
      por(b, livre ? { x: s * 14, y: 4 } : { x: -s * 20, y: 4 });
      if (!livre) for (const j of g.doTime(0).slice(1, 9)) por(j, { x: -s * 30, y: j.corpo.y });
      bolaDe(g, livre ? b : z, { x: s * 14.6, y: 4 });
      g.arbitro.falta(z, a, { carrinho: false, porTras: false });
      const em = g.t;
      const parou = ate(g, () => g.arbitro.fase === "parada", 1.2);
      expect(parou).toBe(!livre);
      // A bola ficou com quem fez a falta: apita na hora, sem o jogo correr a favor dele.
      if (parou) expect(g.t - em).toBeLessThan(0.35);
      if (parou) expect(g.arbitro.parada).toMatchObject({ tipo: "falta", time: 0 });
      expect(!!g.arbitro.dandoVantagem).toBe(livre);
      // Enquanto ele só olha, nada aparece na lista de lances; apitando, aparece a falta comum.
      expect(g.sumula.lances.filter((l) => l.tipo === "falta")).toHaveLength(livre ? 0 : 1);
      if (!livre) continue;
      expect(ate(g, () => evento(g, "vantagem"), 4)).toBe(true);
      expect(g.sumula.lances.findLast((l) => l.tipo === "falta")?.vantagem).toBe(true);
    }
  });

  it("a vantagem que não dá em nada: ele volta e marca a falta no lugar dela", () => {
    const g = novo("vantagem-volta");
    jogando(g);
    const s = g.ataca[0];
    const [a, b] = [g.doTime(0)[9]!, g.doTime(0)[10]!];
    const z = g.doTime(1)[5]!;
    for (const j of g.doTime(1)) if (!j.goleiro) por(j, { x: -s * 30, y: j.corpo.y });
    por(a, { x: s * 10, y: 0 });
    por(b, { x: s * 14, y: 4 });
    bolaDe(g, b, { x: s * 14.6, y: 4 });
    g.arbitro.falta(z, a, { carrinho: false, porTras: false });
    expect(ate(g, () => !!g.arbitro.dandoVantagem, 1)).toBe(true);
    bolaDe(g, z, { x: s * 20, y: 10 });
    expect(ate(g, () => g.arbitro.fase === "parada", 1)).toBe(true);
    const p = g.arbitro.parada!;
    expect(p).toMatchObject({ tipo: "falta", time: 0 });
    expect(Math.hypot(p.ponto.x - s * 10, p.ponto.y)).toBeLessThan(2);
    expect(g.sumula.lances.findLast((l) => l.tipo === "falta")).toMatchObject({ voltou: true });
  });

  it("dois amarelos tiram o jogador de campo", () => {
    const g = novo("cartao");
    jogando(g);
    const j = g.doTime(1)[4]!;
    j.amarelos = 1;
    const vitima = g.doTime(0)[8]!;
    for (let k = 0; k < 80 && !j.expulso; k++) {
      ate(g, () => g.arbitro.fase === "jogo", 25);
      if (j.fora || j.expulso) break;
      bolaDe(g, g.doTime(1)[6]!, { x: 0, y: 0 });
      g.arbitro.falta(j, vitima, { carrinho: true, porTras: true });
      ate(g, () => g.arbitro.fase === "parada", 2);
    }
    expect(j.expulso).toBe(true);
    expect(g.doTime(1)).toHaveLength(10);
    expect(ate(g, () => j.fora, 40)).toBe(true);
  }, 60000);

  it("o goleiro não pega com a mão o recuo do companheiro, e não segura mais de 8 segundos", () => {
    const g = novo("recuo");
    jogando(g);
    const goleiro = g.goleiroDe(0)!;
    const zagueiro = g.doTime(0)[3]!;
    const s = g.ataca[0];
    for (const j of g.jogadores) if (!j.goleiro) por(j, { x: s * 20, y: j.corpo.y });
    por(goleiro, { x: -s * 48, y: 0 });
    bolaDe(g, zagueiro, { x: -s * 38, y: 0 });
    g.ultimoToque = "passe";
    g.destinatario = goleiro.i;
    g.bola.tocar({ x: -s * 7, y: 0, z: 0 });
    ate(g, () => g.ultimo === goleiro.i || g.arbitro.fase !== "jogo", 4);
    expect(g.ultimo).toBe(goleiro.i);
    expect(g.naMao).toBe(-1);

    // Segurando a bola: aos 8 segundos, escanteio para o outro time.
    g.naMao = goleiro.i;
    g.maosDesde = g.t - 8.1;
    g.umPasso();
    expect(g.arbitro.parada).toMatchObject({ tipo: "escanteio", time: 1 });
  });

  it("no segundo tempo os times trocam de lado e sai quem não começou", () => {
    const g = novo("tempos");
    const comecou = g.arbitro.parada!.time;
    expect(ate(g, () => g.arbitro.periodo === 2, 360)).toBe(true);
    expect(g.ataca).toEqual([-1, 1]);
    expect(g.arbitro.parada).toMatchObject({ tipo: "saida", time: comecou === 0 ? 1 : 0 });
    for (const j of g.jogadores)
      if (!j.fora) expect(g.q(j.time, j.corpo).x).toBeLessThanOrEqual(0.01);
  }, 60000);
});
