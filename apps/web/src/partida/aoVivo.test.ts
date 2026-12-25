import { describe, expect, it } from "vitest";
import { gerarAtributos, type Lado, type Posicao } from "@newbras/data";
import { escalacaoAutomatica, type JogadorPartida, type TimePartida } from "@newbras/engine";
import {
  ControleAoVivo,
  mergulhoDoGoleiro,
  ehLance,
  RITMO_LANCE,
  type Exibicao,
  type Velocidade,
} from "./usePartidaAoVivo";

const ELENCO: ReadonlyArray<[Posicao, Lado]> = [
  ["G", "C"],
  ["G", "C"],
  ["L", "D"],
  ["L", "E"],
  ["Z", "C"],
  ["Z", "C"],
  ["Z", "C"],
  ["M", "C"],
  ["M", "C"],
  ["M", "D"],
  ["M", "E"],
  ["M", "C"],
  ["A", "C"],
  ["A", "C"],
  ["A", "D"],
];

function time(id: string): TimePartida {
  const jogadores: JogadorPartida[] = ELENCO.map(([posicao, lado], i) => ({
    id: `${id}-${i}`,
    nome: `${id} ${i}`,
    posicao,
    lado,
    forca: 70,
    atributos: gerarAtributos({ semente: `${id}-${i}`, posicao, forca: 70 }),
  }));
  return { id, nome: id, jogadores, escalacao: escalacaoAutomatica(jogadores, "4-4-2"), cpu: true };
}

/**
 * Roda a partida ao vivo com quadros de 16 ms, continuando nas pausas, e mede o tempo real. Sem
 * dizer o motor, é o antigo, por lances (os testes de antes seguem valendo para ele).
 */
function assistir(
  velocidade: Velocidade,
  exibicao: Exibicao = "inteiro",
  semente = "ao-vivo",
  tempoReal = false,
) {
  const c = new ControleAoVivo({ semente, casa: time("A"), fora: time("B") }, tempoReal);
  let agora = 0;
  let pausas = 0;
  while (!c.resultado && agora < 20 * 60_000) {
    agora += 16;
    if (c.passo(agora, 16, velocidade, exibicao) === "pausa" && !c.resultado) {
      pausas++;
      c.continuar();
    }
  }
  return { c, minutos: agora / 60_000, pausas };
}

describe("partida ao vivo", () => {
  it("dura 3, 5 ou 10 minutos reais conforme a velocidade e para no intervalo", () => {
    const rapida = assistir("rapida");
    const normal = assistir("normal");
    const lenta = assistir("lenta");
    expect(rapida.minutos).toBeGreaterThan(2.5);
    expect(rapida.minutos).toBeLessThan(3.8);
    expect(normal.minutos).toBeGreaterThan(4.2);
    // Até 6,2: o cruzamento antes da cabeçada passou a aparecer na tela (alguns segundos a mais).
    expect(normal.minutos).toBeLessThan(6.2);
    expect(lenta.minutos).toBeGreaterThan(8.5);
    expect(lenta.minutos).toBeLessThan(12);
    expect(normal.pausas).toBe(1);
    // O "GOL!" só aparece depois que a bola chega na rede.
    const c = new ControleAoVivo({ semente: "voo", casa: time("A"), fora: time("B") }, false);
    let agora = 0;
    let viuVoo = false;
    while (!c.resultado && agora < 30 * 60_000) {
      agora += 16;
      if (c.passo(agora, 16, "rapida") === "pausa") c.continuar();
      if (c.voo) {
        const tela = c.exibicao();
        viuVoo = true;
        if (agora - c.voo.inicio < 500) expect(tela.destaque).toBeNull();
        expect(tela.atual.dono).toBeNull();
      }
    }
    expect(viuVoo).toBe(true);
    // A tela nunca volta no tempo: com cruzamento antes do chute, a bola sai de onde estava, vai
    // até quem chuta e depois ao destino; terminado o voo, segue de onde ela parou.
    const d = new ControleAoVivo(
      { semente: "cruzamento", casa: time("A"), fora: time("B") },
      false,
    );
    let t0 = 0;
    let comVia = 0;
    let ultimoVoo: NonNullable<typeof d.voo> | null = null;
    while (!d.resultado && t0 < 40 * 60_000) {
      t0 += 16;
      if (d.passo(t0, 16, "rapida") === "pausa") d.continuar();
      if (d.voo) {
        if (d.voo !== ultimoVoo && d.voo.via) {
          comVia++;
          expect(d.voo.de).toEqual(d.anterior.bola);
          expect(d.voo.duracao).toBeGreaterThan(600);
        }
        ultimoVoo = d.voo;
      } else if (ultimoVoo) {
        expect(d.anterior.bola).toEqual(ultimoVoo.para);
        ultimoVoo = null;
      }
    }
    expect(comVia).toBeGreaterThan(0);
    // Assistir ou pular dá o mesmo jogo.
    const pulada = new ControleAoVivo(
      { semente: "ao-vivo", casa: time("A"), fora: time("B") },
      false,
    );
    pulada.pular();
    expect(normal.c.resultado?.placar).toEqual(pulada.resultado?.placar);
  });
});

