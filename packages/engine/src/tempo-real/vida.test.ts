import { describe, expect, it } from "vitest";
import { TODOS_OS_DETALHES, type Detalhe } from "@newbras/data";
import { timeDeTeste } from "../partida/teste-utils";
import { alcanceDaDefesa, caminhoDoChute, lugarDoGoleiroNaFalta } from "./goleiro";
import type { Vetor } from "./fisica";
import { COMPRIMENTO, LARGURA } from "./forma";
import { PartidaTempoReal, type GestoTR, type Jogador } from "./partida";

/**
 * A partida viva (reclamação do dono em 23/12, vendo o trailer: o goleiro ficava parado no gol,
 * defendia de costas, soltava a bola no pé do atacante; na disputa pelo alto ninguém pulava). Aqui
 * o motor é conferido lance a lance; a tela, em `apps/web/src/partida/gestos25d.test.ts`.
 */
const MEIO_Y = LARGURA / 2;
const DO_GOLEIRO = new Set(["mergulho", "agarra", "agarra-alto", "rasteira", "espalma", "saida"]);

const nova = (semente: string, ajustar?: (j: Jogador) => void) => {
  const p = new PartidaTempoReal({
    semente,
    casa: timeDeTeste("A", 72),
    fora: timeDeTeste("B", 72),
  });
  if (ajustar) p.todos.forEach(ajustar);
  return p;
};

const comNotas = (j: Jogador, chaves: readonly Detalhe[], nota: number) => {
  j.d = { ...j.d, ...Object.fromEntries(chaves.map((k) => [k, nota])) };
};

/** Joga a partida toda e devolve os gestos, os chutes no gol e onde o goleiro estava em cada um. */
function lances(p: PartidaTempoReal) {
  const gestos: (GestoTR & { eu: { x: number; y: number } })[] = [];
  let visto = -1;
  while (!p.terminada) {
    p.avancar(0.1);
    for (const g of p.gestos)
      if (g.n > visto) {
        visto = g.n;
        gestos.push({ ...g, eu: { ...p.todos[g.i]!.corpo.pos } });
      }
  }
  return gestos;
}

describe("partida viva: a falta", () => {
  it("quem faz a falta aparece no gesto, em cima de quem sofreu, e a cobrança dá tempo de ver", () => {
    let faltas = 0;
    for (const semente of ["falta-1", "falta-2", "falta-3"]) {
      const p = nova(semente);
      let lidos = 0;
      while (!p.terminada) {
        p.avancar(0.1);
        for (const ev of p.eventos.slice(lidos)) {
          if (ev.tipo !== "falta") continue;
          const quem = p.todos.find((j) => j.id === ev.jogador)!;
          const sofreu = p.todos.find((j) => j.id === ev.outro)!;
          if (quem.goleiro || quem.expulso) continue;
          faltas++;
          expect(
            p.gestos.some(
              (g) =>
                g.i === quem.i &&
                g.outro === sofreu.i &&
                Math.abs(g.t - p.t) < 0.25 &&
                ["carrinho", "desarme", "disputa"].includes(g.tipo),
            ),
          ).toBe(true);
          const longe = Math.hypot(
            quem.corpo.pos.x - sofreu.corpo.pos.x,
            quem.corpo.pos.y - sofreu.corpo.pos.y,
          );
          expect(longe).toBeLessThan(2.6);
        }
        lidos = p.eventos.length;
      }
    }
    expect(faltas).toBeGreaterThan(25);
  });
});

