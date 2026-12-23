import { describe, expect, it } from "vitest";
import { clonarProfundo } from "../partida/clonar";
import { FORMACOES, type Formacao } from "../partida/formacoes";
import { COMPORTAMENTO } from "../partida/funcoes";
import {
  BOLA_PARADA_PADRAO,
  INSTRUCOES_PADRAO,
  TATICA_PADRAO,
  type BolaParada,
  type EspecialComBola,
  type EspecialSemBola,
  type Tatica,
} from "../partida/tatica";
import { timeDeTeste } from "../partida/teste-utils";
import type { Vetor } from "./fisica";
import { alvoSemBola, COMPRIMENTO, LARGURA } from "./forma";
import { PartidaTempoReal, type Jogador } from "./partida";

/**
 * Táticas especiais, bola parada e formação sem a bola no motor em tempo real (17p, etapa 5,
 * parte 6). Antes o motor novo ignorava as três coisas: o técnico escolhia e nada mudava em campo.
 * Cada teste compara o time com e sem a escolha, nas mesmas sementes.
 */
const MEIO_Y = LARGURA / 2;

type Privado = {
  q(lado: "casa" | "fora", p: Vetor): Vetor;
  passe: { de: number; para: number; cruzamento?: boolean } | null;
  todos: Jogador[];
};
const priv = (p: PartidaTempoReal) => p as unknown as Privado;

function tatica(
  com: EspecialComBola[] = [],
  sem: EspecialSemBola[] = [],
  extra: Partial<Tatica> = {},
): Tatica {
  return { ...TATICA_PADRAO, especiais: { comBola: com, semBola: sem }, ...extra };
}

function partida(semente: string, casa: Tatica, formacao?: Formacao, fora?: Tatica) {
  return new PartidaTempoReal({
    semente,
    casa: timeDeTeste("E1", 70, { tatica: casa, cpu: false, ...(formacao ? { formacao } : {}) }),
    fora: timeDeTeste("D1", 70, { cpu: false, ...(fora ? { tatica: fora } : {}) }),
    gravarMapas: true,
  });
}

/** Joga n partidas inteiras e soma o que interessa. */
function jogos(t: Tatica, semente: string, n = 8, formacao?: Formacao) {
  const r = {
    prof: 0,
    passes: 0,
    metros: 0,
    inversoes: 0,
    paraOPivo: 0,
    cruzamentos: 0,
    impedimentosDeles: 0,
    botes: 0,
    amarelos: 0,
    faltasTaticas: 0,
    cartoesTaticos: 0,
    cruzamentosDeles: 0,
  };
  for (let k = 0; k < n; k++) {
    const p = partida(`${semente}-${k}`, t, formacao);
    const casa = p.times.casa;
    // O pivô: o atacante mais forte no alto (o mesmo critério do motor), escolhido no começo.
    const pivo = [...casa.jogadores]
      .filter((j) => j.vaga.posicao === "A")
      .sort(
        (a, b) =>
          b.v.precisaoDeCabeca +
          b.v.impulsao +
          b.v.forca -
          (a.v.precisaoDeCabeca + a.v.impulsao + a.v.forca),
      )[0];
    while (!p.terminada) p.avancar(10);
    r.prof += p.contagens["passe-prof-casa"] ?? 0;
    r.faltasTaticas += p.contagens["falta-tatica"] ?? 0;
    r.cartoesTaticos += p.contagens["falta-tatica-cartao"] ?? 0;
    r.cruzamentos += casa.est.cruzamentos;
    r.impedimentosDeles += p.times.fora.est.impedimentos;
    r.cruzamentosDeles += p.times.fora.est.cruzamentos;
    r.botes += casa.est.desarmes + casa.est.faltas;
    r.amarelos += casa.est.amarelos;
    for (const passe of p.passesGravados ?? []) {
      if (passe.time !== "casa") continue;
      r.passes++;
      r.metros += Math.hypot(passe.x2 - passe.x1, passe.y2 - passe.y1);
      if (Math.abs(passe.y2 - passe.y1) > 28) r.inversoes++;
      if (pivo && passe.para === pivo.id) r.paraOPivo++;
    }
  }
  return r;
}

