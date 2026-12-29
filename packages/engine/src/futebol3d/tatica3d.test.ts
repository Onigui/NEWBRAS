import { describe, expect, it } from "vitest";
import {
  alternarEspecial,
  comBolaParada,
  comInstrucoes,
  TATICA_PADRAO,
  taticaDoEstilo,
  type BolaParada,
  type EstiloPronto,
  type Tatica,
} from "../partida/tatica";
import type { InstrucoesIndividuais } from "../partida/individuais";
import type { TimePartida } from "../partida/tipos";
import { RAIO } from "./bola";
import { timeDeExibicao } from "./elencos";
import { Jogo3D, type Jogador3 } from "./jogo3d";
import { dist, type V2 } from "./vetor";

const novo = (semente: string, casa?: Tatica, fora?: Tatica, mais: Partial<TimePartida> = {}) =>
  new Jogo3D({
    diaNormal: true,
    neutro: true,
    semente,
    casa: { ...timeDeExibicao("Rubro", 80, "4-3-3", casa), ...mais },
    fora: timeDeExibicao("Celeste", 80, "4-4-2", fora),
  });

/** Joga uns minutos de cada semente e mede como o time da casa se comporta. */
function jeito(tatica: Tatica, sementes: number, segundos = 170) {
  const soma = { posse: 0, n: 0, altura: 0, largura: 0, cerco: 0, defesa: 0 };
  for (let k = 0; k < sementes; k++) {
    const g = novo(`jeito-${k}`, tatica);
    while (g.t < segundos) {
      g.umPasso();
      if (g.arbitro.fase !== "jogo" || g.passo % 25) continue;
      soma.n++;
      if (g.posse === 0) {
        soma.posse++;
        continue;
      }
      const l = g
        .doTime(0)
        .filter((j) => !j.goleiro)
        .map((j) => g.q(0, j.corpo));
      const b = g.q(0, g.bola.p);
      soma.defesa++;
      soma.altura += l.reduce((a, q) => a + q.x, 0) / l.length;
      soma.largura += Math.max(...l.map((q) => q.y)) - Math.min(...l.map((q) => q.y));
      soma.cerco += l.filter((q) => dist(q, b) < 6).length;
    }
  }
  return {
    posse: soma.posse / soma.n,
    altura: soma.altura / soma.defesa,
    largura: soma.largura / soma.defesa,
    cerco: soma.cerco / soma.defesa,
  };
}
const estilo = (e: EstiloPronto, sementes = 9) => jeito(taticaDoEstilo(e), sementes);

/** Um escanteio do time da casa, com todo mundo no lugar, na hora do apito. */
function escanteio(ataque: Partial<BolaParada>, defesa: Partial<BolaParada> = {}) {
  const g = novo(
    "canto",
    comBolaParada(TATICA_PADRAO, ataque),
    comBolaParada(TATICA_PADRAO, defesa),
  );
  while (g.arbitro.fase !== "jogo") g.umPasso();
  g.arbitro.parar("escanteio", 0, g.q(0, { x: 52.2, y: 33.7 }));
  const p = g.arbitro.parada!;
  while (p.apito === null) g.umPasso();
  const naArea = (time: 0 | 1) =>
    g
      .doTime(time)
      .filter((j) => !j.goleiro && j.i !== p.cobrador)
      .map((j) => g.q(0, j.corpo))
      .filter((q) => q.x > 35.5 && Math.abs(q.y) < 20).length;
  return { g, p, naArea };
}

function bolaDe(g: Jogo3D, quem: Jogador3, p: V2) {
  g.naMao = -1;
  g.bola.p = { ...p, z: RAIO };
  g.bola.tocar({ x: 0, y: 0, z: 0 });
  g.ultimo = quem.i;
  g.ultimoEm = g.t;
  g.posse = quem.time;
}