describe("partida viva: o goleiro", () => {
  const jogos = [1, 2, 3, 4, 5, 6].map((k) => {
    const p = nova(`viva-${k}`);
    return { p, gestos: lances(p) };
  });
  const todos = jogos.flatMap((j) => j.gestos);

  it("nunca pula para o lado contrário da bola", () => {
    const voos = todos.filter((g) => g.tipo === "mergulho");
    expect(voos.length).toBeGreaterThan(30);
    // O pênalti fica de fora: lá ele escolhe o canto antes, e pode errar (como de verdade).
    const errados = voos.filter((g) => {
      const lateral = g.y - g.eu.y;
      return Math.abs(lateral) > 0.6 && Math.sign(lateral) !== g.lado;
    });
    const penaltis = jogos.reduce(
      (t, { p }) => t + p.times.casa.est.penaltis + p.times.fora.est.penaltis,
      0,
    );
    expect(errados.length).toBeLessThanOrEqual(penaltis);
  });

  it("reage a todo chute que vai no gol", () => {
    let chutes = 0;
    let semReacao = 0;
    for (const { p, gestos } of jogos)
      for (const c of gestos) {
        if ((c.tipo !== "chute" && c.tipo !== "cabeceio") || !c.para) continue;
        const noGol =
          (c.para.x < 0.5 || c.para.x > COMPRIMENTO - 0.5) && Math.abs(c.para.y - MEIO_Y) < 3.3;
        if (!noGol) continue;
        // Bloqueado no caminho: não chegou nele.
        if (gestos.some((g) => g.tipo === "bloqueio" && Math.abs(g.t - c.t) < 0.5)) continue;
        chutes++;
        const lado = p.todos[c.i]!.lado;
        const reagiu = gestos.some(
          (g) =>
            DO_GOLEIRO.has(g.tipo) &&
            p.todos[g.i]!.lado !== lado &&
            (g.desde ?? g.t) < c.t + 1.5 &&
            g.t > c.t - 0.9,
        );
        if (!reagiu) semReacao++;
      }
    expect(chutes).toBeGreaterThan(40);
    // Sobra só a bola por cima do travessão, que ele acompanha com os olhos.
    expect(semReacao / chutes).toBeLessThan(0.15);
  });

  it("cara a cara ele se joga junto com o chute, não depois de a bola passar", () => {
    let atrasados = 0;
    let voos = 0;
    for (const { gestos } of jogos)
      gestos.forEach((g, k) => {
        if (g.tipo !== "mergulho") return;
        const c = gestos.slice(0, k).findLast((o) => o.tipo === "chute" || o.tipo === "cabeceio");
        if (!c || g.desde! - c.t > 2) return;
        voos++;
        // Os 0,4 s cobrem a leitura do chute com gente na frente e a bola desviada.
        if (g.desde! - c.t > 0.4) atrasados++;
      });
    expect(voos).toBeGreaterThan(30);
    // Os poucos que passam disso são os do rebote, com ele ainda no chão.
    expect(atrasados / voos).toBeLessThan(0.1);
  });

  it("o chute de ângulo fechado não atravessa o goleiro", () => {
    // Quase na linha de fundo, com a bola correndo paralela ao gol, na direção do corpo dele.
    const bola = { x: 3, y: 20, z: 0.8, vx: -4, vy: 22, vz: 2, efeito: 0 };
    const { noGoleiro } = caminhoDoChute(bola, { x: 0.8, y: MEIO_Y - 3 }, 0);
    expect(Math.hypot(noGoleiro.b.x - 0.8, noGoleiro.b.y - (MEIO_Y - 3))).toBeLessThan(0.6);
  });

  it("a mão está perto da bola na hora do toque", () => {
    for (const g of todos)
      if (g.tipo === "mergulho" && g.toca) {
        expect(Math.hypot(g.y - g.eu.y, g.x - g.eu.x)).toBeLessThan(4.2);
        expect(g.t).toBeGreaterThanOrEqual(g.desde! - 1e-9);
        expect(g.ate!).toBeGreaterThan(g.t);
      }
  });

  it("na bola pelo alto disputada, os dois sobem", () => {
    const disputas = todos.filter((g) => g.tipo === "disputa");
    expect(disputas.length).toBeGreaterThan(20);
    for (const d of disputas)
      expect(
        todos.some(
          (g) =>
            g !== d &&
            Math.abs(g.t - d.t) < 0.01 &&
            (g.tipo === "cabeceio" || g.tipo === "disputa") &&
            g.i === d.outro,
        ),
      ).toBe(true);
  });

  it("o companheiro ao lado não corta o passe que acabou de sair", () => {
    for (const { p, gestos } of jogos)
      gestos.forEach((g, k) => {
        if (g.tipo !== "chutao" && g.tipo !== "reposicao") return;
        const seguinte = gestos.slice(k + 1).find((o) => o.tipo === "cabeceio");
        if (!seguinte || seguinte.t - g.t > 0.6) return;
        const mesmoTime = p.todos[seguinte.i]!.lado === p.todos[g.i]!.lado;
        const longe = Math.hypot(seguinte.x - g.x, seguinte.y - g.y);
        expect(mesmoTime && longe < 8).toBe(false);
      });
  });
});

