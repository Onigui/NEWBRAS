import { ESPECIALIDADES, type Especialidade, TODOS_OS_DETALHES, type Detalhe } from "@newbras/data";
import { describe, expect, it } from "vitest";
import { Rng } from "../rng";
import { timeDeTeste } from "../partida/teste-utils";
import {
  cabeceioDividido,
  conducao,
  desarme,
  disputaDeOmbro,
  dribleUmContraUm,
  tempoDeReacao,
  type Valencias,
} from "./duelos";
import { aceleracaoMaxima, cansar, corpoDoJogador, type Vetor, velocidadeMaxima } from "./fisica";
import { COMPRIMENTO, LARGURA } from "./forma";
import { PartidaTempoReal, type Jogador } from "./partida";

/**
 * Parte 8 da etapa 5 (17p): cada sub-atributo e cada especialidade fazem efeito no motor em tempo
 * real. Primeiro, todos são lidos numa partida de verdade; depois, cada um muda o resultado do
 * lance em que entra: com mais, o jogador faz melhor. É o que garante o fator desequilíbrio (o
 * jogador muito melhor numa coisa decide nela).
 */
const MEIO_Y = LARGURA / 2;
const MEIA_BOCA = 3.66;

type Privado = {
  q(lado: "casa" | "fora", p: Vetor): Vetor;
  t: number;
  bola: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  recebeuEm: number;
  alturaNaRecepcao: number;
  chute: { em: number; lado: "casa" | "fora"; de: number } | null;
  dono: number | null;
  chutar(j: Jogador, distGol: number, tipo?: "jogo" | "falta" | "cabeca"): void;
  baterPenalti(j: Jogador): void;
  cruzar(j: Jogador, naArea: Jogador[]): void;
  passar(j: Jogador, alvo: Vetor, para: Jogador, peloAlto: boolean, profundidade: boolean): void;
  passe: { para: number } | null;
  chegadaDoPasse(j: Jogador, d: number): number;
  alcanceDoGoleiro(g: Jogador): number;
  comEsp(
    v: Valencias,
    j: Jogador,
    es: Especialidade,
    chaves: readonly (keyof Valencias)[],
  ): Valencias;
  apitar(tipo: string, lado: "casa" | "fora", ponto?: Vetor): void;
};
const priv = (p: PartidaTempoReal) => p as unknown as Privado;

const nova = (semente: string) =>
  new PartidaTempoReal({
    semente,
    casa: timeDeTeste("E1", 70, { cpu: false }),
    fora: timeDeTeste("D1", 70, { cpu: false }),
  });

const comNota = (j: Jogador, k: Detalhe, v: number) => {
  j.d = { ...j.d, [k]: v };
};
const comEspecialidade = (j: Jogador, e: Especialidade, nivel: number) => {
  j.esp = { ...j.esp, [e]: nivel };
};

/** Uma partida montada, com um atacante da casa sozinho (ninguém do outro time perto). */
function lance(semente = "lance") {
  const p = nova(semente);
  p.avancar(5);
  const pr = priv(p);
  const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "A")!;
  for (const o of p.times.fora.jogadores)
    if (!o.goleiro) o.corpo.pos = pr.q("casa", { x: 20, y: 5 });
  return { p, pr, j };
}

/** Quantos chutes vão na direção do gol (de n), do mesmo ponto. */
function noAlvo(
  ajustar: (j: Jogador) => void,
  ponto: Vetor,
  tipo: "jogo" | "falta" | "cabeca" = "jogo",
  preparar: (p: PartidaTempoReal) => void = () => {},
  n = 1500,
): number {
  const { p, pr, j } = lance();
  ajustar(j);
  let certos = 0;
  for (let k = 0; k < n; k++) {
    j.corpo.pos = pr.q("casa", ponto);
    preparar(p);
    if (tipo === "cabeca") pr.bola.z = 1.8;
    const gol = pr.q("casa", { x: COMPRIMENTO, y: MEIO_Y });
    pr.chutar(j, Math.hypot(gol.x - j.corpo.pos.x, gol.y - j.corpo.pos.y), tipo);
    const b = pr.bola;
    const y = b.y + (b.vy * (gol.x - b.x)) / b.vx;
    if (Math.abs(y - gol.y) < MEIA_BOCA) certos++;
  }
  return certos / n;
}

