import { describe, expect, it } from "vitest";
import { timeDeTeste } from "../partida/teste-utils";
import { MAX_TROCAS, PartidaTempoReal, type Jogador } from "./partida";

/** Acesso a partes internas, só para montar cenas de teste. */
interface Interno {
  darBola(j: Jogador, maos?: boolean): void;
  decideEm: number;
  aplicarCartao(o: Jogador, tipo: "amarelo" | "vermelho"): void;
  passar(
    j: Jogador,
    alvo: { x: number; y: number },
    para: Jogador,
    alto: boolean,
    prof: boolean,
  ): void;
  paradaAte: number;
}
const interno = (p: PartidaTempoReal) => p as unknown as Interno;

const cobranca = (p: PartidaTempoReal) => p.cobranca;

const nova = (semente: string, forcaFora = 70, trocasAutomaticas: ("casa" | "fora")[] = []) =>
  new PartidaTempoReal({
    semente,
    casa: timeDeTeste("A", 70),
    fora: timeDeTeste("B", forcaFora),
    trocasAutomaticas,
  });

/** Avança até a cobrança sair e devolve o quadro de logo antes dela. */
function ateACobranca(p: PartidaTempoReal) {
  let antes = p.quadro();
  const esta = p.cobranca;
  while (p.cobranca === esta && esta && !p.terminada) {
    antes = p.quadro();
    p.avancar(0.1);
  }
  return antes;
}

const ponto = (q: { posicoes: number[] }, i: number) => ({
  x: q.posicoes[2 * i]!,
  y: q.posicoes[2 * i + 1]!,
});
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const naAreaDireita = (p: { x: number; y: number }) => p.x > 88.5 && Math.abs(p.y - 34) < 20.16;

