/** O repertório que a bancada testa: uma entrada por jogada (`bancada3d.ts`). */
import { Bancada, type Fim, type Jogada } from "./bancada3d";
import type { EventoDoJogo, Jogador3 } from "./jogo3d";
import { dist, doRumo, type V2 } from "./vetor";

const GOL: V2 = { x: 52.5, y: 0 };
const fim = (f: Fim, conta: string) => ({ fim: f, conta });
type Achado = { fim: Fim; conta: string };

/** Fica de olho em quem tem a bola: `ate` segundos sem o rival ficar com ela é dar certo. */
function manter(
  b: Bancada,
  ate: number,
  perigo: (x: number) => boolean,
  antes?: () => Achado | undefined,
) {
  const { g } = b;
  let deles = 0;
  const { r } = b.rodar<Achado>(ate, (novos) => {
    const a = antes?.();
    if (a) return a;
    if (novos.some((e) => e.tipo === "gol"))
      return fim(g.placar[0] ? "certo" : "errado", g.placar[0] ? "gol" : "tomou gol");
    if (novos.some((e) => e.tipo === "falta" && g.jogadores[e.jogador]!.time === 1))
      return fim("certo", "sofreu falta");
    const u = g.jogadores[g.ultimo];
    if (g.arbitro.fase === "parada") {
      const p = g.arbitro.parada!;
      return p.time === 0
        ? fim("certo", `ganhou ${p.tipo}`)
        : fim(perigo(b.q(g.bola.p).x) ? "errado" : "normal", `cedeu ${p.tipo}`);
    }
    deles = u?.time === 1 && g.posse === 1 && g.destinatario < 0 ? deles + 0.01 : 0;
    if (deles > 0.5)
      return perigo(b.q(g.bola.p).x)
        ? fim("errado", "perdeu perto")
        : fim("normal", "perdeu longe");
    return undefined;
  });
  return r ?? fim(g.posse === 0 ? "certo" : "normal", g.posse === 0 ? "manteve" : "bola deles");
}

const chutou = (b: Bancada, e: EventoDoJogo) =>
  (e.tipo === "chute" || e.tipo === "cabeceio") && b.g.jogadores[e.jogador]!.time === 0;

/** Espera um chute nosso em `ate` segundos; depois dele, olha o que deu. */
function finalizar(b: Bancada, ate: number, golEhCerto: boolean): Achado {
  const { g } = b;
  let deles = 0;
  const { r } = b.rodar<"chute" | "falta" | "perdeu" | "gol">(ate, (novos) => {
    if (novos.some((e) => e.tipo === "gol")) return "gol";
    if (novos.some((e) => chutou(b, e))) return "chute";
    if (novos.some((e) => e.tipo === "falta" && g.jogadores[e.jogador]!.time === 1)) return "falta";
    const u = g.jogadores[g.ultimo];
    deles = u?.time === 1 && g.posse === 1 ? deles + 0.01 : 0;
    return deles > 0.6 || (g.arbitro.fase === "parada" && g.arbitro.parada!.time === 1)
      ? "perdeu"
      : undefined;
  });
  if (r === "gol") return fim("certo", "gol");
  if (r === "falta") return fim("normal", "sofreu falta");
  if (r === "perdeu") return fim("errado", "perdeu sem chutar");
  if (r !== "chute") return fim("normal", "seguiu com a bola");
  if (!golEhCerto) return fim("certo", "chutou");
  const gol = b.rodar(2.5, (novos) => (novos.some((e) => e.tipo === "gol") ? true : undefined)).r;
  return gol ? fim("certo", "gol") : fim("normal", "chutou, sem gol");
}

/** O goleiro só pode jogar com os pés no recuo; `aperto` é onde está o atacante mais perto (m). */
function recuo(b: Bancada, aperto: number): Achado {
  const { g } = b;
  const de = b.quem(0, "Z", { x: -26, y: 8 });
  b.armar({ x: -24, y: 8 });
  const gk = g.goleiroDe(0)!;
  b.por(gk, { x: -48, y: 1 });
  b.por(de, { x: -30, y: 9 }, { x: -52, y: 0 });
  const a = b.quem(1, "A");
  // Sossegado: os atacantes deles ficaram no meio do campo.
  if (aperto >= 30)
    for (const o of g.doTime(1))
      if (o.vaga.posicao === "A") b.por(o, { x: -10, y: (o.i % 2) * 14 - 7 });
  // Ele vem pelo outro lado, e não pelo caminho do passe.
  if (aperto < 30) b.por(a, { x: -48 + aperto, y: -9 }, { x: -48, y: 1 }, 5);
  b.passe(de, gk, 9);
  let tocou = false;
  return manter(
    b,
    8,
    (x) => x < -14,
    () => {
      if (g.naMao === gk.i && !tocou) return fim("errado", "pegou com a mão");
      if (g.ultimoToque === "defesa" && g.ultimo === gk.i && !tocou)
        return fim("errado", "espalmou o recuo");
      tocou ||= g.ultimo === gk.i;
      const u = g.jogadores[g.ultimo]!;
      return tocou && u.time === 0 && u !== gk && g.destinatario < 0
        ? fim("certo", "saiu jogando")
        : undefined;
    },
  );
}