/** A velocidade média da bola no chute. */
function forcaDoChute(
  ajustar: (j: Jogador) => void,
  tipo: "jogo" | "cabeca" = "jogo",
  distGol = 17,
): number {
  const { pr, j } = lance();
  ajustar(j);
  let soma = 0;
  for (let k = 0; k < 200; k++) {
    j.corpo.pos = pr.q("casa", { x: 88, y: MEIO_Y });
    if (tipo === "cabeca") pr.bola.z = 1.8;
    pr.chutar(j, distGol, tipo);
    soma += Math.hypot(pr.bola.vx, pr.bola.vy);
  }
  return soma / 200;
}

/** O quanto o cruzamento cai longe de quem ele procurava (metros, em média). */
function erroDoCruzamento(ajustar: (j: Jogador) => void, deOnde: Vetor = { x: 98, y: 4 }): number {
  const { p, pr } = lance("cruzar");
  const casa = p.times.casa.jogadores.filter((o) => !o.goleiro);
  const cruzador = casa.find((o) => o.vaga.posicao === "M")!;
  const alvo = casa.find((o) => o.vaga.posicao === "A")!;
  ajustar(cruzador);
  let soma = 0;
  const n = 400;
  for (let k = 0; k < n; k++) {
    cruzador.corpo.pos = pr.q("casa", deOnde);
    alvo.corpo.pos = pr.q("casa", { x: 97, y: MEIO_Y });
    pr.cruzar(cruzador, [alvo]);
    // Onde a bola desce à altura da cabeça (1,8 m).
    const b = pr.bola;
    const a = -9.81 / 2;
    const disc = b.vz * b.vz - 4 * a * (b.z - 1.8);
    const t = (-b.vz - Math.sqrt(Math.max(0, disc))) / (2 * a);
    soma += Math.hypot(b.x + b.vx * t - alvo.corpo.pos.x, b.y + b.vy * t - alvo.corpo.pos.y);
  }
  return soma / n;
}