describe("lesão no time do técnico", () => {
  it("o jogo para com o aviso e o lesionado espera a decisão em campo", () => {
    const base = time("H");
    const fragil = base.escalacao.titulares[7]!;
    const humano: TimePartida = {
      ...base,
      cpu: false,
      jogadores: base.jogadores.map((j) => (j.id === fragil ? { ...j, risco: 400 } : j)),
    };
    const c = new ControleAoVivo({ semente: "sacrificio", casa: humano, fora: time("B") }, false);
    let agora = 0;
    let parou = false;
    for (let i = 0; i < 400_000 && !c.partida.terminada; i++) {
      agora += 16;
      if (c.passo(agora, 16, "rapida") === "pausa") {
        // Outro jogador pode se machucar antes (depende da semente): espera o frágil.
        if (c.aviso?.includes("machucou") && c.partida.machucadosEmCampo("casa").includes(fragil)) {
          parou = true;
          break;
        }
        c.continuar();
      }
    }
    expect(parou).toBe(true);
    expect(c.partida.machucadosEmCampo("casa")).toContain(fragil);
    c.pular();
    expect(c.partida.terminada).toBe(true);
  });
});

describe("partida por lances", () => {
  it("cabe nos 3, 5 ou 10 minutos, nas duas exibições", { timeout: 60_000 }, () => {
    for (const exibicao of ["principais", "estendidos"] as const)
      for (const [velocidade, alvo] of [
        ["rapida", 3],
        ["normal", 5],
        ["lenta", 10],
      ] as const)
        for (const semente of ["lances-1", "lances-2"]) {
          const { minutos } = assistir(velocidade, exibicao, semente);
          expect(minutos, `${exibicao} ${velocidade} ${semente}`).toBeGreaterThan(alvo * 0.8);
          expect(minutos, `${exibicao} ${velocidade} ${semente}`).toBeLessThan(alvo * 1.2);
        }
  });

  it("o lance chega devagar e o tempo morto passa rápido", { timeout: 60_000 }, () => {
    const c = new ControleAoVivo({ semente: "devagar", casa: time("A"), fora: time("B") }, false);
    let agora = 0;
    // Quadros (de 16 ms) gastos em cada segundo de jogo.
    const quadrosPorSegundo: number[] = [];
    while (!c.resultado && agora < 20 * 60_000) {
      agora += 16;
      const antes = c.segundosJogados;
      if (c.passo(agora, 16, "normal", "principais") === "pausa" && !c.resultado) c.continuar();
      const depois = c.segundosJogados;
      if (depois === antes) quadrosPorSegundo[antes] = (quadrosPorSegundo[antes] ?? 0) + 1;
      else
        for (let k = antes; k < depois; k++)
          quadrosPorSegundo[k] = (quadrosPorSegundo[k] ?? 0) + 1 / (depois - antes);
    }
    const ritmos = quadrosPorSegundo.map((q) => 1 / Math.max(q, 1e-6) / 0.016);
    const lento = RITMO_LANCE.normal * 1.6;
    const lentos = ritmos.filter((r) => r <= lento).length;
    const rapidos = ritmos.filter((r) => r >= RITMO_LANCE.normal * 5).length;
    // A maior parte do jogo é tempo morto rápido, e uma parte pequena é lance.
    expect(rapidos).toBeGreaterThan(ritmos.length * 0.6);
    expect(lentos).toBeGreaterThan(ritmos.length * 0.01);
    expect(lentos).toBeLessThan(ritmos.length * 0.25);
  });

  it("gol é sempre lance; chute fraco só nos estendidos", () => {
    const base = { periodo: 1 as const, segundo: 10, minuto: 1 };
    expect(ehLance({ ...base, tipo: "gol" }, "principais")).toBe(true);
    expect(ehLance({ ...base, tipo: "chute-fora", valor: 0.05 }, "principais")).toBe(false);
    expect(ehLance({ ...base, tipo: "chute-fora", valor: 0.05 }, "estendidos")).toBe(true);
    expect(ehLance({ ...base, tipo: "gol" }, "inteiro")).toBe(false);
  });

  it("assistir por lances dá o mesmo jogo que pular", () => {
    const { c } = assistir("rapida", "principais", "mesmo-jogo");
    const pulada = new ControleAoVivo(
      { semente: "mesmo-jogo", casa: time("A"), fora: time("B") },
      false,
    );
    pulada.pular();
    expect(c.resultado?.placar).toEqual(pulada.resultado?.placar);
  });
});