/** Arma uma bola parada da casa e devolve a partida no instante antes da cobrança. */
function armada(
  semente: string,
  casa: Tatica,
  fora: Tatica,
  tipo: "escanteio" | "falta",
  ponto?: Vetor,
) {
  const p = partida(semente, casa, undefined, fora);
  p.avancar(20);
  p.apitar(tipo, "casa", ponto ? priv(p).q("casa", ponto) : undefined);
  // Até o último passo antes de a cobrança sair.
  for (let k = 0; k < 200 && p.cobranca; k++) {
    const copia = clonarProfundo(p, new Set(["eventosRegistrados", "quadros"]));
    copia.avancar(0.1);
    if (!copia.cobranca) break;
    p.avancar(0.1);
  }
  return p;
}

const naArea = (p: PartidaTempoReal, lado: "casa" | "fora", quadro: "casa" | "fora") =>
  p.times[lado].jogadores.filter((j) => {
    const q = priv(p).q(quadro, j.corpo.pos);
    return !j.goleiro && q.x > 88.5 && Math.abs(q.y - MEIO_Y) < 20.16;
  }).length;

const bp = (m: Partial<BolaParada>): Tatica => ({
  ...TATICA_PADRAO,
  bolaParada: { ...BOLA_PARADA_PADRAO, ...m },
});

describe("motor em tempo real: táticas especiais com a bola", () => {
  it("laterais por dentro, ultrapassagem e toque curto mudam onde cada um fica", () => {
    const f = FORMACOES["4-4-2"];
    const lateral = f[1]!;
    const meia = f[6]!;
    const bola = { x: 70, y: lateral.y < MEIO_Y ? 10 : 58 };
    const ataque = (com: EspecialComBola[]) => ({
      fase: "ataque" as const,
      bola,
      linhaDoAdversario: 85,
      especiais: { comBola: com, semBola: [] },
    });
    const comp = COMPORTAMENTO.lateral;
    const normal = alvoSemBola(lateral, comp, INSTRUCOES_PADRAO, ataque([]));
    const dentro = alvoSemBola(lateral, comp, INSTRUCOES_PADRAO, ataque(["laterais-por-dentro"]));
    const passa = alvoSemBola(lateral, comp, INSTRUCOES_PADRAO, ataque(["ultrapassagem"]));
    expect(Math.abs(dentro.y - MEIO_Y)).toBeLessThan(Math.abs(normal.y - MEIO_Y) - 3);
    expect(passa.x).toBeGreaterThan(normal.x + 5);
    const longe = (v: Vetor) => Math.hypot(v.x - bola.x, v.y - bola.y);
    const m = COMPORTAMENTO["meio-campista"];
    expect(longe(alvoSemBola(meia, m, INSTRUCOES_PADRAO, ataque(["toque-curto"])))).toBeLessThan(
      longe(alvoSemBola(meia, m, INSTRUCOES_PADRAO, ataque([]))) - 1,
    );
  });

  it("toque curto encurta o passe; inversão vira mais o jogo; pivô recebe mais", () => {
    const base = jogos(tatica(), "esp-base", 24);
    const curto = jogos(tatica(["toque-curto"]), "esp-base", 24);
    const inversao = jogos(tatica(["inversao"]), "esp-base", 24);
    const pivo = jogos(tatica(["pivo"]), "esp-base", 24);
    expect(curto.metros / curto.passes).toBeLessThan((base.metros / base.passes) * 0.95);
    expect(inversao.inversoes).toBeGreaterThan(base.inversoes * 1.2);
    expect(pivo.paraOPivo).toBeGreaterThan(base.paraOPivo * 1.1);
  }, 300000);

  it("bola nas costas procura mais a profundidade; cruzar cedo cruza mais", () => {
    const base = jogos(tatica(), "esp-base2", 16);
    const costas = jogos(tatica(["bola-nas-costas"]), "esp-base2", 16);
    const cedo = jogos(tatica(["cruzar-cedo"]), "esp-base2", 16);
    // (O efeito esbarra no espaço: sem espaço nas costas, não há o que procurar.)
    expect(costas.prof).toBeGreaterThan(base.prof * 1.05);
    expect(cedo.cruzamentos).toBeGreaterThan(base.cruzamentos * 1.1);
  }, 300000);
});