/** O desvio médio do passe (graus) em relação ao alvo. */
function erroDoPasse(
  ajustar: (j: Jogador) => void,
  metros: number,
  opcoes: { profundidade?: boolean; goleiro?: boolean; marcado?: boolean } = {},
): number {
  const { p, pr } = lance("passe");
  const casa = p.times.casa.jogadores;
  const j = opcoes.goleiro
    ? casa.find((o) => o.goleiro)!
    : casa.find((o) => o.vaga.posicao === "M")!;
  const para = casa.find((o) => o.vaga.posicao === "A")!;
  ajustar(j);
  const fora = p.times.fora.jogadores.find((o) => !o.goleiro)!;
  let soma = 0;
  const n = 600;
  for (let k = 0; k < n; k++) {
    j.corpo.pos = pr.q("casa", { x: 40, y: MEIO_Y });
    para.corpo.pos = pr.q("casa", { x: 40 + metros, y: MEIO_Y });
    fora.corpo.pos = opcoes.marcado
      ? pr.q("casa", { x: 41, y: MEIO_Y + 1 })
      : pr.q("casa", { x: 10, y: 5 });
    pr.passar(j, para.corpo.pos, para, false, !!opcoes.profundidade);
    const ang = Math.atan2(pr.bola.vy, pr.bola.vx);
    const certo = Math.atan2(para.corpo.pos.y - j.corpo.pos.y, para.corpo.pos.x - j.corpo.pos.x);
    soma += Math.abs(((ang - certo + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  }
  return ((soma / n) * 180) / Math.PI;
}

/** Quantas o goleiro agarra (de n), com a bola chegando nele a 18 m/s. */
function agarradas(ajustar: (g: Jogador) => void, n = 600): number {
  const { p, pr } = lance("agarrar");
  const g = p.times.fora.jogadores.find((o) => o.goleiro)!;
  g.esp = {};
  ajustar(g);
  const defender = (p as unknown as { defender(g: Jogador): void }).defender.bind(p);
  let agarrou = 0;
  for (let k = 0; k < n; k++) {
    g.corpo.pos = pr.q("fora", { x: 1, y: MEIO_Y });
    g.atordoadoAte = 0;
    pr.dono = null;
    pr.chute = { em: pr.t - 0.3, lado: "casa", de: 0 };
    const b = pr.q("fora", { x: 1.3, y: MEIO_Y + 0.5 });
    pr.bola = { x: b.x, y: b.y, z: 1, vx: g.corpo.pos.x > 50 ? 18 : -18, vy: 0, vz: 0 };
    defender(g);
    if (pr.dono === g.i) agarrou++;
  }
  pr.chute = null;
  return agarrou;
}

describe("motor em tempo real: tudo é lido numa partida de verdade", () => {
  it("os 38 sub-atributos e as 31 especialidades entram em algum lance", () => {
    const lidos = new Set<string>();
    const espias = new Set<string>();
    for (let k = 0; k < 6; k++) {
      const p = nova(`leitura-${k}`);
      // Espia as leituras das notas, das valências e das especialidades de cada jogador.
      for (const j of p.todos) {
        const d = j.d;
        j.d = new Proxy(d, {
          get: (alvo, chave) => {
            if (typeof chave === "string") lidos.add(chave);
            return Reflect.get(alvo, chave);
          },
        });
        const v = j.v;
        j.v = new Proxy(v, {
          get: (alvo, chave) => {
            if (typeof chave === "string") lidos.add(chave);
            return Reflect.get(alvo, chave);
          },
        });
        const esp = j.esp;
        j.esp = new Proxy(esp, {
          get: (alvo, chave) => {
            if (typeof chave === "string") espias.add(chave);
            return Reflect.get(alvo, chave);
          },
        });
      }
      p.avancar(200);
      // As raras de propósito: um pênalti e uma falta perto da área para cada lado.
      p.apitar("penalti", "casa");
      p.avancar(15);
      p.apitar("falta", "fora", priv(p).q("fora", { x: 82, y: MEIO_Y + 4 }));
      p.avancar(15);
      while (!p.terminada) p.avancar(10);
    }
    // O fôlego, a recuperação, a aceleração e o pique entram na montagem do corpo (antes da
    // espia): o efeito deles é testado abaixo.
    const naMontagem = new Set(["folego", "recuperacao", "aceleracao", "pique"]);
    const faltam = TODOS_OS_DETALHES.filter((k) => !lidos.has(k) && !naMontagem.has(k));
    expect(faltam).toEqual([]);
    // Velocista, explosão e incansável também entram na montagem do corpo.
    const doCorpo = new Set(["velocista", "explosao", "incansavel"]);
    const espFaltam = ESPECIALIDADES.filter((e) => !espias.has(e) && !doCorpo.has(e));
    expect(espFaltam).toEqual([]);
  }, 300000);
});

describe("motor em tempo real: cada sub-atributo muda o lance", () => {
  const base = (): Valencias => ({
    aceleracao: 60,
    pique: 60,
    forca: 60,
    impulsao: 60,
    agressividade: 60,
    drible: 60,
    controle: 60,
    agilidade: 60,
    equilibrio: 60,
    desarme: 60,
    carrinho: 60,
    marcacao: 60,
    interceptacao: 60,
    reacao: 60,
    precisaoDeCabeca: 60,
    tempoDeBola: 60,
  });
  type Duelo = (a: Valencias, d: Valencias, rng: Rng) => { venceu: string; falta?: boolean };
  const vitoriasDoAtaque = (f: Duelo, a: Valencias, d: Valencias) => {
    const rng = new Rng("duelo");
    let n = 0;
    for (let k = 0; k < 6000; k++) if (f(a, d, rng).venceu === "ataque") n++;
    return n / 6000;
  };
  const casos: [string, Duelo, (keyof Valencias)[], (keyof Valencias)[]][] = [
    [
      "drible um contra um",
      dribleUmContraUm,
      ["drible", "agilidade", "controle", "aceleracao", "equilibrio"],
      ["marcacao", "reacao", "agilidade", "desarme"],
    ],
    [
      "desarme",
      (a, d, r) => desarme(a, d, r),
      ["drible", "controle", "agilidade", "equilibrio"],
      ["desarme", "marcacao", "reacao", "forca", "agilidade"],
    ],
    ["carrinho", (a, d, r) => desarme(a, d, r, { carrinho: true }), [], ["carrinho"]],
    [
      "disputa de ombro",
      disputaDeOmbro,
      ["forca", "equilibrio", "pique", "agressividade"],
      ["forca", "equilibrio", "pique", "agressividade"],
    ],
    [
      "bola dividida no alto",
      cabeceioDividido,
      ["impulsao", "tempoDeBola", "forca", "precisaoDeCabeca"],
      ["impulsao", "tempoDeBola", "forca", "precisaoDeCabeca"],
    ],
  ];
  for (const [nome, f, ataque, defesa] of casos)
    it(`${nome}: cada nota de quem ataca e de quem defende pesa`, () => {
      for (const k of ataque) {
        const bom = vitoriasDoAtaque(f, { ...base(), [k]: 95 }, base());
        const ruim = vitoriasDoAtaque(f, { ...base(), [k]: 30 }, base());
        expect(bom, `ataque: ${k}`).toBeGreaterThan(ruim + 0.02);
      }
      for (const k of defesa) {
        const bom = vitoriasDoAtaque(f, base(), { ...base(), [k]: 95 });
        const ruim = vitoriasDoAtaque(f, base(), { ...base(), [k]: 30 });
        expect(bom, `defesa: ${k}`).toBeLessThan(ruim - 0.02);
      }
    });

  it("faltas: o agressivo faz mais, o bom no desarme faz menos", () => {
    const faltas = (d: Valencias) => {
      const rng = new Rng("faltas");
      let n = 0;
      for (let k = 0; k < 6000; k++) if (desarme(base(), d, rng, { atrasado: 0.5 }).falta) n++;
      return n / 6000;
    };
    expect(faltas({ ...base(), agressividade: 95 })).toBeGreaterThan(
      faltas({ ...base(), agressividade: 30 }) + 0.02,
    );
    expect(faltas({ ...base(), desarme: 95 })).toBeLessThan(
      faltas({ ...base(), desarme: 30 }) - 0.02,
    );
  });

  it("interceptação e reação: lê a bola mais rápido", () => {
    for (const k of ["interceptacao", "reacao"] as const)
      expect(tempoDeReacao({ ...base(), [k]: 95 }), k).toBeLessThan(
        tempoDeReacao({ ...base(), [k]: 30 }),
      );
  });

  it("corpo: pique, aceleração e o toque na condução", () => {
    expect(velocidadeMaxima(95)).toBeGreaterThan(velocidadeMaxima(30) + 1);
    expect(aceleracaoMaxima(95)).toBeGreaterThan(aceleracaoMaxima(30) + 1);
    for (const k of ["controle", "drible", "agilidade", "equilibrio", "pique"] as const)
      expect(conducao({ ...base(), [k]: 95 }).maxima, k).toBeGreaterThan(
        conducao({ ...base(), [k]: 30 }).maxima,
      );
  });

  it("fôlego e recuperação: gasta menos correndo, recupera mais andando", () => {
    const energia = (folego: number, recuperacao: number, velocidade: number) => {
      const c = { ...corpoDoJogador({ x: 0, y: 0 }, 60, 60), energia: 0.8 };
      c.vel = { x: velocidade, y: 0 };
      for (let k = 0; k < 600; k++) cansar(c, folego, recuperacao);
      return c.energia;
    };
    expect(energia(95, 60, 7)).toBeGreaterThan(energia(30, 60, 7));
    expect(energia(60, 95, 1)).toBeGreaterThan(energia(60, 30, 1));
  });

  it("finalização (de perto), chute de longe e precisão de cabeça: mais no alvo", () => {
    const perto = { x: 92, y: MEIO_Y + 5 };
    const longe = { x: 80, y: MEIO_Y + 4 };
    expect(noAlvo((j) => comNota(j, "finalizacao", 95), perto)).toBeGreaterThan(
      noAlvo((j) => comNota(j, "finalizacao", 30), perto) + 0.04,
    );
    expect(noAlvo((j) => comNota(j, "chuteLonge", 95), longe)).toBeGreaterThan(
      noAlvo((j) => comNota(j, "chuteLonge", 30), longe) + 0.04,
    );
    expect(noAlvo((j) => comNota(j, "precisaoDeCabeca", 95), perto, "cabeca")).toBeGreaterThan(
      noAlvo((j) => comNota(j, "precisaoDeCabeca", 30), perto, "cabeca") + 0.04,
    );
  });

  it("força do chute e impulsão: a bola sai mais forte", () => {
    expect(forcaDoChute((j) => comNota(j, "forcaDoChute", 95))).toBeGreaterThan(
      forcaDoChute((j) => comNota(j, "forcaDoChute", 30)) + 2,
    );
    expect(forcaDoChute((j) => comNota(j, "impulsao", 95), "cabeca")).toBeGreaterThan(
      forcaDoChute((j) => comNota(j, "impulsao", 30), "cabeca") + 1,
    );
  });

  it("passe curto e passe longo: a bola chega mais firme e mais certa", () => {
    const { p } = lance();
    const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "M")!;
    for (const [k, d] of [
      ["passeCurto", 15],
      ["passeLongo", 35],
    ] as const) {
      comNota(j, k, 95);
      const bom = priv(p).chegadaDoPasse(j, d);
      comNota(j, k, 30);
      expect(bom, k).toBeGreaterThan(priv(p).chegadaDoPasse(j, d) + 0.5);
    }
    expect(erroDoPasse((j) => comNota(j, "passeLongo", 95), 35)).toBeLessThan(
      erroDoPasse((j) => comNota(j, "passeLongo", 30), 35),
    );
    expect(erroDoPasse((j) => comNota(j, "passeCurto", 95), 15)).toBeLessThan(
      erroDoPasse((j) => comNota(j, "passeCurto", 30), 15),
    );
  });

  it("cruzamento e efeito: a bola cai mais perto de quem ela procurava", () => {
    for (const k of ["cruzamento", "efeito"] as const)
      expect(
        erroDoCruzamento((j) => comNota(j, k, 95)),
        k,
      ).toBeLessThan(erroDoCruzamento((j) => comNota(j, k, 30)));
  });

  it("posicionamento: quem se posiciona bem é mais procurado no cruzamento", () => {
    const { p, pr } = lance("posicionamento");
    const casa = p.times.casa.jogadores.filter((o) => !o.goleiro);
    const cruzador = casa[0]!;
    const naArea = casa.slice(1, 3);
    for (const c of naArea) c.comp = { ...c.comp, alvoArea: 1 };
    comNota(naArea[0]!, "posicionamento", 95);
    comNota(naArea[1]!, "posicionamento", 20);
    let noBom = 0;
    for (let k = 0; k < 600; k++) {
      pr.cruzar(cruzador, naArea);
      if (pr.passe?.para === naArea[0]!.i) noBom++;
    }
    expect(noBom / 600).toBeGreaterThan(0.55);
  });

  it("visão: procura mais a bola em profundidade", () => {
    const prof = (visao: number) => {
      let n = 0;
      for (let k = 0; k < 4; k++) {
        const p = nova(`visao-${k}`);
        for (const j of p.times.casa.jogadores) comNota(j, "visao", visao);
        while (!p.terminada) p.avancar(10);
        n += p.contagens["passe-prof-casa"] ?? 0;
      }
      return n;
    };
    expect(prof(95)).toBeGreaterThan(prof(30) * 1.3);
  }, 120000);

  it("goleiro: colocação, reflexo, elasticidade e saída aumentam o alcance", () => {
    const { p, pr } = lance("goleiro");
    const g = p.times.fora.jogadores.find((o) => o.goleiro)!;
    g.corpo.pos = pr.q("fora", { x: 1, y: MEIO_Y });
    const alcance = (ajuste: () => void, chute: boolean, alta = false) => {
      ajuste();
      pr.dono = null;
      pr.bola.z = alta ? 2.5 : 0.3;
      pr.chute = chute ? { em: pr.t - 0.5, lado: "casa", de: 0 } : null;
      return pr.alcanceDoGoleiro(g);
    };
    expect(alcance(() => comNota(g, "colocacao", 95), false)).toBeGreaterThan(
      alcance(() => comNota(g, "colocacao", 30), false),
    );
    for (const k of ["reflexo", "elasticidade"] as const)
      expect(
        alcance(() => comNota(g, k, 95), true),
        k,
      ).toBeGreaterThan(alcance(() => comNota(g, k, 30), true));
    expect(alcance(() => comNota(g, "saida", 95), false, true)).toBeGreaterThan(
      alcance(() => comNota(g, "saida", 30), false, true),
    );
    pr.chute = null;
  });

  it("goleiro: saída fecha o ângulo mais longe do gol", () => {
    const saida = (nota: number) => {
      const p = nova("saida");
      p.avancar(3);
      const g = p.times.fora.jogadores.find((o) => o.goleiro)!;
      comNota(g, "saida", nota);
      // A casa com a bola parada na lateral da área deles (sem barreira: na falta ele fica perto da linha).
      p.apitar("indireto", "casa", priv(p).q("casa", { x: 80, y: MEIO_Y + 10 }));
      p.avancar(2.5);
      return Math.abs(priv(p).q("fora", g.corpo.pos).x);
    };
    expect(saida(95)).toBeGreaterThan(saida(20) + 0.3);
  });

  it("goleiro: pênalti (pega mais) e encaixe (agarra mais)", () => {
    const defendidos = (nota: number) => {
      const { p, j } = lance("penalti");
      const g = p.times.fora.jogadores.find((o) => o.goleiro)!;
      comNota(g, "penalti", nota);
      for (let k = 0; k < 1500; k++) priv(p).baterPenalti(j);
      return p.contagens["penalti-defendido"] ?? 0;
    };
    expect(defendidos(95)).toBeGreaterThan(defendidos(20) * 1.15);
    expect(agarradas((g) => comNota(g, "encaixe", 95))).toBeGreaterThan(
      agarradas((g) => comNota(g, "encaixe", 20)),
    );
  }, 120000);
});

describe("motor em tempo real: cada especialidade muda o lance", () => {
  const nivel3 = (e: Especialidade) => (j: Jogador) => comEspecialidade(j, e, 3);
  const sem = (e: Especialidade) => (j: Jogador) => comEspecialidade(j, e, 0);

  it("especialidades do chute: matador, chute colocado, bomba, de primeira, cabeceador, falta", () => {
    const naArea = { x: 92, y: MEIO_Y + 5 };
    const meiaLua = { x: 84, y: MEIO_Y + 4 };
    const longe = { x: 80, y: MEIO_Y + 2 };
    const dePrimeira = (p: PartidaTempoReal) => {
      priv(p).recebeuEm = priv(p).t;
      priv(p).alturaNaRecepcao = 0;
    };
    const casos: [Especialidade, Vetor, "jogo" | "falta" | "cabeca", typeof dePrimeira?][] = [
      ["matador", naArea, "jogo"],
      ["chuteColocado", meiaLua, "jogo"],
      ["bomba", longe, "jogo"],
      ["finalizacaoDePrimeira", naArea, "jogo", dePrimeira],
      ["cabeceador", naArea, "cabeca"],
      ["cobradorDeFalta", longe, "falta"],
    ];
    for (const [e, ponto, tipo, preparar] of casos)
      expect(noAlvo(nivel3(e), ponto, tipo, preparar, 8000), e).toBeGreaterThan(
        noAlvo(sem(e), ponto, tipo, preparar, 8000) + 0.01,
      );
    // A bomba também sai mais forte.
    expect(forcaDoChute(nivel3("bomba"), "jogo", 25)).toBeGreaterThan(
      forcaDoChute(sem("bomba"), "jogo", 25) + 0.3,
    );
  });

  it("pênalti frio converte mais; pegador de pênalti pega mais", () => {
    const gols = (bat: number, gol: number) => {
      const { p, j } = lance("penalti-esp");
      comEspecialidade(j, "penaltiFrio", bat);
      comEspecialidade(
        p.times.fora.jogadores.find((o) => o.goleiro)!,
        "pegadorDePenalti",
        gol,
      );
      for (let k = 0; k < 3000; k++) priv(p).baterPenalti(j);
      return (p.contagens["penalti-gol"] ?? 0) / 3000;
    };
    expect(gols(3, 0)).toBeGreaterThan(gols(0, 0));
    expect(gols(0, 3)).toBeLessThan(gols(0, 0));
  });

  it("especialidades do passe: enfiada, lançador, tabela e goleiro armador erram menos", () => {
    const casos: [Especialidade, number, Parameters<typeof erroDoPasse>[2]][] = [
      ["enfiada", 20, { profundidade: true }],
      ["lancador", 40, {}],
      ["tabela", 12, { marcado: true }],
      ["goleiroArmador", 35, { goleiro: true }],
    ];
    for (const [e, m, o] of casos)
      expect(erroDoPasse(nivel3(e), m, o), e).toBeLessThan(erroDoPasse(sem(e), m, o));
  });

  it("cruzamento preciso e batedor de escanteio: o cruzamento cai mais perto do alvo", () => {
    expect(erroDoCruzamento(nivel3("cruzamentoPreciso"))).toBeLessThan(
      erroDoCruzamento(sem("cruzamentoPreciso")),
    );
    // Da bandeira de escanteio.
    const canto = { x: COMPRIMENTO - 0.3, y: 0.3 };
    expect(erroDoCruzamento(nivel3("batedorDeEscanteio"), canto)).toBeLessThan(
      erroDoCruzamento(sem("batedorDeEscanteio"), canto),
    );
  });

  it("interceptação sai antes no corte; condução leva a bola mais rápido", () => {
    const { p, j } = lance("corte");
    const pr = p as unknown as {
      reacaoAoPasse(j: Jogador): number;
      conduzir(j: Jogador): void;
    };
    comEspecialidade(j, "interceptacao", 3);
    const com = pr.reacaoAoPasse(j);
    comEspecialidade(j, "interceptacao", 0);
    expect(com).toBeLessThan(pr.reacaoAoPasse(j));
    const veloz = (nivel: number) => {
      comEspecialidade(j, "conducao", nivel);
      j.corpo.pos = priv(p).q("casa", { x: 40, y: MEIO_Y });
      j.corpo.vel = { x: 0, y: 0 };
      priv(p).dono = j.i;
      for (let k = 0; k < 40; k++) pr.conduzir(j);
      return Math.hypot(j.corpo.vel.x, j.corpo.vel.y);
    };
    expect(veloz(3)).toBeGreaterThan(veloz(0));
  });

  it("especialidades das disputas: multiplicam as notas do lance em que entram", () => {
    // (Domínio e bloqueio usam o mesmo multiplicador direto na chance do lance: 3% por nível.)
    const { p, j } = lance("disputas");
    const casos: [Especialidade, (keyof Valencias)[]][] = [
      ["drible", ["drible", "agilidade", "controle"]],
      ["marcacaoImplacavel", ["marcacao", "desarme"]],
      ["protegeABola", ["equilibrio", "forca", "controle"]],
      ["trombador", ["forca"]],
      ["desarmador", ["desarme"]],
      ["carrinhoPreciso", ["carrinho"]],
      ["cabeceador", ["precisaoDeCabeca", "impulsao"]],
      ["donoDaArea", ["precisaoDeCabeca", "impulsao", "forca"]],
    ];
    for (const [e, chaves] of casos) {
      comEspecialidade(j, e, 3);
      const com = priv(p).comEsp(j.v, j, e, chaves);
      comEspecialidade(j, e, 0);
      for (const k of chaves) expect(com[k], `${e}: ${k}`).toBeGreaterThan(j.v[k]);
    }
  });

  it("velocista corre mais, explosão arranca melhor, incansável cansa menos", () => {
    const montar = (e: Especialidade, nivel: number) => {
      const casa = timeDeTeste("E1", 70, { cpu: false });
      const j = casa.jogadores.find(
        (x) => x.posicao === "A" && casa.escalacao.titulares.includes(x.id),
      )!;
      j.especialidades = { [e]: nivel };
      const p = new PartidaTempoReal({
        semente: "corpo",
        casa,
        fora: timeDeTeste("D1", 70, { cpu: false }),
      });
      return p.times.casa.jogadores.find((x) => x.id === j.id)!;
    };
    expect(montar("velocista", 3).corpo.maxima).toBeGreaterThan(
      montar("velocista", 0).corpo.maxima,
    );
    expect(montar("explosao", 3).corpo.aceleracao).toBeGreaterThan(
      montar("explosao", 0).corpo.aceleracao,
    );
    expect(montar("incansavel", 3).folego).toBeGreaterThan(montar("incansavel", 0).folego);
  });

  it("goleiro de saída alcança mais; paredão e mãos seguras defendem e agarram mais", () => {
    const { p, pr } = lance("goleiro-esp");
    const g = p.times.fora.jogadores.find((o) => o.goleiro)!;
    g.corpo.pos = pr.q("fora", { x: 1, y: MEIO_Y });
    pr.chute = null;
    comEspecialidade(g, "goleiroDeSaida", 3);
    const com = pr.alcanceDoGoleiro(g);
    comEspecialidade(g, "goleiroDeSaida", 0);
    expect(com).toBeGreaterThan(pr.alcanceDoGoleiro(g));
    const base = agarradas(() => {});
    expect(agarradas((g) => comEspecialidade(g, "maosSeguras", 3))).toBeGreaterThan(base);
    expect(agarradas((g) => comEspecialidade(g, "paredao", 3))).toBeGreaterThan(base);
  }, 120000);
});

describe("motor em tempo real: o fator desequilíbrio", () => {
  it("um craque no ataque (todas as notas 25 pontos acima) faz bem mais gols", () => {
    // Os gols dele (o placar do time tem ruído demais para 20 jogos: ele marca, os outros
    // marcam um pouco menos, porque a bola passa a ir nele).
    const golsDele = (craque: boolean) => {
      let n = 0;
      for (let k = 0; k < 20; k++) {
        const p = nova(`craque-${k}`);
        const j = p.times.casa.jogadores.find((o) => o.vaga.posicao === "A")!;
        if (craque) {
          const d: Record<string, number> = { ...j.d };
          for (const chave of Object.keys(d)) d[chave] = Math.min(99, d[chave]! + 25);
          j.d = d;
          const v: Record<string, number> = { ...j.v };
          for (const chave of Object.keys(v)) v[chave] = Math.min(99, v[chave]! + 25);
          j.v = v as unknown as Valencias;
          j.corpo.maxima = velocidadeMaxima(d.pique!);
          j.corpo.aceleracao = aceleracaoMaxima(d.aceleracao!);
        }
        while (!p.terminada) p.avancar(10);
        n += j.feitos.gols;
      }
      return n;
    };
    expect(golsDele(true)).toBeGreaterThan(golsDele(false) * 1.3);
  }, 300000);
});
