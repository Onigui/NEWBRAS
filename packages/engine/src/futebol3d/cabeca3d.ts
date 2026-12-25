/**
 * A cabeça dos jogadores da partida com corpo: o que fazer com a bola, onde ficar sem ela, quem
 * aperta, quem marca, o que o goleiro faz. Tudo é escolha; quem executa é o corpo, e nem sempre sai
 * como ele queria.
 *
 * As contas são no quadro de quem ataca: o gol adversário fica sempre em x positivo.
 */
import { alvoSemBola } from "../tempo-real/forma";
import type { Parada } from "./arbitro3d";
import { LATERAL, LINHA, TRAVE, TRAVESSAO } from "./bola";
import { outro, type Intencao, type Jogador3, type Jogo3D, type Lado } from "./jogo3d";
import { chanceNoPonto, passePeloAlto, passeRasteiro, type Leitura } from "./passe3d";
import { dist, doRumo, limita, mistura, rumoDe, volta, type V2, type V3 } from "./vetor";

const GOL: V2 = { x: LINHA, y: 0 };

/** Quanto vale estar com a bola num ponto (0 a 1): pouco lá atrás, muito perto e de frente. */
function perigo(p: V2): number {
  const d = Math.hypot(LINHA - p.x, p.y);
  const lado = Math.abs(Math.atan2(p.y, Math.max(0.5, LINHA - p.x)));
  return 0.42 * Math.exp(-d / 13) * (1 - 0.5 * limita((lado - 0.5) / 1.1, 0, 1));
}

/** A chance de um chute dali entrar, sem contar quem está na frente. */
function chanceDeGol(p: V2): number {
  const d = Math.hypot(LINHA - p.x, p.y);
  const x = Math.max(0.3, LINHA - p.x);
  const abre = Math.atan2(TRAVE - p.y, x) - Math.atan2(-TRAVE - p.y, x);
  return limita(0.95 * Math.exp(-d / 11.5) * Math.min(1, abre / 0.55), 0, 0.85);
}

interface Visto {
  j: Jogador3;
  x: number;
  y: number;
  vx: number;
  vy: number;
}
/** O campo como um time vê, atacando para x positivo. */
interface Visao {
  passo: number;
  meus: Visto[];
  deles: Visto[];
  linha: number;
}

export class Cabeca {
  private readonly visoes: [Visao | null, Visao | null] = [null, null];
  /** Quem aperta a bola em cada time (o de antes pesa, para não trocar a cada instante). */
  private aperta: [number, number] = [-1, -1];
  /** Quem vai junto na bola (a pressão pesada manda dois; a muito pesada, três). */
  private juntos: [number[], number[]] = [[], []];
  private cobre: [number, number] = [-1, -1];
  private readonly apoio = [0, 1].map(() => ({ ate: 0, dono: -1, quem: [] as number[] })) as [
    { ate: number; dono: number; quem: number[] },
    { ate: number; dono: number; quem: number[] },
  ];
  private pensouMarcacao: [number, number] = [-9, -9];
  /** Quem está na marcação individual, e se os da frente fecham a saída do goleiro deles. */
  private individual: [number, number] = [-1, -1];
  /** Longe demais para apertar: o mais perto só acompanha, tapando o caminho. */
  private espreita: [boolean, boolean] = [false, false];
  private fechaSaida: [boolean, boolean] = [false, false];

  constructor(private readonly jogo: Jogo3D) {}

  /** Quanto vale a bola num ponto para quem ataca, contando o campo que já ganhou. */
  valor(p: V2): number {
    const andou = limita((p.x + LINHA) / (2 * LINHA), 0, 1);
    return perigo(p) + 0.006 + 0.05 * andou ** 1.6;
  }
  /** Quanto custa perder a bola ali. */
  private custoDePerder(p: V2): number {
    // Perto do próprio gol, a bola perdida quase sempre vira chute deles.
    return mistura(0.8, 1.7, limita((-p.x - 10) / 22, 0, 1)) * perigo({ x: -p.x, y: -p.y }) + 0.024;
  }

  private visao(time: Lado): Visao {
    const g = this.jogo;
    const v = this.visoes[time];
    if (v && g.passo - v.passo < 4) return v;
    const s = g.ataca[time];
    const ver = (j: Jogador3): Visto => ({
      j,
      x: j.corpo.x * s,
      y: j.corpo.y * s,
      vx: j.corpo.vx * s,
      vy: j.corpo.vy * s,
    });
    const nova: Visao = {
      passo: g.passo,
      meus: g.doTime(time).map(ver),
      deles: g.doTime(outro(time)).map(ver),
      linha: 0,
    };
    const xs = nova.deles.map((o) => o.x).sort((a, b) => b - a);
    nova.linha = Math.max(0, xs[1] ?? 0, g.bola.p.x * s);
    this.visoes[time] = nova;
    return nova;
  }

  // ---------- o lugar na tática

  /** O lugar do jogador pela formação, a função e as instruções, com a bola em `bola` (no campo). */
  lugarTatico(j: Jogador3, fase: "ataque" | "defesa", bola: V2): V2 {
    const g = this.jogo;
    const b = g.q(j.time, bola);
    // Com a bola na mão do nosso goleiro (ou no tiro de meta), o time sai para jogar: abre e sobe,
    // em vez de recuar junto com a bola para dentro do gol.
    if (fase === "ataque" && this.nossoGoleiroRepoe(j.time)) {
      b.x = Math.max(b.x, -20);
      if (j.vaga.posicao === "Z") {
        // Os zagueiros abrem ao lado da área; o do meio, com três, fica na frente dela.
        const zaga = g.doTime(j.time).filter((o) => o.vaga.posicao === "Z");
        const k = zaga.sort((o, q) => q.vaga.y - o.vaga.y).indexOf(j) - (zaga.length - 1) / 2;
        const meio = Math.abs(k) < 0.3;
        return g.q(j.time, { x: meio ? -31 : -40, y: meio ? 0 : Math.sign(k) * -19 });
      }
    }
    const v = this.visao(j.time);
    const plano = g.times[j.time].plano;
    const { p: jeito } = j;
    const p = alvoSemBola(
      plano.vaga(j, fase === "defesa"),
      j.comp,
      plano.tatica.instrucoes,
      {
        fase,
        bola: { x: b.x + 52.5, y: b.y + 34 },
        linhaDoAdversario: v.linha + 52.5,
        bolaDescoberta: fase === "defesa" && this.bolaDescoberta(j.time),
        contraAtaque: plano.recuperou === 1,
        especiais: plano.tatica.especiais,
      },
      { id: j.id, p: jeito, t: g.t },
    );
    if (fase === "defesa") {
      // Quem fica na frente espera o contra-ataque no meio-campo.
      if (plano.ficaNaFrente(j)) p.x = Math.max(p.x, 64);
    } else if (plano.pivo === j) {
      // O pivô sai da linha da zaga e oferece as costas perto da bola, para segurar e servir.
      p.x = Math.min(p.x, Math.max(v.linha + 47, 58));
      p.y += (b.y + 34 - p.y) * 0.35;
    }
    return g.q(j.time, { x: p.x - 52.5, y: p.y - 34 });
  }

  private nossoGoleiroRepoe(time: Lado): boolean {
    const g = this.jogo;
    const p = g.arbitro.parada;
    if (p) return p.tipo === "meta" && p.time === time;
    const j = g.jogadores[g.naMao];
    return !!j && j.goleiro && j.time === time;
  }

  /** O adversário está com a bola livre, do meio para cá, e pode lançar nas costas da zaga. */
  private bolaDescoberta(time: Lado): boolean {
    const g = this.jogo;
    const u = g.jogadores[g.ultimo];
    if (!u || u.time === time || g.posse === time || dist(u.corpo, g.bola.p) > 3) return false;
    const x = g.bola.p.x * g.ataca[time];
    return x > -25 && x < 20 && g.pressao(u.corpo, u.time) < 0.25;
  }

  // ---------- quem joga na linha