describe("motor em tempo real: táticas especiais sem a bola", () => {
  it("linha armada adianta a zaga e pega mais gente impedida", () => {
    const zagueiro = FORMACOES["4-4-2"][2]!;
    const defesa = (sem: EspecialSemBola[]) => ({
      fase: "defesa" as const,
      bola: { x: 55, y: MEIO_Y },
      linhaDoAdversario: 80,
      especiais: { comBola: [], semBola: sem },
    });
    const z = COMPORTAMENTO.zagueiro;
    expect(alvoSemBola(zagueiro, z, INSTRUCOES_PADRAO, defesa(["impedimento"])).x).toBeGreaterThan(
      alvoSemBola(zagueiro, z, INSTRUCOES_PADRAO, defesa([])).x + 2,
    );
    const base = jogos(tatica(), "esp-imp", 40);
    const armada = jogos(tatica([], ["impedimento"]), "esp-imp", 40);
    expect(armada.impedimentosDeles).toBeGreaterThan(base.impedimentosDeles * 1.15);
  }, 300000);

  it("falta tática para o contra-ataque e leva cartão", () => {
    const base = jogos(tatica(), "esp-falta", 8);
    const falta = jogos(tatica([], ["falta-tatica"]), "esp-falta", 8);
    expect(base.faltasTaticas).toBe(0);
    expect(falta.faltasTaticas).toBeGreaterThan(3);
    expect(falta.cartoesTaticos / falta.faltasTaticas).toBeGreaterThan(0.35);
  }, 300000);

  it("dobra nas pontas: mais gente em cima de quem está com a bola aberta no nosso campo", () => {
    // Quem recebe aberto no nosso campo: enquanto ele está com a bola (até 3 s), quantos estão a
    // até 6 m dele.
    const cerco = (t: Tatica) => {
      let soma = 0;
      let n = 0;
      for (let k = 0; k < 50; k++) {
        const p = partida(`esp-dobra-${k}`, t);
        let donoAntes: number | null = null;
        let vigiado: { j: Jogador; ate: number } | null = null;
        while (!p.terminada) {
          p.avancar(0.2);
          if (vigiado) {
            const w: { j: Jogador; ate: number } = vigiado;
            if (p.dono === w.j.i) {
              soma += p.times.casa.jogadores.filter(
                (o) =>
                  Math.hypot(o.corpo.pos.x - w.j.corpo.pos.x, o.corpo.pos.y - w.j.corpo.pos.y) < 6,
              ).length;
              n++;
            }
            if (p.posse === "casa" || p.t > w.ate || p.cobranca) vigiado = null;
          }
          if (!vigiado && p.dono !== null && p.dono !== donoAntes && !p.cobranca) {
            const d: Jogador = p.todos[p.dono]!;
            const q = priv(p).q("casa", d.corpo.pos);
            if (d.lado === "fora" && !d.goleiro && q.x < 60 && Math.abs(q.y - MEIO_Y) > 18)
              vigiado = { j: d, ate: p.t + 3 };
          }
          donoAntes = p.dono;
        }
      }
      return soma / Math.max(1, n);
    };
    expect(cerco(tatica([], ["dobra-nas-pontas"]))).toBeGreaterThan(cerco(tatica()) * 1.05);
  }, 300000);

  it("marcar o craque cola o melhor marcador no mais forte; três na frente deixa três lá", () => {
    const amostra = (t: Tatica) => {
      let perto = 0;
      let frente = 0;
      let n = 0;
      for (let k = 0; k < 5; k++) {
        const p = partida(`esp-marca-${k}`, t);
        for (let s = 0; s < 400; s++) {
          p.avancar(1);
          if (p.terminada) break;
          if (p.posse !== "fora" || p.cobranca) continue;
          const casa = p.times.casa.jogadores;
          const marcador = [...casa]
            .filter((j) => !j.goleiro)
            .sort((a, b) => b.v.marcacao + b.v.desarme - (a.v.marcacao + a.v.desarme))[0]!;
          const craque = [...p.times.fora.jogadores]
            .filter((j) => !j.goleiro)
            .sort((a, b) => b.dados.forca - a.dados.forca)[0]!;
          perto += Math.hypot(
            marcador.corpo.pos.x - craque.corpo.pos.x,
            marcador.corpo.pos.y - craque.corpo.pos.y,
          );
          const tres = [...casa]
            .filter((j) => !j.goleiro)
            .sort((a, b) => b.vaga.x - a.vaga.x)
            .slice(0, 3);
          // O terceiro mais adiantado (o que normalmente voltaria para marcar).
          frente += Math.min(...tres.map((j) => priv(p).q("casa", j.corpo.pos).x));
          n++;
        }
      }
      return { perto: perto / n, frente: frente / n };
    };
    const base = amostra(tatica());
    expect(amostra(tatica([], ["marcar-o-craque"])).perto).toBeLessThan(base.perto * 0.75);
    expect(amostra(tatica([], ["tres-na-frente"])).frente).toBeGreaterThan(base.frente + 2);
  }, 300000);

  it("pressão no goleiro: no tiro de meta deles, as opções curtas fora da área ficam marcadas", () => {
    // (Dentro da área ninguém pode entrar no tiro de meta: a pressão sai quando a bola rola.)
    const folga = (t: Tatica) => {
      let soma = 0;
      let n = 0;
      for (let k = 0; k < 6; k++) {
        const p = partida(`esp-gol-${k}`, t);
        p.avancar(20);
        p.apitar("meta", "fora");
        // Até o último passo antes da cobrança.
        for (let s2 = 0; s2 < 200 && p.cobranca; s2++) {
          const copia = clonarProfundo(p, new Set(["eventosRegistrados", "quadros"]));
          copia.avancar(0.1);
          if (!copia.cobranca) break;
          p.avancar(0.1);
        }
        const g = p.times.fora.jogadores.find((j) => j.goleiro)!;
        for (const o of p.times.fora.jogadores) {
          const q = priv(p).q("casa", o.corpo.pos);
          const dentro = q.x > 88.5 && Math.abs(q.y - MEIO_Y) < 20.16;
          const perto =
            Math.hypot(o.corpo.pos.x - g.corpo.pos.x, o.corpo.pos.y - g.corpo.pos.y) < 35;
          if (o.goleiro || dentro || !perto) continue;
          soma += Math.min(
            ...p.times.casa.jogadores.map((c) =>
              Math.hypot(c.corpo.pos.x - o.corpo.pos.x, c.corpo.pos.y - o.corpo.pos.y),
            ),
          );
          n++;
        }
      }
      return soma / Math.max(1, n);
    };
    expect(folga(tatica([], ["pressionar-goleiro"]))).toBeLessThan(folga(tatica()) * 0.75);
  });
});