describe("partida viva: cada um no seu nível", () => {
  /** Gols sofridos e defesas em `n` partidas com as notas pedidas. */
  const mede = (n: number, ajustar: (j: Jogador) => void) => {
    let gols = 0;
    let defesas = 0;
    let chutes = 0;
    for (let k = 0; k < n; k++) {
      const p = nova(`nivel-${k}`, ajustar);
      while (!p.terminada) p.avancar(30);
      gols += p.placar[0] + p.placar[1];
      for (const t of [p.times.casa, p.times.fora]) {
        defesas += t.est.defesas;
        chutes += t.est.chutes;
      }
    }
    return { defende: defesas / (defesas + gols), conversao: gols / chutes };
  };

  it("o goleiro melhor defende bem mais", () => {
    const nivel = (nota: number) =>
      mede(14, (j) => j.goleiro && comNotas(j, TODOS_OS_DETALHES, nota)).defende;
    expect(nivel(92)).toBeGreaterThan(nivel(50) + 0.15);
  }, 180_000);

  it("o finalizador melhor faz bem mais gols com os mesmos chutes", () => {
    const chaves = ["finalizacao", "chuteLonge", "frieza", "forcaDoChute", "precisaoDeCabeca"];
    const nivel = (nota: number) =>
      mede(14, (j) => !j.goleiro && comNotas(j, chaves as Detalhe[], nota)).conversao;
    expect(nivel(92)).toBeGreaterThan(nivel(50) * 1.3);
  }, 180_000);

  it("a mão chega mais longe e mais cedo com reflexo e elasticidade", () => {
    const n = (v: number) => ({ reflexo: v, elasticidade: v, colocacao: v });
    for (const t of [0.15, 0.3, 0.5, 0.8])
      expect(alcanceDaDefesa(n(90), t)).toBeGreaterThan(alcanceDaDefesa(n(50), t) + 0.2);
  });
});

describe("partida viva: a falta perto da área", () => {
  it("o goleiro espera perto da linha, no canto que a barreira não cobre; o mal colocado, adiantado", () => {
    const bola = { x: 22, y: MEIO_Y - 6 };
    const bom = lugarDoGoleiroNaFalta(bola, MEIO_Y, 85);
    const ruim = lugarDoGoleiroNaFalta(bola, MEIO_Y, 40);
    expect(bom.x).toBeLessThan(1.6);
    expect(bom.y).toBeGreaterThan(MEIO_Y);
    expect(ruim.x).toBeGreaterThan(bom.x + 0.8);
    expect(ruim.y).toBeGreaterThan(bom.y + 0.4);
  });

  it("no jogo, ele está lá na hora da batida", () => {
    const p = nova("falta-viva");
    p.avancar(3);
    const q = (
      p as unknown as { q(l: "casa", v: { x: number; y: number }): { x: number; y: number } }
    ).q;
    p.apitar("falta", "casa", q.call(p, "casa", { x: 82, y: MEIO_Y + 5 }));
    while (p.cobranca) p.avancar(0.1);
    const g = p.times.fora.jogadores.find((o) => o.goleiro)!;
    const daLinha = Math.min(g.corpo.pos.x, COMPRIMENTO - g.corpo.pos.x);
    expect(daLinha).toBeLessThan(2);
  });
});

describe("partida viva: a barreira", () => {
  it("fica na lista da tela com a falta armada e salta quando a bola passa por ela", () => {
    const p = nova("barreira-viva");
    p.avancar(3);
    const { q } = p as unknown as { q(l: "casa", v: Vetor): Vetor };
    let saltos = 0;
    for (let k = 0; k < 6 && !saltos; k++) {
      p.apitar("falta", "casa", q.call(p, "casa", { x: 82, y: MEIO_Y + 5 }));
      p.avancar(0.5);
      const barreira = p.quadro().barreira ?? [];
      expect(barreira.length).toBeGreaterThan(1);
      const n = p.gestos.at(-1)?.n ?? -1;
      while (p.cobranca) p.avancar(0.1);
      const chute = p.gestos.find((g) => g.n > n && g.tipo === "chute");
      const pulos = p.gestos.filter((g) => g.n > n && g.tipo === "barreira");
      if (!chute) continue;
      saltos = pulos.length;
      for (const g of pulos) {
        expect(barreira).toContain(g.i);
        expect(g.toca).toBe(false);
        expect(g.t).toBeGreaterThan(chute.t);
      }
    }
    expect(saltos).toBeGreaterThan(1);
  });
});

describe("partida viva: a bola que sai", () => {
  it("segue para fora antes de aparecer na cobrança", () => {
    const p = nova("sai");
    let saidas = 0;
    let secas = 0;
    let antes = p.quadro().bola;
    let nEventos = 0;
    while (!p.terminada) {
      p.avancar(0.1);
      const bola = p.quadro().bola;
      const fora = p.eventos
        .slice(nEventos)
        .some((e) => e.tipo === "lateral" || e.tipo === "tiro-de-meta");
      nEventos = p.eventos.length;
      if (fora) {
        saidas++;
        if (Math.hypot(bola[0] - antes[0], bola[1] - antes[1]) > 5) secas++;
      }
      antes = bola;
    }
    expect(saidas).toBeGreaterThan(5);
    expect(secas).toBe(0);
  });
});