describe("rastro da bola", () => {
  it("é curto, some com o tempo, não pula e não muda o jogo", () => {
    const c = new ControleAoVivo({ semente: "rastro", casa: time("A"), fora: time("B") }, false);
    let agora = 0;
    let maior = 0;
    for (let i = 0; i < 2000 && !c.resultado; i++) {
      agora += 16;
      if (c.passo(agora, 16, "normal", "inteiro") === "pausa") c.continuar();
      c.registrarRastro(agora);
      const r = c.rastro();
      maior = Math.max(maior, r.length);
      for (const p of r) {
        expect(p.idade).toBeGreaterThanOrEqual(0);
        expect(p.idade).toBeLessThanOrEqual(1);
      }
      for (let k = 1; k < r.length; k++) {
        expect(Math.hypot(r[k]!.x - r[k - 1]!.x, r[k]!.y - r[k - 1]!.y)).toBeLessThanOrEqual(12);
      }
    }
    // Quadros de 16 ms em 280 ms: cerca de 18 pontos no máximo.
    expect(maior).toBeGreaterThan(5);
    expect(maior).toBeLessThanOrEqual(19);
    // Parado, o tempo passa e o rastro some.
    c.agora = agora + 1000;
    expect(c.rastro().every((p) => p.idade === 1)).toBe(true);
    // O rastro é só da tela: o mesmo jogo sem ele termina igual.
    c.pular();
    const sem = new ControleAoVivo({ semente: "rastro", casa: time("A"), fora: time("B") }, false);
    sem.pular();
    expect(c.resultado?.placar).toEqual(sem.resultado?.placar);
  });
});

