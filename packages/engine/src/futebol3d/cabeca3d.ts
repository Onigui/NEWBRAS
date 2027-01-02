/**
 * A cabeça dos jogadores da partida com corpo: o que fazer com a bola, onde ficar sem ela, quem
 * aperta, quem marca, o que o goleiro faz. Tudo é escolha; quem executa é o corpo, e nem sempre sai
 * como ele queria.
 *
 * As contas são no quadro de quem ataca: o gol adversário fica sempre em x positivo.
 */
import { alvoSemBola } from "../tempo-real/forma";
import { lugarNoBloco } from "./bloco3d";
import type { Controle } from "./controle3d";
import { armarZaga, type Zaga } from "./zaga3d";
import type { Parada } from "./arbitro3d";
import { LATERAL, LINHA, TRAVE, TRAVESSAO } from "./bola";
import {
  alcanceDaCabeca,
  alcanceDasMaos,
  caminhoDoSalto,
  encontroDoGoleiro,
  ondeDominar,
  queda,
  rivalNoAlto,
  saltando,
  type Disputa,
} from "./alto3d";
import { comEsp, nivel } from "./atributos3d";
import { prepararEfeito } from "./efeito3d";
import { outro, type Ordem, type Intencao, type Jogador3, type Jogo3D, type Lado } from "./jogo3d";
import { distribuirPapeis, type Lance, type Papel } from "./papeis3d";
import { chanceDoArremesso, quemSeOferece } from "./lateral3d";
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

interface Direta {
  em: number;
  vai: boolean;
}

interface Combinado {
  ate: number;
  dono: number;
  quem: Map<number, Lance>;
}
/**
 * Quanto do pique sobra com a bola no pé. É a condução de cada um que diz: o comum perde um quinto da
 * velocidade (é o que deixa o zagueiro alcançar), e o craque corre com ela quase como corre sem.
 */
const comABolaNoPe = (tecnica: number) => 0.78 + 0.2 * limita(tecnica, 0, 1) ** 2.6;
/** Quanto custa soltar a bola sem ter dominado, com tempo para jogar. */
const PRESSA = 0.12;
/** Quanto cada papel se afasta do ponto ideal para achar onde a bola chega (m). */
const PROCURA: Readonly<Record<Papel, number>> = {
  perto: 6,
  atras: 5,
  corredor: 5,
  largo: 5,
  entre: 7,
  area: 3.5,
};

interface Tabela {
  corre: number;
  com: number;
  /** Para onde ele corre, no quadro do time. */
  p: V2;
  ate: number;
}

/** O espaço que um jogador deixa para o companheiro (m). */
const ESPACO = 6;

export class Cabeca {
  private readonly visoes: [Visao | null, Visao | null] = [null, null];
  /** Quem aperta a bola em cada time (o de antes pesa, para não trocar a cada instante). */
  private aperta: [number, number] = [-1, -1];
  /** Quem vai junto na bola (a pressão pesada manda dois; a muito pesada, três). */
  private juntos: [number[], number[]] = [[], []];
  private cobre: [number, number] = [-1, -1];
  /** Quem faz o quê sem a bola em cada time, até quando vale. */
  private readonly papeis = [0, 1].map(() => ({
    ate: 0,
    dono: -1,
    quem: new Map<number, Lance>(),
  })) as [Combinado, Combinado];
  /** A última corrida nas costas da zaga: uma de cada vez, e quem corre sabe que é a dele. */
  private readonly correu: [number, number] = [-9, -9];
  private pensouMarcacao: [number, number] = [-9, -9];
  /** Quem está na marcação individual, e se os da frente fecham a saída do goleiro deles. */
  private individual: [number, number] = [-1, -1];
  /** Em quem o time estava apertando na última conta. */
  private readonly apertado: [number, number] = [-1, -1];
  /** O quanto quem tem a bola pode lançar agora, para cada time que defende (0 a 1). */
  private readonly livre: [number, number] = [0, 0];
  /** A linha de zaga de cada time, armada junta (`zaga3d.ts`). */
  private readonly zaga: [(Zaga & { em: number }) | null, (Zaga & { em: number }) | null] = [
    null,
    null,
  ];
  /** O que o goleiro leu do último chute de perto: a hora da batida e se caiu para o lado certo. */
  private readonly leu: [{ golpe: number; certo: boolean }, { golpe: number; certo: boolean }] = [
    { golpe: -99, certo: false },
    { golpe: -99, certo: false },
  ];
  /** Se o goleiro decidiu sair na bola que vem pelo alto. */
  private readonly saiu: [
    { bola: number; erro: number; vai: boolean },
    { bola: number; erro: number; vai: boolean },
  ] = [
    { bola: -1, erro: 0, vai: false },
    { bola: -1, erro: 0, vai: false },
  ];
  /** Quem deu o último passe de cada time. */
  deu: [number, number] = [-1, -1];
  /** Longe demais para apertar: o mais perto só acompanha, tapando o caminho. */
  private espreita: [boolean, boolean] = [false, false];
  private fechaSaida: [boolean, boolean] = [false, false];

  /** A tabela em andamento de cada time: quem tocou e correu, com quem, e para onde ele corre. */
  private readonly tabela: [Tabela | null, Tabela | null] = [null, null];

  constructor(private readonly jogo: Jogo3D) {}

  /** Tocou e foi: quem dá o passe curto corre para o espaço da frente, e o outro sabe que é para devolver. */
  pedirTabela(j: Jogador3, com: Jogador3, i: Extract<Intencao, { tipo: "passe" }>): boolean {
    const g = this.jogo;

    if (i.alto || i.cruza || com.goleiro || j.goleiro || j.vaga.posicao === "Z") return false;
    const p = g.q(j.time, j.corpo);
    const q = g.q(j.time, i.ponto);
    const d = dist(p, q);
    if (d < 5 || d > 19 || p.x < -18 || p.x > 40 || q.x < p.x - 4) return false;
    const v = this.visao(j.time);
    const rivais = v.deles.map((o) => o.j);
    const s = g.ataca[j.time];
    let melhor: V2 | null = null;
    let nota = 0.45;
    for (const y of [-8, -4, 0, 4, 8]) {
      const alvo = { x: p.x + 11, y: limita(p.y + y, -31, 31) };
      let perto = 9;
      for (const o of v.deles)
        if (!o.j.goleiro) perto = Math.min(perto, Math.hypot(o.x - alvo.x, o.y - alvo.y));
      const chance = chanceNoPonto(i.ponto, { x: alvo.x * s, y: alvo.y * s }, rivais);
      const x = chance * limita(perto / 5, 0, 1) + 0.6 * perigo(alvo);
      if (x > nota) {
        nota = x;
        melhor = alvo;
      }
    }
    if (!melhor) return false;
    this.tabela[j.time] = { corre: j.i, com: com.i, p: melhor, ate: g.t + 2.4 };
    return true;
  }

  /** A tabela que vale agora, se é com este jogador. */
  private naTabela(time: Lado, quem: "corre" | "com", i: number): Tabela | null {
    const a = this.tabela[time];
    return a && a[quem] === i && this.jogo.t < a.ate && this.jogo.posse === time ? a : null;
  }