  pensar(j: Jogador3) {
    const g = this.jogo;
    const meu = this.maisRapido(j.time);
    const deles = this.maisRapido(outro(j.time));
    const minha = g.chegada[j.i]!;
    if (g.posse === j.time) {
      if (meu === j && !this.nossoGoleiroRepoe(j.time)) {
        if (g.t - g.ultimoEm > 0.12 || g.ultimo !== j.i) this.decidir(j);
        this.irNaBola(j, minha.p);
        return;
      }
      j.intencao = null;
      this.desmarcar(j, meu);
      return;
    }
    // A bola é deles (ou está solta): quem chega antes vai nela e já pensa no que fazer.
    const tDeles = deles ? g.chegada[deles.i]!.t : 9;
    if (
      meu === j &&
      ((minha.t < tDeles - 0.12 && !this.noPe(deles)) || (deles && this.donoLonge(deles)))
    ) {
      this.decidir(j);
      this.irNaBola(j, minha.p);
      return;
    }
    // Bola no alto em cima dele e do outro: sobe junto, para tirar.
    const c = deles && g.chegada[deles.i]!;
    if (
      c &&
      c.p.z > 1.1 &&
      c.t < 1.3 &&
      dist(j.corpo, c.p) < 3 &&
      (meu === j || j.marca === deles.i)
    ) {
      const s = g.ataca[j.time];
      j.intencao = { tipo: "afastar", rumo: rumoDe(s, limita(c.p.y / 16, -0.8, 0.8)) };
      this.irNaBola(j, c.p);
      return;
    }
    j.intencao = null;
    this.defender(j, deles, meu);
  }

  /** Quem do time chega primeiro na bola (quem recebe o passe, ou já está com ela, tem a preferência). */
  maisRapido(time: Lado): Jogador3 | null {
    const g = this.jogo;
    let m: Jogador3 | null = null;
    let menor = Infinity;
    for (const j of g.jogadores) {
      if (j.time !== time || j.goleiro || j.expulso) continue;
      let v = g.chegada[j.i]!.t;
      if (j.i === g.destinatario) v -= 0.8;
      if (j.i === g.ultimo && dist(j.corpo, g.bola.p) < 2) v -= 0.5;
      if (g.arbitro.cobrou === j.i) v += 5;
      // Impedido, ele deixa para outro (se percebeu).
      if (g.arbitro.estaImpedido(j)) v += 0.4 + 2.5 * j.notas.visao;
      if (v < menor) {
        menor = v;
        m = j;
      }
    }
    return m;
  }

  private noPe(d: Jogador3 | null): boolean {
    const g = this.jogo;
    return !!d && g.ultimo === d.i && dist(d.corpo, g.bola.p) < 1.7;
  }
  private donoLonge(d: Jogador3): boolean {
    const g = this.jogo;
    return g.ultimo === d.i && dist(d.corpo, g.bola.p) > 3;
  }

  /** Corre para a bola já se ajeitando para o que vai fazer com ela. */
  irNaBola(j: Jogador3, p: V2) {
    const g = this.jogo;
    const c = j.corpo;
    const b = g.bola;
    const d = dist(c, p);
    const i = j.intencao;
    if (i?.tipo === "conduzir" && dist(c, b.p) < 2.6 && g.ultimo === j.i) {
      // Conduzindo: acompanha a bola na rapidez que escolheu.
      const alvo = b.prever(0.32);
      const dx = alvo.x - c.x;
      const dy = alvo.y - c.y;
      const n = Math.hypot(dx, dy) || 1;
      const corre = Math.hypot(b.v.x, b.v.y);
      const v = limita(corre + (n - 0.7) * 2.6, 1.2, c.fisico.maxima * 0.97);
      c.quer = { x: (dx / n) * v, y: (dy / n) * v };
      c.olhar = null;
      return;
    }
    if (d < 1.2 && (g.chegada[j.i]?.t ?? 0) > 0.45) c.irPara(p, 0.6, b.p);
    else c.irPara({ x: p.x + (p.x - c.x) * 0.3, y: p.y + (p.y - c.y) * 0.3 }, 1);
  }