describe("goleiro no pênalti", () => {
  const quadro = {
    t: 0,
    bola: [94, 34] as const,
    posicoes: Array.from({ length: 44 }, (_, i) => (i === 22 ? 104.5 : i === 23 ? 34 : 50)),
    dono: null,
  };
  const chute = (y: number) =>
    ({ tipo: "gol", minuto: 10, time: "casa", penalti: true, destino: { x: 106, y } }) as never;
  it("na defesa vai no canto da bola; no gol, quase sempre no outro", () => {
    const defesa = mergulhoDoGoleiro(quadro, chute(36.5), "defesa");
    expect(defesa.goleiro).toBe(11);
    expect(defesa.para[1]).toBeCloseTo(36.5);
    const gol = mergulhoDoGoleiro(quadro, chute(36.5), "gol");
    expect(gol.para[1]).toBeLessThan(34);
    // Nunca sai da largura do gol.
    expect(mergulhoDoGoleiro(quadro, chute(40), "defesa").para[1]).toBeLessThanOrEqual(37.4);
  });
});

describe("o gol na tela", () => {
  it("narração, placar e intervalo só vêm depois que a bola entra", { timeout: 120_000 }, () => {
    let gols = 0;
    for (const semente of ["tela-1", "tela-2", "tela-3"]) {
      const c = new ControleAoVivo({ semente, casa: time("A"), fora: time("B") }, false);
      let agora = 0;
      let vistos = 0;
      let placarAntesDoVoo: [number, number] | null = null;
      while (!c.resultado && agora < 30 * 60_000) {
        agora += 16;
        const situacao = c.passo(agora, 16, "rapida");
        const voo = c.voo;
        if (voo && agora < voo.inicio + voo.duracao) {
          // A bola ainda voa: o placar da tela é o de antes do chute.
          placarAntesDoVoo ??= [...c.placar];
          expect(c.placar).toEqual(placarAntesDoVoo);
          expect(situacao).toBe("segue");
        } else placarAntesDoVoo = null;
        const golsNaTela = c.eventos.filter(
          (e) => e.tipo === "gol" || e.tipo === "gol-contra",
        ).length;
        if (golsNaTela > vistos) {
          // O gol apareceu: a bola já está no fim do voo (dentro do gol).
          if (voo) {
            const bola = c.exibicao().anterior.bola;
            expect(agora).toBeGreaterThanOrEqual(voo.inicio + voo.duracao);
            expect(Math.min(voo.para[0], 105 - voo.para[0])).toBeLessThan(3);
            expect(bola[0]).toBeCloseTo(voo.para[0], 5);
            expect(bola[1]).toBeCloseTo(voo.para[1], 5);
          }
          expect(c.placar[0] + c.placar[1]).toBe(golsNaTela);
          gols += golsNaTela - vistos;
          vistos = golsNaTela;
        }
        if (situacao === "pausa") c.continuar();
      }
    }
    expect(gols).toBeGreaterThan(2);
  });
});