/** Um jogador com a bola e ninguém do outro time a menos de 15 m: para ver só se ele obedece bem. */
function livreNoMeio(b: Bancada, p: V2, olha: V2, vel: number): Jogador3 {
  b.armar(p);
  const m = b.quem(0, "M", p);
  b.por(m, p, olha, vel);
  for (const j of b.g.jogadores)
    if (j !== m && !j.goleiro && (j.time === 1 || dist(b.q(j.corpo), p) < 6))
      b.por(j, { x: p.x - 18 - (j.i % 3) * 3, y: (j.i % 11) * 5 - 27 });
  // Um deles lá no fundo, para ninguém nosso ficar impedido.
  b.por(b.quem(1, "Z"), { x: 46, y: 22 });
  b.noPe(m);
  return m;
}

/** Vem correndo para trás e recebe a ordem de ir `abre` para o lado: quanto demora, e se a bola vem junto. */
function girar(b: Bancada, abre: number, ate: number): Achado {
  const m = livreNoMeio(b, { x: 4, y: 0 }, { x: 52, y: 0 }, 5.5);
  m.ordem = { tipo: "correr", rumo: b.rumo(0) };
  b.rodar(0.5, () => undefined);
  const rumo = b.rumo(abre);
  const f = doRumo(rumo);
  m.ordem = { tipo: "correr", rumo };
  const { r, t } = b.rodar(ate + 1.5, () => {
    const d = dist(b.g.bola.p, m.corpo);
    if (d > 3) return "a bola fugiu";
    return m.corpo.vx * f.x + m.corpo.vy * f.y > 3.5 && d < 1.6 ? "virou" : undefined;
  });
  if (r !== "virou") return fim("errado", r ?? "ficou preso");
  return t <= ate
    ? fim("certo", `virou em ${t.toFixed(1)}`)
    : fim("normal", `demorou ${t.toFixed(1)}`);
}

/** Um companheiro livre a `d` metros, e a ordem de passar para ele. */
function passar(b: Bancada, d: number, alto: boolean): Achado {
  const { g } = b;
  const m = livreNoMeio(b, { x: -12, y: -6 }, GOL, 2);
  const a = b.quem(0, "A");
  b.por(a, { x: -12 + d * 0.9, y: -6 + d * 0.43 }, { x: -12, y: -6 });
  m.ordem = { tipo: "passar", rumo: b.rumo(Math.atan2(0.43, 0.9)), alto };
  const saiu = b.rodar(2, () => (g.ultimoToque === "passe" && g.ultimo === m.i ? true : undefined));
  if (!saiu.r) return fim("errado", "não passou");
  if (g.destinatario !== a.i) return fim("errado", "passou para outro");
  const { r } = b.rodar(5, () => (g.ultimo === a.i ? true : undefined));
  if (!r) return fim("errado", "não chegou");
  b.rodar(0.9, () => undefined);
  return dist(g.bola.p, a.corpo) < 2.2 || g.ultimoToque === "passe"
    ? fim(saiu.t < 1 ? "certo" : "normal", saiu.t < 1 ? "chegou" : "demorou a sair")
    : fim("normal", "dominou longe");
}

const deFrente = (b: Bancada, j: Jogador3, p: V2, vel = 0) => b.por(j, p, GOL, vel);