describe("motor em tempo real: formação sem a bola", () => {
  it("ataca no 4-3-3 e defende no 5-4-1: mais gente atrás quando não tem a bola", () => {
    const atras = (t: Tatica) => {
      let soma = 0;
      let n = 0;
      for (let k = 0; k < 5; k++) {
        const p = partida(`esp-forma-${k}`, t, "4-3-3");
        for (let s = 0; s < 400; s++) {
          p.avancar(1);
          if (p.terminada) break;
          if (p.posse !== "fora" || p.cobranca) continue;
          // Com a bola no meio, quantos da casa estão nos últimos 35 m do próprio campo.
          const b = priv(p).q("casa", p.bola);
          if (b.x < 40 || b.x > 70) continue;
          soma += p.times.casa.jogadores.filter(
            (j) => !j.goleiro && priv(p).q("casa", j.corpo.pos).x < 35,
          ).length;
          n++;
        }
      }
      return soma / Math.max(1, n);
    };
    const normal = atras(tatica());
    const semBola = atras(tatica([], [], { formacaoSemBola: "5-4-1" }));
    expect(semBola).toBeGreaterThan(normal + 0.3);
  }, 300000);
});

describe("motor em tempo real: bola parada", () => {
  const canto = { x: COMPRIMENTO - 0.3, y: 0.3 };

  it("quantos vão para a área (3 a 6) e quantos ficam na frente (0 a 2)", () => {
    const seis = armada("bp-area", bp({ naArea: 6 }), bp({ naFrente: 0 }), "escanteio", canto);
    const tres = armada("bp-area", bp({ naArea: 3 }), bp({ naFrente: 2 }), "escanteio", canto);
    expect(naArea(seis, "casa", "casa")).toBeGreaterThanOrEqual(6);
    expect(naArea(tres, "casa", "casa")).toBeLessThanOrEqual(4);
    // Quem fica na frente do adversário: no campo da casa, perto do meio.
    const naFrente = (p: PartidaTempoReal) =>
      p.times.fora.jogadores.filter((j) => priv(p).q("casa", j.corpo.pos).x < 56).length;
    expect(naFrente(tres)).toBeGreaterThanOrEqual(2);
    expect(naFrente(seis)).toBe(0);
  }, 60000);

  it("marcação individual cola um em cada; por zona enche a pequena área", () => {
    const ind = armada(
      "bp-marca",
      bp({ naArea: 5 }),
      bp({ marcacao: "individual" }),
      "escanteio",
      canto,
    );
    const zona = armada(
      "bp-marca",
      bp({ naArea: 5 }),
      bp({ marcacao: "zona" }),
      "escanteio",
      canto,
    );
    const colados = (p: PartidaTempoReal) =>
      p.times.casa.jogadores.filter((a) => {
        const q = priv(p).q("casa", a.corpo.pos);
        if (a.goleiro || q.x < 88.5) return false;
        return p.times.fora.jogadores.some(
          (d) => Math.hypot(d.corpo.pos.x - a.corpo.pos.x, d.corpo.pos.y - a.corpo.pos.y) < 1.6,
        );
      }).length;
    const naPequena = (p: PartidaTempoReal) =>
      p.times.fora.jogadores.filter((d) => {
        const q = priv(p).q("casa", d.corpo.pos);
        return !d.goleiro && q.x > 98 && Math.abs(q.y - MEIO_Y) < 10;
      }).length;
    expect(colados(ind)).toBeGreaterThan(colados(zona));
    expect(naPequena(zona)).toBeGreaterThan(naPequena(ind));
  }, 60000);

  it("batida curta toca perto; primeiro e segundo pau procuram quem está lá", () => {
    const curta = armada("bp-batida", bp({ batida: "curta" }), bp({}), "escanteio", canto);
    const antes = curta.passesGravados?.length ?? 0;
    curta.avancar(0.3);
    const passe = curta.passesGravados?.[antes];
    expect(passe).toBeDefined();
    expect(Math.hypot(passe!.x2 - passe!.x1, passe!.y2 - passe!.y1)).toBeLessThan(14);
    const pau = (batida: "primeiro-pau" | "segundo-pau") => {
      let perto = 0;
      for (let k = 0; k < 6; k++) {
        const p = armada(`bp-pau-${k}`, bp({ batida, naArea: 5 }), bp({}), "escanteio", canto);
        p.avancar(0.2);
        const alvo = priv(p).passe ? priv(p).todos[priv(p).passe!.para] : undefined;
        if (!alvo) continue;
        // Lado da bandeira: o canto da casa é y pequeno no quadro da casa.
        const q = priv(p).q("casa", alvo.corpo.pos);
        if (q.y < MEIO_Y) perto++;
      }
      return perto;
    };
    expect(pau("primeiro-pau")).toBeGreaterThan(pau("segundo-pau"));
  }, 120000);

  it("fechada cai mais perto do gol que aberta", () => {
    const queda = (batida: "fechada" | "aberta") => {
      let soma = 0;
      let n = 0;
      for (let k = 0; k < 12; k++) {
        const p = armada(`bp-curva-${k}`, bp({ batida }), bp({}), "escanteio", canto);
        p.avancar(0.1);
        if (!priv(p).passe?.cruzamento) continue;
        // Acompanha a bola até ela descer à altura da cabeça.
        for (let s = 0; s < 40; s++) {
          if (p.bola.z < 2.2 && p.bola.vz < 0) break;
          p.avancar(0.05);
        }
        soma += priv(p).q("casa", p.bola).x;
        n++;
      }
      return soma / Math.max(1, n);
    };
    expect(queda("fechada")).toBeGreaterThan(queda("aberta") + 1.5);
  }, 120000);

  it("falta pelo lado: cruzar arma a área; rolar toca curto", () => {
    const lateral = { x: COMPRIMENTO - 24, y: 8 };
    const cruzar = armada(
      "bp-falta",
      bp({ faltaLateral: "cruzar", naArea: 4 }),
      bp({}),
      "falta",
      lateral,
    );
    const rolar = armada("bp-falta", bp({ faltaLateral: "rolar" }), bp({}), "falta", lateral);
    expect(naArea(cruzar, "casa", "casa")).toBeGreaterThan(naArea(rolar, "casa", "casa"));
    const antes = rolar.passesGravados?.length ?? 0;
    rolar.avancar(0.3);
    const passe = rolar.passesGravados?.[antes];
    expect(passe).toBeDefined();
    expect(Math.hypot(passe!.x2 - passe!.x1, passe!.y2 - passe!.y1)).toBeLessThan(20);
  }, 60000);
});