describe("motor em tempo real na tela", () => {
  it(
    "dura 3, 5 ou 10 minutos reais conforme a velocidade e para no intervalo",
    { timeout: 60_000 },
    () => {
      const rapida = assistir("rapida", "inteiro", "tr", true);
      const normal = assistir("normal", "inteiro", "tr", true);
      const lenta = assistir("lenta", "inteiro", "tr", true);
      expect(rapida.minutos).toBeGreaterThan(2.7);
      expect(rapida.minutos).toBeLessThan(4.2);
      // (Na média de cinco partidas: uma só, com muitos gols, cartões e trocas, dura mais pelas placas.)
      const media =
        ["a", "b", "c", "d"].reduce(
          (t, k) => t + assistir("normal", "inteiro", k, true).minutos,
          normal.minutos,
        ) / 5;
      expect(media).toBeGreaterThan(4.6);
      expect(media).toBeLessThan(6.5);
      expect(lenta.minutos).toBeGreaterThan(9);
      expect(lenta.minutos).toBeLessThan(12.5);
      expect(normal.pausas).toBe(1);
      expect(rapida.c.tempoReal).toBe(true);
    },
  );

  it("por lances, cabe nos 3 ou 5 minutos", { timeout: 60_000 }, () => {
    for (const [velocidade, alvo] of [
      ["rapida", 3],
      ["normal", 5],
    ] as const) {
      const { minutos } = assistir(velocidade, "principais", "tr-lances", true);
      expect(minutos, velocidade).toBeGreaterThan(alvo * 0.8);
      expect(minutos, velocidade).toBeLessThan(alvo * 1.25);
    }
  });

  it("por lances, a cobrança perigosa começa na falta, não com o cobrador já na bola", () => {
    // Queixa do dono (23/12): a falta "surgia do nada".
    let conferidas = 0;
    for (let k = 0; k < 8; k++) {
      const c = new ControleAoVivo(
        { semente: `tr-falta-${k}`, casa: time("A"), fora: time("B") },
        true,
      );
      let agora = 0;
      let lidos = 0;
      let falta: { passo: number; rapido: boolean } | null = null;
      while (!c.resultado && agora < 20 * 60_000) {
        agora += 16;
        if (c.passo(agora, 16, "normal", "principais") === "pausa" && !c.resultado) c.continuar();
        for (const ev of c.eventos.slice(lidos)) {
          if (ev.tipo === "falta")
            falta = ev.vantagem ? null : { passo: c["passos"], rapido: c.acelerando };
          else if (falta && ehLance(ev, "principais") && c["passos"] - falta.passo < 100) {
            conferidas++;
            expect(falta.rapido, `partida ${k}, passo ${falta.passo}`).toBe(false);
            falta = null;
          }
        }
        lidos = c.eventos.length;
      }
    }
    expect(conferidas).toBeGreaterThan(3);
  }, 180_000);

  it("o placar da tela bate com os gols, sem voo desenhado, e assistir dá o mesmo que pular", () => {
    const { c } = assistir("rapida", "inteiro", "tr-placar", true);
    expect(c.voo).toBeNull();
    const gols = c.eventos.filter((e) => e.tipo === "gol" || e.tipo === "gol-contra");
    expect(c.placar[0] + c.placar[1]).toBe(gols.length);
    const pulada = new ControleAoVivo(
      { semente: "tr-placar", casa: time("A"), fora: time("B") },
      true,
    );
    pulada.pular();
    expect(c.resultado?.placar).toEqual(pulada.resultado?.placar);
  });

  it(
    "o gol só aparece com a bola depois da linha, e ela segue até a rede com a placa na tela",
    { timeout: 180_000 },
    () => {
      let gols = 0;
      for (const [semente, velocidade, exibicao] of [
        ["gol-1", "lenta", "principais"],
        ["gol-2", "rapida", "inteiro"],
        ["gol-3", "normal", "principais"],
        ["gol-4", "lenta", "inteiro"],
      ] as const) {
        const c = new ControleAoVivo({ semente, casa: time("A"), fora: time("B") }, true);
        let agora = 0;
        let vistos = 0;
        let mostrando = false;
        let fundo = 0;
        let antes = Number.NaN;
        while (!c.resultado && agora < 30 * 60_000) {
          agora += 16;
          const situacao = c.passo(agora, 16, velocidade, exibicao);
          const tela = c.exibicao();
          const x =
            tela.anterior.bola[0] + (tela.atual.bola[0] - tela.anterior.bola[0]) * tela.fracao;
          const depoisDaLinha = Math.max(-x, x - 105);
          const golsNaTela = c.eventos.filter(
            (e) => e.tipo === "gol" || e.tipo === "gol-contra",
          ).length;
          // Narração, placar e placa aparecem juntos, nunca antes da bola.
          expect(c.placar[0] + c.placar[1]).toBe(golsNaTela);
          if (golsNaTela > vistos) {
            gols++;
            vistos = golsNaTela;
            mostrando = true;
            fundo = 0;
            expect(
              depoisDaLinha,
              `${semente}: gol com a bola em x ${x.toFixed(2)}`,
            ).toBeGreaterThan(0);
            antes = x;
          }
          if (mostrando && tela.destaque?.tipo.startsWith("gol")) {
            expect(depoisDaLinha, `${semente}: bola fora do gol na placa`).toBeGreaterThan(0);
            // Sem pulos: a bola entra andando.
            expect(Math.abs(x - antes)).toBeLessThan(1.5);
            fundo = Math.max(fundo, depoisDaLinha);
            antes = x;
          } else if (mostrando) {
            expect(fundo, `${semente}: não chegou à rede`).toBeGreaterThan(0.6);
            mostrando = false;
          }
          if (situacao === "pausa") c.continuar();
        }
        expect(c.resultado).not.toBeNull();
      }
      expect(gols).toBeGreaterThan(4);
    },
  );

  it("a bola tem altura nos quadros (passe pelo alto, cruzamento, chute)", () => {
    const c = new ControleAoVivo({ semente: "tr-altura", casa: time("A"), fora: time("B") }, true);
    let agora = 0;
    let maior = 0;
    while (!c.resultado && agora < 3 * 60_000) {
      agora += 16;
      if (c.passo(agora, 16, "rapida") === "pausa" && !c.resultado) c.continuar();
      maior = Math.max(maior, c.exibicao().altura);
    }
    expect(maior).toBeGreaterThan(1.5);
  });

  it("a placa de cartão não congela o goleiro no ar, e nenhum lance se perde na narração", () => {
    let placas = 0;
    for (const semente of ["tr-placa-1", "tr-placa-2", "tr-placa-3"]) {
      const c = new ControleAoVivo({ semente, casa: time("A"), fora: time("B") }, true);
      let agora = 0;
      let mostrada: unknown = null;
      let noAr = 0;
      let narrados: readonly unknown[] = [];
      while (!c.resultado && agora < 25 * 60_000) {
        agora += 16;
        const situacao = c.passo(agora, 16, "rapida", "inteiro");
        const ev = c.exibicao().destaque;
        if (ev && ev !== mostrada && !/gol|penalti/.test(ev.tipo)) {
          placas++;
          const { anterior: a, atual: b, fracao } = c.exibicao();
          const t = a.tr! + (b.tr! - a.tr!) * fracao;
          if (c.gestos.some((g) => g.tipo === "mergulho" && t > (g.desde ?? g.t) && t < g.t + 0.1))
            noAr++;
        }
        mostrada = ev;
        if (!c.resultado) narrados = c.eventos;
        if (situacao === "pausa") c.continuar();
      }
      // A placa que pega um chute novo no ar é rara; antes era quase todo cartão da vantagem.
      expect(noAr, semente).toBeLessThanOrEqual(1);
      // Na mesma ordem do motor, sem repetir nem pular nada.
      expect(narrados, semente).toEqual(c.partida.eventos.slice(0, narrados.length));
      expect(narrados.length, semente).toBeGreaterThan(c.partida.eventos.length * 0.97);
    }
    expect(placas).toBeGreaterThan(10);
  }, 120_000);

  it("lesão no time do técnico para o jogo com o aviso", () => {
    const base = time("A");
    const fragil = base.escalacao.titulares[7]!;
    const humano: TimePartida = {
      ...base,
      cpu: false,
      jogadores: base.jogadores.map((j) => (j.id === fragil ? { ...j, risco: 400 } : j)),
    };
    const c = new ControleAoVivo({ semente: "tr-sacrificio", casa: humano, fora: time("B") }, true);
    let agora = 0;
    let parou = false;
    for (let i = 0; i < 400_000 && !c.partida.terminada; i++) {
      agora += 16;
      if (c.passo(agora, 16, "rapida") === "pausa") {
        if (c.aviso?.includes("machucou") && c.partida.machucadosEmCampo("casa").includes(fragil)) {
          parou = true;
          break;
        }
        c.continuar();
      }
    }
    expect(parou).toBe(true);
  });
});