  /** Quanto vale a bola num ponto para quem ataca, contando o campo que já ganhou. */
  valor(p: V2): number {
    const andou = limita((p.x + LINHA) / (2 * LINHA), 0, 1);
    // Com a bola no fundo do próprio campo o time não ganhou nada: quanto mais perto do gol, pior.
    const fundo = limita((-p.x - 18) / 30, 0, 1);
    return perigo(p) + 0.012 + 0.095 * andou ** 1.3 - 0.03 * fundo ** 1.4;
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
        return g.q(j.time, { x: meio ? -30 : -37, y: meio ? 0 : Math.sign(k) * -19 });
      }
    }
    const v = this.visao(j.time);
    const plano = g.times[j.time].plano;
    const { p: jeito } = j;
    const situacao = {
      fase,
      bola: { x: b.x + 52.5, y: b.y + 34 },
      linhaDoAdversario: v.linha + 52.5,
      bolaDescoberta: fase === "defesa" && this.bolaDescoberta(j.time),
      contraAtaque: plano.recuperou === 1,
      especiais: plano.tatica.especiais,
      gas: plano.gas,
    };
    const inst = plano.tatica.instrucoes;
    const vaga = plano.vaga(j, fase === "defesa");
    const pessoal = { id: j.id, p: jeito, t: g.t };
    const p = j.goleiro
      ? alvoSemBola(vaga, j.comp, inst, situacao, pessoal)
      : lugarNoBloco(vaga, plano.faixa(fase === "defesa"), j.comp, inst, situacao, pessoal);
    if (fase === "defesa") {
      // Quem fica na frente espera o contra-ataque no meio-campo.
      if (plano.ficaNaFrente(j)) p.x = Math.max(p.x, 64);
    } else if (plano.pivo === j) {
      // O pivô sai da linha da zaga e oferece as costas perto da bola, para segurar e servir.
      p.x = Math.min(p.x, Math.max(v.linha + 47, 58));
      p.y += (b.y + 34 - p.y) * 0.35;
    }
    if (fase === "ataque" && j.vaga.posicao === "Z") {
      // Com a bola lá na frente, a zaga não vai atrás do jogo: fica do lado do gol de quem eles deixaram
      // na frente, para a bola perdida não virar corrida sozinha.
      const frente = Math.min(...v.deles.map((o) => (o.j.goleiro ? 99 : o.x))) + 52.5;
      if (frente < 70) p.x = Math.min(p.x, Math.max(frente - 2, p.x - 6, 12));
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

  /**
   * O recuo é do goleiro: quem tocou não corre atrás do próprio passe nem tira a bola do pé dele. Só vai se
   * o rival chega antes do goleiro.
   */
  private deixaParaOGoleiro(time: Lado): boolean {
    const g = this.jogo;
    const gol = g.goleiroDe(time);
    if (!gol || gol.corpo.deitado) return false;
    const comEle = g.ultimo === gol.i && dist(gol.corpo, g.bola.p) < 2.4;
    if (g.destinatario !== gol.i && !comEle) return false;
    const deles = this.maisRapido(outro(time));
    return !deles || g.chegada[gol.i]!.t < g.chegada[deles.i]!.t;
  }

  /**
   * O adversário está com a bola livre e pode lançar nas costas da zaga. Uma vez furada a pressão, o time
   * recua por um tempo, em vez de subir e descer a cada toque.
   */
  private bolaDescoberta(time: Lado): boolean {
    const g = this.jogo;
    const u = g.jogadores[g.ultimo];
    if (!u || u.time === time || g.posse === time) {
      this.furou[time] = -9;
      return false;
    }
    const x = g.bola.p.x * g.ataca[time];
    if (x < -25 || x > 34) return false;
    if (g.destinatario < 0 && dist(u.corpo, g.bola.p) < 3 && g.pressao(u.corpo, u.time) < 0.25)
      this.furou[time] = g.t;
    return g.t - this.furou[time] < 1.6;
  }
  private readonly furou: [number, number] = [-9, -9];

  // ---------- quem joga na linha

  pensar(j: Jogador3) {
    const g = this.jogo;
    const ctl = g.controle?.time === j.time ? g.controle : null;
    const naMaoDela = ctl?.cursor === j.i;
    // Com a bola nossa, ela é de quem está na mão da pessoa: os outros não vão tirá-la dele.
    const meu = (ctl && g.posse === j.time && g.jogadores[ctl.cursor]) || this.maisRapido(j.time);
    const deles = this.maisRapido(outro(j.time));
    const minha = g.chegada[j.i]!;
    if (g.t < j.enganadoAte && !naMaoDela) {
      // No contrapé: o corpo ainda vai para onde ia.
      const c = j.corpo;
      j.intencao = null;
      const e = j.engana;
      c.irPara(
        { x: c.x + c.vx * 0.25 + e.x * 1.2, y: c.y + c.vy * 0.25 + e.y * 1.2 },
        0.34,
        g.bola.p,
      );
      return;
    }
    if (!naMaoDela && prepararEfeito(g, j, meu === j)) return;
    const d = g.disputa;
    j.sobe =
      !!d &&
      d.quem[j.time] === j.i &&
      (saltando(j) ||
        this.querDeCabeca(j, d) ||
        (d.dividida && (this.temQueTirar(j, d) || this.temQueCortar(j, d) || !ondeDominar(g, j))));
    if (d && j.sobe) {
      this.disputar(j, d);
      // A cabeçada é da pessoa: o que ela pediu, ou um toque para o lado em que ela aponta.
      const o = j.ordem;
      if (naMaoDela && o && ctl.conduzindo)
        j.intencao =
          (o.tipo !== "correr" && this.obedecer(j, o)) ||
          ({ tipo: "afastar", rumo: o.tipo === "correr" ? o.rumo : 0, ajeita: 6 } as const);
      return;
    }
    if (naMaoDela) {
      this.obedecerAoControle(j, ctl, deles, meu);
      return;
    }
    if (g.posse === j.time) {
      if (meu === j && !this.nossoGoleiroRepoe(j.time) && !this.deixaParaOGoleiro(j.time)) {
        if (g.t - g.ultimoEm > 0.12 || g.ultimo !== j.i) this.decidir(j);
        const i = j.intencao as Intencao | null;
        if (i?.tipo === "conduzir" && i.dribla !== undefined && g.ultimo === j.i)
          g.gingar(j, g.jogadores[i.dribla]!, i.rumo);
        this.irNaBola(j, minha.p);
        return;
      }
      j.intencao = null;
      this.desmarcar(j, meu);
      this.abrirCaminho(j, meu);
      return;
    }
    // Nas mãos do goleiro deles não há o que disputar: cada um volta para o seu lugar.
    if (g.naMao >= 0) {
      j.intencao = null;
      this.defender(j, null, null);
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
    j.intencao = null;
    this.defender(j, deles, meu);
  }

  /** Quem está na mão da pessoa: a alavanca e os botões mandam; sem eles, ele faz o básico sozinho. */
  private obedecerAoControle(
    j: Jogador3,
    ctl: Controle,
    deles: Jogador3 | null,
    meu: Jogador3 | null,
  ) {
    const g = this.jogo;
    const minha = g.chegada[j.i]!;
    const nossa = g.posse === j.time && !this.nossoGoleiroRepoe(j.time);
    const tDeles = deles ? g.chegada[deles.i]!.t : 9;
    const solta = g.naMao < 0 && !this.noPe(deles) && minha.t < tDeles - 0.03;
    if (
      (nossa && (j.goleiro || !this.deixaParaOGoleiro(j.time))) ||
      // Bola solta: ele vai nela sozinho, ou a domina quando a pessoa o leva até ela.
      (solta && (!ctl.conduzindo || dist(j.corpo, g.bola.p) < 2.6))
    ) {
      const o = j.ordem;
      j.intencao = o && this.obedecer(j, o);
      const adiantou =
        g.foiNaFrente(j) || (g.ultimo === j.i && g.bola.p.z < 0.5 && dist(j.corpo, g.bola.p) > 1.5);
      if (adiantou && o?.tipo === "correr" && ctl.conduzindo) this.buscarNaFrente(j, o.rumo);
      else if (!g.levaNaMao(j)) this.irNaBola(j, minha.p);
      return;
    }
    j.intencao = null;
    if (ctl.andarSemBola(j)) return;
    if (ctl.cercando) this.aperta[j.time] = j.i;
    this.defender(j, g.naMao >= 0 ? null : deles, g.naMao >= 0 ? null : meu);
  }

  /** Jogou a bola na frente: corre solto até ela, no pique, pelo caminho mais curto. */
  private buscarNaFrente(j: Jogador3, rumo: number) {
    const g = this.jogo;
    const c = j.corpo;
    const onde = g.chegada[j.i]!.p;
    const d = dist(c, onde);
    // Se a pessoa aponta para outro lado, ela não quer a bola: o corpo obedece.
    if (Math.abs(volta(rumoDe(onde.x - c.x, onde.y - c.y) - rumo)) > 1.3 && d > 2.5) {
      const f = doRumo(rumo);
      c.quer = { x: f.x * c.fisico.maxima * 0.7, y: f.y * c.fisico.maxima * 0.7 };
    } else
      c.quer = {
        x: ((onde.x - c.x) / (d || 1)) * c.fisico.maxima,
        y: ((onde.y - c.y) / (d || 1)) * c.fisico.maxima,
      };
    c.olhar = null;
  }

  /** Sozinho na bola alta: de cabeça só no gol deles ou para tirar da própria área; senão, domina. */
  private querDeCabeca(j: Jogador3, d: Disputa): boolean {
    const p = this.jogo.q(j.time, d.ponto);
    if (p.x > 38 && Math.abs(p.y) < 13) {
      // Sozinho na área e sem estar em cima do gol, ele tem tempo de matar no peito e bater.
      const folga = this.quandoChegam(this.visao(j.time), d.ponto) - (d.em - this.jogo.t);
      return dist(p, GOL) < 8.5 || folga < 0.55;
    }
    // Na própria área, com alguém deles chegando; sossegado, ele mata no peito e sai jogando.
    return p.x < -34 && Math.abs(p.y) < 18 && this.quandoChegam(this.visao(j.time), d.ponto) < 1.5;
  }

  /** Perto do próprio gol, com alguém deles chegando, não se inventa: tira de cabeça. */
  private temQueTirar(j: Jogador3, d: Disputa): boolean {
    const p = this.jogo.q(j.time, d.ponto);
    return p.x < -26 && Math.abs(p.y) < 24;
  }

  /** O lançamento é deles e o rival está ali para receber: quem marca sobe e corta. */
  private temQueCortar(j: Jogador3, d: Disputa): boolean {
    const g = this.jogo;
    const o = g.jogadores[d.quem[outro(j.time)]];
    return (
      g.posse !== j.time &&
      !!o &&
      !(j.escora && j.escoraEm === g.ultimoEm) &&
      dist(o.corpo, d.ponto) < 5
    );
  }

  /** Sobe para a bola: chega na hora do salto, com embalo, sabendo o que fazer com ela. */
  private disputar(j: Jogador3, d: Disputa) {
    const g = this.jogo;
    const p = g.q(j.time, d.ponto);
    const s = g.ataca[j.time];
    const aoGol = dist(p, GOL);
    if (aoGol < 12.5 && Math.abs(p.y) < 11) {
      const alvo = this.ondeChutar(j, p);
      j.intencao = { tipo: "chute", alvo: { ...alvo, z: Math.min(alvo.z, 1.2) } };
    } else if (aoGol < 24 || (j.intencao?.tipo !== "passe" && j.intencao?.tipo !== "afastar")) {
      // De cabeça para o companheiro livre por perto; sem ninguém (ou na própria área), para longe.
      const passe = p.x > -34 ? this.outroPasse(j, rumoDe(s, 0), 2.2, d.ponto, 3, 15) : null;
      // No ataque, escora para quem entra ou cabeceia no gol; tirar dali é coisa de quem defende.
      j.intencao =
        passe && passe.chance! > (aoGol < 24 ? 0.4 : 0.6)
          ? passe
          : aoGol < 14
            ? { tipo: "chute", alvo: { ...this.ondeChutar(j, p), z: 1 } }
            : p.x > -12
              ? // Longe do gol não adianta cabecear para a frente: ajeita no chão e continua a jogada.
                { tipo: "afastar", rumo: g.ladoDoDesarme(j, 5), ajeita: 5 }
              : { tipo: "afastar", rumo: this.ladoDoChutao(j, d.ponto, 14) };
    }
    const c = j.corpo;
    const { p: vai, v } = caminhoDoSalto(g, j, d);
    c.irPara(vai, limita(v / c.fisico.maxima, 0.2, 1), g.bola.p);
  }

  /** Quem do time chega primeiro na bola (quem recebe o passe, ou já está com ela, tem a preferência). */
  maisRapido(time: Lado): Jogador3 | null {
    const g = this.jogo;
    let m: Jogador3 | null = null;
    let menor = Infinity;
    for (const j of g.jogadores) {
      if (j.time !== time || j.goleiro || !j.ativo) continue;
      let v = g.chegada[j.i]!.t;
      if (j.i === g.destinatario) v -= 0.8;
      if (j.i === g.ultimo && dist(j.corpo, g.bola.p) < 4.5) v -= 0.5;
      if (g.arbitro.cobrou === j.i) v += 5;
      // Impedido, ele deixa para outro (se percebeu).
      // (Quem arrancou para receber quase nunca percebe: vai nela, e o bandeira levanta.)
      if (g.arbitro.estaImpedido(j))
        v += (0.4 + 2.5 * j.notas.visao) * (j.i === g.destinatario ? 0.15 : 1);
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
    const { parada } = g.arbitro;
    if (g.ultimo === j.i && dist(c, b.p) < 3.2 && b.p.z < 0.6 && !parada) {
      // A bola é dele: acompanha, sem passar dela. A passada sai da distância até a bola na frente do
      // pé; com a bola do lado ou atrás, freia e volta nela, em vez de seguir correndo.
      const corre = Math.hypot(b.v.x, b.v.y);
      const vai = c.velocidade > 1 ? { x: c.vx / c.velocidade, y: c.vy / c.velocidade } : null;
      const naFrente = vai ? (b.p.x - c.x) * vai.x + (b.p.y - c.y) * vai.y : dist(c, b.p);
      const alvo = b.prever(naFrente > 0.25 ? 0.3 : 0.12);
      const dx = alvo.x - c.x;
      const dy = alvo.y - c.y;
      const n = Math.hypot(dx, dy) || 1;
      const quer = i?.tipo === "conduzir" ? 0.5 : 0.35;
      const v = limita(
        corre + (naFrente - quer) * (naFrente > quer ? 3.2 : 5),
        naFrente > 0.25 ? 0.9 : 0.4,
        c.fisico.maxima * (comABolaNoPe(j.notas.tecnica) + 0.05),
      );
      const anda = naFrente > 0.1 ? v : Math.max(1.6, Math.min(v, 1 + n * 2));
      c.quer = { x: (dx / n) * anda, y: (dy / n) * anda };
      c.olhar = null;
      return;
    }
    const em = g.chegada[j.i]?.t ?? 0;
    // Bola pelo alto: acerta a corrida para chegar junto com ela, em vez de passar do ponto e frear.
    if (b.p.z > 1.3 && em > 0.35 && d > 0.6) {
      const ritmo = d / Math.max(0.1, em);
      c.irPara(p, limita(ritmo / c.fisico.maxima, 0.3, 1), b.p);
    } else if (d < 1.2 && em > 0.45) c.irPara(p, 0.6, this.corpoAberto(j, em));
    else c.irPara({ x: p.x + (p.x - c.x) * 0.3, y: p.y + (p.y - c.y) * 0.3 }, 1);
  }

  /**
   * Para onde olha quem espera o passe: meio de lado, vendo a bola e o campo, para já sair jogando. Com o
   * marcador nas costas, fica de frente para a bola e a protege.
   */
  private corpoAberto(j: Jogador3, falta: number): V2 {
    const g = this.jogo;
    const b = g.bola.p;
    const c = j.corpo;
    const o = g.maisPertoDe(j);
    if (g.destinatario !== j.i || falta > 1.4 || (o && dist(o.corpo, c) < 2.2)) return b;
    const daBola = rumoDe(b.x - c.x, b.y - c.y);
    const doGol = rumoDe(g.ataca[j.time] * LINHA - c.x, -c.y * 0.5);
    const abre = limita(volta(doGol - daBola), -1, 1) * (0.35 + 0.5 * j.notas.visao);
    const f = doRumo(daBola + abre);
    return { x: c.x + f.x * 10, y: c.y + f.y * 10 };
  }

  /** O que fazer com a bola: compara chutar, cada passe, cada caminho para conduzir e tirar dali. */
  decidir(j: Jogador3, parada = false) {
    const g = this.jogo;
    if (j.ordem) {
      const i = this.obedecer(j, j.ordem);
      if (i) {
        j.intencao = i;
        return;
      }
    }
    const n = j.notas;
    const v = this.visao(j.time);
    const s = g.ataca[j.time];
    const onde = parada ? g.bola.p : g.chegada[j.i]!.p;
    const p = { x: onde.x * s, y: onde.y * s };
    const aperto = g.pressao(onde, j.time);
    // Todo profissional entende o jogo: a visão ruim atrapalha a leitura fina, não o juízo. O que falta
    // de técnica já entra na conta de cada jogada, e quem é limitado escolhe o simples.
    const erro = (1 - n.visao) * 0.12 + 0.02;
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
    // A noção de perigo: o lugar (perto do próprio gol, e mais ainda no meio) e quanto tempo falta para
    // o rival chegar nele. Com os dois altos, não se inventa: ou sai limpo, ou tira dali.
    const zona = this.zonaDePerigo(p);
    const chegam = parada
      ? 9
      : this.quandoChegam(v, onde) - (g.ultimo === j.i ? 0 : g.chegada[j.i]!.t);
    const alarme = zona * limita((0.85 - chegam) / 0.6, 0, 1);
    const perder = this.custoDePerder(p) * risco * (1 + 1.5 * alarme);
    // Daqui, a posse já vale alguma coisa: só troca por algo melhor.
    let melhor: Intencao | null = null;
    let valor = -Infinity;
    const antes = j.intencao;
    // Decidiu, vai: na primeira meia dúzia de passos quase nada o faz mudar; depois, olha de novo.
    const firme = g.t - j.ideiaEm < 0.6 ? 0.6 : 0.24;
    const opcao = (u: number, i: Intencao) => {
      // O que ele já ia fazer tem vantagem: só muda de ideia por algo bem melhor.
      const mesma =
        antes?.tipo === i.tipo &&
        (i.tipo !== "passe" || (antes.tipo === "passe" && antes.para === i.para)) &&
        (i.tipo !== "conduzir" ||
          (antes.tipo === "conduzir" && Math.abs(volta(antes.rumo - i.rumo)) < 0.45));
      const x =
        u +
        Math.abs(u) * erro * this.palpite(j, i.tipo) +
        (mesma ? 0.004 + Math.abs(u) * firme : 0);
      if (x > valor) {
        valor = x;
        melhor = i;
      }
    };
    // Sozinho na cara do gol, ele não se livra da bola de longe: chega perto antes de bater. Até a
    // zaga encostar ou o goleiro crescer na frente dele.
    const d = dist(p, GOL);
    let caminho = 0;
    let cresce = 0;
    if (!parada && p.x > 8 && d > 10 && d < 45) {
      const ate = { x: p.x + ((GOL.x - p.x) / d) * 6, y: p.y + ((GOL.y - p.y) / d) * 6 };
      let folga = 9;
      const levaAte = 6 / Math.max(5.5, j.corpo.velocidade);
      for (const o of v.deles) {
        const chegaEm = o.j.corpo.tempoAte({ x: ate.x * s, y: ate.y * s });
        // Quem vem atrás só conta se alcançar a corrida dele antes desses 6 m.
        if (!o.j.goleiro) folga = Math.min(folga, chegaEm - levaAte);
        else {
          folga = Math.min(folga, (dist(o, p) - 6.5) / 4);
          // Goleiro em cima: é agora.
          if (d < 20) cresce = limita((8.5 - dist(o, p)) / 3, 0, 1);
        }
      }
      caminho = limita(folga / 0.3, 0, 1);
    }
    // Chutar.
    if (d < 32) {
      let tapado = 0;
      for (const o of v.deles)
        if (!o.j.goleiro) tapado += this.naFrente(p, GOL, o, 0.55 + d * 0.012);
      const ch = mistura(n.chute, n.longe, limita((d - 14) / 12, 0, 1));
      const posseEm = g.t - g.posseEm;
      const ansia =
        (2.4 + limita((posseEm - 14) / 20, 0, 0.6) + 0.25 * ch) *
        // De longe quase nada entra: só o bom chutador, ou quem não acha mais o que fazer, arrisca.
        mistura(1, 0.2 + 0.55 * n.longe ** 2, limita((d - 20) / 7, 0, 1)) *
        mistura(1, j.comp.chute, 0.6) *
        plano.chuteDeFora(j, d) *
        (0.8 + 0.4 * j.p.egoismo);
      const x =
        chanceDeGol(p) *
        (0.62 + 0.62 * ch) *
        Math.exp(-0.75 * tapado) *
        ansia *
        (1 - 0.94 * caminho) *
        (1 + 0.6 * cresce);
      // De longe, com tempo para armar a perna, quem tem a bomba solta a pancada.
      const pancada =
        d > 17 &&
        n.potencia + 0.1 * nivel(j, "bomba") > 0.85 &&
        !v.deles.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 3.2);
      opcao(x, {
        tipo: "chute",
        alvo: this.ondeChutar(j, p),
        ...(pancada && { jeito: "super" as const }),
      });
    }
    // Passar: quanto vale lá, vezes a chance de chegar, menos o preço de perder no caminho. Ele
    // imagina a bola rolando e quem chegaria antes (veja `passe3d.ts`).
    const deles = v.deles.map((o) => o.j);
    // De primeira, com a bola vindo, sai menos certo do que depois de dominar.
    const primeira =
      !parada && g.ultimo !== j.i
        ? limita(Math.hypot(g.bola.v.x - j.corpo.vx, g.bola.v.y - j.corpo.vy) / 14, 0, 1) *
          (0.45 - 0.15 * n.tecnica - 0.15 * n.passe)
        : 0;
    const tabela = parada ? null : this.naTabela(j.time, "com", j.i);
    const respiroAqui = this.respiro(v, p);
    const naArea = v.meus.filter((m) => m.j !== j && m.x > 34 && Math.abs(m.y) < 18).length;
    // Com tempo, ninguém se livra da bola: domina, levanta a cabeça e deixa os outros aparecerem. O
    // passe apressado só se paga apertado ou quando a jogada está ali.
    const pausa = parada ? 0 : plano.pausa(j);
    const comEla = g.ultimo === j.i ? g.t - g.donoDesde : 0;
    // Dois ou três fechando o caminho: não é hora de ir, é de voltar, abrir ou virar o jogo.
    const longeDaArea = 1 - 0.75 * limita((p.x - 27) / 8, 0, 1);
    // Só com a defesa deles montada: no contra-ataque, com dois ou três para trás, é hora de ir.
    const montada = limita(
      (v.deles.filter((o) => !o.j.goleiro && !o.j.corpo.deitado && o.x > p.x + 1).length - 2.5) / 2,
      0,
      1,
    );
    const fechou = parada
      ? 0
      : montada *
        longeDaArea *
        limita(
          (this.quantosNoCaminho(v, p, doRumo(rumoDe(GOL.x - p.x, GOL.y - p.y))) - 1.15) / 1,
          0,
          1,
        );
    const pressa =
      (1 - 0.7 * fechou) *
      limita(1 - comEla / Math.max(0.01, pausa), 0, 1) ** 0.6 *
      limita((chegam - 0.32) / 0.4, 0, 1) *
      // Na frente do próprio gol, com alguém vindo, não é lugar de pensar.
      (1 - zona * limita((1.5 - chegam) / 0.4, 0, 1));
    const olha = parada ? null : volta(j.corpo.frente);
    const tipoDaParada = parada ? g.arbitro.parada?.tipo : undefined;
    const valeImpedimento =
      tipoDaParada !== "meta" && tipoDaParada !== "lateral" && tipoDaParada !== "escanteio";
    for (const m of v.meus) {
      if (m.j === j || g.arbitro.cobrou === m.j.i || m.j.corpo.deitado) continue;
      // Impedido ele não procura; mas quem tem pouca visão às vezes não percebe que o outro passou.
      // Até o pé bater na bola quem corre avança mais uns passos: ele conta com isso.
      if (
        valeImpedimento &&
        m.x > 0 &&
        m.x + 0.1 + Math.max(0, m.vx) * 0.2 > v.linha + (m.vx > 3 ? 2.4 : 1) * (1 - n.visao)
      )
        continue;
      const reto = dist(p, m);
      if (reto < 3.5 || reto > 48) continue;
      // Recuo para o goleiro só com ele sossegado: com atacante perto dele, é entregar o gol.
      if (m.j.goleiro && deles.some((o) => dist(o.corpo, m.j.corpo) < 10)) continue;
      // Quem está de costas para o companheiro precisa virar antes, e nisso o campo muda.
      const vira =
        olha === null
          ? 0
          : Math.max(0, Math.abs(volta(rumoDe(m.x * s - onde.x, m.y * s - onde.y) - olha)) - 0.7);
      const leitura = this.palpite(j, `p${m.j.i}`) * (0.03 + 0.2 * (1 - n.visao));
      // Até o pé bater na bola passa um tempo, e mais ainda para quem precisa virar.
      const demora = parada ? 0 : 0.22 + 0.2 * Math.min(vira, 1.2);
      for (const l of this.passesPara(onde, m, deles, s, demora, n.passe)) {
        const ponto = { x: l.ponto.x * s, y: l.ponto.y * s };
        const dp = dist(p, ponto);
        if (dp < 3 || dp > 48 || Math.abs(ponto.x) > LINHA - 1.5 || Math.abs(ponto.y) > 32.5)
          continue;
        // Na frente da área deles, o passe difícil é o que decide o jogo.
        const decide =
          limita((ponto.x - 16) / 12, 0, 1) * limita((22 - Math.abs(ponto.y)) / 8, 0, 1);
        const cruza =
          p.x > (plano.tem("cruzar-cedo") ? 12 : 30) &&
          Math.abs(p.y) > 12 &&
          ponto.x > (plano.tem("cruzar-cedo") ? 32 : 38) &&
          Math.abs(ponto.y) < 11;
        const qualidade = cruza ? n.cruzamento : dp > 24 ? n.lancamento : n.passe;
        const espaco = l.k > 0 && ponto.x > v.linha - 2 && ponto.x > p.x + 6;
        // O erro do pé: quanto mais longe, mais a bola se afasta do companheiro.
        const desvio =
          (0.012 + 0.17 * Math.max(0, 1 - qualidade) ** 1.25 + 0.018 * aperto) *
          plano.capricho(p, dp) *
          dp;
        // No cruzamento ninguém espera sobrar sozinho: conta quem ganha a bola no alto.
        const noAlto = cruza && l.alto ? this.ganhaNoAlto(m, v, ponto) : 0;
        const chega = limita(
          Math.max(l.chance, noAlto, m.j === pivo ? 0.62 : 0) *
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
        // Quem recebe com tempo joga de cabeça erguida; quem recebe cercado devolve o problema. É o que
        // tira a bola do lado cheio e leva para o lado vazio.
        const tempo = this.respiro(v, ponto) - respiroAqui;
        // Devolver na hora para quem acabou de dar a bola só se ele estiver mesmo melhor.
        // A devolução da tabela é na hora, na frente de quem tocou e correu.
        const daTabela = tabela?.corre === m.j.i && ponto.x > p.x - 2;
        const devolve =
          !daTabela && m.j.i === this.deu[j.time] && g.t - g.donoDesde < 1.6 && tempo < 0.25;
        const cruzar = cruza
          ? // De cabeça entra bem menos do que de pé.
            1.45 *
            (l.alto ? 0.3 * mistura(0.6, 1, limita((naArea - 1) / 2, 0, 1)) : 1.35) *
            j.comp.cruza *
            f.cruzamento *
            (plano.tem("cruzar-cedo") ? 1.3 : 1) *
            (1 - 0.8 * this.daMaoDele(g.goleiroDe(outro(j.time)), ponto))
          : 1;
        const fundo = espaco
          ? mistura(1, j.comp.profundidade * m.j.comp.alvoProfundidade * f.profundidade, 0.35) *
            1.5 *
            costas *
            // Enxergar a corrida nas costas da zaga é o que separa o armador dos outros.
            (0.6 + 0.5 * n.visao)
          : 1;
        // Quem recebe pode seguir? O passe para quem está marcado vale só o lugar; para quem tem campo, a jogada.
        const segue =
          cruza || m.j.goleiro || l.chance < 0.35
            ? 0
            : this.depoisDali(v, ponto, l.tempo, m.j.corpo.fisico.maxima, s);
        const x =
          vale *
            (la(ponto) * cruzar * fundo * goleiro +
              segura +
              0.55 * segue * vertical +
              (cruza ? 0 : (0.022 + 0.012 * giro) * tempo) +
              (daTabela ? 0.09 * limita((l.chance - 0.45) / 0.3, 0, 1) : 0) -
              (devolve ? 0.008 : 0) +
              (cruza || l.chance < 0.7
                ? 0
                : fechou *
                  limita((l.chance - 0.7) / 0.15, 0, 1) *
                  (0.012 +
                    0.03 * Math.max(0, tempo) +
                    // Virar o jogo: o lado de lá está vazio porque eles vieram para cá.
                    0.02 * limita((Math.abs(ponto.y - p.y) - 16) / 10, 0, 1) * livre)) +
              // Apertado lá atrás e com o goleiro sossegado, voltar nele é a saída mais simples.
              (m.j.goleiro ? 0.024 * limita((-p.x - 10) / 16, 0, 1) * (0.4 + aperto) : 0) +
              // O craque do time é procurado: com ele na bola, tudo pode acontecer.
              0.026 * m.j.destaque * limita((ponto.x + 25) / 25, 0.2, 1) * (0.5 + 0.5 * livre) +
              plano.pesoDoPasse(p, ponto, dp, m.j, pivo, espaco)) -
          (1 - vale) *
            risco *
            // A bola que sobra na área também é perigo para eles: errar o cruzamento custa pouco.
            (cruza ? 0.25 : 1) *
            (1 + 0.8 * zona) *
            (0.012 + this.custoDePerder({ x: mistura(p.x, ponto.x, 0.6), y: ponto.y })) -
          // Tocar para quem está apertado na frente do próprio gol só passa o problema adiante; e com o
          // rival chegando, passe que não é certo vira chute dele.
          0.07 * this.zonaDePerigo(ponto) * limita(0.45 - this.respiro(v, ponto), 0, 0.45) -
          0.4 * alarme * limita(0.92 - l.chance, 0, 0.5) -
          // Passe duvidoso quase nunca compensa: melhor levar, segurar ou achar outro.
          (parada || cruza
            ? 0
            : 0.17 * limita(0.87 - l.chance, 0, 0.4) * (espaco ? 0.6 : 1) * (1 - 0.7 * decide)) -
          PRESSA * (daTabela ? 0 : pressa) * (1 - limita((la(ponto) - aqui) / 0.09, 0, 0.9));
        // Bola parada é chance de jogar para a frente, com todo mundo no lugar.
        const adiante = parada ? 0.0012 * limita(ponto.x - p.x, -14, 18) : 0;
        opcao(x * mistura(1, j.comp.passe, 0.4) + adiante, {
          tipo: "passe",
          para: m.j.i,
          ponto: l.ponto,
          // Cruzamento também é o rasteiro para trás, quando ele passa.
          alto: l.alto || (cruza && l.chance < 0.4),
          cruza,
          rapidez: l.rapidez,
          frente: l.frente,
          chance: l.chance,
        });
      }
    }
    if (parada && melhor) {
      j.intencao = melhor;
      return;
    }
    // Conduzir: em cada direção e em cada passo (levar devagar, trotar, disparar), quem chegaria na
    // bola antes dele? Devagar ele leva a bola colada; correndo, só onde há campo.
    const drible =
      mistura(1, j.comp.drible * f.drible * (0.55 + 0.9 * j.p.ousadia), 0.45) *
      (0.85 + 0.3 * n.drible + 0.08 * nivel(j, "drible"));
    const andamento = plano.recuperou === 1 ? 1.05 : 1 + 0.07 * plano.tatica.instrucoes.ritmo;
    const aoGol = rumoDe(GOL.x - p.x, GOL.y - p.y);
    const c = j.corpo;
    const frente =
      c.velocidade > 1.5 ? rumoDe(c.vx * s, c.vy * s) : volta(c.frente + (s < 0 ? Math.PI : 0));
    // Prender a bola tem preço: a cada segundo os rivais se arrumam e chegam.
    const prende = g.ultimo === j.i ? limita((g.t - g.donoDesde - 0.7) / 1.6, 0, 1.6) : 0;
    // Rodar com a bola sem sair do lugar cansa e não leva a nada.
    const enrola =
      g.ultimo === j.i ? limita((g.t - g.donoDesde - 2.2 + 1.8 * alarme) / 3, 0, 1.5) : 0;
    const sozinho = limita((-p.x - 22) / 14, 0, 1) * limita((chegam - 0.8) / 0.6, 0, 1);
    // O campo aberto: até onde dá para levar a bola em cada direção antes de alguém chegar, e o que ele
    // ganha indo até lá. É o que faz quem achou o buraco seguir nele em vez de tocar para o lado.
    const pique = c.fisico.maxima * comABolaNoPe(n.tecnica);
    const abertas = Array.from({ length: 15 }, (_, i) => {
      const f = doRumo(aoGol + (i - 7) * 0.42);
      if (Math.abs(i - 7) > 4 || p.x < -30) return { sobra: 0, ganha: 0 };
      const atraso = 0.1 + 0.16 * Math.abs(volta(aoGol + (i - 7) * 0.42 - frente));
      let ate = 0;
      for (let t = 0.3; t <= 2.4; t += 0.3) {
        const x = p.x + f.x * pique * 0.92 * t;
        const y = p.y + f.y * pique * 0.92 * t;
        if (x > LINHA - 5 || Math.abs(y) > 32) break;
        const alvo = { x: x * s, y: y * s };
        if (
          v.deles.some(
            (o) =>
              !o.j.corpo.deitado &&
              Math.hypot(o.x - x, o.y - y) < 12 &&
              o.j.corpo.tempoAte(alvo) < t + atraso - 0.05,
          )
        )
          break;
        ate = pique * 0.92 * t;
      }
      const q = { x: p.x + f.x * ate, y: p.y + f.y * ate };
      return {
        sobra: limita((ate - 5) / 7, 0, 1),
        ganha: ate > 5 ? Math.max(0, la(q) - aqui) : 0,
      };
    });
    // Com a cabeça erguida ele também pode só segurar a bola no pé e esperar alguém aparecer.
    const passos = [0.8, 2.6, 5, c.fisico.maxima * comABolaNoPe(n.tecnica)];
    // No próprio campo não se leva a bola para trás: ou segura, ou toca. Só gira quem está cercado.
    const recua =
      (0.012 + 0.03 * limita((-p.x - 5) / 25, 0, 1)) *
      limita(1 - p.x / 20, 0, 1) *
      (1 - 0.7 * fechou);
    for (let k = -7; k <= 7; k++) {
      const rumo = aoGol + k * 0.42;
      const f_ = doRumo(rumo);
      const aberta = abertas[k + 7]!;
      const vira = Math.abs(volta(rumo - frente));
      // Um na frente é um contra um; dois ou mais, muro.
      // (Na entrada da área todo mundo está na frente: ali vale tentar.)
      const muro = longeDaArea * Math.max(0, this.quantosNoCaminho(v, p, f_) - 1.7 + 0.4 * montada);
      const passaMuro = 1 / (1 + 1.6 * muro);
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
        const largada =
          0.12 + (0.14 + 0.025 * c.velocidade) * vira + 0.05 * Math.max(0, rapidez - c.velocidade);
        let sobra = 9;
        for (let t = 0.25; t <= 1.2; t += 0.31) {
          const onde = { x: (p.x + f_.x * rapidez * t) * s, y: (p.y + f_.y * rapidez * t) * s };
          for (const o of v.deles) {
            if (Math.abs(o.x - p.x) > 16 || Math.abs(o.y - p.y) > 16 || o.j.corpo.deitado) continue;
            sobra = Math.min(sobra, o.j.corpo.tempoAte(onde) - (t + largada) * 0.8);
          }
        }
        const sai = limita(1 / (1 + Math.exp(-(sobra + 0.06) / 0.12)), 0.03, 1);
        // Ter gente perto não é perder a bola: quem conduz bem protege e segue. Sem este piso ele se
        // via desarmado em quase toda corrida e se livrava da bola com o campo aberto.
        const protege = 0.3 * (0.5 + 0.5 * n.tecnica) * passaMuro;
        const mantem =
          (protege + (1 - protege) * sai) *
          (0.87 + 0.12 * n.tecnica) *
          // No pique a bola fica mais solta.
          (1 - 0.036 * (1.4 - n.tecnica) * Math.max(0, rapidez - 3)) *
          // Virar em velocidade custa: a bola escapa do pé e o corpo demora a ir atrás.
          (1 -
            limita((0.03 + 0.024 * c.velocidade * (1.15 - 0.4 * c.fisico.agil)) * vira, 0, 0.75)) *
          (1 - 0.12 * aperto);
        // Partir para cima de quem está na frente: o ousado e o driblador gostam; os outros, não.
        const encara = sobra < 0.15 ? drible * passaMuro : 1;
        // Disparar é para a frente ou para sair de perto de alguém; para trás, ninguém dispara.
        if (rapidez > 6 && f_.x < 0.1 && p.x < 25) continue;
        if (rapidez < 1 && (k !== 0 || aperto > 0.35)) continue;
        const x =
          (mantem *
            (la(q) * encara -
              recua * Math.max(0, -f_.x) * (0.4 + 0.12 * rapidez) +
              // Sozinho lá atrás, ele não fica plantado: leva a bola para a frente até alguém sair nele.
              0.02 * sozinho * f_.x * limita(rapidez / 3, 0, 1) +
              // O buraco está aberto: vale o lugar aonde ele chega, não só o próximo passo.
              aberta.ganha *
                aberta.sobra *
                limita(rapidez / 7, 0, 1) *
                (0.6 + 0.4 * n.visao) *
                passaMuro -
              // Quem insiste contra o muro perde a bola ou apanha: a cada segundo vale menos.
              (0.012 + 0.01 * montada + 0.02 * prende) * muro * limita(rapidez / 4, 0, 1) -
              // Embalado e sem ninguém por perto, ele não freia à toa.
              0.0035 * Math.max(0, c.velocidade - 1 - rapidez) * limita(sobra * 1.5, 0, 1) +
              // Na cara do gol, vai direto e rápido, antes que a zaga volte.
              0.05 * caminho * Math.cos(k * 0.42) * (rapidez / 8) -
              0.055 * prende * longeDaArea * limita(1.3 - sobra, 0.15, 1) -
              0.016 * enrola * limita(0.6 - f_.x, 0, 1)) +
            corta * (rapidez > 3 ? 1 : 0.4) -
            (1 - mantem) * perder -
            0.035 * alarme * (1 - mantem * limita(f_.x + 0.5, 0, 1))) *
          mistura(1, j.comp.conduz * f.conducao, 0.5);
        opcao(x, {
          tipo: "conduzir",
          rumo: volta(rumo + (s < 0 ? Math.PI : 0)),
          rapidez: rapidez * andamento,
          mantem,
        });
      }
    }
    // Partir para cima de quem está na frente: quem dribla sabe que passa, e escolhe o lado do espaço.
    const naCara = v.deles
      .filter((o) => {
        const d = dist(o, p);
        return (
          !o.j.goleiro &&
          !o.j.corpo.deitado &&
          d > 1 &&
          d < 3.4 &&
          Math.abs(volta(rumoDe(o.x - p.x, o.y - p.y) - aoGol)) < 1
        );
      })
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (naCara && g.ultimo === j.i && g.t - j.driblouEm > 1.1 && p.x > -20) {
      const passa = g.chanceDoDrible(j, naCara.j);
      const doRival = rumoDe(naCara.x - p.x, naCara.y - p.y);
      for (const lado of [-1, 1]) {
        const rumo = doRival + lado * 0.75;
        const f_ = doRumo(rumo);
        const q = { x: p.x + f_.x * 7.5, y: p.y + f_.y * 7.5 };
        if (Math.abs(q.y) > 32.5 || q.x > LINHA - 1) continue;
        // Depois dele, há campo? A cobertura conta.
        let cobre = 9;
        for (const o of v.deles)
          if (o !== naCara && !o.j.goleiro) cobre = Math.min(cobre, dist(o, q));
        const campo = limita((cobre - 1.5) / 5, 0, 1);
        const muro = longeDaArea * Math.max(0, this.quantosNoCaminho(v, p, f_) - 1.7);
        const x =
          -0.05 * muro +
          (passa * (la(q) * (1.15 + 0.5 * campo) + 0.018 * campo + 0.07 * j.destaque) -
            (1 - passa) * perder * 1.25) *
            mistura(1, drible, 0.7);
        opcao(x, {
          tipo: "conduzir",
          rumo: volta(rumo + (s < 0 ? Math.PI : 0)),
          rapidez: c.fisico.maxima * comABolaNoPe(n.tecnica),
          mantem: passa,
          dribla: naCara.j.i,
        });
      }
    }
    // Proteger: com o marcador colado, ele põe o corpo entre o rival e a bola, leva devagar para o outro
    // lado e espera alguém aparecer, em vez de correr para cima dele.
    const colado = v.deles
      .filter((o) => !o.j.goleiro && !o.j.corpo.deitado && dist(o, p) < 2.4)
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (colado && g.ultimo === j.i && p.x > -30) {
      const eu = comEsp(j, 0.5 * n.forca + 0.5 * n.tecnica, "protegeABola", colado.j);
      const ele = comEsp(
        colado.j,
        0.5 * colado.j.notas.forca + 0.5 * colado.j.notas.desarme,
        "trombador",
        j,
      );
      let outroVem = 9;
      for (const o of v.deles)
        if (o !== colado && !o.j.goleiro) outroVem = Math.min(outroVem, dist(o, p));
      const segura =
        limita(0.76 + 0.6 * (eu - ele), 0.3, 0.94) *
        (1 - 0.45 * limita((4 - outroVem) / 2.5, 0, 1));
      const foge = rumoDe(p.x - colado.x, p.y - colado.y);
      const espera = limita((comEla - 2) / 2, 0, 1.5);
      for (const k of [-1.1, -0.5, 0, 0.5, 1.1]) {
        const f_ = doRumo(foge + k);
        const q = { x: p.x + f_.x * 1.8, y: p.y + f_.y * 1.8 };
        if (Math.abs(q.y) > 32.5 || Math.abs(q.x) > LINHA - 1.5) continue;
        const mantem =
          segura * (1 - 0.1 * Math.abs(k)) * (1 - 0.04 * Math.abs(volta(foge + k - frente)));
        opcao(mantem * (la(q) - 0.03 * espera) - (1 - mantem) * perder - 0.03 * alarme, {
          tipo: "conduzir",
          rumo: volta(foge + k + (s < 0 ? Math.PI : 0)),
          rapidez: 2.2,
          mantem,
          guarda: colado.j.i,
        });
      }
    }
    // Tirar dali: no próprio campo está sempre na mesa, e ganha quando o resto é pior.
    if (p.x < 0 && (alarme > 0.3 || aperto > 0.9 || (zona > 0.5 && chegam < 1))) {
      const vai = this.ladoDoChutao(j, onde);
      const abre = Math.sin(vai) * s;
      // Longe do gol, a bola dividida custa pouco: é por isso que o zagueiro apertado tira dali.
      const cai = { x: p.x + 28, y: p.y * 0.8 + 20 * abre };
      const u = 0.3 * this.valor(cai) - 0.7 * this.custoDePerder(cai);
      opcao(
        u +
          0.008 * aperto * f.saidaLonga +
          0.03 * limita(alarme - 0.6, 0, 1) -
          0.014 -
          PRESSA * pressa,
        {
          tipo: "afastar",
          rumo: vai,
        },
      );
    }
    const nova = melhor as Intencao | null;
    if (
      !antes ||
      antes.tipo !== nova?.tipo ||
      (antes.tipo === "passe" && nova.tipo === "passe" && antes.para !== nova.para) ||
      (antes.tipo === "conduzir" &&
        nova.tipo === "conduzir" &&
        Math.abs(volta(antes.rumo - nova.rumo)) > 0.45)
    )
      j.ideiaEm = g.t;
    j.intencao = nova;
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
    const lado = noGol > p.y * 0.04 + r.normal(0, 0.3 + 1.7 * (1 - j.notas.chute)) ? -1 : 1;
    // De longe ele não procura o pé da trave: quanto mais longe, mais folga deixa para o erro.
    const dentro = 0.4 + 0.8 * (1 - j.notas.chute) + limita((dist(p, GOL) - 7) * 0.05, 0, 0.7);
    const y = lado * (TRAVE - dentro);
    return { x: LINHA * s, y: y * s, z: r.chance(0.55) ? r.float(0.2, 0.7) : r.float(1.2, 2.1) };
  }

  /** O passe que ele armou ainda serve? O campo anda enquanto ele ajeita o corpo. */
  aindaServe(j: Jogador3, i: Extract<Intencao, { tipo: "passe" }>): boolean {
    if (!i.frente || i.chance === undefined || i.cruza) return true;
    const g = this.jogo;
    return (
      g.mirarPasse(i, g.jogadores[i.para]!, 0.22, j.notas.passe).chance >
      Math.min(0.62, i.chance - 0.15)
    );
  }

  /** A ordem vira a intenção dele: no passe, o companheiro mais perto do rumo pedido. */
  obedecer(j: Jogador3, o: Ordem): Intencao | null {
    const g = this.jogo;
    const s = g.ataca[j.time];
    const de = g.bola.p;
    if (o.tipo === "correr")
      return {
        tipo: "conduzir",
        rumo: o.rumo,
        rapidez: o.rapidez ?? j.corpo.fisico.maxima * comABolaNoPe(j.notas.tecnica),
      };
    if (o.tipo === "adiantar")
      return {
        tipo: "conduzir",
        rumo: o.rumo,
        rapidez: j.corpo.fisico.maxima,
        adianta: true,
      };
    if (o.tipo === "afastar") return { tipo: "afastar", rumo: o.rumo };
    if (o.tipo === "chutar") {
      const alvo = this.ondeChutar(j, g.q(j.time, j.corpo));
      const canto = o.jeito === "colocado" ? 0.24 : 0.45;
      if (o.lado) alvo.y = o.lado * (TRAVE - canto - 0.5 * (1 - j.notas.chute));
      const f = o.forca;
      if (f !== undefined) alvo.z = f < 0.3 ? 0.35 : f < 0.6 ? 1.1 : f < 0.88 ? 1.9 : 3.3;
      return { tipo: "chute", alvo, ...(o.jeito && { jeito: o.jeito }) };
    }
    const v = this.visao(j.time);
    // A força escolhe entre quem está perto e quem está longe no mesmo rumo.
    const quer =
      o.forca === undefined
        ? null
        : o.alto
          ? 16 + 40 * o.forca
          : o.forca > 0.25
            ? 4 + 34 * o.forca
            : null;
    // Correndo, ele bate um pouco adiante: é de lá que se olha quem está no rumo.
    const daqui = { x: de.x + j.corpo.vx * 0.2, y: de.y + j.corpo.vy * 0.2 };
    const desvio = (m: Visto) =>
      Math.abs(volta(rumoDe(m.j.corpo.x - daqui.x, m.j.corpo.y - daqui.y) - o.rumo));
    const torto = (m: Visto) => {
      const d = dist(m.j.corpo, daqui);
      const a = desvio(m);
      return a + (quer === null ? 0.006 * d : 0.014 * Math.abs(d - quer));
    };
    const m = v.meus
      .filter((q) => q.j !== j && !q.j.corpo.deitado && dist(q.j.corpo, daqui) > 3.5)
      .sort((a, b) => torto(a) - torto(b))[0];
    if (!m) return null;
    // No manual, ou sem ninguém naquele rumo, a bola vai para onde a pessoa apontou, e vai buscá-la quem
    // estiver mais perto de lá.
    if (o.manual || desvio(m) > 0.8) {
      const f = doRumo(o.rumo);
      const d = quer ?? 11;
      const ponto = {
        x: limita(de.x + f.x * d, -LINHA + 1, LINHA - 1),
        y: limita(de.y + f.y * d, -LATERAL + 1, LATERAL - 1),
      };
      const busca = v.meus
        .filter((q) => q.j !== j && !q.j.goleiro && !q.j.corpo.deitado)
        .sort((a, b) => dist(a.j.corpo, ponto) - dist(b.j.corpo, ponto))[0];
      return {
        tipo: "passe",
        para: (busca ?? m).j.i,
        ponto,
        alto: !!o.alto,
        cruza: false,
        noPonto: true,
      };
    }
    const rivais = v.deles.map((q) => q.j);
    const l = this.passesPara(de, m, rivais, s, 0, j.notas.passe)
      .filter((q) => q.alto === !!o.alto && (!o.frente || q.k > 0))
      // Em profundidade, a mais adiantada que ainda chega; senão, a mais certa.
      .sort((a, b) =>
        o.frente
          ? b.k * (b.chance > 0.4 ? 1 : 0.1) - a.k * (a.chance > 0.4 ? 1 : 0.1)
          : b.chance - a.chance,
      )[0];
    // Da ponta para dentro da área, o passe longo é cruzamento.
    const p = g.q(j.time, de);
    const cruza = !!o.alto && p.x > 28 && Math.abs(p.y) > 12 && m.x > 36 && Math.abs(m.y) < 14;
    return {
      tipo: "passe",
      para: m.j.i,
      ponto: l?.ponto ?? { x: m.j.corpo.x, y: m.j.corpo.y },
      alto: !!o.alto,
      cruza,
      ...(l && { rapidez: l.rapidez, frente: l.frente, chance: l.chance }),
    };
  }

  /** Com a perna já armada para um lado, o companheiro mais livre daquele lado. */
  outroPasse(
    j: Jogador3,
    natural: number,
    abre: number,
    de: V2 = this.jogo.bola.p,
    minimo = 4,
    maximo = 30,
  ): Extract<Intencao, { tipo: "passe" }> | null {
    const g = this.jogo;
    const v = this.visao(j.time);
    const s = g.ataca[j.time];
    const deles = v.deles.map((o) => o.j);
    let melhor: Extract<Intencao, { tipo: "passe" }> | null = null;
    let nota = 0;
    for (const m of v.meus) {
      const d = dist(de, m.j.corpo);
      if (m.j === j || m.j.goleiro || m.j.corpo.deitado || d < minimo || d > maximo) continue;
      if (m.x > 0 && m.x > v.linha + 0.2) continue;
      const rumo = rumoDe(m.j.corpo.x - de.x, m.j.corpo.y - de.y);
      if (Math.abs(volta(rumo - natural)) > abre) continue;
      const frente = { x: 0, y: 0 };
      const l = passeRasteiro(de, m.j, deles, frente, d > 14, 0, j.notas.passe);
      const x = l.chance + 0.003 * (l.ponto.x - de.x) * s;
      if (x > nota) {
        nota = x;
        melhor = {
          tipo: "passe",
          para: m.j.i,
          ponto: l.ponto,
          alto: false,
          cruza: false,
          rapidez: l.rapidez,
          frente,
          chance: l.chance,
        };
      }
    }
    return melhor;
  }

  /** O perigo de perder a bola num ponto (0 a 1): do meio do próprio campo até a frente do gol. */
  private zonaDePerigo(p: V2): number {
    const fundo = limita((-p.x - 16) / 20, 0, 1);
    return fundo * (1 - 0.45 * limita((Math.abs(p.y) - 12) / 14, 0, 1));
  }
  /** Em quanto tempo o primeiro rival chega na bola em `onde` (no campo). */
  private quandoChegam(v: Visao, onde: V2): number {
    let t = 9;
    for (const o of v.deles) {
      if (o.j.goleiro || o.j.corpo.deitado || dist(o.j.corpo, onde) > 14) continue;
      t = Math.min(t, o.j.corpo.tempoAte(onde));
    }
    return t;
  }

  /** Quanto tempo teria quem estivesse com a bola ali (0: cercado; 1: ninguém por perto). */
  private respiro(v: Visao, p: V2): number {
    let um = 12;
    let dois = 12;
    for (const o of v.deles) {
      if (o.j.goleiro) continue;
      const d = Math.hypot(o.x + o.vx * 0.4 - p.x, o.y + o.vy * 0.4 - p.y);
      if (d < um) {
        dois = um;
        um = d;
      } else if (d < dois) dois = d;
    }
    return limita((um * 0.7 + dois * 0.3 - 1.5) / 7.5, 0, 1);
  }

  /**
   * Quantos marcadores estão no caminho de quem leva a bola nessa direção (no quadro do time): um dá para
   * encarar; dois ou três fechando é hora de soltar, não de driblar o time inteiro.
   */
  private quantosNoCaminho(v: Visao, p: V2, f: V2): number {
    let n = 0;
    for (const o of v.deles) {
      if (o.j.goleiro || o.j.corpo.deitado) continue;
      const x = o.x + o.vx * 0.3 - p.x;
      const y = o.y + o.vy * 0.3 - p.y;
      const ao = x * f.x + y * f.y;
      if (ao < 0.4 || ao > 13) continue;
      const lado = Math.abs(x * f.y - y * f.x);
      n += limita(1.5 - lado / (1.6 + 0.3 * ao), 0, 1) * limita((13 - ao) / 4, 0, 1);
    }
    return n;
  }

  /**
   * O lance seguinte: quem tiver a bola em `p` daqui a `t0` segundos, até onde leva antes de alguém chegar?
   * Devolve quanto isso vale a mais. É o que faz o passe ir para quem pode continuar a jogada.
   */
  private depoisDali(v: Visao, p: V2, t0: number, maxima: number, s: number): number {
    const aqui = this.valor(p);
    const aoGol = rumoDe(GOL.x - p.x, GOL.y - p.y);
    const pique = maxima * 0.76;
    let melhor = 0;
    for (const abre of [0, -0.6, 0.6]) {
      const f = doRumo(aoGol + abre);
      let ate = 0;
      for (let t = 0.35; t <= 1.8; t += 0.36) {
        const x = p.x + f.x * pique * t;
        const y = p.y + f.y * pique * t;
        if (x > LINHA - 5 || Math.abs(y) > 32) break;
        const alvo = { x: x * s, y: y * s };
        if (
          v.deles.some(
            (o) =>
              !o.j.goleiro &&
              !o.j.corpo.deitado &&
              Math.hypot(o.x - x, o.y - y) < 15 &&
              o.j.corpo.tempoAte(alvo) < t0 + 0.25 + t,
          )
        )
          break;
        ate = pique * t;
      }
      if (ate > 2) {
        const q = { x: p.x + f.x * ate, y: p.y + f.y * ate };
        melhor = Math.max(melhor, (this.valor(q) - aqui) * limita(ate / 7, 0, 1));
      }
    }
    return melhor;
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
    demora = 0,
    pe = 0.5,
  ): (Leitura & { k: number; frente: V2 })[] {
    const nada = { x: 0, y: 0 };
    const a = Math.atan2(-m.y * 0.4, LINHA - m.x);
    const adiante = (d: number) => ({ x: Math.cos(a) * d * s, y: Math.sin(a) * d * s });
    const pontos = [nada];
    if (!m.j.goleiro) {
      pontos.push(adiante(4.5));
      // Quem já está arrancando recebe mais na frente.
      if (m.vx > 3.5 || this.jogo.t < m.j.infiltra) pontos.push(adiante(10));
    }
    const lista: (Leitura & { k: number; frente: V2 })[] = [];
    pontos.forEach((frente, k) => {
      const suave = passeRasteiro(de, m.j, deles, frente, false, demora, pe);
      const firme =
        suave.chance < 0.85 ? passeRasteiro(de, m.j, deles, frente, true, demora, pe) : suave;
      const chao = firme.chance > suave.chance + 0.04 ? firme : suave;
      lista.push({ ...chao, k, frente });
      // Da linha de fundo o cruzamento é curto: também vale por cima.
      const curto = Math.abs(de.y) > 9 && de.x * s > 36 ? 9 : 15;
      if (chao.chance < 0.7 && dist(de, m.j.corpo) > curto)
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
  /**
   * Ninguém cruza a frente do companheiro que está com a bola: quem está no caminho dele abre para o
   * lado, e quem ia passar ali espera ele passar.
   */
  private abrirCaminho(j: Jogador3, dono: Jogador3 | null) {
    const g = this.jogo;
    if (!dono || dono === j || g.destinatario === j.i || !j.corpo.livre) return;
    const a = dono.corpo;
    const c = j.corpo;
    if (dist(a, c) > 9) return;
    const i = dono.intencao;
    const d = doRumo(
      i?.tipo === "conduzir" ? i.rumo : a.velocidade > 1.2 ? rumoDe(a.vx, a.vy) : a.frente,
    );
    const ritmo = Math.max(a.velocidade, i?.tipo === "conduzir" ? 0.7 * i.rapidez : 0);
    let atrapalha = false;
    for (let t = 0; t <= 1.21 && !atrapalha; t += 0.3) {
      const x = c.x + mistura(c.vx, c.quer.x, 0.7) * t - a.x - d.x * ritmo * t;
      const y = c.y + mistura(c.vy, c.quer.y, 0.7) * t - a.y - d.y * ritmo * t;
      const ao = x * d.x + y * d.y;
      const lado = Math.abs(y * d.x - x * d.y);
      atrapalha = (ao > -0.6 && ao < 6.5 && lado < 2) || Math.hypot(x, y) < 1.8;
    }
    if (!atrapalha) return;
    const ao = (c.x - a.x) * d.x + (c.y - a.y) * d.y;
    const lado = (c.y - a.y) * d.x - (c.x - a.x) * d.y;
    // Abre para o lado em que já está; no meio do caminho, para longe da lateral.
    const para = Math.abs(lado) > 0.4 ? Math.sign(lado) : Math.sign(-c.y * d.x + c.x * d.y) || 1;
    const segue = ao > 1 ? 0.85 * Math.min(ritmo, 6) : 0.35 * ritmo;
    const abre = ao > 1 ? 4.6 : 2.4;
    c.quer = {
      x: d.x * segue - d.y * para * abre,
      y: d.y * segue + d.x * para * abre,
    };
  }

  private desmarcar(j: Jogador3, dono: Jogador3 | null) {
    const g = this.jogo;
    const r = g.rng;
    const v = this.visao(j.time);
    const s = g.ataca[j.time];
    const c = j.corpo;
    const eu = { x: c.x * s, y: c.y * s };
    const b = { x: g.bola.p.x * s, y: g.bola.p.y * s };
    const L = g.q(j.time, this.lugarTatico(j, "ataque", g.foco));
    const base = { x: Math.min(L.x, Math.max(v.linha - 0.5, b.x - 1)), y: L.y };
    const naFrente = j.vaga.posicao === "A" || (j.vaga.posicao === "M" && j.comp.avanco > 0);
    // Quem lê bem a linha sai na hora certa; quem lê mal às vezes passa dela.
    const veLinha = v.linha - 0.7 + (1 - j.p.leituraDaLinha) * 1.8;
    const vemPraMim =
      g.destinatario === j.i ||
      (dono?.intencao?.tipo === "passe" && dono.intencao.para === j.i && g.ultimo === dono.i);
    if (eu.x > v.linha - 0.2 && eu.x > b.x && eu.x > 0 && !vemPraMim) {
      // Adiantado ele não serve para nada: volta logo para a linha, de olho na bola.
      j.infiltra = 0;
      const atras = eu.x - v.linha;
      j.destino = { x: (v.linha - 1.2) * s, y: c.y };
      c.irPara(j.destino, limita(0.42 + 0.12 * atras, 0.42, 0.95), g.bola.p);
      return;
    }
    const plano = g.times[j.time].plano;
    const tabela = this.naTabela(j.time, "corre", j.i);
    if (tabela) {
      // Corre para receber de volta, sem passar da linha antes da hora.
      const x = Math.min(tabela.p.x, Math.max(v.linha - 0.6, b.x));
      c.irPara({ x: x * s, y: tabela.p.y * s }, 1, dist(c, g.bola.p) < 8 ? null : g.bola.p);
      return;
    }
    // A corrida nas costas da zaga, quando quem está com a bola pode ver.
    if (g.t < j.infiltra) {
      // Corre para o vão da zaga, não para cima do marcador.
      const alvo = {
        x: Math.min(LINHA - 5, eu.x + 14),
        y: this.vaoDaZaga(v, eu),
      };
      if (
        !vemPraMim &&
        dono &&
        g.ultimo === dono.i &&
        eu.x + Math.max(0, c.vx * s) * 0.4 > veLinha
      ) {
        // Chegou na linha antes do passe: corre de lado, colado nela, e dispara quando a bola sair.
        const lado = limita((alvo.y - eu.y) / 5, -1, 1);
        c.irPara({ x: (veLinha - 0.8) * s, y: (eu.y + lado * 5) * s }, 0.55, g.bola.p);
        return;
      }
      c.irPara({ x: alvo.x * s, y: alvo.y * s }, 1);
      return;
    }
    // Um companheiro de frente para a zaga, com um palmo de campo, na entrada da área: é a hora do último
    // passe, e quem está na linha arranca já.
    const hora =
      !!dono &&
      b.x > 12 &&
      b.x < 37 &&
      Math.abs(b.y) < 20 &&
      Math.abs(volta(dono.corpo.frente - rumoDe(s, 0))) < 1.3 &&
      !v.deles.some((o) => dist(o, b) < 1.8);
    if (
      naFrente &&
      g.t - this.correu[j.time] > (hora ? 0.7 : plano.tem("bola-nas-costas") ? 1.2 : 2) &&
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
          (0.45 + 1.1 * j.p.inquieto) *
          mistura(1, j.comp.alvoProfundidade * plano.perfil.profundidade, 0.5) *
          this.espacoNasCostas(v) *
          (plano.tem("bola-nas-costas") ? 1.8 : 1) *
          (plano.recuperou === 1 ? 2 : 1) *
          (hora ? 5 : 1.5),
      )
    ) {
      j.infiltra = g.t + 2.6;
      this.correu[j.time] = g.t;
      return;
    }
    // Bola na mão do nosso goleiro: ninguém fica colado nele, todos saem para o lugar.
    if (this.nossoGoleiroRepoe(j.time)) {
      j.destino = { x: base.x * s, y: base.y * s };
      this.andarAte(j, j.destino, true);
      return;
    }
    // Cada um cumpre o papel que o time combinou, procurando em volta dele onde a bola chega; quem
    // não tem papel segura o lugar no bloco.
    const lance = this.combinar(j.time, dono).get(j.i);
    const papel = lance?.papel;
    const apoia = papel === "perto" || papel === "atras";
    const ideal = lance ? { x: Math.min(lance.p.x, v.linha - 0.5), y: lance.p.y } : base;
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
        Math.min(perto, 6) * (lance ? 0.42 : 0.25) +
        (d < 36 ? chanceNoPonto(g.bola.p, { x: q.x * s, y: q.y * s }, rivais) : 0.2) *
          (apoia ? 6 : lance ? 4 : 2.2) +
        perigo(q) * (papel === "atras" ? 0 : 7) -
        dist(q, ideal) * (lance ? 0.17 : 0.2) -
        Math.max(0, 8 - d) * 0.55 -
        Math.max(0, 8 - amigo) * (papel === "area" ? 0.25 : 0.4) -
        Math.max(0, q.x - v.linha) * 3 -
        dist(q, eu) * 0.05 +
        // Ficar onde está vale, mas não para sempre: parado há tempo, ele procura outro lugar.
        (atual ? limita(0.9 - 0.5 * Math.max(0, g.t - j.chegouEm - 0.8), -1.4, 0.9) : 0)
      );
    };
    const destino = { x: j.destino.x * s, y: j.destino.y * s };
    const raio = papel ? PROCURA[papel] : j.vaga.posicao === "Z" ? 4 : 5;
    if (
      g.t >= j.pensaLugar ||
      dist(destino, ideal) > raio * 1.4 + 1.5 ||
      destino.x > v.linha + 0.3
    ) {
      j.pensaLugar = g.t + (apoia ? 0.7 : 1.3) - 0.3 * j.notas.posicao + 0.05 * (j.i % 5);
      let melhor = ideal;
      let maior = nota(ideal, false);
      const tentar = (q: V2, atual = false) => {
        q.x = limita(Math.min(q.x, v.linha - 0.4), -LINHA + 4, LINHA - 5);
        q.y = limita(q.y, -LATERAL + 2, LATERAL - 2);
        // Quem se posiciona mal também procura o espaço, só que escolhe pior.
        const x = nota(q, atual) + r.normal(0, 1.4) * (1 - j.notas.posicao);
        if (x > maior) {
          maior = x;
          melhor = q;
        }
      };
      tentar({ ...destino }, true);
      for (let k = 0; k < (lance ? 6 + 9 * j.notas.posicao : 6); k++)
        tentar({ x: ideal.x + r.float(-raio, raio), y: ideal.y + r.float(-raio, raio) });
      j.destino = { x: melhor.x * s, y: melhor.y * s };
    }
    // Quem dá a opção para agora corre; os outros se ajeitam no passo do jogo.
    const chega = (papel === "area" || papel === "corredor") && b.x > 0 && dist(c, j.destino) > 8;
    const corre = papel === "perto" || chega;
    if (papel === "area" && b.x > 5 && dist(c, j.destino) > 6) {
      // Para chegar na área junto com a bola é no pique.
      c.irPara(j.destino, 0.72 + 0.28 * limita(j.arranco * 2, 0, 1), g.bola.p);
      return;
    }
    const calma = corre ? 0.85 : 0.7;
    this.andarAte(
      j,
      this.espalhar(j, j.destino),
      corre || g.t - g.posseEm < 1.2,
      calma * (0.85 + 0.3 * j.notas.posicao),
    );
  }

  /** O lado (y) por onde dá para passar entre os zagueiros, perto de onde ele está. */
  private vaoDaZaga(v: Visao, eu: V2): number {
    let melhor = eu.y;
    let nota = -Infinity;
    for (let k = -4; k <= 4; k++) {
      const y = eu.y * 0.9 + k * 2.5;
      if (Math.abs(y) > 30) continue;
      let vao = 8;
      for (const o of v.deles) {
        if (o.j.goleiro || o.x < v.linha - 9) continue;
        vao = Math.min(vao, Math.abs(o.y + o.vy * 0.5 - y));
      }
      // De frente para o gol vale mais do que aberto.
      const x = vao - 0.28 * Math.abs(y - eu.y) - 0.09 * Math.abs(y);
      if (x > nota) {
        nota = x;
        melhor = y;
      }
    }
    return melhor;
  }

  /** O que o time combinou para quem está sem a bola, com ela onde está agora. */
  private combinar(time: Lado, dono: Jogador3 | null): ReadonlyMap<number, Lance> {
    const g = this.jogo;
    const a = this.papeis[time];
    const i = dono?.i ?? -1;
    if (g.t < a.ate && a.dono === i) return a.quem;
    const v = this.visao(time);
    // Com a bola viajando, o time já se arruma em volta de onde ela vai chegar.
    const onde = dono && g.ultimo !== i ? g.chegada[i]!.p : g.bola.p;
    const colegas = v.meus.filter((o) => !o.j.goleiro && o.j !== dono && !o.j.corpo.deitado);
    const lugar = new Map(
      colegas.map((o) => [o.j.i, g.q(time, this.lugarTatico(o.j, "ataque", g.foco))] as const),
    );
    a.quem = distribuirPapeis(colegas, lugar, g.q(time, onde), v.linha, a.quem);
    a.ate = g.t + 0.5;
    a.dono = i;
    return a.quem;
  }

  /** Dois do mesmo time não ocupam o mesmo lugar: quem chega perto de um companheiro abre. */
  private espalhar(j: Jogador3, p: V2): V2 {
    const q = { ...p };
    for (const o of this.jogo.doTime(j.time)) {
      if (o === j || o.goleiro || o.fora || o.corpo.deitado) continue;
      const a = o.corpo;
      const d = dist(p, a);
      if (d >= ESPACO || dist(j.corpo, a) > ESPACO * 2) continue;
      // Um em cima do outro, cada um sai para um lado.
      const ux = d > 0.3 ? (p.x - a.x) / d : 0;
      const uy = d > 0.3 ? (p.y - a.y) / d : j.i < o.i ? 1 : -1;
      const k = (ESPACO - d) * 0.8;
      q.x += ux * k;
      q.y += uy * k;
    }
    return {
      x: limita(q.x, -LINHA + 1.5, LINHA - 1.5),
      y: limita(q.y, -LATERAL + 1.5, LATERAL - 1.5),
    };
  }

  /** Vai para o lugar no passo que a distância pede, de olho na bola quando está perto. */
  private andarAte(j: Jogador3, p: V2, transicao: boolean, antecipa = 1) {
    const c = j.corpo;
    const falta = dist(c, p);
    // Chegou: só sai de novo se o lugar mudou de verdade, sem ficar indo e voltando um passo.
    if (falta < (j.chegou ? 0.9 : 0.45)) {
      if (!j.chegou) j.chegouEm = this.jogo.t;
      j.chegou = true;
      c.parar(this.jogo.bola.p);
      return;
    }
    j.chegou = false;
    // Perto do lugar ele se ajeita andando; longe, trota; no pique, só quando a jogada pede.
    const rapidez = limita(
      0.08 + falta * (transicao ? 0.075 : 0.042) * antecipa,
      0.14,
      // Os piques cobram: sem arranco, ele volta trotando.
      transicao ? 0.55 + 0.27 * limita(j.arranco * 1.6, 0, 1) : 0.5,
    );
    c.irPara(p, rapidez, this.jogo.bola.p);
  }

  // ---------- sem a bola

  /** Quem forma a última linha quando o time defende. */
  private daZaga(time: Lado): Jogador3[] {
    const g = this.jogo;
    const plano = g.times[time].plano;
    return g.doTime(time).filter((q) => {
      if (q.goleiro || q.corpo.deitado || q.fora) return false;
      const { posicao } = plano.vaga(q, true);
      return posicao === "Z" || posicao === "L";
    });
  }

  /** O lugar dele na linha de zaga, no quadro do time, ou `null` se não é da linha. */
  private lugarNaZaga(j: Jogador3): V2 | null {
    const g = this.jogo;
    const time = j.time;
    const antes = this.zaga[time];
    if (antes && g.t - antes.em < 0.08) return antes.lugar.get(j.i) ?? null;
    const foco = g.focoDaDefesa(time);
    const s = g.ataca[time];
    // Com a bola no fundo (ou no escanteio), não há mais linha para segurar: cada um com o seu.
    if (foco.x * s < (antes && g.t - antes.em < 1 ? -42 : -40)) {
      this.zaga[time] = null;
      return null;
    }
    const linha = this.daZaga(time);
    if (linha.length < 2) return null;
    const u = g.jogadores[g.ultimo];
    const comEle = !!u && u.time !== time && dist(u.corpo, g.bola.p) < 3;
    const deCostas = comEle ? limita((doRumo(u.corpo.frente).x * s - 0.2) / 0.5, 0, 1) : 0;
    const livre = comEle
      ? (1 - 0.5 * deCostas) * limita(1.5 - g.pressao(u.corpo, u.time), 0, 1)
      : g.posse === time
        ? 0
        : 1;
    // Com o passe deles no ar, a linha já se arruma para onde a bola vai, e não para onde ela está.
    const recebe = g.posse !== time ? g.jogadores[g.destinatario] : undefined;
    const naBola = g.q(time, foco);
    if (recebe && recebe.time !== time)
      naBola.x = Math.min(naBola.x, g.q(time, g.chegada[recebe.i]!.p).x);
    const nova = armarZaga({
      linha: linha.map((q) => ({
        i: q.i,
        p: g.q(time, q.corpo),
        base: g.q(time, this.lugarTatico(q, "defesa", foco)),
      })),
      rivais: g
        .doTime(outro(time))
        .filter((q) => !q.goleiro && !q.fora)
        .map((q) => ({
          i: q.i,
          p: g.q(time, q.corpo),
          v: { x: q.corpo.vx * s, y: q.corpo.vy * s },
        })),
      bola: naBola,
      dominada: comEle || g.posse === time,
      livre,
      sai: linha.some((q) => q.i === this.aperta[time]) ? this.aperta[time] : -1,
      antes: antes && g.t - antes.em < 1 ? antes.altura : null,
      dt: antes ? g.t - antes.em : 0,
    });
    this.livre[time] = livre;
    this.zaga[time] = { ...nova, em: g.t };
    return nova.lugar.get(j.i) ?? null;
  }

  /**
   * Onde e quando ele consegue se pôr entre quem leva a bola e o gol. Correr para onde o rival ESTÁ é
   * chegar sempre atrás dele; aqui se procura o primeiro ponto do caminho em que dá para esperá-lo.
   */
  private cortar(j: Jogador3, a: V2 & { vx: number; vy: number }, recuo: number) {
    const gol = this.jogo.golDe(outro(j.time));
    const ponto = (t: number): V2 => {
      const x = limita(a.x + a.vx * t, -LINHA + 1.5, LINHA - 1.5);
      const y = a.y + a.vy * t;
      const d = Math.max(1, Math.hypot(gol.x - x, gol.y - y));
      const k = Math.min(recuo, d - 0.5) / d;
      return { x: x + (gol.x - x) * k, y: y + (gol.y - y) * k };
    };
    // Quem marca bem adivinha o caminho; quem marca mal só percebe depois, e sai atrasado.
    const demora = limita(0.6 * (0.7 - j.notas.marcacao), 0, 0.4) - 0.1;
    for (let t = 0.15; t < 2.6; t += 0.25) {
      const p = ponto(t);
      if (j.corpo.tempoAte(p) + demora <= t) return { t, p };
    }
    const p = ponto(1.8);
    return { t: 2.6 + dist(j.corpo, ponto(2.6)) / j.corpo.fisico.maxima, p };
  }

  private defender(j: Jogador3, dono: Jogador3 | null, meu: Jogador3 | null) {
    const g = this.jogo;
    const time = j.time;
    const c = j.corpo;
    const b = g.bola.p;
    const naMao = g.naMao >= 0 && g.jogadores[g.naMao]!.time !== time;
    // Driblado o primeiro, o time não espera para mandar outro.
    const primeiroHomem = g.jogadores[this.aperta[time]];
    const driblado =
      !!dono &&
      !!primeiroHomem &&
      primeiroHomem.time === time &&
      dono.corpo.velocidade > 3 &&
      g.q(time, primeiroHomem.corpo).x > g.q(time, dono.corpo).x + 0.5;
    if (g.t - this.pensouMarcacao[time] > (driblado ? 0.12 : 0.3)) this.distribuir(time, dono, meu);
    const alvo = dono && g.visto(j, dono);
    const plano = g.times[time].plano;
    const vai = this.juntos[time].indexOf(j.i);
    if (!naMao && alvo && (this.aperta[time] === j.i || this.cobre[time] === j.i || vai >= 0)) {
      const primeiro = this.aperta[time] === j.i;
      const gol = g.golDe(outro(time));
      const aoGol = Math.atan2(gol.y - alvo.y, gol.x - alvo.x);
      const d = dist(c, alvo);
      // Até onde se chuta com perigo, ninguém cerca de longe: chega e tira o ângulo.
      const perigoso = perigo(g.q(outro(time), alvo)) > 0.09;
      if (vai >= 0) {
        // Vai junto: cada um fecha um lado, para ele não ter por onde sair.
        const lado = Math.sign(Math.sin(Math.atan2(c.y - alvo.y, c.x - alvo.x) - aoGol)) || 1;
        const a = aoGol + (vai ? -lado : lado) * 1.35;
        const em = limita(d / 7, 0.3, 1.2);
        c.irPara(
          {
            x: alvo.x + alvo.vx * em + Math.cos(a) * 1.5,
            y: alvo.y + alvo.vy * em + Math.sin(a) * 1.5,
          },
          d > 3 ? 1 : 0.88,
          b,
        );
        return;
      }
      if (primeiro && g.destinatario === dono.i && g.chegada[dono.i]) {
        // A bola ainda viaja: vai para onde ela chega, do lado do gol, para encontrá-lo dominando. Dando
        // para chegar antes dela, vai na bola.
        const vem = g.chegada[dono.i]!;
        const em = Math.atan2(gol.y - vem.p.y, gol.x - vem.p.x);
        const cola = c.tempoAte(vem.p) < vem.t - 0.05 ? 0.35 : 1.1;
        const x = { x: vem.p.x + Math.cos(em) * cola, y: vem.p.y + Math.sin(em) * cola };
        c.irPara(x, dist(c, x) > 1.6 ? 1 : 0.7, b);
        return;
      }
      // Aperta: fecha o caminho do gol e chega perto, sem se atirar. Quem cobre fica atrás dele.
      const colado = 1.35 - 0.6 * plano.perfil.colado;
      const junto = perigoso ? 0.75 : (1.5 - 0.5 * j.notas.desarme) * colado;
      // Longe do próprio gol ele cerca a uns passos, tapando o caminho, e só parte no gatilho: o
      // domínio que escapou, o rival de costas ou espremido na linha.
      const recuo = primeiro
        ? perigoso || this.gatilho(dono)
          ? junto
          : Math.max(
              junto,
              plano.cerco(g.q(time, alvo)) *
                limita(1.25 - Math.hypot(alvo.vx, alvo.vy) / 8, 0.4, 1),
            )
        : 4.5;
      if (primeiro && this.espreita[time]) {
        const longe = plano.perfil.esperaNoCampo ? 8 : 4.5;
        const p = {
          x: alvo.x + alvo.vx * 0.4 + Math.cos(aoGol) * longe,
          y: alvo.y + alvo.vy * 0.4 + Math.sin(aoGol) * longe,
        };
        c.irPara(p, d > longe + 6 ? 0.7 : 0.5, b);
        return;
      }
      if (g.naFrenteDe(j, dono) && g.t >= j.enganadoAte) {
        // Já tomou a frente dele: não fica correndo na frente, diminui em cima da bola e a toma.
        const v = g.bola.v;
        c.irPara(
          { x: b.x + v.x * 0.22, y: b.y + v.y * 0.22 },
          limita((0.72 * dono.corpo.velocidade) / c.fisico.maxima, 0.25, 0.8),
          b,
        );
        return;
      }
      if (primeiro && g.ladoALado(j, dono) && g.t >= j.enganadoAte) {
        // Alcançou: não fica na fila atrás dele. Sai para o lado do gol, emparelha o ombro e passa à frente.
        const v = dono.corpo;
        const f = doRumo(rumoDe(v.vx, v.vy));
        const dx = c.x - v.x;
        const dy = c.y - v.y;
        const esta = dy * f.x - dx * f.y;
        const doGol = (gol.y - v.y) * f.x - (gol.x - v.x) * f.y;
        const lado = Math.sign(Math.abs(esta) > 0.25 ? esta : doGol) || 1;
        const ao = dx * f.x + dy * f.y;
        const la = 0.62 + 0.25 * limita(-ao, 0, 1);
        const em = v.velocidade * 0.45 + 1.8;
        c.irPara(
          { x: v.x + f.x * em - f.y * lado * la, y: v.y + f.y * em + f.x * lado * la },
          1,
          b,
        );
        return;
      }
      const abre = primeiro ? 0 : (Math.sign(-alvo.y) || 1) * 1.6;
      // Ficou para trás, ou ele vem embalado: não corre atrás, corre para onde dá para barrar o caminho.
      const anda = Math.hypot(alvo.vx, alvo.vy);
      const passou = dist(c, gol) > dist(alvo, gol) - 0.3;
      if (anda > 2.5 && (passou || d > recuo + 2.5)) {
        const x = this.cortar(j, alvo, recuo);
        c.irPara({ x: x.p.x, y: x.p.y + abre }, primeiro || passou ? 1 : 0.85, b);
        return;
      }
      const p = {
        x: alvo.x + alvo.vx * 0.28 + Math.cos(aoGol) * recuo,
        y: alvo.y + alvo.vy * 0.28 + Math.sin(aoGol) * recuo + abre,
      };
      // Chega no pique e freia antes: quem vem embalado leva o drible.
      c.irPara(
        p,
        d > recuo + 3
          ? primeiro
            ? 1
            : 0.85
          : // Cercando, anda no passo de quem vem: parado, espera; em disparada, corre junto.
            limita(
              0.3 + Math.hypot(alvo.vx, alvo.vy) / c.fisico.maxima + 0.12 * Math.abs(d - recuo),
              0.5,
              1,
            ),
        b,
      );
      return;
    }
    // Os outros guardam a zona; quem tem um atacante por perto acompanha, mais colado perto do gol.
    let p = this.lugarTatico(j, "defesa", g.focoDaDefesa(time));
    const naZaga = naMao || this.individual[time] === j.i ? null : this.lugarNaZaga(j);
    if (naZaga) p = g.q(time, naZaga);
    // Quem marca mal fica uns passos fora do lugar, sem perceber.
    const fora = (naZaga ? 2 : 3.4) * (1 - j.notas.marcacao);
    p.x += fora * Math.sin(g.t * 0.31 + j.i * 1.7);
    p.y += fora * Math.sin(g.t * 0.23 + j.i * 2.9);
    const m = g.jogadores[j.marca];
    // O da zaga só sai da linha atrás de quem recebe perto dela; mais à frente é dos meias.
    const longeDaLinha =
      !!naZaga && !!m && g.q(time, m.corpo).x > naZaga.x + 8 + 5 * j.notas.marcacao;
    if (m && !naMao && !longeDaLinha && (m === dono || g.destinatario === m.i)) {
      // A bola vai para o homem dele: sai da espera e chega junto com ela, do lado do gol.
      const a = m.corpo;
      const gol = g.golDe(outro(time));
      const aoGol = Math.atan2(gol.y - a.y, gol.x - a.x);
      const onde = g.destinatario === m.i ? g.chegada[m.i]!.p : a;
      const d = dist(c, onde);
      // Dá para chegar antes da bola? Antecipa. Senão, perto do gol cola, e longe cerca.
      const antes = g.destinatario === m.i && c.tempoAte(onde) < g.chegada[m.i]!.t + 0.1;
      const perto = perigo(g.q(outro(time), onde)) > 0.12;
      const cola = antes || perto ? 0.9 : Math.max(0.9, plano.cerco(g.q(time, onde)) * 0.8);
      c.irPara(
        {
          x: onde.x + a.vx * 0.15 + Math.cos(aoGol) * cola,
          y: onde.y + a.vy * 0.15 + Math.sin(aoGol) * cola,
        },
        d > 2.5 ? 1 : 0.8,
        b,
      );
      return;
    }
    // Dentro da área cada um pega o seu; fora dela, a linha vale mais do que o homem.
    const pegaNaArea = !!m && g.q(outro(time), m.corpo).x > 37 && g.q(outro(time), g.bola.p).x > 28;
    let encosta = 0;
    if (naZaga && m && !pegaNaArea) {
      // O homem dele disparou para as costas da linha, com quem lança livre para lançar: vira e corre
      // junto, do lado do gol. Com o lançador apertado, segura a linha e deixa o outro impedido.
      const h = g.visto(j, m);
      const s = g.ataca[outro(time)];
      const foge = h.vx * s;
      const daLinha = g.q(time, h).x - naZaga.x;
      // (Quem já estava atrás da linha antes do passe fica lá, impedido.)
      const legal = daLinha > -2.5 || g.destinatario >= 0 || g.q(time, b).x - g.q(time, h).x < 9;
      if (foge > 3 && daLinha < 1.5 && legal && this.livre[time] > 0.35) {
        const gol = g.golDe(outro(time));
        const em = 0.45 + 0.35 * j.notas.marcacao;
        const v = { x: h.x + h.vx * em, y: h.y + h.vy * em };
        const d = Math.max(1, dist(v, gol));
        const k = Math.min(1.6, d - 0.5) / d;
        c.irPara({ x: v.x + (gol.x - v.x) * k, y: v.y + (gol.y - v.y) * k }, 1, b);
        return;
      }
    }
    if (naZaga && m && !pegaNaArea && this.aperta[time] !== j.i) {
      // A linha não é um muro: quem tem um homem na frente dela encosta nele, pelo lado do gol, e volta
      // ao lugar quando ele sai dali. Longe da bola, ou com alguém às costas, sai menos.
      const h = g.q(time, g.visto(j, m));
      const frente = h.x - naZaga.x;
      const lado = Math.abs(h.y - naZaga.y);
      const s = g.ataca[time];
      if (frente > 0 && frente < 11 && lado < 11 && h.x < 6) {
        const gol = { x: -LINHA, y: 0 };
        const ao = Math.atan2(gol.y - h.y, gol.x - h.x);
        const solta =
          1.1 + 1.5 * (1 - j.notas.marcacao) + limita((dist(m.corpo, b) - 14) * 0.09, 0, 2.2);
        const costas = g.doTime(outro(time)).some((o) => {
          const q = g.q(time, o.corpo);
          return o !== m && !o.goleiro && q.x < naZaga.x + 3.5 && Math.abs(q.y - naZaga.y) < 7;
        });
        const vai = (costas ? 0.25 : 0.92) * limita((11 - frente) / 4, 0, 1);
        const alvo = {
          x: mistura(naZaga.x, h.x + Math.cos(ao) * solta + m.corpo.vx * s * 0.25, vai),
          y: mistura(naZaga.y, h.y + Math.sin(ao) * solta + m.corpo.vy * s * 0.25, vai),
        };
        alvo.x = limita(alvo.x, naZaga.x - 1, naZaga.x + 6);
        encosta = vai * (0.5 + 0.5 * j.notas.marcacao);
        p.x = mistura(p.x, alvo.x * s, 0.9);
        p.y = mistura(p.y, alvo.y * s, 0.9);
      }
    }
    if (naZaga && !pegaNaArea) {
      p.x = limita(p.x, -LINHA + 1.2, LINHA - 1.2);
      const falta = dist(c, p);
      if (falta < 0.4) c.parar(b);
      // Guardando o lugar, anda; com um homem para pegar, vai com pressa e no passo dele.
      else {
        const dele = encosta && m ? Math.hypot(m.corpo.vx, m.corpo.vy) / c.fisico.maxima : 0;
        c.irPara(
          p,
          limita(0.12 + falta * (0.11 + 0.14 * encosta) + 0.7 * encosta * dele, 0.14, 1),
          b,
        );
      }
      return;
    }
    if (m) {
      const a = g.visto(j, m);
      const s = g.ataca[outro(time)];
      const perto = limita((a.x * s - 5) / 28, 0, 1);
      const gol = g.golDe(outro(time));
      const aoGol = Math.atan2(gol.y - a.y, gol.x - a.x);
      const aBola = Math.atan2(b.y - a.y, b.x - a.x);
      const f = plano.perfil;
      // Na área, com a bola podendo chegar, marca de perto: a distância é para quem está longe do gol.
      const naArea = a.x * s > 33 && Math.abs(a.y) < 18 && b.x * s > 14;
      const homem = this.individual[time] === j.i;
      const saida = this.fechaSaida[time] && a.x * s < -LINHA + 38;
      const cola =
        limita(
          dist(a, b) * 0.11,
          0.9,
          homem || saida ? 1.6 : naArea ? 1.2 : mistura(3.6, 2, perto),
        ) *
        (1.5 - 0.65 * j.notas.marcacao) *
        (1.4 - 0.7 * f.colado);
      // O bom marcador não só cola: fica na linha do passe, para cortar antes de ela chegar.
      const corta = 0.1 + 0.6 * j.notas.marcacao;
      const marca = {
        x: a.x + a.vx * 0.35 + (Math.cos(aoGol) + Math.cos(aBola) * corta) * cola,
        y: a.y + a.vy * 0.35 + (Math.sin(aoGol) + Math.sin(aBola) * corta) * cola,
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
              mistura(0.7, 0.98, perto) *
                (0.8 + 0.2 * j.notas.marcacao) *
                (0.72 + 0.5 * f.colado) *
                (plano.perdeu === -1 && perto < 0.5 ? 0.5 : 1),
              0,
              0.95,
            );
      const leva = Math.max(k, 0.92 * corre);
      p = { x: mistura(p.x, marca.x, leva), y: mistura(p.y, marca.y, leva) };
      const ameaca = a.x * s > 8 && dist(a, b) < 32;
      if (naBoca || corre > 0.4 || ameaca) {
        // Perto do gol ninguém assiste: corre junto e chega antes de a bola chegar.
        p.x = limita(p.x, -LINHA + 1.2, LINHA - 1.2);
        const falta = dist(c, p);
        if (falta < 0.35) c.parar(b);
        else c.irPara(p, limita(0.5 + falta * 0.28 + Math.hypot(a.vx, a.vy) * 0.05, 0.5, 1), b);
        return;
      }
    }
    if (naMao) {
      // Com a bola nas mãos do goleiro deles, ninguém atrapalha a reposição.
      const q = g.jogadores[g.naMao]!.corpo;
      const s = -g.ataca[time];
      if (g.q(outro(time), p).x < -LINHA + 22) p.x = (-LINHA + 22) * g.ataca[outro(time)];
      // E quem ficou perto dele sai da frente.
      if (dist(c, q) < 12) p = { x: q.x + s * 18, y: c.y };
    }
    // Mesmo sem a bola, quem fica na frente espera em posição legal: a bola pode voltar a ser nossa.
    const q = g.q(time, p);
    const linha = this.visao(time).linha;
    if (q.x > linha - 1 && q.x > 0) p = g.q(time, { x: Math.max(0, linha - 1), y: q.y });
    p.x = limita(p.x, -LINHA + 2, LINHA - 2);
    const urgente = !!m && perigo(g.q(outro(time), m.corpo)) > 0.05;
    // A bola passou por ele: recompõe correndo, para voltar a ficar entre ela e o gol.
    const passou = g.q(time, c).x > g.q(time, b).x + 1 && g.q(time, b).x < 12;
    const depressa = passou || urgente || g.t - g.posseEm < 2.5;
    this.andarAte(j, this.espalhar(j, p), depressa, passou ? 1.3 : 0.75);
  }

  /** A hora de partir para cima de quem está com a bola. */
  private gatilho(dono: Jogador3): boolean {
    const g = this.jogo;
    const c = dono.corpo;
    if (g.times[outro(dono.time)].plano.perdeu === 1) return true;
    // O domínio escapou.
    if (g.ultimo === dono.i && dist(c, g.bola.p) > 1.7) return true;
    const gol = g.golDe(dono.time);
    const deCostas = Math.abs(volta(rumoDe(gol.x - c.x, gol.y - c.y) - c.frente)) > 1.9;
    return deCostas || Math.abs(c.y) > 29;
  }

  /** Quem aperta, quem cobre e quem marca quem. */
  private distribuir(time: Lado, dono: Jogador3 | null, meu: Jogador3 | null) {
    const g = this.jogo;
    this.pensouMarcacao[time] = g.t;
    const linha = g.doTime(time).filter((q) => !q.goleiro && !q.corpo.deitado);
    const antes = this.aperta[time];
    const d = dono?.corpo;
    const plano = g.times[time].plano;
    const ctl = g.controle?.time === time ? g.controle : null;
    const par = plano.marcacaoIndividual();
    const goleiroCom = !!dono?.goleiro || (g.naMao >= 0 && g.jogadores[g.naMao]!.time !== time);
    this.individual[time] = -1;
    this.juntos[time] = [];
    this.fechaSaida[time] = goleiroCom && plano.tem("pressionar-goleiro");
    if (d) {
      const gol = g.golDe(outro(time));
      // Quem está entre a bola e o gol aperta melhor do que quem vem de trás.
      const veloz = Math.hypot(d.vx, d.vy) > 2.5;
      // A bola mudou de dono, ou vai mudar: quem já marcava o novo dono fica com ele. Quem apertava o
      // anterior não corre atrás do passe.
      const mesmo = this.apertado[time] === dono.i;
      this.apertado[time] = dono.i;
      const custo = (q: Jogador3) => {
        const eraDele =
          !mesmo && q.marca === dono.i ? 8 * limita(1.6 - dist(q.corpo, d) / 8, 0, 1) : 0;
        const atras = dist(q.corpo, gol) > dist(d, gol) + 1 ? 3 : 0;
        // Com ele parado conta a distância; embalado, quem consegue se pôr no caminho antes.
        const longe = veloz
          ? mistura(dist(q.corpo, d), 6.5 * this.cortar(q, d, 1.2).t, 0.75)
          : dist(q.corpo, d);
        // Quem o técnico mandou pressionar sai antes; quem deve segurar a posição, depois.
        const ordem =
          3 * (q.ind.pressao ?? 0) + (par?.marcador === q.i ? (par.alvo === dono.i ? 9 : -9) : 0);
        const espera = plano.ficaNaFrente(q) ? 6 : 0;
        // Zagueiro não sai da linha para apertar no meio-campo: isso é dos meias.
        const z = this.zaga[time];
        const segura =
          z?.lugar.has(q.i) && g.t - z.em < 1 && !eraDele
            ? 6 *
              limita((d.x * g.ataca[time] - z.altura - 10) / 5, 0, 1) *
              // De onde já se chuta, alguém tem de sair nele.
              limita((dist(d, gol) - 27) / 7, 0, 1)
            : 0;
        // Cercar é ordem da pessoa: ninguém toma a vez de quem ela tem na mão.
        const mandado = ctl?.cercando && ctl.cursor === q.i ? 60 : 0;
        return (
          longe -
          mandado +
          atras +
          espera +
          segura +
          // Quem está sem fôlego deixa a pressão para outro.
          4 * (1 - q.gas) +
          2.5 * (1 - q.arranco) -
          ordem -
          eraDele -
          (q.i === antes && mesmo ? 3 : 0) -
          (q === meu ? 1 : 0)
        );
      };
      const ordem = [...linha].sort((a, b) => custo(a) - custo(b));
      const bola = { x: d.x * g.ataca[time], y: d.y * g.ataca[time] };
      const quantos = plano.quantosNaBola(bola, goleiroCom) + (ctl?.pressionando ? 1 : 0);
      // Longe do próprio gol, só sobe para apertar quem o técnico manda. Os outros não ficam olhando:
      // o mais perto acompanha a alguns metros, tapando o passe para o meio.
      this.aperta[time] = ordem[0]?.i ?? -1;
      this.espreita[time] = bola.x > plano.ateOndeAperta() && !ctl?.pressionando && !ctl?.cercando;
      if (!this.espreita[time])
        this.juntos[time] = ordem
          .slice(1, quantos)
          .filter((q) => dist(q.corpo, d) < (plano.perdeu === 1 ? 16 : 12))
          .map((q) => q.i);
      // Quem tem um homem só dele não sai para cobrir os outros.
      const preso = par && par.alvo !== dono.i ? par.marcador : -1;
      this.juntos[time] = this.juntos[time].filter((i) => i !== preso);
      const sobram = ordem.filter(
        (q) =>
          q.i !== this.aperta[time] &&
          q.i !== preso &&
          !this.juntos[time].includes(q.i) &&
          // A cobertura da zaga é a própria linha: ninguém sai dela para cobrir um meia.
          !this.zaga[time]?.lugar.has(q.i),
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
    const L = new Map(
      livres.map((q) => [q.i, this.lugarTatico(q, "defesa", g.focoDaDefesa(time))]),
    );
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
    // Cada setor com os seus: quem está entre as linhas é dos meias, quem está na linha é da zaga.
    const z = this.zaga[time];
    const armada = z && g.t - z.em < 1 ? z : null;
    const setor = (q: Jogador3, a: Jogador3) => {
      if (!armada) return 0;
      const frente = g.q(time, a.corpo).x - armada.altura;
      return armada.lugar.has(q.i) ? 2 * limita(frente - 10, 0, 5) : 0.8 * limita(5 - frente, 0, 6);
    };
    const golDeles = g.golDe(outro(time));
    // Marca-se pelo lado do gol: conta o caminho até o ponto entre ele e o gol, não até ele. Assim quem
    // está atrás pega quem chega, em vez de o meia vir correndo pelo lado da bola.
    const custoDe = (q: Jogador3, a: Jogador3) => {
      const v = { x: a.corpo.x + a.corpo.vx * 0.5, y: a.corpo.y + a.corpo.vy * 0.5 };
      const d = Math.max(1, dist(v, golDeles));
      const perto = limita((g.q(a.time, a.corpo).x + 4) / 14, 0, 1);
      const k = (2.5 * perto) / d;
      const ali = { x: v.x + (golDeles.x - v.x) * k, y: v.y + (golDeles.y - v.y) * k };
      return (
        setor(q, a) * mistura(1, 0.6, perto) +
        dist(q.corpo, ali) * mistura(0.6, 0.85, perto) +
        dist(L.get(q.i)!, a.corpo) * mistura(0.4, 0.15, perto) -
        (tinha.get(q.i) === a.i ? 2 : 0)
      );
    };
    const pegar = (a: Jogador3, longe: number, naArea = false) => {
      let m: Jogador3 | null = null;
      let menor = longe;
      // Na área conta quem chega antes onde ele vai estar, e pelo lado do gol: quem já está lá pega
      // quem entra, em vez de o meia vir correndo atrás dele desde o meio-campo.
      const vai = { x: a.corpo.x + a.corpo.vx * 0.6, y: a.corpo.y + a.corpo.vy * 0.6 };
      const atras = dist(vai, golDeles);
      for (const q of livres) {
        const x = naArea
          ? dist(q.corpo, vai) +
            1.5 * limita(dist(q.corpo, golDeles) - atras, 0, 2) -
            (tinha.get(q.i) === a.i ? 1.5 : 0)
          : custoDe(q, a);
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
    const bolaPerto = g.q(outro(time), g.bola.p).x > 14;
    for (const a of naCara)
      if (pegar(a, 24, bolaPerto && g.q(a.time, a.corpo).x > 31)) eles.splice(eles.indexOf(a), 1);
    for (const a of eles) pegar(a, this.fechaSaida[time] && g.q(a.time, a.corpo).x < -14 ? 24 : 16);
    // E confere o conjunto: troca de homem, ou passa para quem sobrou, quando o time todo anda menos.
    // (Na cara do gol, com a bola perto, cada um fica com o seu.)
    const pares = linha.filter((q) => q.marca >= 0 && this.individual[time] !== q.i);
    const homem = (q: Jogador3) => g.jogadores[q.marca]!;
    for (let volta = 0, mudou = true; volta < 3 && mudou; volta++) {
      mudou = false;
      for (const q of pares) {
        if (q.marca < 0 || (bolaPerto && g.q(homem(q).time, homem(q).corpo).x > 31)) continue;
        const meu = custoDe(q, homem(q));
        for (const o of livres) {
          if (o.marca >= 0 || custoDe(o, homem(q)) > meu - 1) continue;
          o.marca = q.marca;
          q.marca = -1;
          livres.splice(livres.indexOf(o), 1, q);
          pares.splice(pares.indexOf(q), 1, o);
          mudou = true;
          break;
        }
        if (q.marca < 0) break;
        for (const o of pares) {
          if (o === q || (bolaPerto && g.q(homem(o).time, homem(o).corpo).x > 31)) continue;
          const agora = custoDe(q, homem(q)) + custoDe(o, homem(o));
          if (custoDe(q, homem(o)) + custoDe(o, homem(q)) > agora - 1) continue;
          [q.marca, o.marca] = [o.marca, q.marca];
          mudou = true;
        }
      }
    }
  }

  // ---------- goleiro

  /** Fecha o ângulo entre a bola e o gol; na falta com barreira, cuida do canto que ela não cobre. */
  lugarDoGoleiro(j: Jogador3, bola: V2, barreira = false): V2 {
    const g = this.jogo;
    const s = -g.ataca[j.time];
    const b = { x: bola.x * s, y: bola.y * s };
    const d = dist(b, GOL);
    const u = g.jogadores[g.ultimo];
    // Cara a cara, com a bola no pé do atacante e ninguém no caminho, sai para diminuir o gol. Com a bola
    // no alto, aberta na ponta ou no meio de muita gente, o lugar dele é no gol.
    const cara =
      d < 20 &&
      !!u &&
      u.time !== j.time &&
      g.bola.p.z < 0.7 &&
      dist(u.corpo, g.bola.p) < 2.4 &&
      Math.abs(b.y) < 6 + 0.55 * (LINHA - b.x) &&
      !g
        .doTime(j.time)
        .some((o) => o !== j && this.naFrente(bola, g.golDe(outro(j.time)), o.corpo, 1.5) > 0.5);
    const nada = this.fechaOAngulo(j, b, d, cara);
    if (!barreira && nada) return { x: nada.x * s, y: nada.y * s };
    const sai = cara ? limita(Math.max(d * 0.5, d - 5), 1, 9.5) : 0;
    const adianta = limita(1.5 + 0.09 * d + j.notas.posicao * 0.4, 1, Math.max(1, d * 0.3));
    // Com a bola longe, ele sobe para jogar como último homem.
    const sobe = limita((d - 48) / 40, 0, 1) * 9;
    const a = Math.atan2(b.y, LINHA - b.x);
    const p = {
      x: LINHA - Math.cos(a) * Math.max(sai, Math.min(5.2, adianta)) - sobe,
      y: Math.sin(a) * Math.max(Math.min(sai, 4.5), Math.min(3.4, adianta)),
    };
    // Da linha de fundo e do escanteio não se chuta: ele guarda o meio da pequena área, um passo à frente.
    const aberta = limita((Math.abs(a) - 1) / 0.35, 0, 1) * limita((d - 7) / 6, 0, 1);
    p.x = Math.min(mistura(p.x, LINHA - 1.5, aberta), LINHA - 0.5);
    p.y = mistura(p.y, Math.sign(b.y) * 0.7, aberta);
    if (barreira) {
      p.x = LINHA - 0.7;
      p.y = -Math.sign(b.y || 1) * 0.8;
    }
    return { x: p.x * s, y: p.y * s };
  }

  /**
   * O lugar que fecha o ângulo: no meio do que quem chuta enxerga do gol (e não no meio do gol), adiantado o
   * bastante para braços e pernas taparem os dois cantos. Na ponta, isso o põe colado na trave de cá.
   */
  private fechaOAngulo(j: Jogador3, b: V2, d: number, cara: boolean): V2 | null {
    if (d > 34 || b.x > LINHA - 0.4) return null;
    const a = Math.abs(Math.atan2(b.y, LINHA - b.x));
    // Da linha de fundo, longe, vem cruzamento e não chute: aí o lugar é outro.
    if (a > 1.2 && d > 12) return null;
    const x = LINHA - b.x;
    const n1 = Math.hypot(x, TRAVE - b.y);
    const n2 = Math.hypot(x, -TRAVE - b.y);
    const wx = x / n1 + x / n2;
    const wy = (TRAVE - b.y) / n1 + (-TRAVE - b.y) / n2;
    const n = Math.hypot(wx, wy) || 1;
    const w = { x: wx / n, y: wy / n };
    const cos = (x * x + (TRAVE - b.y) * (-TRAVE - b.y)) / (n1 * n2);
    const meio = Math.tan(Math.acos(limita(cos, -1, 1)) / 2);
    // A que distância da bola os braços já cobrem tudo; mais perto que isso, só se sair no pé dele.
    // De lado ele chega mais perto e fecha com o corpo; de frente guarda distância para poder pular.
    const lado = limita((a - 0.45) / 0.35, 0, 1);
    const cobre =
      mistura(1.15 + 0.3 * j.notas.posicao, 0.8 + 0.15 * j.notas.posicao, lado) /
      Math.max(0.03, meio);
    const fundo = cara
      ? limita(Math.max(d * 0.5, d - 5), 1, 9.5)
      : limita(1.3 + 0.1 * d + 0.4 * j.notas.posicao, 1, Math.max(1, Math.min(5, d * 0.36)));
    const r = Math.max(cobre, (x - fundo) / Math.max(0.05, w.x), Math.min(2, d * 0.6));
    const p = { x: b.x + w.x * r, y: b.y + w.y * r };
    if (p.x > LINHA - 0.55) {
      const k = (LINHA - 0.55 - b.x) / Math.max(0.05, w.x);
      p.x = LINHA - 0.55;
      p.y = b.y + w.y * k;
    }
    // Só na linha do gol a trave é o limite; adiantado, ele acompanha a bola para além dela.
    const largo = TRAVE + 0.1 + 1.3 * Math.max(0, LINHA - 0.55 - p.x);
    p.y = limita(p.y, -largo, largo);
    return p;
  }

  /** De perto não dá tempo de pular: ele se abre todo para a bola bater nele. */
  private temQueCrescer(j: Jogador3, arma: Jogador3 | null): boolean {
    const g = this.jogo;
    const d = dist(j.corpo, g.bola.p);
    if (g.bola.p.z > 1.5 || j.corpo.velocidade > 5) return false;
    if (arma) return d < 9;
    const u = g.jogadores[g.ultimo];
    if (!u || u.time === j.time || !g.naAreaDe(j.time, g.bola.p)) return false;
    return d < (g.ultimoToque === "chute" ? 9 : 4.5) && g.t - g.ultimoEm < 0.8;
  }

  /** O adversário que está armando o chute perto do goleiro, se houver. */
  private quemArma(j: Jogador3): Jogador3 | null {
    const g = this.jogo;
    if (!g.naAreaDe(j.time, g.bola.p, 3)) return null;
    for (const o of g.doTime(outro(j.time))) {
      const c = o.corpo;
      if (c.tocaEm < 0 || c.clipe.tipo !== "chute" || c.faltaParaTocar <= 0) continue;
      if (c.faltaParaTocar < 0.22 && dist(c, j.corpo) < 13) return o;
    }
    return null;
  }

  /**
   * A chance de o goleiro adivinhar o canto pelo corpo de quem bate. Quem finaliza bem e é frio esconde
   * até o fim: no um contra um entre dois craques, a vantagem é de quem chuta.
   */
  private leOCorpo(j: Jogador3, bate: Jogador3): number {
    const n = bate.notas;
    const le = 0.5 + 0.42 * j.notas.reflexo + 0.12 * j.notas.posicao;
    // O colocado engana: o corpo aberto esconde o canto até a bola sair.
    const i = bate.intencao;
    const esconde = i?.tipo === "chute" && i.jeito === "colocado" ? 0.5 * n.tecnica : 0;
    return limita(le - 0.42 * n.chute - 0.14 * n.frieza - esconde, 0.06, 0.85);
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
    if (this.noPenalti(j)) return;
    const arma = this.quemArma(j);
    c.cresce = this.temQueCrescer(j, arma);
    if (arma) {
      // De perto não dá para esperar a bola sair: ele lê o corpo de quem bate e já cai para um lado.
      const golpe = Math.round((g.t + arma.corpo.faltaParaTocar) * 20);
      const leu = this.leu[j.time];
      if (Math.abs(leu.golpe - golpe) > 3)
        this.leu[j.time] = { golpe, certo: g.rng.chance(this.leOCorpo(j, arma)) };
      return c.parar(b.p);
    }
    // Vem chute no gol? O recuo do companheiro não é chute, mesmo indo na direção do gol: é com o pé.
    if (v.x > 3.5 && falta > 0 && g.ultimo !== j.i && !g.recuado(j)) {
      const t = falta / v.x;
      const noGol = noQuadro(b.prever(Math.min(2.5, t)));
      // Ele não sabe se ela vai para fora: a que passa perto da trave também o faz pular, para garantir.
      const passaPerto = this.duvida(j);
      const perigosa =
        Math.abs(noGol.y) < TRAVE + passaPerto && noGol.z < TRAVESSAO + 0.35 + 0.4 * passaPerto;
      if (perigosa && t < 1.9) {
        // Reage depois de ver a bola sair.
        const leu = this.leu[j.time];
        const certo = leu.certo && Math.abs(leu.golpe - g.ultimoEm * 20) < 4;
        // (A bola com efeito começa indo para fora: ele só acredita nela um instante depois.)
        const engana = certo ? 0 : 0.003 * Math.abs(b.curva);
        if (g.t - g.ultimoEm < (certo ? 0.01 : 0.1 + 0.27 * (1 - ref) + engana))
          return c.parar(b.p);
        const passa = Math.max(0, (eu.x - b.p.x * s) / v.x);
        const la = noQuadro(b.prever(passa));
        if (this.comAMao(j, b.prever(passa)) || t < 0.6) {
          const pedido = {
            tipos: ["defesa"] as const,
            alcance: 0.55 + 0.5 * ref,
            ritmos: [0.85, 1, 1.15, 1.3, 1.45, 1.6],
            altura: 0.5,
            esticado: true,
          };
          // Se dá para agarrar, agarra; espalmar é para a bola forte demais ou longe demais.
          const agarra =
            Math.hypot(b.v.x, b.v.y) < 17 + 12 * ref
              ? c.jeitoDeTocar(b, { ...pedido, altura: 0.32, filtro: (q) => q.segura })
              : null;
          const jeito =
            agarra && agarra.folga < 0.35 + 0.45 * ref ? agarra : c.jeitoDeTocar(b, pedido);
          if (jeito && (jeito.folga < 0.22 || passa < 0.36 || jeito.tempo > passa - 0.05))
            return c.executar(jeito);
          // Não alcança: se estica todo do mesmo jeito.
          if (!jeito && passa < 0.46 && this.pularSemAlcancar(j, la, passa, s)) return;
        }
        // Por cima dele: volta correndo para a linha. Senão, dá um passo para o lado da bola.
        const p =
          la.z > 2.5
            ? { x: LINHA - 0.7, y: limita(noGol.y, -TRAVE, TRAVE) }
            : { x: Math.min(LINHA - 0.6, eu.x), y: limita(la.y, -TRAVE, TRAVE) };
        c.irPara({ x: p.x * s, y: p.y * s }, 1, b.p);
        return;
      }
    }
    if (this.sairNoCruzamento(j)) return;
    // Bola solta perto dele: sai e pega com a mão, ou joga com o pé.
    const minha = g.chegada[j.i]!;
    let deles = 9;
    let nossos = 9;
    for (const q of g.jogadores) {
      if (q === j || !q.ativo) continue;
      if (q.time === j.time) nossos = Math.min(nossos, g.chegada[q.i]!.t);
      else deles = Math.min(deles, g.chegada[q.i]!.t);
    }
    // A pessoa mandou sair: ele vai, chegando antes ou não.
    const mandou = !!g.controle?.goleiroSai && g.controle.time === j.time;
    if (mandou && dist(c, b.p) < 24) {
      deles = 9;
      nossos = 9;
    }
    const M = { x: minha.p.x * s, y: minha.p.y * s };
    const mao = this.comAMao(j, minha.p);
    const sai = 14 + 14 * j.notas.saida;
    const vaiNela =
      minha.t < deles - 0.18 &&
      minha.t < 2.4 &&
      dist(M, GOL) < (mao ? 18 : sai) &&
      (mandou || !this.noPe(this.maisRapido(outro(j.time))));
    const paraMim = g.destinatario === j.i && minha.t < deles - 0.1;
    // Já dominou: a bola é dele até tocar, mesmo com um companheiro do lado.
    const comigo = g.ultimo === j.i && dist(c, b.p) < 2.4 && b.p.z < 0.6 && minha.t < deles + 0.1;
    if ((vaiNela && (mao || minha.t < nossos)) || paraMim || comigo) {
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
        // Apertado, não brinca: tira dali. Quem é bom com os pés fica calmo com o rival mais perto, e
        // ninguém dá chutão tendo um companheiro livre para tocar.
        const aperto = Math.min(...this.visao(j.time).deles.map((o) => dist(o.j.corpo, c)));
        const calma = mistura(11, 6, (j.notas.tecnica + j.notas.passe) / 2);
        const i = j.intencao;
        const facil =
          i?.tipo === "passe" && (aperto > calma - 2 || (aperto > 3.5 && (i.chance ?? 0) > 0.8));
        if ((deles < 1 || aperto < calma) && !facil)
          // Antes do chutão, olha em volta: tem alguém livre para receber?
          j.intencao = (deles > 0.7 && this.saidaDoGoleiro(j, minha.p)) || {
            tipo: "afastar",
            rumo: this.ladoLivre(j, minha.p),
          };
        if (j.intencao?.tipo === "conduzir") j.intencao.rapidez = 2.5;
      }
      this.irNaBola(j, minha.p);
      if (g.passo % 2 === 0) g.tentarTocar(j);
      return;
    }
    j.intencao = null;
    // Com a bola no alto, ele se põe para onde ela vai cair, não para onde ela está passando.
    const cai = b.p.z > 1.6 && g.naMao < 0 ? queda(g, 2.2, 2.6) : null;
    const p = this.lugarDoGoleiro(j, cai && g.naAreaDe(j.time, cai.p, 6) ? cai.p : b.p);
    const longe = dist(c, p);
    // Volta para o lugar de frente para a bola; só vira as costas se estiver muito longe do gol.
    if (longe < 0.45) c.parar(b.p);
    else if (longe < 9) c.recuar(p, limita(1.4 + longe * 1.1, 1.4, 4.6), b.p);
    else c.irPara(p, 0.9, b.p);
  }

  /** O companheiro livre para quem o goleiro apertado toca de primeira, se ele enxergar um. */
  private saidaDoGoleiro(j: Jogador3, de: V2): Intencao | null {
    const passe = this.outroPasse(j, rumoDe(this.jogo.ataca[j.time], 0), 2, de, 6, 34);
    return passe && passe.chance! > 0.92 - 0.2 * j.notas.passe ? passe : null;
  }

  /** Quanto para fora da trave (m) a bola ainda assusta: muda de chute para chute, e quem lê bem se engana menos. */
  private duvida(j: Jogador3): number {
    const g = this.jogo;
    const d = this.medo[j.time];
    if (d.em !== g.ultimoEm) {
      d.em = g.ultimoEm;
      d.ate = 0.9 + g.rng.float(0, 1.3) * (1.25 - 0.5 * j.notas.posicao);
    }
    return d.ate;
  }
  private readonly medo = [
    { em: -9, ate: 0 },
    { em: -9, ate: 0 },
  ] as [{ em: number; ate: number }, { em: number; ate: number }];

  /** O pulo que não chega: ele vai para o canto da bola até onde o corpo dá. */
  private pularSemAlcancar(j: Jogador3, la: V3, passa: number, s: number): boolean {
    const c = j.corpo;
    const dy = la.y - c.y * s;
    if (Math.abs(dy) < 0.5 || la.z > 3.2) return false;
    const ate = c.y * s + Math.sign(dy) * Math.min(Math.abs(dy), 2.1 + 0.4 * j.notas.impulsao);
    const z = Math.min(la.z, 1.9);
    const { p, v } = this.jogo.bola;
    const jeito = c.jeitoDeTocar(
      {
        v,
        prever: (t: number) => {
          const u = limita(t / Math.max(0.2, passa), 0, 1);
          return { x: mistura(p.x, c.x, u), y: ate * s, z };
        },
      },
      {
        tipos: ["defesa"],
        alcance: 2.2,
        ritmos: [1, 1.15, 1.3],
        altura: 0.8,
        esticado: true,
        filtro: (k) => !!k.deita,
      },
    );
    if (!jeito) return false;
    c.executar(jeito);
    return true;
  }

  /** No pênalti ele já escolheu o lado: pula nele, certo ou errado, e o alcance decide o resto. */
  private noPenalti(j: Jogador3): boolean {
    const g = this.jogo;
    const c = j.corpo;
    const b = g.bola;
    const p = g.arbitro.penalti;
    if (!p || p.time === j.time || g.t - p.em > 0.9) return false;
    if (g.ultimo !== g.arbitro.cobrou) return false;
    if (p.daPessoa) {
      const { canto } = g.controle!;
      const vai = b.prever(Math.min(0.6, Math.abs((LINHA - Math.abs(b.p.x)) / (b.v.x || 1)))).y;
      if (canto) {
        p.palpite = Math.abs(vai) > 0.6 && Math.sign(vai) === canto ? "certo" : "errado";
        p.daPessoa = false;
        p.lado = canto;
      } else if (g.t - p.em > 0.14) p.daPessoa = false;
    }
    if (p.palpite === "meio") {
      if (g.t - p.em > 0.32) return false;
      c.parar(b.p);
      return true;
    }
    // O lado errado é o espelho da bola; se ela vai no meio, ele pula para um dos cantos.
    const falta = Math.min(0.6, Math.abs((LINHA - Math.abs(b.p.x)) / (b.v.x || 1)));
    const chega = b.prever(falta).y;
    const fora = p.lado ? p.lado * 2.4 : Math.abs(chega) < 1 ? (j.i % 2 ? 2.4 : -2.4) : 0;
    const errado = p.palpite === "errado";
    const jeito = errado
      ? null
      : c.jeitoDeTocar(b, {
          tipos: ["defesa"],
          alcance: -0.04 + 0.5 * j.notas.reflexo + 0.05 * nivel(j, "pegadorDePenalti"),
          ritmos: [1, 1.15, 1.3],
          altura: 0.45,
          esticado: true,
          filtro: (k) => !!k.deita || Math.abs(chega) < 1.3,
        });
    if (jeito) c.executar(jeito);
    // Para o lado errado ele se atira na hora. Para o certo, vai chegando enquanto ainda dá para pegar, e no
    // fim se atira mesmo sem alcançar.
    else if (
      !(errado || falta < 0.2) ||
      !this.atirarSe(j, errado ? fora || -chega : chega, errado ? 0.7 : b.prever(falta).z)
    )
      c.irPara(
        { x: c.x, y: limita(errado ? fora || -chega : chega, -TRAVE, TRAVE) },
        0.55 + 0.3 * j.notas.reflexo,
        b.p,
      );
    return true;
  }

  /** O mergulho para um lado do gol, com ou sem chance de pegar: vai até onde o corpo dele dá. */
  private atirarSe(j: Jogador3, y: number, z: number): boolean {
    const c = j.corpo;
    const lado = Math.sign(y - c.y) || 1;
    const ate = c.y + lado * Math.min(Math.abs(y - c.y), 1.9 + 0.5 * j.notas.impulsao);
    // No quadro do corpo dele, que olha para o campo, o lado esquerdo é o positivo.
    const esquerda = lado * this.jogo.ataca[j.time];
    const alvo = {
      v: this.jogo.bola.v,
      prever: (t: number) => ({
        x: c.x,
        y: mistura(c.y, ate, limita(t / 0.4, 0, 1)),
        z: limita(z, 0.25, 1.8),
      }),
    };
    for (const alcance of [0.6, 1.3]) {
      const jeito = c.jeitoDeTocar(alvo, {
        tipos: ["defesa"],
        alcance,
        ritmos: [1, 1.15, 1.3],
        altura: 0.7,
        esticado: true,
        filtro: (k) => !!k.deita && k.toque!.x * esquerda > 0.5,
      });
      if (jeito) {
        c.executar(jeito);
        return true;
      }
    }
    return false;
  }

  /** A chance de o companheiro ganhar no alto uma bola que cai em `onde` (no campo). */
  private ganhaNoAlto(m: Visto, v: Visao, onde: V2): number {
    let perto = 5;
    let marca: Jogador3 | null = null;
    for (const o of v.deles) {
      if (o.j.goleiro) continue;
      const d = dist(o.j.corpo, onde);
      if (d < perto) {
        perto = d;
        marca = o.j;
      }
    }
    const forca = (j: Jogador3) => alcanceDaCabeca(j, 3) + 0.25 * j.notas.cabeca;
    const alto = marca ? forca(m.j) - forca(marca) : 0.4;
    const chega = m.j.corpo.tempoAte(onde) < 1.6 ? 1 : 0.4;
    return chega * limita(0.36 + 0.9 * alto + 0.08 * (perto - 1), 0.1, 0.75);
  }

  /** O quanto uma bola alta que cai ali é do goleiro (0 a 1). `p` no quadro de quem ataca. */
  private daMaoDele(goleiro: Jogador3 | undefined, p: V2): number {
    if (!goleiro) return 0;
    const { saida } = goleiro.notas;
    return (
      (0.45 + 0.55 * saida) *
      limita((5.5 + 4 * saida - (LINHA - p.x)) / 2, 0, 1) *
      limita((8 + 4 * saida - Math.abs(p.y)) / 3, 0, 1)
    );
  }

  /**
   * O cruzamento e o escanteio são dele: com as mãos ele alcança mais alto que todos. Vai em toda bola em
   * que chega antes da testa do rival; quem não sabe sair mede mal o tempo, e às vezes fica ou se atrasa.
   */
  private sairNoCruzamento(j: Jogador3): boolean {
    const g = this.jogo;
    const b = g.bola;
    g.goleiroVai[j.time] = false;
    if ((b.p.z < 1.2 && b.v.z < 3) || g.naMao >= 0) return false;
    const c = j.corpo;
    const { saida } = j.notas;
    const bola = Math.round(g.ultimoEm * 100);
    const estado = this.saiu[j.time];
    if (estado.bola !== bola) {
      estado.bola = bola;
      estado.erro = g.rng.normal(0, 0.03 + 0.16 * (1 - saida));
      estado.vai = false;
    }
    // Lê a bola antes de sair.
    if (g.t - g.ultimoEm < 0.16 + 0.16 * (1 - saida)) return false;
    // Ele acha que chega a tempo (o pior acha errado) e vai; no caminho, só desiste se a perder de vez.
    const q = encontroDoGoleiro(g, j, estado.vai ? -0.15 : estado.erro);
    if (!q || !g.naAreaDe(j.time, q.p, -0.5) || !this.comAMao(j, q.p)) return false;
    const fundo = LINHA - q.p.x * -g.ataca[j.time];
    const rival = rivalNoAlto(g, j.time);
    if (!estado.vai) {
      if (fundo > 4.5 + 4 * saida || Math.abs(q.p.y) > 7 + 4 * saida) return false;
      if (q.t > rival - 0.04) return false;
      estado.vai = true;
    }
    g.goleiroVai[j.time] = true;
    const alcance = alcanceDasMaos(j);
    const pedido = {
      tipos: ["defesa"] as const,
      alcance: 0.8,
      alcancaAte: alcance,
      esticado: true,
    };
    // Segura no alto. No meio de muita gente, ou atrasado, soca.
    const gente = g.doTime(outro(j.time)).filter((o) => dist(o.corpo, q.p) < 1.4).length;
    const soca = gente > 1 + 2 * saida || (rival < 9 && q.t > rival - 0.02);
    const agarra = soca
      ? null
      : c.jeitoDeTocar(b, {
          ...pedido,
          ritmos: [0.35, 0.45, 0.6, 0.8, 1, 1.2],
          filtro: (k) => k.segura && k.toque!.z > 1.35 && !k.deita,
        });
    const espera = !soca && q.t > 0.12;
    const jeito =
      agarra ??
      (espera
        ? null
        : c.jeitoDeTocar(b, {
            ...pedido,
            ritmos: [0.9, 1, 1.2, 1.4],
            filtro: (k) => k.toque!.z > 1.9 && !k.deita,
          }));
    // Espera um passo atrás do ponto, para a bola cair na frente do peito e não em cima da cabeça.
    const n = Math.hypot(b.v.x, b.v.y) || 1;
    if (jeito) c.executar(jeito);
    else c.irPara({ x: q.p.x + (b.v.x / n) * 0.4, y: q.p.y + (b.v.y / n) * 0.4 }, 1, b.p);
    return true;
  }

  /** Para onde vai o chutão: por cima de quem fecha na frente, onde um companheiro pode brigar por ela. */
  private ladoDoChutao(j: Jogador3, p: V2, longe = 32): number {
    const g = this.jogo;
    const s = g.ataca[j.time];
    let melhor = 0;
    let nota = -Infinity;
    for (let k = -4; k <= 4; k++) {
      const a = k * 0.28;
      const u = { x: Math.cos(a) * s, y: Math.sin(a) };
      const cai = { x: p.x + u.x * longe, y: p.y + u.y * longe };
      let abafa = 0;
      let nosso = 20;
      let deles = 20;
      for (const o of g.jogadores) {
        if (o === j || o.goleiro || !o.ativo || o.fora) continue;
        const d = dist(o.corpo, cai);
        if (o.time === j.time) nosso = Math.min(nosso, d);
        else {
          deles = Math.min(deles, d);
          const dx = o.corpo.x - p.x;
          const dy = o.corpo.y - p.y;
          const ao = dx * u.x + dy * u.y;
          if (ao > 0 && ao < 4)
            abafa = Math.max(abafa, limita(1.3 - Math.abs(dx * u.y - dy * u.x), 0, 1));
        }
      }
      const fora = Math.max(0, Math.abs(cai.y) - LATERAL + 2);
      // Para fora, nunca para o meio: o que passa na frente da área volta como chute.
      const passa = p.y + u.y * longe * 0.45;
      const fundo = limita((-(p.x + u.x * longe * 0.45) * s) / 20, 0, 1);
      const meio = fundo * limita(1.35 - Math.abs(passa) / 15, 0, 1);
      const cruza = Math.sign(p.y) !== Math.sign(u.y) && Math.abs(p.y) > 6 ? Math.abs(u.y) : 0;
      const x =
        limita(deles - nosso, -8, 8) * 0.12 -
        1.6 * abafa -
        0.8 * meio -
        1.4 * cruza -
        0.04 * fora +
        0.4 * Math.cos(a) +
        // Rebote no meio, na frente da área, volta como chute.
        (Math.abs(cai.y) > 12 ? 0.25 : 0);
      if (x > nota) {
        nota = x;
        melhor = rumoDe(u.x, u.y);
      }
    }
    return melhor;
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

  /** Se a reposição de agora vai direto para o ataque (decidido uma vez, quando ele pega a bola). */
  private readonly direta: [Direta, Direta] = [
    { em: -1, vai: false },
    { em: -1, vai: false },
  ];
  /** Com a bola nas mãos: levanta a cabeça, anda até a frente da área e repõe. */
  private comABola(j: Jogador3) {
    const g = this.jogo;
    if (g.controle?.comAMao(j)) return;
    const c = j.corpo;
    const s = g.ataca[j.time];
    const tem = g.t - g.maosDesde;
    const v = this.visao(j.time);
    const eu = { x: c.x * s, y: c.y * s };
    // Espera o time sair (menos quando é para contra-atacar: aí repõe logo).
    const espera = g.times[j.time].plano.recuperou === 1 ? 1.3 : 2.8;
    // Time que joga direto, ou que não sai bem com a bola no chão, manda logo para a frente às vezes.
    if (this.direta[j.time].em !== g.maosDesde) {
      const zaga = v.meus.filter((o) => o.j.vaga.posicao === "Z" || o.j.vaga.posicao === "L");
      const passe = zaga.reduce((x, o) => x + o.j.notas.passe, 0) / Math.max(1, zaga.length);
      const chance =
        0.12 + 0.9 * (0.6 - passe) + 0.3 * (g.times[j.time].plano.perfil.saidaLonga - 1);
      this.direta[j.time] = { em: g.maosDesde, vai: g.rng.chance(limita(chance, 0.04, 0.7)) };
    }
    const direto = this.direta[j.time].vai;
    if (tem > espera && g.passo % 10 === j.i % 10) {
      let melhor: { x: number; m: Visto; p: V2 } | null = null;
      const rivais = v.deles.map((o) => o.j);
      for (const m of v.meus) {
        if (direto || m.j === j || m.x > Math.max(0, v.linha) + 0.2) continue;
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
      } else if (direto || tem > espera + 1.8) {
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
  /**
   * No escanteio e na falta para a área: quem está solto, ou ganha no alto de quem o marca, e para onde
   * ele vai correr. O que o técnico pediu pesa, mas o batedor olha a área antes; a visão dele diz o
   * quanto enxerga, e o pé, se a bola chega lá.
   */
  private quemProcurar(
    j: Jogador3,
    p: Parada,
    v: Visao,
    perto: number,
  ): { m: Visto; ponto: V2 } | null {
    const g = this.jogo;
    const r = g.rng;
    const s = g.ataca[j.time];
    const { batida } = g.times[j.time].plano.tatica.bolaParada;
    const goleiro = g.goleiroDe(outro(j.time));
    let melhor: { m: Visto; ponto: V2 } | null = null;
    let maior = -Infinity;
    for (const m of v.meus) {
      if (m.j === j || m.j.goleiro || m.x < 28 || Math.abs(m.y) > 16) continue;
      const vai = p.corre.get(m.j.i);
      const q = vai ? { x: vai.x * s, y: vai.y * s } : { x: m.x, y: m.y };
      let livre = 6;
      let marca: Jogador3 | null = null;
      for (const o of v.deles) {
        if (o.j.goleiro) continue;
        const d = Math.min(dist(o, m), dist(o, q) + 0.8);
        if (d < livre) {
          livre = d;
          marca = o.j;
        }
      }
      const alto =
        alcanceDaCabeca(m.j, 3) +
        0.25 * m.j.notas.cabeca -
        (marca ? alcanceDaCabeca(marca, 2) + 0.25 * marca.notas.cabeca : 0);
      // Em cima do goleiro que sabe sair, a bola é dele.
      const doGoleiro = goleiro ? 1.3 * this.daMaoDele(goleiro, q) : 0;
      const pede =
        batida === "primeiro-pau"
          ? 0.5 * limita((q.y * perto) / 5, -1, 1)
          : batida === "segundo-pau"
            ? -0.5 * limita((q.y * perto) / 5, -1, 1)
            : batida === "fechada"
              ? 0.05 * (q.x - 44)
              : batida === "aberta"
                ? -0.05 * (q.x - 44)
                : 0;
      const x =
        0.32 * Math.min(livre, 4) +
        (marca ? 1.6 * limita(alto, -0.4, 0.5) : 0.3) +
        0.07 * limita(q.x - 36, 0, 11) +
        pede -
        doGoleiro +
        r.normal(0, 0.12 + 0.3 * (1 - j.notas.visao));
      if (x > maior) {
        maior = x;
        // A bola cai onde ele vai chegar, um pouco à frente do marcador.
        melhor = { m, ponto: { x: Math.min(q.x + 0.5, LINHA - 3.2), y: q.y + perto * 0.4 } };
      }
    }
    return melhor;
  }

  /** Na falta e no lateral: para onde ele corre para se oferecer. Repensa a cada segundo, mais ou menos. */
  pedirACobranca(j: Jogador3, p: Parada): V2 {
    const g = this.jogo;
    if (g.t < j.pensaLugar) return j.destino;
    j.pensaLugar = g.t + 0.8 + 0.06 * (j.i % 6);
    const r = g.rng;
    const s = g.ataca[j.time];
    const v = this.visao(j.time);
    const b = { x: p.ponto.x * s, y: p.ponto.y * s };
    const eu = { x: j.corpo.x * s, y: j.corpo.y * s };
    const pede = p.oferece.get(j.i);
    const base = g.q(j.time, pede ?? this.lugarTatico(j, "ataque", p.ponto));
    const rivais = v.deles.map((o) => o.j);
    const longe = p.tipo === "lateral" ? 20 : 34;
    const marcado = v.deles.some((o) => dist(o, eu) < 3);
    const nota = (q: V2) => {
      let livre = 7;
      for (const o of v.deles) livre = Math.min(livre, Math.hypot(o.x - q.x, o.y - q.y));
      let amigo = 9;
      for (const o of v.meus)
        if (o.j !== j)
          amigo = Math.min(amigo, dist({ x: o.j.destino.x * s, y: o.j.destino.y * s }, q));
      const d = dist(b, q);
      return (
        livre * 0.28 +
        (d < longe ? 3 * chanceNoPonto(p.ponto, { x: q.x * s, y: q.y * s }, rivais) : 0.3) +
        // Para a frente da bola vale mais: é para lá que o time quer ir.
        (pede ? 0 : 0.07 * limita(q.x - b.x, -12, 16)) -
        (pede ? 0.2 : 0.1) * dist(q, base) -
        // Marcado, ele sai do lugar para se livrar; livre, espera a bola.
        (pede
          ? marcado
            ? -0.12 * Math.min(dist(q, eu), 5)
            : 0.15 * dist(q, eu)
          : 0.06 * dist(q, eu)) -
        0.6 * Math.max(0, 8 - amigo) -
        (d < 6 ? 2 : 0)
      );
    };
    let melhor = base;
    let maior = -Infinity;
    const tentar = (q: V2) => {
      q.x = limita(q.x, -LINHA + 4, Math.max(b.x, v.linha - 0.6, 0));
      q.y = limita(q.y, -LATERAL + 2, LATERAL - 2);
      const x = nota(q);
      if (x > maior) {
        maior = x;
        melhor = q;
      }
    };
    tentar({ ...base });
    tentar({ x: j.destino.x * s, y: j.destino.y * s });
    const raio = pede ? 5.5 : j.vaga.posicao === "Z" ? 5 : 11;
    const em = pede ? base : eu;
    for (let k = 0; k < 10; k++)
      tentar({ x: em.x + r.float(-raio, raio), y: em.y + r.float(-raio, raio) });
    j.destino = { x: melhor.x * s, y: melhor.y * s };
    return j.destino;
  }

  /** Quem se oferece no lateral, com a bola na marca e o time ainda se arrumando. */
  oferecer(p: Parada): Map<number, V2> {
    const g = this.jogo;
    const time = p.time;
    const s = g.ataca[time];
    const colegas = g
      .doTime(time)
      .filter((o) => !o.goleiro && o.i !== p.cobrador)
      .map((o) => ({ j: o, x: o.corpo.x * s, y: o.corpo.y * s }));
    const base = new Map(
      colegas.map((o) => [o.j.i, g.q(time, this.lugarTatico(o.j, "ataque", p.ponto))] as const),
    );
    const quem = quemSeOferece(colegas, base, g.q(time, p.ponto));
    return new Map([...quem].map(([i, q]) => [i, g.q(time, q)]));
  }

  private melhorNoLateral(j: Jogador3, p: Parada): { m: Visto; ponto: V2; chance: number } | null {
    const g = this.jogo;
    const v = this.visao(j.time);
    const rivais = v.deles.map((o) => o.j);
    const P = g.q(j.time, p.ponto);
    let melhor: { m: Visto; ponto: V2; chance: number } | null = null;
    let nota = -Infinity;
    for (const m of v.meus) {
      const d = dist(P, m);
      if (m.j === j || d < 3.5 || d > 23 || m.j.goleiro) continue;
      const { ponto, chance } = chanceDoArremesso(p.ponto, m.j, rivais);
      if (Math.abs(ponto.y) > LATERAL - 1 || Math.abs(ponto.x) > LINHA - 1) continue;
      const q = g.q(j.time, ponto);
      // Primeiro que chegue; entre os livres, o que leva o time para a frente ou tem campo.
      const x =
        chance +
        0.006 * limita(q.x - P.x, -12, 14) +
        0.12 * this.respiro(v, q) +
        this.valor(q) * 0.5;
      if (x > nota) {
        nota = x;
        melhor = { m, ponto, chance };
      }
    }
    return melhor;
  }
  temLivreNoLateral(j: Jogador3, p: Parada): boolean {
    return (this.melhorNoLateral(j, p)?.chance ?? 0) > 0.86;
  }

  decidirCobranca(j: Jogador3, p: Parada) {
    const g = this.jogo;
    const r = g.rng;
    const s = g.ataca[j.time];
    const v = this.visao(j.time);
    const P = { x: p.ponto.x * s, y: p.ponto.y * s };
    const o = j.ordem;
    if (o && (o.tipo === "passar" || o.tipo === "chutar")) {
      const forca = o.forca ?? 0.4;
      if (p.tipo === "penalti" || (p.tipo === "falta" && o.tipo === "chutar")) {
        const lado = o.tipo === "chutar" ? (o.lado ?? 0) : Math.sign(doRumo(o.rumo).y);
        const canto = TRAVE - mistura(0.95, 0.42, limita(j.notas.penalti, 0, 1));
        const porCima = p.tipo === "falta";
        j.intencao = {
          tipo: "chute",
          alvo: {
            x: LINHA * s,
            y: lado * canto,
            z:
              forca > 0.92
                ? 3.1
                : porCima
                  ? mistura(1.2, 2.15, forca)
                  : mistura(0.2, 2.1, limita(forca * 1.2, 0, 1)),
          },
          ...(porCima && o.tipo === "chutar" && o.jeito === "super" && { jeito: "super" }),
        };
        return;
      }
      // (Na saída e no lateral não se chuta: vale como passe para onde ele aponta.)
      const i = this.obedecer(
        j,
        o.tipo === "passar" && p.tipo !== "lateral"
          ? o
          : {
              tipo: "passar",
              rumo: o.tipo === "passar" ? o.rumo : rumoDe(s, 0),
              forca,
              alto: p.tipo === "lateral",
            },
      );
      if (i) {
        j.intencao = i;
        return;
      }
    }
    const passe = (m: Visto, ponto: V2, alto: boolean, cruza = false): Intencao => ({
      tipo: "passe",
      para: m.j.i,
      ponto: { x: ponto.x * s, y: ponto.y * s },
      alto,
      cruza,
    });
    if (p.tipo === "penalti") {
      const n = j.notas;
      const q = limita(
        0.5 * n.penalti + 0.35 * n.frieza + 0.15 * n.potencia + 0.08 * nivel(j, "penaltiFrio"),
        0,
        1.1,
      );
      // No meio (forte ou de cavadinha) é coisa de quem tem sangue-frio; o resto escolhe um canto. O bom
      // batedor mira perto da trave e sobe a bola; o inseguro bate mais no seguro, e o goleiro agradece.
      const meio = r.chance(0.04 + 0.14 * Math.max(0, n.frieza - 0.55));
      const lado = r.chance(0.5) ? 1 : -1;
      const canto = TRAVE - mistura(1.35, 0.45, q) + r.float(-0.2, 0.1);
      const x = r.float(0, 1);
      const alto = 0.12 + 0.3 * q;
      j.intencao = {
        tipo: "chute",
        alvo: {
          x: LINHA * s,
          y: meio ? r.float(-0.4, 0.4) : lado * canto,
          z: meio
            ? r.float(0.8, 1.9)
            : x < alto
              ? r.float(1.6, 2.1)
              : x < alto + 0.25
                ? r.float(0.8, 1.3)
                : r.float(0.15, 0.5),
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
      const vai = this.melhorNoLateral(j, p);
      const m =
        vai?.m ?? v.meus.filter((o) => o.j !== j).sort((a, b) => dist(P, a) - dist(P, b))[0]!;
      const ponto = vai ? { x: vai.ponto.x * s, y: vai.ponto.y * s } : m;
      j.intencao = passe(m, ponto, true);
      return;
    }
    const d = dist(P, GOL);
    if (p.tipo === "falta" && d < 31 && Math.abs(Math.atan2(P.y, LINHA - P.x)) < 0.85) {
      const quer =
        0.35 + 0.4 * j.notas.falta + 0.15 * j.notas.longe - limita((d - 22) / 20, 0, 0.4);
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
    const perto = Math.sign(P.y) || 1;
    if (p.curto >= 0) {
      const m = v.meus.find((o) => o.j.i === p.curto);
      if (m && dist(P, m) < 14 && r.chance(0.92)) {
        j.intencao = passe(m, m, false);
        return;
      }
    }
    if (p.naArea.size && P.x > 15 && Math.abs(P.y) > 12) {
      const alvo = this.quemProcurar(j, p, v, perto);
      if (alvo) {
        j.intencao = passe(alvo.m, alvo.ponto, true, true);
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
        for (const l of this.passesPara(p.ponto, m, rivais, s, 0, j.notas.passe)) {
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