describe("motor em tempo real: bola parada e regras", () => {
  it("pênalti: só batedor e goleiro na área, conversão de futebol, goleiro bom defende mais", () => {
    const converte = (forcaFora: number, n: number) => {
      let gols = 0;
      for (let i = 0; i < n; i++) {
        const p = nova(`pen-${forcaFora}-${i}`, forcaFora);
        p.avancar(1);
        p.apitar("penalti", "casa");
        const cobrador = p.cobranca!.cobrador;
        const q = ateACobranca(p);
        if (i < 5) {
          for (let k = 0; k < 22; k++) {
            const j = p.todos[k]!;
            if (k === cobrador || (j.goleiro && j.lado === "fora")) continue;
            expect(naAreaDireita(ponto(q, k))).toBe(false);
          }
        }
        p.avancar(3);
        gols += p.placar[0];
      }
      return gols / n;
    };
    const contraFraco = converte(35, 40);
    const contraForte = converte(95, 40);
    expect(contraFraco).toBeGreaterThan(0.6);
    expect(contraFraco).toBeLessThan(0.97);
    expect(contraForte).toBeGreaterThan(0.45);
    expect(contraForte).toBeLessThan(contraFraco);
  });

  it("falta perto da área: a barreira se forma a 9,15 m, entre a bola e o gol", () => {
    for (let i = 0; i < 4; i++) {
      const p = nova(`barreira-${i}`);
      p.avancar(1);
      const bola = { x: 84, y: 30 };
      p.apitar("falta", "casa", bola);
      const q = ateACobranca(p);
      const gol = { x: 105, y: 34 };
      const naBarreira = p.times.fora.jogadores.filter((j) => {
        const pos = ponto(q, j.i);
        const d = dist(pos, bola);
        return d > 8.4 && d < 10.6 && dist(pos, gol) < dist(bola, gol);
      });
      expect(naBarreira.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("escanteio: cabeceadores na área, marcados, e a bola vai pelo alto", () => {
    let cruzados = 0;
    for (let i = 0; i < 6; i++) {
      const p = nova(`escanteio-${i}`);
      // Com o time atacando: escanteio só sai de um ataque (com o time todo recuado, nem
      // todos chegariam à área).
      p.avancar(10);
      while (
        !p.terminada &&
        (p.cobranca || p.dono === null || p.todos[p.dono]!.lado !== "casa" || p.bola.x < 70)
      )
        p.avancar(0.1);
      p.apitar("escanteio", "casa");
      const q = ateACobranca(p);
      const atacantes = p.times.casa.jogadores.filter((j) => naAreaDireita(ponto(q, j.i)));
      const defensores = p.times.fora.jogadores.filter((j) => naAreaDireita(ponto(q, j.i)));
      expect(atacantes.length).toBeGreaterThanOrEqual(3);
      expect(defensores.length).toBeGreaterThanOrEqual(atacantes.length);
      p.avancar(0.3);
      if (p.bola.z > 1) cruzados++;
    }
    expect(cruzados).toBeGreaterThanOrEqual(3);
  });

  it("lateral sai com a mão, por cima, nunca é chute e nunca é do goleiro", () => {
    for (let i = 0; i < 6; i++) {
      const p = nova(`lateral-${i}`);
      p.avancar(1);
      p.apitar("lateral", "casa", { x: 70, y: 0.3 });
      const cobrador = p.todos[p.cobranca!.cobrador]!;
      expect(cobrador.goleiro).toBe(false);
      const chutes = p.times.casa.est.chutes;
      ateACobranca(p);
      p.avancar(0.2);
      expect(p.bola.z).toBeGreaterThan(0.2);
      expect(p.times.casa.est.chutes).toBe(chutes);
    }
  });

  it("tiro livre indireto: o primeiro toque é passe, nunca chute direto", () => {
    for (let i = 0; i < 8; i++) {
      const p = nova(`indireto-${i}`);
      p.avancar(1);
      p.apitar("indireto", "casa", { x: 88, y: 34 });
      const passes = p.times.casa.est.passes;
      const chutes = p.times.casa.est.chutes;
      ateACobranca(p);
      expect(p.times.casa.est.passes).toBe(passes + 1);
      expect(p.times.casa.est.chutes).toBe(chutes);
    }
  });

  it("dois amarelos viram vermelho: o expulso sai e o time joga com dez até o fim", () => {
    const p = nova("expulsao");
    p.avancar(20);
    const alvo = p.times.casa.jogadores.find((j) => !j.goleiro && p.dono !== j.i)!;
    interno(p).aplicarCartao(alvo, "amarelo");
    expect(alvo.expulso).toBe(false);
    interno(p).aplicarCartao(alvo, "amarelo");
    expect(alvo.expulso).toBe(true);
    expect(p.eventos.filter((e) => e.tipo === "cartao-vermelho")).toHaveLength(1);
    expect(p.times.casa.jogadores).toHaveLength(10);
    while (!p.terminada) {
      p.avancar(1);
      expect(p.quadro().emCampo[alvo.i]).toBe(false);
      expect(p.dono).not.toBe(alvo.i);
    }
    // (Outro do time pode ser expulso depois, pelos próprios cartões.)
    expect(p.times.casa.est.vermelhos).toBeGreaterThanOrEqual(1);
    expect(alvo.expulso).toBe(true);
  });

  it("goleiro expulso: o reserva entra no gol no lugar de um jogador de linha", () => {
    const p = nova("goleiro-expulso");
    p.avancar(20);
    const goleiro = p.times.casa.jogadores.find((j) => j.goleiro)!;
    interno(p).aplicarCartao(goleiro, "vermelho");
    const novos = p.times.casa.jogadores.filter((j) => j.goleiro);
    expect(novos).toHaveLength(1);
    expect(novos[0]!.posicao).toBe("G");
    expect(p.eventos.some((e) => e.tipo === "substituicao")).toBe(true);
    expect(p.times.casa.jogadores).toHaveLength(10);
  });

  it("vantagem: o juiz deixa seguir e o time que sofreu a falta continua com a bola", () => {
    let vantagens = 0;
    for (let i = 0; i < 6 && vantagens < 3; i++) {
      const p = nova(`vantagem-${i}`);
      let vistos = 0;
      while (!p.terminada) {
        p.avancar(0.1);
        const v = p.eventos.filter((e) => e.tipo === "vantagem");
        if (v.length > vistos) {
          vistos = v.length;
          vantagens++;
          expect(p.cobranca).toBeNull();
          expect(p.dono).not.toBeNull();
          expect(p.todos[p.dono!]!.lado).toBe(v.at(-1)!.lado);
        }
      }
    }
    expect(vantagens).toBeGreaterThan(0);
  });

  it("lesão sem falta: bola ao chão para quem tinha a bola, adversários a 4 m; na área, o goleiro", () => {
    const p = nova("bola-ao-chao");
    p.avancar(4);
    while (p.dono === null || p.cobranca) p.avancar(0.1);
    const lado = p.todos[p.dono]!.lado;
    p.apitar("lesao", lado);
    expect(p.eventos.at(-1)?.tipo).toBe("bola-ao-chao");
    expect(p.eventos.at(-1)?.lado).toBe(lado);
    expect(cobranca(p)?.tipo).toBe("bola-ao-chao");
    const bola = { x: p.bola.x, y: p.bola.y };
    // Os adversários saem andando (antes eram empurrados de uma vez): na hora da cobrança, longe.
    const adversarios = p.times[lado === "casa" ? "fora" : "casa"].jogadores;
    let maisPerto = Infinity;
    while (p.cobranca) {
      maisPerto = Math.min(
        ...adversarios.filter((o) => !o.goleiro).map((o) => dist(o.corpo.pos, bola)),
      );
      p.avancar(0.1);
    }
    expect(maisPerto).toBeGreaterThan(3.9);

    const q = nova("bola-ao-chao-area");
    q.avancar(4);
    q.bola = { ...q.bola, x: 100, y: 34 };
    q.apitar("lesao", "casa");
    expect(q.todos[q.cobranca!.cobrador]!.goleiro).toBe(true);
    expect(q.todos[q.cobranca!.cobrador]!.lado).toBe("fora");
  });

  it("goleiro que segura mais de 8 segundos dá escanteio ao adversário", () => {
    const p = nova("oito");
    p.avancar(3);
    while (p.cobranca) p.avancar(0.1);
    const g = p.times.fora.jogadores.find((j) => j.goleiro)!;
    interno(p).darBola(g, true);
    interno(p).decideEm = p.t + 30;
    const escanteios = p.times.casa.est.escanteios;
    p.avancar(8.5);
    expect(p.eventos.some((e) => e.tipo === "oito-segundos")).toBe(true);
    expect(p.times.casa.est.escanteios).toBe(escanteios + 1);
    expect(cobranca(p)?.tipo).toBe("escanteio");
    expect(cobranca(p)?.lado).toBe("casa");
  });

  it("nas partidas, o goleiro solta a bola antes dos 8 segundos", () => {
    let maior = 0;
    for (let i = 0; i < 3; i++) {
      const p = nova(`maos-${i}`);
      while (!p.terminada) {
        p.avancar(0.1);
        // (No fim do jogo, quem está ganhando às vezes faz cera e passa dos 8: aí é escanteio.)
        if (p.maosDesde !== null && p.t < 450) maior = Math.max(maior, p.t - p.maosDesde);
      }
    }
    expect(maior).toBeGreaterThan(0.5);
    expect(maior).toBeLessThan(8);
  });

  it("recuo de um companheiro: o goleiro domina com o pé, não pega com a mão", () => {
    const p = nova("recuo");
    p.avancar(3);
    while (p.cobranca) p.avancar(0.1);
    const g = p.times.casa.jogadores.find((j) => j.goleiro)!;
    const zagueiro = p.times.casa.jogadores.find((j) => j.vaga.posicao === "Z")!;
    zagueiro.corpo.pos = { x: g.corpo.pos.x + 14, y: g.corpo.pos.y };
    interno(p).darBola(zagueiro);
    interno(p).passar(zagueiro, g.corpo.pos, g, false, false);
    for (let k = 0; k < 40 && p.dono !== g.i; k++) p.avancar(0.1);
    expect(p.dono).toBe(g.i);
    expect(p.maosDesde).toBeNull();
  });

  it("substituição só entra com a bola parada, 1 s depois de parar; no máximo cinco", () => {
    const p = nova("trocas");
    p.avancar(15);
    while (p.cobranca) p.avancar(0.1);
    const time = p.times.casa;
    const sai = time.jogadores.find((j) => j.vaga.posicao === "M")!;
    const entra = time.reservas.find((r) => r.posicao !== "G")!;
    expect(p.pedirTroca("casa", sai.id, entra.id)).toBe(true);
    let parouEm: number | null = null;
    while (!p.eventos.some((e) => e.tipo === "substituicao") && !p.terminada) {
      p.avancar(0.1);
      if (p.cobranca && parouEm === null) parouEm = p.t;
      if (!p.cobranca && !p.eventos.some((e) => e.tipo === "substituicao")) parouEm = null;
    }
    const troca = p.eventos.find((e) => e.tipo === "substituicao")!;
    expect(troca.jogador).toBe(sai.id);
    expect(troca.entra).toBe(entra.id);
    expect(parouEm).not.toBeNull();
    expect(troca.t - parouEm!).toBeGreaterThanOrEqual(0.85);
    expect(p.todos[sai.i]!.id).toBe(entra.id);
    // Mais quatro pedidos passam; o sétimo, não.
    const outros = time.jogadores.filter((j) => !j.goleiro && j.id !== entra.id);
    const livres = time.reservas.filter((r) => r.posicao !== "G");
    let aceitos = 0;
    for (let k = 0; k < 6; k++) {
      const r = livres[k];
      const o = outros[k];
      if (r && o && p.pedirTroca("casa", o.id, r.id)) aceitos++;
    }
    expect(aceitos).toBeLessThanOrEqual(MAX_TROCAS - 1);
  });

  it("o time do computador troca o lesionado na parada seguinte", () => {
    const p = nova("lesionado", 70, ["fora"]);
    p.avancar(4);
    while (p.dono === null || p.cobranca) p.avancar(0.1);
    const lado = p.todos[p.dono]!.lado;
    p.apitar("lesao", "fora");
    const lesionado = p.eventos.filter((e) => e.tipo === "lesao").at(-1)!;
    p.avancar(4);
    const troca = p.eventos.find((e) => e.tipo === "substituicao" && e.lado === "fora");
    expect(troca?.jogador).toBe(lesionado.jogador);
    expect(lado).toBeDefined();
  });

  it("nas partidas tem cabeceio, falta, cartão, impedimento e cobrança rápida", () => {
    const contagem: Record<string, number> = {};
    for (let i = 0; i < 6; i++) {
      const p = nova(`regras-${i}`);
      while (!p.terminada) p.avancar(10);
      for (const [k, v] of Object.entries(p.contagens)) contagem[k] = (contagem[k] ?? 0) + v;
      for (const e of p.eventos) contagem[e.tipo] = (contagem[e.tipo] ?? 0) + 1;
    }
    expect((contagem["cabeceio-gol"] ?? 0) + (contagem["cabeceio-afasta"] ?? 0)).toBeGreaterThan(0);
    expect(contagem["falta"] ?? 0).toBeGreaterThan(10);
    expect(contagem["cartao-amarelo"] ?? 0).toBeGreaterThan(0);
    expect(contagem["impedimento"] ?? 0).toBeGreaterThan(0);
    expect(contagem["cobranca-rapida"] ?? 0).toBeGreaterThan(0);
  });
});

describe("motor em tempo real: a cabeça firme e o lugar certo nas cobranças", () => {
  it("no tiro de meta ninguém do adversário está na área, e ninguém fica dentro do gol", () => {
    let vistos = 0;
    for (let i = 0; i < 3; i++) {
      const p = nova(`meta-${i}`);
      let antes = p.cobranca;
      while (!p.terminada) {
        p.avancar(0.1);
        if (antes?.tipo === "meta" && p.cobranca === null) {
          vistos++;
          const c = antes;
          for (const j of p.todos) {
            if (j.expulso || j.goleiro) continue;
            const { x, y } = j.corpo.pos;
            const noGol = (x < 0 || x > 105) && Math.abs(y - 34) < 4;
            expect(noGol).toBe(false);
            const fundo = c.ponto.x < 52.5 ? x : 105 - x;
            if (j.lado !== c.lado) expect(fundo < 16.5 && Math.abs(y - 34) < 20.16).toBe(false);
          }
        }
        antes = p.cobranca;
      }
    }
    expect(vistos).toBeGreaterThan(5);
  }, 120000);

  it("ninguém fica correndo e freando no mesmo lugar", () => {
    const p = nova("firme");
    const antes = p.todos.map((j) => ({ ...j.corpo.vel }));
    const viradas = p.todos.map(() => [] as { t: number; x: number; y: number; volta: boolean }[]);
    let indecisos = 0;
    while (p.t < 200) {
      p.avancar(0.1);
      p.todos.forEach((j, i) => {
        const a = { x: j.corpo.vel.x - antes[i]!.x, y: j.corpo.vel.y - antes[i]!.y };
        antes[i] = { ...j.corpo.vel };
        const n = Math.hypot(a.x, a.y);
        if (n < 0.22) return;
        const l = viradas[i]!;
        const u = l[l.length - 1];
        const volta =
          !!u && p.t - u.t < 0.45 && (u.x * a.x + u.y * a.y) / (n * Math.hypot(u.x, u.y)) < -0.6;
        if (volta && l.filter((q) => q.volta && p.t - q.t < 1).length >= 2) indecisos++;
        l.push({ t: p.t, ...a, volta });
        if (l.length > 14) l.shift();
      });
    }
    // Eram uns 5 por segundo somando os 22; agora, menos de 1.
    expect(indecisos / 200).toBeLessThan(1.5);
  }, 120000);
});