export const REPERTORIO: readonly Jogada[] = [
  {
    nome: "recuo tranquilo para o goleiro",
    espera: "domina com o pé e sai jogando",
    certo: 0.85,
    errado: 0.06,
    roda: (b) => recuo(b, 32),
  },
  {
    nome: "recuo com atacante chegando",
    espera: "toca rápido ou tira dali, sem usar a mão",
    certo: 0.5,
    errado: 0.25,
    roda: (b) => recuo(b, 20),
  },
  {
    nome: "saída de bola com a zaga apertada",
    espera: "acha o passe, volta no goleiro ou tira; não entrega na frente da área",
    certo: 0.5,
    errado: 0.25,
    roda: (b) => {
      b.armar({ x: -34, y: 6 });
      const z = b.quem(0, "Z", { x: -34, y: 6 });
      b.por(z, { x: -36, y: 6 }, GOL);
      const [a, c] = b.g.doTime(1).filter((j) => j.vaga.posicao === "A");
      b.por(a!, { x: -27, y: 5 }, { x: -36, y: 6 }, 4);
      b.por(c!, { x: -28, y: -4 }, { x: -36, y: 6 }, 3);
      b.noPe(z);
      return manter(b, 6, (x) => x < -18);
    },
  },
  {
    nome: "troca de passes sem pressão",
    // Nos jogos estudados, um passe em cada quatro não chega: ficar com ela oito segundos é metade das vezes.
    espera: "o time fica com a bola por oito segundos, metade das vezes",
    certo: 0.45,
    errado: 0.35,
    roda: (b) => {
      b.armar({ x: -8, y: 4 });
      const m = b.quem(0, "M", { x: -8, y: 4 });
      deFrente(b, m, { x: -8, y: 4 });
      // Quem estava em cima dele começa a uns passos, do lado do próprio gol.
      for (const o of b.g.doTime(1)) {
        const q = b.q(o.corpo);
        if (!o.goleiro && dist(q, { x: -8, y: 4 }) < 7)
          b.por(o, { x: -1, y: q.y }, { x: -8, y: 4 });
      }
      b.noPe(m);
      return manter(b, 8, (x) => x < 0);
    },
  },
  {
    nome: "três fechando na frente de quem conduz",
    espera: "volta, abre ou vira o jogo; não entra no meio deles",
    certo: 0.8,
    errado: 0.18,
    roda: (b) => {
      const { g } = b;
      const y = g.rng.float(-14, 14);
      const p = { x: g.rng.float(-4, 10), y };
      b.armar(p);
      const m = b.quem(0, "M", p);
      deFrente(b, m, p, 5);
      const perto = g
        .doTime(1)
        .filter((o) => !o.goleiro)
        .sort((o, q) => dist(b.q(o.corpo), p) - dist(b.q(q.corpo), p))
        .slice(0, 3);
      perto.forEach((o, k) =>
        b.por(o, { x: p.x + [8, 7, 10.5][k]!, y: y + [-2.6, 2.8, 0.2][k]! }, p, 2),
      );
      b.noPe(m);
      const t0 = g.t;
      const { r } = b.rodar<Achado>(5, () => {
        const u = g.jogadores[g.ultimo]!;
        if (g.arbitro.fase === "parada")
          return g.arbitro.parada!.time
            ? fim("errado", "perdeu")
            : fim("normal", `ganhou ${g.arbitro.parada!.tipo}`);
        if (u.time === 1 && g.posse === 1 && g.t - g.posseEm > 0.3)
          return fim("errado", g.t - t0 < 2.5 ? "perdeu logo" : "perdeu");
        // Saiu do aperto: outro dos nossos está com ela, sem ninguém em cima.
        return u !== m && u.time === 0 && g.destinatario < 0 && g.pressao(u.corpo, 0) < 0.5
          ? fim("certo", b.q(u.corpo).x < p.x + 2 ? "voltou ou virou" : "achou alguém na frente")
          : undefined;
      });
      return r ?? (g.posse === 0 ? fim("certo", "segurou") : fim("errado", "perdeu"));
    },
  },
  {
    nome: "receber de costas com marcador",
    espera: "protege, devolve ou gira; não perde na hora",
    certo: 0.5,
    errado: 0.5,
    roda: (b) => {
      b.armar({ x: 14, y: 0 });
      const m = b.quem(0, "M", { x: 12, y: 0 });
      deFrente(b, m, { x: 12, y: 0 });
      const a = b.quem(0, "A", { x: 30, y: 0 });
      b.por(a, { x: 29, y: 1 }, { x: 12, y: 0 });
      b.por(b.quem(1, "Z", { x: 31, y: 1 }), { x: 30.4, y: 1.3 }, { x: 12, y: 0 });
      b.passe(m, a, 12);
      let tocou = -1;
      return manter(
        b,
        6,
        () => true,
        () => {
          if (b.g.ultimo === a.i && tocou < 0) tocou = b.g.t;
          return tocou > 0 && b.g.t - tocou > 2.5 && b.g.posse === 0
            ? fim("certo", "segurou")
            : undefined;
        },
      );
    },
  },
  {
    nome: "um contra um na ponta",
    espera: "passa, cruza ou segura a bola; perde às vezes",
    certo: 0.4,
    errado: 0.55,
    roda: (b) => {
      b.armar({ x: 26, y: 22 });
      const p = b.quem(0, "A", { x: 26, y: 24 });
      deFrente(b, p, { x: 24, y: 23 }, 3);
      b.por(b.quem(1, "L", { x: 30, y: 22 }), { x: 29, y: 21.5 }, { x: 24, y: 23 });
      b.noPe(p);
      return manter(
        b,
        5,
        () => true,
        () =>
          b.q(b.g.bola.p).x > 41 && b.g.posse === 0 ? fim("certo", "chegou ao fundo") : undefined,
      );
    },
  },
  {
    nome: "rival alcança quem conduz e corre do lado",
    espera: "em três segundos o lance se decide: um dos dois fica com ela, ou sai o passe",
    certo: 0.8,
    errado: 0.2,
    roda: (b) => {
      const { g } = b;
      b.armar({ x: 2, y: 20 });
      const a = b.quem(0, "M", { x: 0, y: 20 });
      deFrente(b, a, { x: 0, y: 20 }, 6);
      for (const o of g.jogadores)
        if (o !== a && !o.goleiro && dist(b.q(o.corpo), { x: 8, y: 20 }) < 16)
          b.por(o, { x: o.time ? 30 : -16, y: -14 + (o.i % 5) * 4 });
      const r = b.quem(1, "M", { x: 0, y: 17 });
      b.por(r, { x: -0.4, y: 18.7 }, { x: 52, y: 18.7 }, 6.5);
      b.noPe(a);
      let juntos = 0;
      let maior = 0;
      const { r: como } = b.rodar<string>(3, () => {
        if (g.ultimo === r.i) return "o rival tomou";
        if (g.arbitro.fase !== "jogo") return "parou o jogo";
        if (g.ultimo !== a.i || g.ultimoToque !== "toque") return "soltou a bola";
        juntos = dist(a.corpo, r.corpo) < 1.5 ? juntos + 0.01 : 0;
        maior = Math.max(maior, juntos);
        return undefined;
      });
      if (como) return fim("certo", como);
      return juntos > 1.5
        ? fim("errado", "correram juntos até o fim")
        : fim("certo", "escapou dele");
    },
  },
  {
    nome: "cara a cara com o goleiro",
    espera: "chuta sempre, e entra perto de metade",
    certo: 0.33,
    errado: 0.15,
    roda: (b) => {
      b.armar({ x: 20, y: 0 });
      const a = b.quem(0, "A", { x: 30, y: 0 });
      deFrente(b, a, { x: 30, y: 4 }, 6.5);
      for (const z of b.g.doTime(1).filter((j) => j.vaga.posicao === "Z" || j.vaga.posicao === "L"))
        b.por(z, { x: 24 - (z.i % 3), y: (z.i % 4) * 7 - 10 }, GOL, 6);
      b.por(b.g.goleiroDe(1)!, { x: 49.5, y: 0.5 }, { x: 30, y: 4 });
      b.noPe(a);
      return finalizar(b, 5, true);
    },
  },
  {
    nome: "contra-ataque de três contra dois",
    espera: "vira chute na maioria das vezes",
    certo: 0.5,
    errado: 0.4,
    roda: (b) => {
      b.armar({ x: -10, y: 0 });
      const as = b.g.doTime(0).filter((j) => j.vaga.posicao === "A");
      for (const j of b.g.doTime(1))
        if (!j.goleiro) b.por(j, { x: -14 - (j.i % 4) * 3, y: (j.i % 11) * 5 - 27 }, GOL, 4);
      const zs = b.g.doTime(1).filter((j) => j.vaga.posicao === "Z");
      b.por(zs[0]!, { x: 22, y: -4 }, { x: 0, y: 0 });
      b.por(zs[1]!, { x: 23, y: 5 }, { x: 0, y: 0 });
      as.forEach((a, k) => deFrente(b, a, { x: 2 + (k ? 4 : 0), y: [0, -15, 15][k]! }, 6.5));
      b.noPe(as[0]!);
      return finalizar(b, 11, false);
    },
  },
  {
    nome: "ponta livre para cruzar",
    espera: "cruza ou rola para trás, e vira finalização uma vez em três",
    certo: 0.25,
    errado: 0.75,
    roda: (b) => {
      b.armar({ x: 40, y: 22 });
      const p = b.quem(0, "A", { x: 40, y: 24 });
      deFrente(b, p, { x: 41, y: 25 }, 4);
      const resto = b.g.doTime(0).filter((j) => j !== p && !j.goleiro && j.vaga.posicao !== "Z");
      resto
        .sort((x, y) => b.q(y.corpo).x - b.q(x.corpo).x)
        .slice(0, 3)
        .forEach((j, k) =>
          deFrente(
            b,
            j,
            [
              { x: 37, y: 3 },
              { x: 37, y: -6 },
              { x: 31, y: 6 },
            ][k]!,
            4,
          ),
        );
      const z = b.g.doTime(1).filter((j) => j.vaga.posicao === "Z" || j.vaga.posicao === "L");
      z.slice(0, 4).forEach((j, k) =>
        b.por(
          j,
          [
            { x: 42, y: 3 },
            { x: 42, y: -5 },
            { x: 40, y: 12 },
            { x: 41, y: 19 },
          ][k]!,
          { x: 41, y: 25 },
        ),
      );
      b.noPe(p);
      return finalizar(b, 5, false);
    },
  },
  {
    nome: "livre na entrada da área",
    espera: "chuta ou põe alguém na área",
    certo: 0.5,
    errado: 0.4,
    roda: (b) => {
      b.armar({ x: 27, y: 2 });
      const m = b.quem(0, "M", { x: 30, y: 2 });
      deFrente(b, m, { x: 31, y: 2 });
      for (const j of b.g.doTime(1))
        if (!j.goleiro && dist(b.q(j.corpo), { x: 31, y: 2 }) < 4)
          b.por(j, { x: 36.5, y: b.q(j.corpo).y }, { x: 31, y: 2 });
      b.noPe(m);
      const r = finalizar(b, 4.5, false);
      return r.fim === "normal" && b.q(b.g.bola.p).x > 37 ? fim("certo", "entrou na área") : r;
    },
  },
  {
    nome: "sobra na área",
    espera: "o atacante mais perto bate de primeira",
    certo: 0.5,
    errado: 0.5,
    roda: (b) => {
      b.armar({ x: 38, y: 0 });
      const a = b.quem(0, "A", { x: 42, y: 0 });
      deFrente(b, a, { x: 40, y: 1 }, 2);
      b.por(b.quem(1, "Z", { x: 44, y: 0 }), { x: 45.5, y: -1.5 }, { x: 42, y: 1 });
      b.noPe(a);
      const { g, s } = b;
      g.bola.p = { x: 42.4 * s, y: 1.5 * s, z: 0.11 };
      g.bola.tocar({ x: 0, y: 0, z: 0 });
      g.ultimo = b.quem(1, "M").i;
      g.ultimoToque = "bloqueio";
      return finalizar(b, 2.2, false);
    },
  },
  {
    nome: "ordem: correr com a bola no campo aberto",
    espera: "chega ao pique e não para no meio",
    certo: 0.95,
    errado: 0.05,
    roda: (b) => {
      const m = livreNoMeio(b, { x: -20, y: 0 }, GOL, 5);
      m.ordem = { tipo: "correr", rumo: b.rumo(0) };
      b.rodar(1.7, () => undefined);
      let menor = 99;
      b.rodar(2.3, () => {
        menor = Math.min(menor, m.corpo.velocidade);
        return undefined;
      });
      const longe = dist(b.g.bola.p, m.corpo);
      if (longe > 2.5) return fim("errado", "a bola fugiu");
      return menor > 0.68 * m.corpo.fisico.maxima
        ? fim("certo", "foi no pique")
        : fim("errado", "freou sozinho");
    },
  },
  {
    nome: "ordem: virar 180 graus com a bola",
    espera: "freia, apoia, gira e já sai: perto de dois segundos",
    certo: 0.85,
    errado: 0.1,
    roda: (b) => girar(b, Math.PI, 2.3),
  },
  {
    nome: "ordem: cortar 90 graus com a bola",
    espera: "corta sem quase perder a corrida",
    certo: 0.9,
    errado: 0.08,
    roda: (b) => girar(b, Math.PI / 2, 1.4),
  },
  {
    nome: "ordem: passe rasteiro de 14 metros",
    espera: "sai logo e chega no pé",
    certo: 0.85,
    errado: 0.05,
    roda: (b) => passar(b, 14, false),
  },
  {
    nome: "ordem: passe em profundidade",
    espera: "a bola sai na frente de quem corre, e ele chega nela",
    certo: 0.6,
    errado: 0.3,
    roda: (b) => {
      const { g } = b;
      const m = livreNoMeio(b, { x: 4, y: -4 }, GOL, 2);
      const a = b.quem(0, "A");
      b.por(a, { x: 18, y: 3 }, GOL, 5);
      m.ordem = { tipo: "passar", rumo: b.rumo(Math.atan2(7, 14)), frente: true };
      const saiu = b.rodar(2, () =>
        g.ultimoToque === "passe" && g.ultimo === m.i ? true : undefined,
      );
      if (!saiu.r || g.destinatario !== a.i) return fim("errado", "não passou para ele");
      const x0 = b.q(a.corpo).x;
      const { r } = b.rodar(5, () => (g.ultimo === a.i ? true : undefined));
      if (!r) return fim("errado", "não chegou");
      return b.q(a.corpo).x - x0 > 4
        ? fim("certo", "recebeu correndo")
        : fim("normal", "recebeu no pé");
    },
  },
  {
    nome: "ordem: passe longo pelo alto de 32 metros",
    espera: "chega perto do companheiro, que domina",
    certo: 0.75,
    errado: 0.2,
    roda: (b) => passar(b, 32, true),
  },
  {
    nome: "ordem: chutar na hora",
    espera: "o chute sai em menos de um segundo e vai no gol ou perto",
    certo: 0.85,
    errado: 0.1,
    roda: (b) => {
      const { g } = b;
      const m = livreNoMeio(b, { x: 34, y: 2 }, GOL, 3);
      m.ordem = { tipo: "chutar" };
      const { r, t } = b.rodar(2, (novos) =>
        novos.some((e) => e.tipo === "chute" && e.jogador === m.i) ? true : undefined,
      );
      if (!r) return fim("errado", "não chutou");
      if (t > 1) return fim("normal", "demorou");
      const q = b.q(g.bola.p);
      const v = b.q(g.bola.v);
      const y = q.y + (v.y * (52.5 - q.x)) / Math.max(1, v.x);
      return v.x > 8 && Math.abs(y) < 9 ? fim("certo", "chutou") : fim("normal", "saiu torto");
    },
  },
  {
    nome: "bola alta na nossa área",
    espera: "zaga ou goleiro tiram dali",
    certo: 0.6,
    errado: 0.3,
    roda: (b) => {
      const { g } = b;
      b.armar({ x: -38, y: -20 });
      const p = b.quem(1, "M", { x: -40, y: -25 });
      b.por(p, { x: -40, y: -25 }, { x: -44, y: 0 });
      const as = g.doTime(1).filter((j) => j.vaga.posicao === "A");
      b.por(as[0]!, { x: -41, y: 0 }, { x: -52, y: 0 }, 3);
      b.por(as[1]!, { x: -42, y: 6 }, { x: -52, y: 0 }, 3);
      g.doTime(0)
        .filter((j) => j.vaga.posicao === "Z" || j.vaga.posicao === "L")
        .forEach((j, k) => b.por(j, { x: -45, y: [-1, 5, -8, 10][k]! }, { x: -40, y: -25 }));
      b.passe(p, as[0]!, 0, 1.5, { x: -44.5, y: 1 });
      const r = b.rodar<Achado>(4, (novos) => {
        if (novos.some((e) => e.tipo === "gol")) return fim("errado", "gol deles");
        if (
          novos.some(
            (e) =>
              (e.tipo === "chute" || e.tipo === "cabeceio") && g.jogadores[e.jogador]!.time === 1,
          )
        )
          return fim("errado", "finalizaram");
        if (g.naMao === g.goleiroDe(0)!.i) return fim("certo", "goleiro pegou");
        return dist(b.q(g.bola.p), { x: -52.5, y: 0 }) > 24 ? fim("certo", "tirou") : undefined;
      }).r;
      return r ?? fim("normal", "ficou por ali");
    },
  },
  {
    nome: "cruzamento deles sem ninguém na área",
    espera: "o goleiro pega, ou a zaga tira com calma; nunca vira gol",
    certo: 0.9,
    errado: 0.02,
    roda: (b) => {
      const { g } = b;
      const r = g.rng;
      const lado = r.chance(0.5) ? 1 : -1;
      const de = { x: -r.float(36, 47), y: lado * r.float(17, 27) };
      b.armar({ x: -36, y: de.y });
      const p = b.quem(1, "M", de);
      b.por(p, de, { x: -46, y: 0 });
      for (const o of g.doTime(1))
        if (o !== p && !o.goleiro) b.por(o, { x: -14 + (o.i % 4) * 4, y: (o.i % 9) * 6 - 24 });
      g.doTime(0)
        .filter((j) => "ZL".includes(j.vaga.posicao))
        .forEach((j, k) => b.por(j, { x: -42, y: [-3, 4, -11, 12][k]! }, de, 2));
      const cai = { x: -r.float(44, 49.5), y: -lado * r.float(-3, 5) };
      // Um em cada três vem rasteiro e forte, atravessando a pequena área.
      if (r.chance(0.35)) b.passe(p, b.quem(1, "A"), r.float(13, 21), 0, cai);
      else b.passe(p, b.quem(1, "A"), 0, r.float(0.9, 1.9), cai);
      let goleiro = false;
      const a = b.rodar<Achado>(6, (novos) => {
        const gk = g.goleiroDe(0)!;
        goleiro ||= gk.corpo.clipe.tipo === "defesa";
        if (novos.some((e) => e.tipo === "gol"))
          return fim("errado", g.jogadores[g.ultimo]!.time ? "gol deles" : "gol contra");
        if (g.naMao === gk.i) return fim("certo", "goleiro pegou");
        const u = g.jogadores[g.ultimo]!;
        if (g.arbitro.fase === "parada") {
          const q = g.arbitro.parada!;
          return fim(q.tipo === "escanteio" ? "normal" : "certo", `${q.tipo}`);
        }
        if (u !== p && dist(b.q(g.bola.p), { x: -52.5, y: 0 }) > 24)
          return fim(u.time ? "normal" : "certo", u.time ? "ficou com eles" : "a zaga tirou");
        return undefined;
      }).r;
      return a ?? fim("normal", goleiro ? "goleiro tocou e sobrou" : "ficou por ali");
    },
  },
  {
    nome: "goleiro batido e a bola indo para o nosso gol",
    espera: "o zagueiro que chega nela tira para o lado, sem empurrar para dentro",
    certo: 0.85,
    errado: 0.08,
    roda: (b) => {
      const { g } = b;
      const r = g.rng;
      const y = r.float(-5, 5);
      b.armar({ x: -34, y });
      b.por(g.goleiroDe(0)!, { x: -42, y: y + 3.5 }, { x: -20, y });
      for (const o of g.doTime(1))
        if (!o.goleiro) b.por(o, { x: -22 + (o.i % 4) * 4, y: (o.i % 9) * 6 - 24 });
      const de = { x: -42, y };
      const alvo = { x: -52.5, y: y * 0.5 };
      const zs = g.doTime(0).filter((j) => "ZL".includes(j.vaga.posicao));
      zs.forEach((j, k) => b.por(j, { x: -36, y: [-16, 18, -22, 24][k]! }, alvo));
      const lado = r.chance(0.5) ? 1 : -1;
      const z = zs[0]!;
      // Ele vem de lado, correndo para o próprio gol, e chega na bola antes da linha.
      b.por(z, { x: -43, y: y + lado * r.float(2, 4) }, { x: -51, y: y * 0.5 }, 6);
      const m = b.quem(1, "M", de);
      b.por(m, { x: -38, y }, alvo);
      b.passe(m, b.quem(1, "A"), 0, 1, de);
      g.bola.p = { ...b.noCampo(de), z: 0.11 };
      const u = b.noCampo({ x: alvo.x - de.x, y: alvo.y - de.y });
      const n = Math.hypot(u.x, u.y);
      const v = r.float(5, 7.5);
      g.bola.tocar({ x: (u.x / n) * v, y: (u.y / n) * v, z: 0 });
      let tocou = false;
      const a = b.rodar<Achado>(5, (novos) => {
        tocou ||= g.jogadores[g.ultimo]!.time === 0;
        if (novos.some((e) => e.tipo === "gol"))
          return tocou ? fim("errado", "empurrou para dentro") : fim("normal", "não chegou nela");
        if (g.arbitro.fase === "parada")
          return tocou ? fim("certo", "tirou para fora") : fim("normal", "saiu sozinha");
        if (g.naMao >= 0) return fim("certo", "goleiro pegou");
        return tocou && dist(b.q(g.bola.p), { x: -52.5, y: 0 }) > 16
          ? fim("certo", "tirou")
          : undefined;
      }).r;
      return a ?? fim(tocou ? "certo" : "normal", "ficou com ela");
    },
  },
  {
    nome: "atacante esquecido na nossa área",
    espera: "a linha sai e o deixa impedido",
    certo: 0.95,
    errado: 0,
    roda: (b) => {
      const { g } = b;
      b.armar({ x: -38, y: 5 });
      const a = b.quem(1, "A");
      const m = b.quem(1, "M", { x: 5, y: 0 });
      b.por(m, { x: 5, y: 3 }, { x: -52, y: 0 });
      b.noPe(m);
      const t0 = g.t;
      // Ele fica por lá, trotando de um lado para o outro.
      b.rodar(4, () => {
        const t = g.t - t0;
        b.por(a, { x: -46 + 2 * Math.sin(1.8 * t), y: 2 }, { x: -52, y: 2 }, 3.6);
        return undefined;
      });
      const presos = g
        .doTime(0)
        .filter((j) => "ZL".includes(j.vaga.posicao) && b.q(j.corpo).x < -40).length;
      const perto = b.q(g.bola.p).x < -22;
      if (perto) return fim("certo", "a bola voltou para perto");
      return presos ? fim("errado", `${presos} presos com ele`) : fim("certo", "a linha saiu");
    },
  },
];