describe("partida com corpo: a tática manda nos corpos", () => {
  it("cada estilo joga do seu jeito: posse, contra-ataque, pressão alta e retranca", () => {
    // A posse varia muito de um jogo para o outro: precisa de mais partidas.
    const posse = estilo("posse", 20);
    const contra = estilo("contra-ataque", 20);
    const pressao = estilo("pressao-alta", 20);
    const retranca = estilo("retranca", 20);
    expect(posse.posse).toBeGreaterThan(contra.posse + 0.07);
    expect(pressao.altura).toBeGreaterThan(retranca.altura + 7);
    expect(pressao.cerco).toBeGreaterThan(retranca.cerco * 1.15);
    expect(retranca.largura).toBeLessThan(pressao.largura - 3);
  }, 600_000);

  it("o técnico muda a tática com a bola rolando e o time obedece", () => {
    const g = novo("muda");
    while (g.t < 20) g.umPasso();
    const zagueiro = g.jogadores.find((j) => j.time === 0 && j.vaga.posicao === "Z")!;
    const onde = () => g.q(0, g.cabeca.lugarTatico(zagueiro, "defesa", { x: 0, y: 0 })).x;
    const antes = onde();
    g.times[0].plano.mudar(comInstrucoes(TATICA_PADRAO, { linha: 1, bloco: 1 }));
    expect(onde()).toBeGreaterThan(antes + 6);
    expect(g.times[0].inst.linha).toBe(1);
  });

  it("escanteio: sobe quem o técnico mandou, na batida que ele escolheu", () => {
    const seis = escanteio({ naArea: 6 });
    const tres = escanteio({ naArea: 3 });
    expect(seis.naArea(0)).toBe(6);
    expect(tres.naArea(0)).toBe(3);
    const curta = escanteio({ batida: "curta" });
    expect(curta.p.curto).toBeGreaterThanOrEqual(0);
    const i = curta.g.jogadores[curta.p.cobrador]!.intencao;
    expect(i?.tipo === "passe" && i.para === curta.p.curto && !i.alto).toBe(true);
    // Primeira e segunda trave: a bola vai para o lado pedido.
    const lado = (batida: BolaParada["batida"]) => {
      const { g, p } = escanteio({ batida });
      const q = g.jogadores[p.cobrador]!.intencao;
      return q?.tipo === "passe" ? g.q(0, q.ponto).y : 0;
    };
    expect(lado("primeiro-pau")).toBeGreaterThan(0);
    expect(lado("segundo-pau")).toBeLessThan(0);
  });

  it("escanteio contra: homem a homem ou por zona, e quantos ficam na frente", () => {
    const individual = escanteio({}, { marcacao: "individual", naFrente: 0 });
    const zona = escanteio({}, { marcacao: "zona", naFrente: 2 });
    expect(individual.p.marcam.size).toBe(4);
    expect(zona.p.marcam.size).toBe(0);
    const longe = ({ g }: ReturnType<typeof escanteio>) =>
      g.doTime(1).filter((j) => !j.goleiro && g.q(0, j.corpo).x < 15).length;
    expect(longe(zona)).toBe(2);
    expect(longe(individual)).toBe(0);
  });

  it("falta tática: perdeu a bola no meio, para o contra-ataque; sem a ordem, quase nunca", () => {
    const faltas = (tatica: Tatica) => {
      let n = 0;
      for (let k = 0; k < 12; k++) {
        const g = novo(`tatica-${k}`, tatica);
        while (g.arbitro.fase !== "jogo") g.umPasso();
        const eu = g.jogadores.find((j) => j.time === 0 && j.vaga.posicao === "M")!;
        const dele = g.jogadores.find((j) => j.time === 1 && j.vaga.posicao === "M")!;
        const s = g.ataca[1];
        dele.corpo.colocar(0, 6, s > 0 ? 0 : Math.PI);
        eu.corpo.colocar(1.8 * s, 6.6, s > 0 ? Math.PI : 0);
        bolaDe(g, dele, { x: 0.6 * s, y: 6 });
        g.posseEm = g.t;
        const ate = g.t + 3;
        while (g.t < ate && !g.eventos.some((e) => e.tipo === "falta")) g.umPasso();
        if (g.eventos.some((e) => e.tipo === "falta" && g.jogadores[e.jogador]!.time === 0)) n++;
      }
      return n;
    };
    const com = faltas(alternarEspecial(TATICA_PADRAO, "falta-tatica"));
    const sem = faltas(TATICA_PADRAO);
    expect(com).toBeGreaterThan(sem + 3);
  });

  it("instruções individuais e marcação individual: quem recebeu a ordem é quem faz", () => {
    const base = novo("individual");
    const ponta = base.jogadores.find((j) => j.time === 0 && j.vaga.posicao === "A")!;
    const com = (ind: InstrucoesIndividuais) => {
      const g = novo("individual", undefined, undefined, { individuais: { [ponta.id]: ind } });
      return { g, j: g.jogadores[ponta.i]! };
    };
    const lugar = ({ g, j }: { g: Jogo3D; j: Jogador3 }, fase: "ataque" | "defesa", bola: V2) =>
      g.q(0, g.cabeca.lugarTatico(j, fase, g.q(0, bola)));
    const defendendo = { x: -30, y: 0 };
    expect(lugar(com({ voltar: false }), "defesa", defendendo).x).toBeGreaterThan(
      lugar({ g: base, j: ponta }, "defesa", defendendo).x + 5,
    );
    const largo = Math.abs(lugar(com({ posicao: 1 }), "ataque", { x: 10, y: 0 }).y);
    const fechado = Math.abs(lugar(com({ posicao: -1 }), "ataque", { x: 10, y: 0 }).y);
    expect(largo).toBeGreaterThan(fechado + 8);

    // A distância mais comum entre os dois: a média se deixa levar pelas voltas de contra-ataque.
    const distancia = (marcar: boolean) => {
      const alvo = base.jogadores.find((j) => j.time === 1 && j.vaga.posicao === "M")!;
      const marcador = base.jogadores.find((j) => j.time === 0 && j.vaga.posicao === "M")!;
      const visto: number[] = [];
      for (const semente of ["sombra", "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"]) {
        const g = novo(semente, undefined, undefined, {
          ...(marcar && { marcacaoIndividual: { alvo: alvo.id, marcador: marcador.id } }),
        });
        while (g.t < 120) {
          g.umPasso();
          if (g.arbitro.fase !== "jogo" || g.posse !== 1 || g.passo % 20 || g.t - g.posseEm < 2)
            continue;
          visto.push(dist(g.jogadores[alvo.i]!.corpo, g.jogadores[marcador.i]!.corpo));
        }
      }
      return visto.sort((a, b) => a - b)[visto.length >> 1]!;
    };
    expect(distancia(true)).toBeLessThan(5);
    expect(distancia(false)).toBeGreaterThan(9);
  }, 180_000);
});