  /** O que fazer com a bola: compara chutar, cada passe, cada caminho para conduzir e tirar dali. */
  decidir(j: Jogador3, parada = false) {
    const g = this.jogo;
    const r = g.rng;
    const n = j.notas;
    const v = this.visao(j.time);
    const s = g.ataca[j.time];
    const onde = parada ? g.bola.p : g.chegada[j.i]!.p;
    const p = { x: onde.x * s, y: onde.y * s };
    const aperto = g.pressao(onde, j.time);
    const erro = (1 - n.visao) * 0.25 + 0.04;
    // O que o técnico pediu e o jeito dele mudam o quanto cada escolha vale.
    const plano = g.times[j.time].plano;
    const f = plano.perfil;
    const pivo = plano.pivo;
    const vertical = plano.verticalidade(p);
    const risco = plano.risco(j);
    const giro = plano.toqueSeguro(p);
    const aqui = this.valor(p);
    const costas = this.espacoNasCostas(v);
    /** Quanto vale a bola em `q`, para quem quer mais (ou menos) ir para a frente. */
    const la = (q: V2) => {
      const x = this.valor(q);
      return aqui + (x - aqui) * vertical;
    };
    const perder = this.custoDePerder(p) * risco;
    // Daqui, a posse já vale alguma coisa: só troca por algo melhor.
    let melhor: Intencao | null = null;
    let valor = -Infinity;
    const antes = j.intencao;
    const opcao = (u: number, i: Intencao) => {
      // O que ele já ia fazer tem vantagem: só muda de ideia por algo bem melhor.
      const mesma =
        antes?.tipo === i.tipo &&
        (i.tipo !== "passe" || (antes.tipo === "passe" && antes.para === i.para)) &&
        (i.tipo !== "conduzir" ||
          (antes.tipo === "conduzir" && Math.abs(volta(antes.rumo - i.rumo)) < 0.35));
      const x =
        u + Math.abs(u) * erro * this.palpite(j, i.tipo) + (mesma ? 0.003 + Math.abs(u) * 0.2 : 0);
      if (x > valor) {
        valor = x;
        melhor = i;
      }
    };
    // Chutar.
    const d = dist(p, GOL);
    if (d < 32) {
      let tapado = 0;
      for (const o of v.deles)
        if (!o.j.goleiro) tapado += this.naFrente(p, GOL, o, 0.55 + d * 0.012);
      const ch = mistura(n.chute, n.longe, limita((d - 14) / 12, 0, 1));
      const posseEm = g.t - g.posseEm;
      const ansia =
        (1.2 + limita((posseEm - 14) / 20, 0, 0.5) + 0.4 * ch) *
        mistura(1, j.comp.chute, 0.6) *
        plano.chuteDeFora(j, d) *
        (0.8 + 0.4 * j.p.egoismo);
      const x = chanceDeGol(p) * (0.55 + 0.75 * ch) * Math.exp(-0.75 * tapado) * ansia;
      opcao(x, { tipo: "chute", alvo: this.ondeChutar(j, p) });
    }
    // Passar: quanto vale lá, vezes a chance de chegar, menos o preço de perder no caminho. Ele
    // imagina a bola rolando e quem chegaria antes (veja `passe3d.ts`).
    const deles = v.deles.map((o) => o.j);
    // De primeira, com a bola vindo, sai menos certo do que depois de dominar.
    const primeira =
      !parada && g.ultimo !== j.i
        ? limita(Math.hypot(g.bola.v.x - j.corpo.vx, g.bola.v.y - j.corpo.vy) / 14, 0, 1) *
          (0.45 - 0.3 * n.tecnica)
        : 0;
    const olha = parada ? null : volta(j.corpo.frente);
    for (const m of v.meus) {
      if (m.j === j || g.arbitro.cobrou === m.j.i || m.j.corpo.deitado) continue;
      // Impedido ele não procura; mas quem tem pouca visão às vezes não percebe que o outro passou.
      if (!parada && m.x > 0 && m.x > v.linha + 0.3 + (m.vx > 3 ? 1.8 * (1 - n.visao) : 0))
        continue;
      const reto = dist(p, m);
      if (reto < 3.5 || reto > 48) continue;
      // Recuo para o goleiro só com ele sossegado: com atacante perto dele, é entregar o gol.
      if (m.j.goleiro && deles.some((o) => dist(o.corpo, m.j.corpo) < 15)) continue;
      // Quem está de costas para o companheiro precisa virar antes, e nisso o campo muda.
      const vira =
        olha === null
          ? 0
          : Math.max(0, Math.abs(volta(rumoDe(m.x * s - onde.x, m.y * s - onde.y) - olha)) - 0.7);
      const leitura = this.palpite(j, `p${m.j.i}`) * (0.05 + 0.3 * (1 - n.visao));
      for (const l of this.passesPara(onde, m, deles, s)) {
        const ponto = { x: l.ponto.x * s, y: l.ponto.y * s };
        const dp = dist(p, ponto);
        if (dp < 3 || dp > 48 || Math.abs(ponto.x) > LINHA - 1.5 || Math.abs(ponto.y) > 32.5)
          continue;
        const cruza =
          p.x > (plano.tem("cruzar-cedo") ? 12 : 30) &&
          Math.abs(p.y) > 12 &&
          ponto.x > (plano.tem("cruzar-cedo") ? 32 : 38) &&
          Math.abs(ponto.y) < 11;
        const qualidade = cruza ? n.cruzamento : dp > 24 ? n.lancamento : n.passe;
        const espaco = l.k > 0 && ponto.x > v.linha - 2 && ponto.x > p.x + 6;
        // O erro do pé: quanto mais longe, mais a bola se afasta do companheiro.
        const desvio =
          (0.02 + 0.055 * (1 - qualidade) + 0.018 * aperto) * plano.capricho(p, dp) * dp;
        const chega = limita(
          Math.max(l.chance, m.j === pivo ? 0.62 : 0) *
            Math.exp(-0.5 * (desvio / (l.alto ? 2.2 : 1.6)) ** 2) *
            (1 - 0.13 * vira) *
            (1 - primeira) +
            leitura * l.chance * (1 - l.chance) * 2,
          0.01,
          0.98,
        );
        // Longe do gol deles, passe duvidoso não compensa; perto, vale arriscar o último passe.
        // O time que joga direto aceita mais.
        const cuida = limita(1.6 * risco - 0.95, 0, 1) * (1 - limita((p.x - 14) / 16, 0, 1));
        const vale = chega * mistura(1, limita(chega / 0.82, 0, 1), cuida);
        const goleiro = m.j.goleiro ? 0.35 : 1;
        // A posse segura também vale (e mais, para quem está apertado); só conta quando é segura.
        const livre = limita((this.folga(v, ponto, m, l.tempo, s) - 0.3) / 0.6, 0, 1);
        const segura = (0.02 + 0.02 * aperto) * giro * (0.4 + 0.6 * livre) * (l.k === 0 ? 1 : 0.7);
        const cruzar = cruza
          ? 1.25 * j.comp.cruza * f.cruzamento * (plano.tem("cruzar-cedo") ? 1.3 : 1)
          : 1;
        const fundo = espaco
          ? mistura(1, j.comp.profundidade * m.j.comp.alvoProfundidade * f.profundidade, 0.35) *
            costas
          : 1;
        const x =
          vale *
            (la(ponto) * cruzar * fundo * goleiro +
              segura +
              plano.pesoDoPasse(p, ponto, dp, m.j, pivo, espaco)) -
          (1 - vale) *
            risco *
            (0.012 + this.custoDePerder({ x: mistura(p.x, ponto.x, 0.6), y: ponto.y }));
        opcao(x * mistura(1, j.comp.passe, 0.4), {
          tipo: "passe",
          para: m.j.i,
          ponto: l.ponto,
          alto: l.alto || cruza,
          cruza,
          rapidez: l.rapidez,
          frente: l.frente,
        });
      }
    }
    if (parada && melhor) {
      j.intencao = melhor;
      return;
    }
    // Conduzir: em cada direção e em cada passo (levar devagar, trotar, disparar), quem chegaria na
    // bola antes dele? Devagar ele leva a bola colada; correndo, só onde há campo.
    const drible = mistura(1, j.comp.drible * f.drible * (0.55 + 0.9 * j.p.ousadia), 0.45);
    const andamento = plano.recuperou === 1 ? 1.05 : 1 + 0.07 * plano.tatica.instrucoes.ritmo;
    const aoGol = rumoDe(GOL.x - p.x, GOL.y - p.y);
    const c = j.corpo;
    const frente =
      c.velocidade > 1.5 ? rumoDe(c.vx * s, c.vy * s) : volta(c.frente + (s < 0 ? Math.PI : 0));
    // Prender a bola tem preço: a cada segundo os rivais se arrumam e chegam.
    const prende = g.ultimo === j.i ? limita((g.t - g.donoDesde - 0.7) / 1.6, 0, 1.6) : 0;
    const passos = [2.6, 5, c.fisico.maxima * 0.94];
    for (let k = -7; k <= 7; k++) {
      const rumo = aoGol + k * 0.42;
      const f_ = doRumo(rumo);
      const vira = Math.abs(volta(rumo - frente));
      // Levar para dentro ou ficar aberto é da função (o ponta invertido corta, o ponta vai ao fundo).
      const corta =
        p.x > 5 && Math.abs(p.y) > 9
          ? -Math.sign(p.y) * f_.y * (j.comp.corta[0] + j.comp.corta[1] - 0.3) * 0.03
          : 0;
      for (const rapidez of passos) {
        const longe = 3 + rapidez * 0.5;
        const q = { x: p.x + f_.x * longe, y: p.y + f_.y * longe };
        if (Math.abs(q.y) > 32.8 || Math.abs(q.x) > LINHA - 1.2) continue;
        // Quem já corre para lá chega embalado; quem vira perde tempo.
        const largada = 0.12 + 0.16 * vira + 0.05 * Math.max(0, rapidez - c.velocidade);
        let sobra = 9;
        for (let t = 0.25; t <= 1.2; t += 0.31) {
          const onde = { x: (p.x + f_.x * rapidez * t) * s, y: (p.y + f_.y * rapidez * t) * s };
          for (const o of v.deles) {
            if (Math.abs(o.x - p.x) > 16 || Math.abs(o.y - p.y) > 16 || o.j.corpo.deitado) continue;
            sobra = Math.min(sobra, o.j.corpo.tempoAte(onde) - (t + largada) * 0.8);
          }
        }
        const mantem =
          limita(1 / (1 + Math.exp(-(sobra + 0.06) / 0.12)), 0.03, 1) *
          (0.8 + 0.2 * n.tecnica) *
          // No pique a bola fica mais solta.
          (1 - 0.036 * (1.4 - n.tecnica) * Math.max(0, rapidez - 3)) *
          (1 - 0.05 * vira) *
          (1 - 0.12 * aperto);
        // Partir para cima de quem está na frente: o ousado e o driblador gostam; os outros, não.
        const encara = sobra < 0.15 ? drible : 1;
        const x =
          (mantem * (la(q) * encara - 0.01 * prende * limita(1.3 - sobra, 0.15, 1)) +
            corta * (rapidez > 3 ? 1 : 0.4) -
            (1 - mantem) * perder) *
          mistura(1, j.comp.conduz * f.conducao, 0.5);
        opcao(x, {
          tipo: "conduzir",
          rumo: volta(rumo + (s < 0 ? Math.PI : 0)),
          rapidez: rapidez * andamento,
          mantem,
        });
      }
    }
    // Tirar dali: na frente do próprio gol, apertado e sem passe, é o que resta.
    if ((p.x < -20 && aperto > 0.3) || aperto > 0.8) {
      const abre = limita(p.y / 14, -1, 1) + r.float(-0.35, 0.35);
      const rumo = rumoDe(1, abre);
      // Longe do gol, a bola dividida custa pouco: é por isso que o zagueiro apertado tira dali.
      const cai = { x: p.x + 28, y: p.y * 0.8 + 20 * abre };
      const u = 0.3 * this.valor(cai) - 0.7 * this.custoDePerder(cai);
      opcao(u + 0.008 * aperto * f.saidaLonga, {
        tipo: "afastar",
        rumo: volta(rumo + (s < 0 ? Math.PI : 0)),
      });
    }
    j.intencao = melhor;
  }

  /** O canto mais longe do goleiro, visto de quem chuta (no quadro do time, devolvido no campo). */
  private ondeChutar(j: Jogador3, p: V2): V3 {
    const g = this.jogo;
    const r = g.rng;
    const s = g.ataca[j.time];
    const gol = g.goleiroDe(outro(j.time));
    const gx = (gol?.corpo.x ?? LINHA * s) * s;
    const gy = (gol?.corpo.y ?? 0) * s;
    const noGol = gy + ((LINHA - gx) / Math.max(1, gx - p.x)) * (gy - p.y);
    const lado = noGol > p.y * 0.04 + r.normal(0, 0.5) ? -1 : 1;
    const dentro = 0.5 + 0.5 * (1 - j.notas.chute);
    const y = lado * (TRAVE - dentro);
    return { x: LINHA * s, y: y * s, z: r.chance(0.55) ? r.float(0.2, 0.7) : r.float(1.2, 2.1) };
  }