export interface Medida {
  nome: string;
  espera: string;
  nota: number;
  certo: number;
  errado: number;
  passou: boolean;
  conta: Record<string, number>;
}

/** Roda uma jogada `vezes` vezes com times de nota `nota`. `folga` abre as faixas (amostra pequena). */
export function medirJogada(r: Jogada, nota: number, vezes: number, folga = 0): Medida {
  const conta: Record<string, number> = {};
  const n: Record<Fim, number> = { certo: 0, errado: 0, normal: 0 };
  for (let k = 0; k < vezes; k++) {
    const x = r.roda(new Bancada(`jogada-${k}`, nota));
    n[x.fim]++;
    conta[x.conta] = (conta[x.conta] ?? 0) + 1;
  }
  const certo = n.certo / vezes;
  const errado = n.errado / vezes;
  const passou = certo >= r.certo - folga && errado <= r.errado + folga;
  return { nome: r.nome, espera: r.espera, nota, certo, errado, passou, conta };
}

/**
 * O que se viu nas telas de números dos jogos estudados, a cada 500 segundos de bola rolando, somando os dois
 * times. Serve de régua para a partida inteira, não de meta: times desiguais saem da faixa, e é para sair.
 * (Lá só o bote ganho conta como desarme, de 5 a 8; aqui conta toda bola tirada do pé, e por isso é mais.)
 */
export const REGUA = {
  chutes: [6, 12],
  gols: [0, 2.2],
  desarmes: [10, 26],
  passes: [0.6, 0.85],
} as const;

/** A partida inteira entre times iguais, medida na mesma régua. */
export function medirPartidas(nota: number, quantas: number): Record<keyof typeof REGUA, number> {
  const soma = { chutes: 0, gols: 0, desarmes: 0, passes: 0, certos: 0, t: 0 };
  for (let k = 0; k < quantas; k++) {
    const { g } = new Bancada(`regua-${k}`, nota);
    let dado: EventoDoJogo | null = null;
    let vistos = g.eventos.length;
    while (!g.arbitro.acabou) {
      g.umPasso();
      if (g.arbitro.fase === "jogo") soma.t += 0.01;
      for (; vistos < g.eventos.length; vistos++) {
        const e = g.eventos[vistos]!;
        if (e.tipo === "chute" || e.tipo === "cabeceio") soma.chutes++;
        if (e.tipo === "gol") soma.gols++;
        if (e.tipo === "desarme") soma.desarmes++;
        if (e.tipo === "passe") {
          soma.passes++;
          dado = e;
        }
      }
      // Chegou num companheiro: conta como certo.
      if (dado && g.ultimo !== dado.jogador && g.ultimoToque !== "bloqueio") {
        if (g.jogadores[g.ultimo]?.time === g.jogadores[dado.jogador]!.time) soma.certos++;
        dado = null;
      }
    }
  }
  const por = 500 / soma.t;
  return {
    chutes: soma.chutes * por,
    gols: soma.gols * por,
    desarmes: soma.desarmes * por,
    passes: soma.certos / Math.max(1, soma.passes),
  };
}