  /** Contra a linha alta, a bola nas costas é a arma; contra a baixa, quase não há espaço. */
  private espacoNasCostas(v: Visao): number {
    return limita((LINHA - v.linha) / 29, 0.55, 1.7);
  }

  /** O pé do companheiro, o espaço na frente dele e o espaço nas costas da zaga, no chão e no alto. */
  private passesPara(
    de: V2,
    m: Visto,
    deles: readonly Jogador3[],
    s: number,
  ): (Leitura & { k: number; frente: V2 })[] {
    const nada = { x: 0, y: 0 };
    const a = Math.atan2(-m.y * 0.4, LINHA - m.x);
    const adiante = (d: number) => ({ x: Math.cos(a) * d * s, y: Math.sin(a) * d * s });
    const pontos = [nada];
    if (!m.j.goleiro) {
      pontos.push(adiante(4.5));
      // Quem já está arrancando recebe mais na frente.
      if (m.vx > 3.5) pontos.push(adiante(10));
    }
    const lista: (Leitura & { k: number; frente: V2 })[] = [];
    pontos.forEach((frente, k) => {
      const suave = passeRasteiro(de, m.j, deles, frente, false);
      const firme = suave.chance < 0.85 ? passeRasteiro(de, m.j, deles, frente, true) : suave;
      const chao = firme.chance > suave.chance + 0.04 ? firme : suave;
      lista.push({ ...chao, k, frente });
      if (chao.chance < 0.7 && dist(de, m.j.corpo) > 15)
        lista.push({ ...passePeloAlto(de, m.j, deles, frente), k, frente });
    });
    return lista;
  }

  /**
   * O palpite de quem joga sobre uma opção: às vezes ele vê melhor ou pior do que é. Vale por mais de
   * um segundo; sorteado a cada instante, uma hora o passe ruim parecia bom e ele tocava.
   */
  private palpite(j: Jogador3, chave: string): number {
    const g = this.jogo;
    if (g.t > j.palpiteAte) {
      j.palpites.clear();
      j.palpiteAte = g.t + 1.2 + 0.1 * (j.i % 7);
    }
    let x = j.palpites.get(chave);
    if (x === undefined) j.palpites.set(chave, (x = limita(g.rng.normal(0, 1), -2, 2)));
    return x;
  }

  /** Quanto alguém tapa a linha de `a` a `b` (0 a 1). */
  private naFrente(a: V2, b: V2, q: V2, largura: number): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const n = Math.hypot(dx, dy) || 1;
    const ao = ((q.x - a.x) * dx + (q.y - a.y) * dy) / n;
    if (ao < 0.4 || ao > n) return 0;
    const lado = Math.abs((q.x - a.x) * dy - (q.y - a.y) * dx) / n;
    return limita(1.4 - lado / largura, 0, 1);
  }

  /** A chance de o passe não ser cortado. */
  private passaLimpo(v: Visao, a: V2, b: V2, alto: boolean): number {
    let pior = 1;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const n2 = dx * dx + dy * dy || 1;
    const n = Math.sqrt(n2);
    for (const o of v.deles) {
      const ao = limita(((o.x - a.x) * dx + (o.y - a.y) * dy) / n2, 0, 1);
      if (alto && ao < 0.72) continue;
      const longe = Math.hypot(o.x - a.x - dx * ao, o.y - a.y - dy * ao);
      if (longe > 14) continue;
      const tempo = (ao * n) / (alto ? 15 : 14);
      const sobra = longe - 0.95 - Math.max(0, tempo - 0.16) * 5.6;
      pior = Math.min(pior, limita(0.5 + sobra / 2.6, 0.03, 1));
    }
    return pior;
  }

  /** Quanto o companheiro chega antes dos rivais num ponto (0 a 1). */
  private folga(v: Visao, p: V2, m: Visto, daquiA: number, s: number): number {
    const c = { x: p.x * s, y: p.y * s };
    const meu = Math.max(daquiA, m.j.corpo.tempoAte(c));
    let deles = 9;
    for (const o of v.deles)
      if (Math.abs(o.x - p.x) < 22 && Math.abs(o.y - p.y) < 22)
        deles = Math.min(deles, o.j.corpo.tempoAte(c));
    return limita(0.5 + (deles - meu) / 1.1, 0, 1);
  }

  /** Sem a bola: sai do lugar da tática para onde dá para receber, sem ficar impedido. */
  private desmarcar(j: Jogador3, dono: Jogador3 | null) {
    const g = this.jogo;
    const r = g.rng;
    const v = this.visao(j.time);
    const s = g.ataca[j.time];
    const c = j.corpo;
    const eu = { x: c.x * s, y: c.y * s };
    const b = { x: g.bola.p.x * s, y: g.bola.p.y * s };
    const L = g.q(j.time, this.lugarTatico(j, "ataque", g.bola.p));
    const base = { x: Math.min(L.x, Math.max(v.linha - 0.5, b.x - 1)), y: L.y };
    const naFrente = j.vaga.posicao === "A" || (j.vaga.posicao === "M" && j.comp.avanco > 0);
    // Quem lê bem a linha sai na hora certa; quem lê mal às vezes passa dela.
    const veLinha = v.linha - 0.5 + (1 - j.p.leituraDaLinha) * 1.1;
    const plano = g.times[j.time].plano;
    // A corrida nas costas da zaga, quando quem está com a bola pode ver.
    if (g.t < j.infiltra) {
      const alvo = { x: Math.min(LINHA - 5, eu.x + 14), y: eu.y * 0.85 };
      if (eu.x > veLinha + 0.6 && dono && g.ultimo === dono.i) {
        // Passou da linha antes do passe: segura.
        j.infiltra = 0;
        alvo.x = veLinha;
      }
      c.irPara({ x: alvo.x * s, y: alvo.y * s }, 1);
      return;
    }
    if (
      naFrente &&
      plano.pivo !== j &&
      dono &&
      dist(dono.corpo, g.bola.p) < 2 &&
      eu.x < v.linha + 0.2 &&
      eu.x > v.linha - 7 &&
      b.x < 43 &&
      b.x > -25 &&
      r.chance(
        (0.02 + 0.03 * j.notas.visao) *
          (j.comp.linha ? 1.4 : 1) *
          mistura(1, j.comp.alvoProfundidade * plano.perfil.profundidade, 0.5) *
          this.espacoNasCostas(v) *
          (plano.tem("bola-nas-costas") ? 1.8 : 1) *
          (plano.recuperou === 1 ? 2 : 1),
      )
    ) {
      j.infiltra = g.t + 1.7;
      return;
    }
    // Bola na mão do nosso goleiro: ninguém fica colado nele, todos saem para o lugar.
    if (this.nossoGoleiroRepoe(j.time)) {
      j.destino = { x: base.x * s, y: base.y * s };
      this.andarAte(j, j.destino, true);
      return;
    }
    // Os três mais perto se oferecem para o passe curto, cada um de um lado; os outros abrem espaço
    // no lugar deles, mas sempre onde a bola possa chegar.
    const vez = this.apoios(j.time, dono).indexOf(j.i);
    const apoia = vez >= 0;
    const rivais = v.deles.map((o) => o.j);
    const nota = (q: V2, atual: boolean) => {
      let perto = 9;
      for (const o of v.deles) perto = Math.min(perto, Math.hypot(o.x - q.x, o.y - q.y));
      let amigo = 9;
      for (const o of v.meus)
        if (o.j !== j && o.j !== dono) {
          const d = { x: o.j.destino.x * s, y: o.j.destino.y * s };
          amigo = Math.min(amigo, dist(o, q), dist(d, q));
        }
      const d = dist(b, q);
      return (
        Math.min(perto, 6) * 0.25 +
        (d < 36 ? chanceNoPonto(g.bola.p, { x: q.x * s, y: q.y * s }, rivais) : 0.2) *
          (apoia ? 4 : 2.6) +
        perigo(q) * 5 -
        dist(q, base) * (apoia ? 0.06 : 0.13) -
        (apoia ? Math.abs(d - 12) * 0.12 : Math.max(0, 7 - d) * 0.4) -
        Math.max(0, 8 - amigo) * 0.4 -
        Math.max(0, q.x - v.linha) * 3 -
        dist(q, eu) * 0.05 +
        (atual ? 0.9 : 0)
      );
    };
    const destino = { x: j.destino.x * s, y: j.destino.y * s };
    if (g.t >= j.pensaLugar || dist(destino, base) > 15 || destino.x > v.linha + 0.3) {
      j.pensaLugar = g.t + 0.7 + 0.05 * (j.i % 5);
      let melhor = base;
      let maior = nota(base, false);
      const tentar = (q: V2, atual = false) => {
        q.x = limita(Math.min(q.x, v.linha - 0.4), -LINHA + 4, LINHA - 5);
        q.y = limita(q.y, -LATERAL + 2, LATERAL - 2);
        const x = nota(q, atual);
        if (x > maior) {
          maior = x;
          melhor = q;
        }
      };
      tentar({ ...destino }, true);
      const raio = j.vaga.posicao === "Z" ? 5 : 7;
      for (let k = 0; k < 6; k++)
        tentar({ x: base.x + r.float(-raio, raio), y: base.y + r.float(-raio, raio) });
      if (apoia) {
        const daqui = rumoDe(eu.x - b.x, eu.y - b.y);
        for (let k = 0; k < 8; k++) {
          const f = doRumo(daqui + r.float(-0.9, 0.9));
          const d = r.float(8, 16);
          tentar({ x: b.x + f.x * d, y: b.y + f.y * d });
        }
      }
      j.destino = { x: melhor.x * s, y: melhor.y * s };
    }
    this.andarAte(j, j.destino, g.t - g.posseEm < 4);
  }

  /** Os três companheiros mais perto da bola (quem já apoiava continua, se não ficou longe). */
  private apoios(time: Lado, dono: Jogador3 | null): readonly number[] {
    const g = this.jogo;
    const a = this.apoio[time];
    if (g.t < a.ate && a.dono === (dono?.i ?? -1)) return a.quem;
    const custo = (q: Jogador3) =>
      dist(q.corpo, g.bola.p) - (a.quem.includes(q.i) ? 2.5 : 0) + (q.vaga.posicao === "Z" ? 3 : 0);
    a.quem = g
      .doTime(time)
      .filter((q) => !q.goleiro && q !== dono && !q.corpo.deitado)
      .sort((x, y) => custo(x) - custo(y))
      .slice(0, 3)
      .map((q) => q.i);
    a.ate = g.t + 0.6;
    a.dono = dono?.i ?? -1;
    return a.quem;
  }

  /** Vai para o lugar no passo que a distância pede, de olho na bola quando está perto. */
  private andarAte(j: Jogador3, p: V2, transicao: boolean) {
    const c = j.corpo;
    const falta = dist(c, p);
    // Chegou: só sai de novo se o lugar mudou de verdade, sem ficar indo e voltando um passo.
    if (falta < (j.chegou ? (transicao ? 1.2 : 2) : 0.6)) {
      j.chegou = true;
      c.parar(this.jogo.bola.p);
      return;
    }
    j.chegou = false;
    const rapidez = limita(0.16 + falta * (transicao ? 0.11 : 0.06), 0.2, transicao ? 0.95 : 0.78);
    c.irPara(p, rapidez, this.jogo.bola.p);
  }

  // ---------- sem a bola

  private defender(j: Jogador3, dono: Jogador3 | null, meu: Jogador3 | null) {
    const g = this.jogo;
    const time = j.time;
    const c = j.corpo;
    const b = g.bola.p;
    const naMao = g.naMao >= 0 && g.jogadores[g.naMao]!.time !== time;
    if (g.t - this.pensouMarcacao[time] > 0.3) this.distribuir(time, dono, meu);
    const alvo = dono?.corpo;
    const plano = g.times[time].plano;
    const vai = this.juntos[time].indexOf(j.i);
    if (!naMao && alvo && (this.aperta[time] === j.i || this.cobre[time] === j.i || vai >= 0)) {
      const primeiro = this.aperta[time] === j.i;
      const gol = g.golDe(outro(time));
      const aoGol = Math.atan2(gol.y - alvo.y, gol.x - alvo.x);
      const d = dist(c, alvo);
      const perigoso = perigo(g.q(outro(time), alvo)) > 0.12;
      if (vai >= 0) {
        // Vai junto: cada um fecha um lado, para ele não ter por onde sair.
        const lado = Math.sign(Math.sin(rumoDe(c.x - alvo.x, c.y - alvo.y) - aoGol)) || 1;
        const a = aoGol + (vai ? -lado : lado) * 1.35;
        c.irPara(
          {
            x: alvo.x + alvo.vx * 0.3 + Math.cos(a) * 1.5,
            y: alvo.y + alvo.vy * 0.3 + Math.sin(a) * 1.5,
          },
          d > 3 ? 1 : 0.88,
          b,
        );
        return;
      }
      // Aperta: fecha o caminho do gol e chega perto, sem se atirar. Quem cobre fica atrás dele.
      const colado = 1.35 - 0.6 * plano.perfil.colado;
      const recuo = primeiro ? (perigoso ? 0.75 : (1.5 - 0.5 * j.notas.desarme) * colado) : 4.5;
      if (primeiro && this.espreita[time]) {
        const longe = plano.perfil.esperaNoCampo ? 8 : 4.5;
        const p = {
          x: alvo.x + alvo.vx * 0.4 + Math.cos(aoGol) * longe,
          y: alvo.y + alvo.vy * 0.4 + Math.sin(aoGol) * longe,
        };
        c.irPara(p, d > longe + 6 ? 0.7 : 0.5, b);
        return;
      }
      const abre = primeiro ? 0 : (Math.sign(-alvo.y) || 1) * 1.6;
      const p = {
        x: alvo.x + alvo.vx * 0.28 + Math.cos(aoGol) * recuo,
        y: alvo.y + alvo.vy * 0.28 + Math.sin(aoGol) * recuo + abre,
      };
      c.irPara(p, d > 4 ? (primeiro ? 1 : 0.85) : 0.88, b);
      return;
    }
    // Os outros guardam a zona; quem tem um atacante por perto acompanha, mais colado perto do gol.
    let p = this.lugarTatico(j, "defesa", b);
    const m = g.jogadores[j.marca];
    if (m && !naMao && (m === dono || g.destinatario === m.i)) {
      // A bola vai para o homem dele: sai da espera e chega junto com ela, do lado do gol.
      const a = m.corpo;
      const gol = g.golDe(outro(time));
      const aoGol = Math.atan2(gol.y - a.y, gol.x - a.x);
      const onde = g.destinatario === m.i ? g.chegada[m.i]!.p : a;
      const d = dist(c, onde);
      c.irPara(
        {
          x: onde.x + a.vx * 0.15 + Math.cos(aoGol) * 0.9,
          y: onde.y + a.vy * 0.15 + Math.sin(aoGol) * 0.9,
        },
        d > 2.5 ? 1 : 0.8,
        b,
      );
      return;
    }
    if (m) {
      const a = m.corpo;
      const s = g.ataca[outro(time)];
      const perto = limita((a.x * s - 5) / 28, 0, 1);
      const gol = g.golDe(outro(time));
      const aoGol = Math.atan2(gol.y - a.y, gol.x - a.x);
      const aBola = Math.atan2(b.y - a.y, b.x - a.x);
      const f = plano.perfil;
      const homem = this.individual[time] === j.i;
      const saida = this.fechaSaida[time] && a.x * s < -LINHA + 38;
      const cola =
        limita(dist(a, b) * 0.11, 0.9, homem || saida ? 1.6 : 3.6) *
        (1.35 - 0.5 * j.notas.marcacao) *
        (1.4 - 0.7 * f.colado);
      const marca = {
        x: a.x + a.vx * 0.35 + (Math.cos(aoGol) + Math.cos(aBola) * 0.35) * cola,
        y: a.y + a.vy * 0.35 + (Math.sin(aoGol) + Math.sin(aBola) * 0.35) * cola,
      };
      // Quem arranca para o gol leva o marcador junto desde o começo: esperar na zona e correr atrás
      // depois era chegar sempre atrasado.
      const corre = limita((a.vx * s - 2.5) / 3, 0, 1) * limita((a.x * s + 14) / 14, 0, 1);
      marca.x += Math.cos(aoGol) * 1.8 * corre;
      marca.y += Math.sin(aoGol) * 1.8 * corre;
      // Na frente da área, quem marca é do homem, não da zona.
      const naBoca = a.x * s > 26 && Math.abs(a.y) < 24;
      const k =
        homem || saida || naBoca
          ? 0.96
          : limita(
              mistura(0.3, 0.92, perto) *
                (0.8 + 0.2 * j.notas.marcacao) *
                (0.72 + 0.5 * f.colado) *
                (plano.perdeu === -1 && perto < 0.5 ? 0.5 : 1),
              0,
              0.95,
            );
      const leva = Math.max(k, 0.92 * corre);
      p = { x: mistura(p.x, marca.x, leva), y: mistura(p.y, marca.y, leva) };
      if (naBoca || corre > 0.4) {
        // Perto do gol ninguém assiste: corre junto e chega antes de a bola chegar.
        p.x = limita(p.x, -LINHA + 1.2, LINHA - 1.2);
        const falta = dist(c, p);
        if (falta < 0.35) c.parar(b);
        else c.irPara(p, limita(0.5 + falta * 0.28 + a.velocidade * 0.05, 0.5, 1), b);
        return;
      }
    }
    if (naMao) {
      // Com a bola nas mãos do goleiro deles, ninguém atrapalha a reposição.
      const q = g.jogadores[g.naMao]!.corpo;
      const d = dist(p, q);
      if (d < 7) {
        const s = -g.ataca[time];
        p = { x: q.x + s * 8, y: q.y + (p.y - q.y) };
      }
    }
    p.x = limita(p.x, -LINHA + 2, LINHA - 2);
    const urgente = !!m && perigo(g.q(outro(time), m.corpo)) > 0.05;
    this.andarAte(j, p, urgente || g.t - g.posseEm < 4);
  }

  /** Quem aperta, quem cobre e quem marca quem. */
  private distribuir(time: Lado, dono: Jogador3 | null, meu: Jogador3 | null) {
    const g = this.jogo;
    this.pensouMarcacao[time] = g.t;
    const linha = g.doTime(time).filter((q) => !q.goleiro && !q.corpo.deitado);
    const antes = this.aperta[time];
    const d = dono?.corpo;
    const plano = g.times[time].plano;
    const par = plano.marcacaoIndividual();
    const goleiroCom = !!dono?.goleiro || (g.naMao >= 0 && g.jogadores[g.naMao]!.time !== time);
    this.individual[time] = -1;
    this.juntos[time] = [];
    this.fechaSaida[time] = goleiroCom && plano.tem("pressionar-goleiro");
    if (d) {
      const gol = g.golDe(outro(time));
      // Quem está entre a bola e o gol aperta melhor do que quem vem de trás.
      const custo = (q: Jogador3) => {
        const atras = dist(q.corpo, gol) > dist(d, gol) + 1 ? 3 : 0;
        // Quem o técnico mandou pressionar sai antes; quem deve segurar a posição, depois.
        const ordem =
          3 * (q.ind.pressao ?? 0) + (par?.marcador === q.i ? (par.alvo === dono.i ? 9 : -9) : 0);
        const espera = plano.ficaNaFrente(q) ? 6 : 0;
        return (
          dist(q.corpo, d) + atras + espera - ordem - (q.i === antes ? 3 : 0) - (q === meu ? 1 : 0)
        );
      };
      const ordem = [...linha].sort((a, b) => custo(a) - custo(b));
      const bola = { x: d.x * g.ataca[time], y: d.y * g.ataca[time] };
      const quantos = plano.quantosNaBola(bola, goleiroCom);
      // Longe do próprio gol, só sobe para apertar quem o técnico manda. Os outros não ficam olhando:
      // o mais perto acompanha a alguns metros, tapando o passe para o meio.
      this.aperta[time] = ordem[0]?.i ?? -1;
      this.espreita[time] = bola.x > plano.ateOndeAperta();
      if (!this.espreita[time])
        this.juntos[time] = ordem
          .slice(1, quantos)
          .filter((q) => dist(q.corpo, d) < (plano.perdeu === 1 ? 16 : 12))
          .map((q) => q.i);
      // Quem tem um homem só dele não sai para cobrir os outros.
      const preso = par && par.alvo !== dono.i ? par.marcador : -1;
      this.juntos[time] = this.juntos[time].filter((i) => i !== preso);
      const sobram = ordem.filter(
        (q) => q.i !== this.aperta[time] && q.i !== preso && !this.juntos[time].includes(q.i),
      );
      const cobria = sobram.find((q) => q.i === this.cobre[time]);
      const resto =
        cobria && custo(cobria) < custo(sobram[0]!) + 3 ? cobria : (sobram[0] ?? undefined);
      this.cobre[time] = bola.x < 25 && resto && dist(resto.corpo, d) < 14 ? resto.i : -1;
    }
    const livres = linha.filter(
      (q) =>
        q.i !== this.aperta[time] &&
        q.i !== this.cobre[time] &&
        !this.juntos[time].includes(q.i) &&
        !plano.ficaNaFrente(q),
    );
    const L = new Map(livres.map((q) => [q.i, this.lugarTatico(q, "defesa", g.bola.p)]));
    const eles = g
      .doTime(outro(time))
      .filter((q) => q !== dono && !q.goleiro)
      .sort((a, b) => perigo(g.q(b.time, b.corpo)) - perigo(g.q(a.time, a.corpo)));
    if (this.fechaSaida[time]) {
      // Pressão no goleiro: primeiro as opções curtas dele, com os atacantes e os meias.
      const gol = g.golDe(time);
      eles.sort((a, b) => dist(a.corpo, gol) - dist(b.corpo, gol));
    }
    const tinha = new Map(linha.map((q) => [q.i, q.marca]));
    for (const q of linha) q.marca = -1;
    // A marcação individual vai atrás do homem dela aonde ele for.
    const cola = par && livres.find((q) => q.i === par.marcador);
    if (cola && par.alvo !== dono?.i) {
      cola.marca = par.alvo;
      this.individual[time] = cola.i;
      livres.splice(livres.indexOf(cola), 1);
      eles.splice(
        eles.findIndex((q) => q.i === par.alvo),
        1,
      );
    }
    const pegar = (a: Jogador3, longe: number) => {
      let m: Jogador3 | null = null;
      let menor = longe;
      for (const q of livres) {
        const x =
          dist(q.corpo, a.corpo) * 0.6 +
          dist(L.get(q.i)!, a.corpo) * 0.4 -
          (tinha.get(q.i) === a.i ? 3 : 0);
        if (x < menor) {
          menor = x;
          m = q;
        }
      }
      if (!m) return false;
      m.marca = a.i;
      livres.splice(livres.indexOf(m), 1);
      return true;
    };
    // Quem está para receber na cara do gol vem antes de tudo, mesmo que alguém largue o seu.
    const naCara = eles.filter((a) => {
      const q = g.q(a.time, a.corpo);
      return q.x > 27 && Math.abs(q.y) < 22;
    });
    for (const a of naCara) if (pegar(a, 24)) eles.splice(eles.indexOf(a), 1);
    // Quem já marcava alguém continua com ele, enquanto fizer sentido: trocar toda hora deixava
    // todo mundo perdido.
    for (const q of [...livres]) {
      const k = eles.findIndex((a) => a.i === tinha.get(q.i));
      const a = eles[k];
      if (!a || dist(q.corpo, a.corpo) > 10 || dist(L.get(q.i)!, a.corpo) > 15) continue;
      q.marca = a.i;
      livres.splice(livres.indexOf(q), 1);
      eles.splice(k, 1);
    }
    for (const a of eles) pegar(a, this.fechaSaida[time] && g.q(a.time, a.corpo).x < -14 ? 24 : 16);
  }

  // ---------- goleiro

  /** Fecha o ângulo entre a bola e o gol; na falta com barreira, cuida do canto que ela não cobre. */
  lugarDoGoleiro(j: Jogador3, bola: V2, barreira = false): V2 {
    const g = this.jogo;
    const s = -g.ataca[j.time];
    const b = { x: bola.x * s, y: bola.y * s };
    const d = dist(b, GOL);
    const adianta = limita(
      0.8 + 26 / Math.max(6, d) + j.notas.posicao * 0.8,
      1,
      Math.max(1, d * 0.42),
    );
    // Cara a cara, sai para diminuir o gol.
    const sai = d < 19 ? limita(d * 0.5, 1, 7) : 0;
    // Com a bola longe, ele sobe para jogar como último homem.
    const sobe = limita((d - 48) / 40, 0, 1) * 9;
    const a = Math.atan2(b.y, LINHA - b.x);
    const p = {
      x: LINHA - Math.cos(a) * Math.max(sai, Math.min(5.2, adianta)) - sobe,
      y: Math.sin(a) * Math.max(Math.min(sai, 4.5), Math.min(3.4, adianta)),
    };
    if (barreira) {
      p.x = LINHA - 0.7;
      p.y = -Math.sign(b.y || 1) * 0.8;
    }
    return { x: p.x * s, y: p.y * s };
  }

  /** Pode pegar com a mão: dentro da área, e não é recuo nem lateral do companheiro. */
  private comAMao(j: Jogador3, p: V2): boolean {
    const g = this.jogo;
    if (!g.naAreaDe(j.time, p)) return false;
    const u = g.jogadores[g.ultimo];
    if (!u || u.time !== j.time) return true;
    // De cabeça, no peito ou de raspão pode; com o pé (ou o lateral), não. Nem pegar de novo o que soltou.
    return (
      g.ultimoToque === "cabeceio" || g.ultimoToque === "bloqueio" || g.ultimoToque === "defesa"
    );
  }

  pensarGoleiro(j: Jogador3) {
    const g = this.jogo;
    const c = j.corpo;
    if (!c.livre) return;
    const b = g.bola;
    if (g.naMao === j.i) return this.comABola(j);
    const s = -g.ataca[j.time]; // Para o lado do próprio gol.
    const ref = j.notas.reflexo;
    const v = { x: b.v.x * s, y: b.v.y * s };
    const eu = { x: c.x * s, y: c.y * s };
    const falta = LINHA - b.p.x * s;
    const noQuadro = (p: V3) => ({ x: p.x * s, y: p.y * s, z: p.z });
    // Vem chute no gol?
    if (v.x > 3.5 && falta > 0 && g.ultimo !== j.i) {
      const t = falta / v.x;
      const noGol = noQuadro(b.prever(Math.min(2.5, t)));
      const perigosa = Math.abs(noGol.y) < TRAVE + 0.9 && noGol.z < TRAVESSAO + 0.6;
      if (perigosa && t < 1.9) {
        // Reage depois de ver a bola sair.
        if (g.t - g.ultimoEm < 0.13 + 0.13 * (1 - ref)) return c.parar(b.p);
        const passa = Math.max(0, (eu.x - b.p.x * s) / v.x);
        const la = noQuadro(b.prever(passa));
        if (this.comAMao(j, b.prever(passa)) || t < 0.6) {
          const jeito = c.jeitoDeTocar(b, {
            tipos: ["defesa"],
            alcance: 0.55 + 0.5 * ref,
            ritmos: [0.85, 1, 1.15, 1.3, 1.45, 1.6],
            altura: 0.5,
            esticado: true,
          });
          if (jeito && (jeito.folga < 0.22 || passa < 0.36 || jeito.tempo > passa - 0.05))
            return c.executar(jeito);
        }
        // Por cima dele: volta correndo para a linha. Senão, dá um passo para o lado da bola.
        const p =
          la.z > 2.5
            ? { x: LINHA - 0.7, y: limita(noGol.y, -TRAVE, TRAVE) }
            : { x: Math.min(LINHA - 0.6, eu.x), y: limita(la.y, -TRAVE, TRAVE) };
        c.irPara({ x: p.x * s, y: p.y * s }, la.z > 2.5 ? 1 : 0.75, b.p);
        return;
      }
    }
    // Bola solta perto dele: sai e pega com a mão, ou joga com o pé.
    const minha = g.chegada[j.i]!;
    let deles = 9;
    let nossos = 9;
    for (const q of g.jogadores) {
      if (q === j || q.expulso) continue;
      if (q.time === j.time) nossos = Math.min(nossos, g.chegada[q.i]!.t);
      else deles = Math.min(deles, g.chegada[q.i]!.t);
    }
    const M = { x: minha.p.x * s, y: minha.p.y * s };
    const mao = this.comAMao(j, minha.p);
    const sai = 14 + 14 * j.notas.saida;
    const vaiNela =
      minha.t < deles - 0.18 &&
      minha.t < 2.4 &&
      dist(M, GOL) < (mao ? 18 : sai) &&
      !this.noPe(this.maisRapido(outro(j.time)));
    const paraMim = g.destinatario === j.i && minha.t < deles - 0.1;
    if ((vaiNela && (mao || minha.t < nossos)) || paraMim) {
      if (mao) {
        const jeito = c.jeitoDeTocar(b, {
          tipos: ["defesa"],
          alcance: 0.6,
          ritmos: [0.9, 1, 1.2],
          altura: 0.4,
          filtro: (q) => q.segura,
        });
        if (jeito) c.executar(jeito);
        else c.irPara(minha.p, 1);
        return;
      }
      // Com o pé: toca para alguém ou tira dali.
      if (g.t >= j.decideEm) {
        j.decideEm = g.t + 0.12;
        this.decidir(j);
        // Apertado, não brinca: tira dali (só toca se o passe for fácil).
        const aperto = Math.min(...this.visao(j.time).deles.map((o) => dist(o.j.corpo, c)));
        const facil = j.intencao?.tipo === "passe" && aperto > 9;
        if ((deles < 1.3 || aperto < 11) && !facil)
          j.intencao = { tipo: "afastar", rumo: this.ladoLivre(j, minha.p) };
        if (j.intencao?.tipo === "conduzir") j.intencao.rapidez = 2.5;
      }
      this.irNaBola(j, minha.p);
      if (g.passo % 2 === 0) g.tentarTocar(j);
      return;
    }
    j.intencao = null;
    const p = this.lugarDoGoleiro(j, b.p);
    const longe = dist(c, p);
    if (longe > 0.45) c.irPara(p, longe > 2.5 ? 0.9 : 0.5, b.p);
    else c.parar(b.p);
  }

  /** Para onde tirar a bola: o lado do campo com menos adversário na frente, nunca o meio da área. */
  private ladoLivre(j: Jogador3, p: V2): number {
    const g = this.jogo;
    const s = g.ataca[j.time];
    let melhor = 0;
    let nota = -9;
    for (const a of [-1.15, -0.8, -0.45, 0.45, 0.8, 1.15]) {
      const u = { x: Math.cos(a) * s, y: Math.sin(a) };
      let folga = 9;
      for (const o of g.doTime(outro(j.time))) {
        const dx = o.corpo.x - p.x;
        const dy = o.corpo.y - p.y;
        const ao = dx * u.x + dy * u.y;
        if (ao > 0 && ao < 16) folga = Math.min(folga, Math.abs(dx * u.y - dy * u.x) + ao * 0.12);
      }
      const n = Math.min(folga, 5) + (Math.sign(u.y) === Math.sign(p.y) ? 0.8 : 0);
      if (n > nota) {
        nota = n;
        melhor = rumoDe(u.x, u.y);
      }
    }
    return melhor;
  }

  /** Com a bola nas mãos: levanta a cabeça, anda até a frente da área e repõe. */
  private comABola(j: Jogador3) {
    const g = this.jogo;
    const c = j.corpo;
    const s = g.ataca[j.time];
    const tem = g.t - g.maosDesde;
    const v = this.visao(j.time);
    const eu = { x: c.x * s, y: c.y * s };
    // Espera o time sair (menos quando é para contra-atacar: aí repõe logo).
    const espera = g.times[j.time].plano.recuperou === 1 ? 1.3 : 2.8;
    if (tem > espera && g.passo % 10 === j.i % 10) {
      let melhor: { x: number; m: Visto; p: V2 } | null = null;
      const rivais = v.deles.map((o) => o.j);
      for (const m of v.meus) {
        if (m.j === j || m.x > Math.max(0, v.linha) + 0.2) continue;
        const d = dist(eu, m);
        if (d < 8 || d > 34) continue;
        const p = { x: m.x + m.vx * 0.6 + 1.5, y: m.y + m.vy * 0.6 };
        const livre =
          this.folga(v, p, m, d / 13, s) *
          (d > 16
            ? passePeloAlto(c, m.j, rivais, { x: 0, y: 0 }).chance / 0.7
            : chanceNoPonto(c, { x: p.x * s, y: p.y * s }, rivais));
        const campo = { x: p.x * s, y: p.y * s };
        const sozinho = Math.min(...rivais.map((o) => dist(o.corpo, campo)));
        const x = livre + 0.004 * (m.x + LINHA) + 0.02 * Math.min(sozinho, 14);
        if (
          livre > 0.62 &&
          sozinho > (m.x < -10 ? (d > 15 ? 11 : 7.5) : 5) &&
          (!melhor || x > melhor.x)
        )
          melhor = { x, m, p };
      }
      if (melhor) {
        const ponto = { x: melhor.p.x * s, y: melhor.p.y * s };
        const passe = {
          tipo: "passe",
          para: melhor.m.j.i,
          ponto,
          alto: true,
          cruza: false,
        } as const;
        if (g.arremessar(j, passe)) return;
      } else if (tem > espera + 1.8) {
        // Ninguém livre: chutão para o mais adiantado.
        const m = v.meus
          .filter((o) => o.j !== j && o.x < v.linha + 0.2)
          .sort((a, b) => b.x + b.j.notas.cabeca * 8 - a.x - a.j.notas.cabeca * 8)[0];
        if (m) {
          const d = dist(eu, m);
          const k = Math.min(1, 58 / d);
          const ponto = { x: (eu.x + (m.x - eu.x) * k) * s, y: (eu.y + (m.y - eu.y) * k) * s };
          if (
            g.arremessar(j, { tipo: "passe", para: m.j.i, ponto, alto: true, cruza: false }, true)
          )
            return;
        }
      }
    }
    const frente = { x: (-LINHA + 14.2) * s, y: c.y };
    if (eu.x < -LINHA + 13.6 && tem > 0.5) c.irPara(frente, 0.3);
    else c.parar({ x: 0, y: c.y * 0.5 });
  }

  // ---------- as cobranças

  /** O que quem cobra vai fazer. */
  decidirCobranca(j: Jogador3, p: Parada) {
    const g = this.jogo;
    const r = g.rng;
    const s = g.ataca[j.time];
    const v = this.visao(j.time);
    const P = { x: p.ponto.x * s, y: p.ponto.y * s };
    const passe = (m: Visto, ponto: V2, alto: boolean, cruza = false): Intencao => ({
      tipo: "passe",
      para: m.j.i,
      ponto: { x: ponto.x * s, y: ponto.y * s },
      alto,
      cruza,
    });
    if (p.tipo === "penalti") {
      const lado = r.chance(0.5) ? 1 : -1;
      const canto = 2.2 + 0.9 * j.notas.frieza;
      j.intencao = {
        tipo: "chute",
        alvo: {
          x: LINHA * s,
          y: lado * canto,
          z: r.chance(0.6) ? r.float(0.25, 0.7) : r.float(1.2, 1.9),
        },
      };
      return;
    }
    if (p.tipo === "saida") {
      const m = v.meus
        .filter((o) => o.j !== j && !o.j.goleiro)
        .sort((a, b) => Math.hypot(a.x + 6, a.y) - Math.hypot(b.x + 6, b.y))[0]!;
      j.intencao = passe(m, m, false);
      return;
    }
    if (p.tipo === "lateral") {
      let melhor: { x: number; m: Visto } | null = null;
      for (const m of v.meus) {
        const d = dist(P, m);
        if (m.j === j || d < 3 || d > 24 || (m.j.goleiro && d < 12)) continue;
        const x =
          this.folga(v, m, m, d / 11, s) + this.valor(m) * 1.5 - d * 0.012 + r.float(0, 0.12);
        if (!melhor || x > melhor.x) melhor = { x, m };
      }
      const m =
        melhor?.m ?? v.meus.filter((o) => o.j !== j).sort((a, b) => dist(P, a) - dist(P, b))[0]!;
      j.intencao = passe(m, { x: m.x + m.vx * 0.4, y: m.y + m.vy * 0.4 }, true);
      return;
    }
    const d = dist(P, GOL);
    if (p.tipo === "falta" && d < 31 && Math.abs(Math.atan2(P.y, LINHA - P.x)) < 0.85) {
      const quer = 0.35 + 0.55 * j.notas.longe - limita((d - 22) / 20, 0, 0.4);
      if (r.chance(quer)) {
        // Por cima da barreira, no canto que ela cobre; ou no canto do goleiro, forte.
        const lado = Math.sign(P.y || 1) * (r.chance(0.68) ? 1 : -1);
        j.intencao = {
          tipo: "chute",
          alvo: { x: LINHA * s, y: lado * r.float(2.4, 3.2) * s, z: r.float(1.5, 2.15) },
        };
        return;
      }
    }
    const { batida } = g.times[j.time].plano.tatica.bolaParada;
    const perto = Math.sign(P.y) || 1;
    if (p.curto >= 0) {
      const m = v.meus.find((o) => o.j.i === p.curto);
      if (m && dist(P, m) < 14 && r.chance(0.92)) {
        j.intencao = passe(m, m, false);
        return;
      }
    }
    if (p.naArea.size && P.x > 15 && Math.abs(P.y) > 12) {
      // Aonde a bola vai: na primeira ou na segunda trave, fechada (quase no gol) ou aberta.
      const pau = batida === "primeiro-pau" ? 1 : batida === "segundo-pau" ? -1 : 0;
      const cai = batida === "fechada" ? 1.6 : batida === "aberta" ? -1.2 : 0.8;
      // Cruza: escolhe quem está mais livre entre os que subiram.
      const alvos = v.meus
        .filter((o) => o.j !== j && o.x > 36 && Math.abs(o.y) < 12)
        .map((o) => ({
          o,
          x:
            this.folga(v, o, o, 1.2, s) +
            o.j.notas.cabeca * 0.6 +
            r.float(0, 0.4) +
            pau * limita((o.y * perto) / 5, -1, 1) * 0.9 +
            (batida === "fechada" ? 0.05 : batida === "aberta" ? -0.05 : 0) * (o.x - 44),
        }))
        .sort((a, b) => b.x - a.x);
      const m = alvos[0]?.o;
      if (m && r.chance(0.86)) {
        j.intencao = passe(m, { x: Math.min(m.x + cai, LINHA - 3.5), y: m.y * 0.9 }, true, true);
        return;
      }
    }
    this.decidir(j, true);
    if (j.intencao?.tipo === "chute" && (p.tipo === "indireto" || p.tipo === "meta"))
      j.intencao = null;
    if (p.tipo === "meta") {
      // Sai jogando com quem está livre de verdade; sem ninguém, bola longa para quem ganha no alto.
      const rivais = v.deles.map((o) => o.j);
      const { perfil } = g.times[j.time].plano;
      const direto = 0.93 + 0.06 * (perfil.saidaLonga - perfil.saidaCurta);
      let melhor: { l: Leitura; m: Visto; x: number } | null = null;
      let longe: { l: Leitura; m: Visto; x: number } | null = null;
      for (const m of v.meus) {
        if (m.j === j || dist(P, m) < 7 || dist(P, m) > 58) continue;
        for (const l of this.passesPara(p.ponto, m, rivais, s)) {
          if (g.q(j.time, l.ponto).x < -LINHA + 6) continue;
          const x = l.chance + 0.002 * (m.x + LINHA) + r.float(0, 0.04);
          // Receber apertado na frente da própria área é pedir para perder a bola.
          const folga = Math.min(...rivais.map((o) => dist(o.corpo, l.ponto)));
          if (!l.alto && folga > 9 && l.chance > direto && (!melhor || x > melhor.x))
            melhor = { l, m, x };
          const no = l.chance + m.j.notas.cabeca * 0.4 + 0.006 * m.x;
          if (l.alto && m.x > -14 && (!longe || no > longe.x)) longe = { l, m, x: no };
        }
      }
      const vai = melhor ?? longe;
      if (vai) {
        j.intencao = {
          tipo: "passe",
          para: vai.m.j.i,
          ponto: vai.l.ponto,
          alto: vai.l.alto,
          cruza: false,
          frente: { x: vai.l.ponto.x - vai.m.j.corpo.x, y: vai.l.ponto.y - vai.m.j.corpo.y },
          rapidez: vai.l.rapidez,
        };
        return;
      }
    }
    if (!j.intencao) {
      const m = v.meus.filter((o) => o.j !== j).sort((a, b) => dist(P, a) - dist(P, b))[0]!;
      j.intencao = passe(m, m, dist(P, m) > 18);
    }
  }
}
