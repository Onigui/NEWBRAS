/**
 * A partida com corpo: 11 contra 11 no campo inteiro. O corpo e a bola são o jogo: cada jogador
 * decide (`cabeca3d.ts`), o corpo tenta executar com movimentos de verdade e o lance se resolve no
 * contato. O pé alcança a bola ou não alcança; a perna acerta o adversário ou não acerta. O juiz
 * (`arbitro3d.ts`) vê o que aconteceu e aplica a regra. Mesma semente, mesmo jogo.
 *
 * O campo tem a origem no centro: x no comprimento (os gols em ±52,5), y na largura (±34), z para
 * cima. O time da casa começa atacando para x positivo.
 */
import { detalhesDosAtributos, type Detalhes, type PapelEmCampo } from "@newbras/data";
import { Rng } from "../rng";
import { COMPORTAMENTO, type Comportamento } from "../partida/funcoes";
import { papelNaVaga, vagasDaEscalacao } from "../partida/escalacao";
import type { InstrucoesIndividuais } from "../partida/individuais";
import type { Instrucoes } from "../partida/tatica";
import { comportamentoComIndividuais } from "../tempo-real/individuais";
import { personalidade, type Personalidade } from "../tempo-real/personalidade";
import type { Vaga } from "../partida/formacoes";
import type { TimePartida } from "../partida/tipos";
import { Arbitro } from "./arbitro3d";
import { Bola, forcaDoPasse, LINHA, mirar, PASSO, RAIO } from "./bola";
import { Cabeca } from "./cabeca3d";
import { clipesDoTipo, type Clipe } from "./clipes";
import { Corpo, type JeitoDeTocar } from "./corpo";
import { passePeloAlto, passeRasteiro, type Leitura } from "./passe3d";
import { Plano } from "./tatica3d";
import { MAO_DIREITA, MAO_ESQUERDA, PE_DIREITO, PE_ESQUERDO } from "./esqueleto";
import { dist, doRumo, gira, limita, mistura, rumoDe, volta, type V2, type V3 } from "./vetor";

export type Lado = 0 | 1;
export const outro = (t: Lado): Lado => (t === 0 ? 1 : 0);

/** Notas de 0 a 1, tiradas dos sub-atributos da ficha. */
export interface NotasDoCorpo {
  velocidade: number;
  agilidade: number;
  tecnica: number;
  passe: number;
  lancamento: number;
  cruzamento: number;
  chute: number;
  longe: number;
  forca: number;
  cabeca: number;
  impulsao: number;
  visao: number;
  desarme: number;
  marcacao: number;
  posicao: number;
  agressividade: number;
  frieza: number;
  reflexo: number;
  saida: number;
}

export type Intencao =
  | { tipo: "chute"; alvo: V3 }
  | {
      tipo: "passe";
      para: number;
      ponto: V2;
      alto: boolean;
      cruza: boolean;
      /** Quanto adiante do companheiro ele quer a bola (no campo). */
      frente?: V2;
      rapidez?: number;
    }
  | { tipo: "conduzir"; rumo: number; rapidez: number; mantem?: number }
  | { tipo: "afastar"; rumo: number };

export interface Jogador3 {
  i: number;
  id: string;
  nome: string;
  time: Lado;
  goleiro: boolean;
  vaga: Vaga;
  papel: PapelEmCampo;
  comp: Comportamento;
  /** O jeito dele e o que o técnico pediu só para ele. */
  p: Personalidade;
  ind: InstrucoesIndividuais;
  forca: number;
  notas: NotasDoCorpo;
  /** O que ele acha de cada opção agora, e até quando acha isso. */
  palpites: Map<string, number>;
  palpiteAte: number;
  /** Quando ele procura outro lugar para receber. */
  pensaLugar: number;
  /** Já está no lugar que queria. */
  chegou: boolean;
  corpo: Corpo;
  intencao: Intencao | null;
  decideEm: number;
  /** Só tenta tocar na bola depois disto (se recupera de um erro). */
  prontoEm: number;
  /** Quem ele marca. */
  marca: number;
  /** Onde ele quer estar sem a bola. */
  destino: V2;
  /** Até quando corre nas costas da zaga. */
  infiltra: number;
  caidoAte: number;
  /** Quando ele fez (ou sofreu) a última falta. */
  faltouEm: number;
  amarelos: number;
  expulso: boolean;
  /** Já saiu de campo. */
  fora: boolean;
}

export interface Time3 {
  lado: Lado;
  nome: string;
  readonly inst: Instrucoes;
  plano: Plano;
  dados: TimePartida;
}

export type TipoDoToque =
  | "passe"
  | "cruzamento"
  | "chute"
  | "cabeceio"
  | "afastou"
  | "toque"
  | "desarme"
  | "bloqueio"
  | "defesa"
  | "mao";

export type TipoDeEventoDoJogo =
  | TipoDoToque
  | "carrinho"
  | "drible"
  | "falta"
  | "vantagem"
  | "trave"
  | "agarrou"
  | "gol"
  | "gol-contra"
  | "lateral"
  | "escanteio"
  | "tiro-de-meta"
  | "impedimento"
  | "penalti"
  | "amarelo"
  | "vermelho"
  | "dois-toques"
  | "oito-segundos"
  | "saida"
  | "cobranca"
  | "acrescimo"
  | "intervalo"
  | "fim";

export interface EventoDoJogo {
  t: number;
  tipo: TipoDeEventoDoJogo;
  jogador: number;
  outro?: number;
  x: number;
  y: number;
  valor?: number;
}

/** De um atributo (0 a 100) para 0 a 1, como o motor usa: 40 já é fraco para um profissional. */
const deNota = (n: number) => limita((n - 40) / 59, 0, 1);

function notasDe(d: Detalhes, goleiro: boolean): NotasDoCorpo {
  const n = (k: string, padrao = 50) => (d as Record<string, number>)[k] ?? padrao;
  const m = (...pares: [string, number][]) =>
    deNota(pares.reduce((s, [k, p]) => s + n(k) * p, 0) / pares.reduce((s, [, p]) => s + p, 0));
  const g = goleiro ? 45 : 50;
  return {
    velocidade: goleiro ? 0.35 : m(["pique", 0.75], ["aceleracao", 0.25]),
    agilidade: goleiro ? deNota(n("elasticidade", 60)) : m(["agilidade", 0.6], ["aceleracao", 0.4]),
    tecnica: goleiro ? 0.25 : m(["controle", 0.6], ["drible", 0.4]),
    passe: goleiro ? deNota(n("reposicao", g)) : m(["passeCurto", 1]),
    lancamento: goleiro ? deNota(n("reposicao", g)) : m(["passeLongo", 1]),
    cruzamento: goleiro ? 0 : m(["cruzamento", 0.7], ["efeito", 0.3]),
    chute: goleiro ? 0 : m(["finalizacao", 1]),
    longe: goleiro ? 0 : m(["chuteLonge", 1]),
    forca: goleiro ? 0.5 : m(["forca", 0.6], ["equilibrio", 0.4]),
    cabeca: goleiro ? 0.1 : m(["precisaoDeCabeca", 0.6], ["tempoDeBola", 0.4]),
    impulsao: goleiro ? 0.5 : m(["impulsao", 1]),
    visao: goleiro ? 0.4 : m(["visao", 0.7], ["reacao", 0.3]),
    desarme: goleiro ? 0.1 : m(["desarme", 1]),
    marcacao: goleiro ? 0.1 : m(["marcacao", 0.6], ["interceptacao", 0.4]),
    posicao: goleiro ? deNota(n("colocacao", 60)) : m(["posicionamento", 1]),
    agressividade: goleiro ? 0.2 : m(["agressividade", 1]),
    frieza: deNota(n("frieza", 60)),
    reflexo: goleiro ? m(["reflexo", 0.8], ["encaixe", 0.2]) : 0.1,
    saida: goleiro ? deNota(n("saida", 60)) : 0,
  };
}

export interface OpcoesDoJogo3D {
  semente: string;
  casa: TimePartida;
  fora: TimePartida;
  /** A altura de cada jogador (m), quando se sabe. */
  altura?: (id: string) => number;
}

const ARREMESSOS = () =>
  clipesDoTipo("lancamento", "passe").filter((c) => c.toque && /throw/.test(c.nome));
let arremessos: Clipe[] | null = null;

export class Jogo3D {
  readonly bola = new Bola();
  readonly jogadores: Jogador3[] = [];
  readonly times: [Time3, Time3];
  readonly eventos: EventoDoJogo[] = [];
  readonly placar: [number, number] = [0, 0];
  readonly rng: Rng;
  readonly arbitro: Arbitro;
  readonly cabeca: Cabeca;
  t = 0;
  passo = 0;
  /** Para que lado cada time ataca (o sinal do x do gol adversário). */
  ataca: [1 | -1, 1 | -1] = [1, -1];
  /** De quem é a bola, e desde quando. */
  posse: Lado = 0;
  posseEm = 0;
  /** Desde quando a bola está com quem tocou por último. */
  donoDesde = 0;
  /** Quem tocou por último, quando e como. */
  ultimo = -1;
  ultimoEm = -9;
  ultimoToque: TipoDoToque = "toque";
  /** Para quem vai o passe. */
  destinatario = -1;
  /** Quem está com a bola nas mãos (o goleiro ou quem cobra o lateral). */
  naMao = -1;
  maosDesde = 0;
  /** Quantas vezes a bola foi reposta em outro lugar com o jogo parado (a tela some com ela e mostra lá). */
  reposicoes = 0;
  /** Quantas vezes os jogadores foram postos em outro lugar (o segundo tempo): a tela corta a cena. */
  cortes = 0;
  /** Quando e onde cada um alcança a bola. */
  readonly chegada: { t: number; p: V3 }[] = [];

  constructor(o: OpcoesDoJogo3D) {
    this.rng = new Rng(`jogo3d-${o.semente}`);
    const montar = (dados: TimePartida, lado: Lado): Time3 => {
      const vagas = vagasDaEscalacao(dados.escalacao);
      const porId = new Map(dados.jogadores.map((j) => [j.id, j]));
      dados.escalacao.titulares.forEach((id, k) => {
        const j = porId.get(id);
        const vaga = vagas[k];
        if (!j || !vaga) return;
        const goleiro = vaga.posicao === "G";
        const d = detalhesDosAtributos(
          j.id,
          j.posicao,
          j.atributos,
          undefined,
          undefined,
          j.detalhes ?? {},
        );
        const notas = notasDe({ ...d, frieza: d.frieza ?? j.frieza ?? 60 }, goleiro);
        const n = (k: string) => (d as Record<string, number>)[k] ?? 50;
        const ind = dados.individuais?.[j.id] ?? {};
        const papel = papelNaVaga(j, vaga, dados.escalacao.papeis?.[k] ?? null);
        this.jogadores.push({
          i: this.jogadores.length,
          id: j.id,
          nome: j.nome,
          time: lado,
          goleiro,
          vaga,
          papel,
          comp: comportamentoComIndividuais(COMPORTAMENTO[papel.funcao], ind),
          p: personalidade(j.id, {
            drible: n("drible"),
            agilidade: n("agilidade"),
            finalizacao: n("finalizacao"),
            chuteLonge: n("chuteLonge"),
            visao: n("visao"),
            passeLongo: n("passeLongo"),
            marcacao: n("marcacao"),
            folego: n("folego"),
            pique: n("pique"),
            posicionamento: n("posicionamento"),
            reacao: n("reacao"),
          }),
          ind,
          forca: j.forca,
          palpites: new Map(),
          palpiteAte: 0,
          pensaLugar: 0,
          chegou: false,
          notas,
          corpo: new Corpo({
            maxima: 7 + 2.3 * notas.velocidade,
            agil: notas.agilidade,
            altura:
              o.altura?.(j.id) ?? (goleiro ? 1.9 : 1.74 + 0.012 * (this.jogadores.length % 12)),
          }),
          intencao: null,
          decideEm: 0,
          prontoEm: 0,
          marca: -1,
          destino: { x: 0, y: 0 },
          infiltra: 0,
          caidoAte: 0,
          faltouEm: -9,
          amarelos: 0,
          expulso: false,
          fora: false,
        });
      });
      const plano = new Plano(this, lado, dados.tatica);
      return {
        lado,
        nome: dados.nome,
        plano,
        dados,
        get inst() {
          return plano.tatica.instrucoes;
        },
      };
    };
    this.times = [montar(o.casa, 0), montar(o.fora, 1)];
    this.cabeca = new Cabeca(this);
    this.arbitro = new Arbitro(this);
    this.arbitro.comecar();
  }

  // ---------- consultas

  evento(tipo: TipoDeEventoDoJogo, jogador: number, extra: Partial<EventoDoJogo> = {}) {
    const p = this.bola.p;
    this.eventos.push({ t: this.t, tipo, jogador, x: p.x, y: p.y, ...extra });
  }
  /** Quem do time está em campo (o expulso já não conta). */
  doTime(time: Lado): Jogador3[] {
    return this.jogadores.filter((j) => j.time === time && !j.expulso);
  }
  goleiroDe(time: Lado): Jogador3 | undefined {
    return this.jogadores.find((j) => j.time === time && j.goleiro && !j.expulso);
  }
  /** O centro do gol que o time ataca. */
  golDe(time: Lado): V2 {
    return { x: this.ataca[time] * LINHA, y: 0 };
  }
  /** Um ponto no quadro do time: ele sempre ataca para x positivo (e a conta de volta é a mesma). */
  q<T extends V2>(time: Lado, p: T): V2 {
    const s = this.ataca[time];
    return { x: p.x * s, y: p.y * s };
  }
  /** Dentro da área que o time defende. */
  naAreaDe(time: Lado, p: V2, folga = 0): boolean {
    const x = p.x * this.ataca[time];
    return x < -LINHA + 16.5 + folga && x > -LINHA - 0.3 && Math.abs(p.y) < 20.16 + folga;
  }
  /** Quanto os rivais de `time` apertam um ponto (0 a 1,5). */
  pressao(p: V2, time: Lado): number {
    let s = 0;
    for (const q of this.jogadores)
      if (q.time !== time && !q.goleiro && !q.expulso) s += limita(1 - dist(q.corpo, p) / 4, 0, 1);
    return Math.min(1.5, s);
  }

  // ---------- o relógio

  avancar(segundos: number) {
    const n = Math.round(segundos / PASSO);
    for (let k = 0; k < n && !this.arbitro.acabou; k++) this.umPasso();
  }

  umPasso() {
    this.t += PASSO;
    this.passo++;
    this.arbitro.andar();
    if (this.passo % 5 === 1) this.verChegadas();
    const jogando = this.arbitro.fase === "jogo";
    for (const j of this.jogadores) {
      if (j.fora) continue;
      const c = j.corpo;
      if (j.expulso || !jogando) this.arbitro.mover(j);
      else if (j.goleiro) this.cabeca.pensarGoleiro(j);
      else if (c.livre) {
        if (this.t >= j.decideEm) {
          j.decideEm = this.t + 0.09 + 0.06 * (1 - j.notas.visao);
          this.cabeca.pensar(j);
        }
        if ((this.passo + j.i) % 2 === 0) this.tentarTocar(j);
      }
      // Quem sofreu a falta fica no chão até a cena cortar.
      const sente = this.arbitro.fase === "parada" && !this.arbitro.parada!.arrumada;
      if (c.deitado && this.t > j.caidoAte && !sente) {
        const comEle = this.naMao === j.i;
        if (j.caidoAte === 0) j.caidoAte = this.t + (comEle ? 0.7 : 0.25);
        else {
          j.caidoAte = 0;
          c.levantar(comEle);
        }
      }
    }
    for (const j of this.jogadores) {
      if (j.fora) continue;
      j.corpo.comBola = this.naMao === j.i;
      const tocou = j.corpo.andar();
      if (tocou) this.resolverToque(j);
      if (j.corpo.acao) this.verContato(j);
    }
    this.afastarCorpos();
    this.moverBola();
  }

  // ---------- a bola

  private moverBola() {
    const b = this.bola;
    if (this.naMao >= 0) {
      const j = this.jogadores[this.naMao]!;
      b.p = this.nasMaos(j);
      b.v = { x: j.corpo.vx, y: j.corpo.vy, z: 0 };
      b.esquecer();
      return;
    }
    const bateu = b.andar();
    if (bateu === "trave" && this.arbitro.fase === "jogo") this.evento("trave", this.ultimo);
    if (this.arbitro.fase === "jogo") {
      this.baterNosCorpos();
      this.arbitro.verLinhas();
    }
  }

  private nasMaos(j: Jogador3): V3 {
    const c = j.corpo;
    const a = c.junta(MAO_ESQUERDA, 0, 0, -0.33);
    const d = c.junta(MAO_DIREITA, 0, 0, -0.33);
    const f = doRumo(c.frente);
    const juntas = Math.hypot(a.x - d.x, a.y - d.y, a.z - d.z) < 0.5;
    let alvo = juntas
      ? { x: (a.x + d.x) / 2, y: (a.y + d.y) / 2, z: (a.z + d.z) / 2 }
      : { x: d.x + f.x * 0.05, y: d.y + f.y * 0.05, z: d.z };
    // O chutão do goleiro: ele solta a bola, e ela cai até o pé.
    const pe = c.tocaEm >= 0 && !/throw/.test(c.clipe.nome) ? c.pontoDoToque() : null;
    if (pe) {
      const u = limita(1 - c.faltaParaTocar / 0.34, 0, 1);
      alvo = {
        x: mistura(alvo.x, pe.x, u),
        y: mistura(alvo.y, pe.y, u),
        z: mistura(alvo.z, pe.z, u * u),
      };
    }
    const p = this.bola.p;
    const k = pe ? 0.6 : 0.3;
    return {
      x: p.x + (alvo.x - p.x) * k,
      y: p.y + (alvo.y - p.y) * k,
      z: Math.max(RAIO, p.z + (alvo.z - p.z) * k),
    };
  }

  /** A bola que acerta alguém no caminho: canela, coxa, peito. */
  private baterNosCorpos() {
    const { p, v } = this.bola;
    const rapidez = Math.hypot(v.x, v.y);
    if (rapidez < 5 || Math.abs(p.x) > LINHA + 0.1) return;
    for (const j of this.jogadores) {
      if (j.fora || j.expulso || (j.i === this.ultimo && this.t - this.ultimoEm < 0.45)) continue;
      const c = j.corpo;
      if (c.deitado || (c.tocaEm >= 0 && c.faltaParaTocar < 0.12)) continue;
      if (p.z > c.fisico.altura - 0.12) continue;
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const d = Math.hypot(dx, dy);
      // O goleiro se abre na frente da bola: braços e pernas também contam.
      const abre =
        j.goleiro && this.naAreaDe(j.time, c) && j.time !== this.jogadores[this.ultimo]?.time;
      const raio = abre ? 0.42 + 0.22 * j.notas.reflexo : (p.z < 0.9 ? 0.2 : 0.25) + RAIO * 0.6;
      if (d > raio || dx * v.x + dy * v.y > 0) continue;
      if (!this.arbitro.podeTocar(j, "bloqueio")) return;
      const nx = d > 0 ? dx / d : 1;
      const ny = d > 0 ? dy / d : 0;
      const vn = v.x * nx + v.y * ny;
      const r = this.rng;
      if (this.destinatario === j.i && c.livre) {
        // Era para ele, e ele não achou o pé: amortece com o corpo e a bola fica por ali.
        const solta = 2.6 - 1.4 * j.notas.tecnica;
        this.bola.tocar({
          x: c.vx * 0.7 + nx * solta * r.float(0.5, 1),
          y: c.vy * 0.7 + ny * solta * r.float(0.5, 1),
          z: Math.min(1, v.z * 0.2),
        });
        this.tocou(j, "toque");
        return;
      }
      this.bola.tocar({
        x: (v.x - 1.35 * vn * nx) * 0.55 + r.float(-1, 1),
        y: (v.y - 1.35 * vn * ny) * 0.55 + r.float(-1, 1),
        z: v.z * 0.4 + r.float(0, 2.4),
      });
      this.tocou(j, abre ? "defesa" : "bloqueio");
      return;
    }
  }

  /** Registra o toque: quem, como, e de quem é a bola agora. */
  tocou(j: Jogador3, tipo: TipoDoToque, para?: number) {
    const mudou = j.time !== this.posse && tipo !== "bloqueio" && tipo !== "defesa";
    if (mudou) {
      this.posse = j.time;
      this.posseEm = this.t;
    }
    if (this.ultimo !== j.i) this.donoDesde = this.t;
    this.ultimo = j.i;
    this.ultimoEm = this.t;
    this.ultimoToque = tipo;
    if (this.destinatario === j.i || this.jogadores[this.destinatario]?.time !== j.time)
      this.destinatario = -1;
    if (para !== undefined) this.destinatario = para;
    this.evento(tipo, j.i, para === undefined ? {} : { outro: para });
    this.arbitro.aoTocar(j, tipo);
  }

  /** Quando e onde cada um alcança a bola primeiro. */
  private verChegadas() {
    const b = this.bola;
    for (const j of this.jogadores) {
      let r = { t: 9, p: b.prever(2.5) };
      if (!j.fora && !j.expulso) {
        const longe = dist(j.corpo, b.p);
        for (let t = 0; t <= 3.6; t += t < 1 ? 0.06 : 0.15) {
          // Quem está longe demais para chegar nesse tempo nem faz a conta.
          if (t < 1 && longe - 12 * t > 32 * t + 2) continue;
          const p = b.prever(t);
          // O goleiro na área pega lá em cima, com as mãos.
          const teto = j.goleiro && this.naAreaDe(j.time, p) ? 2.45 : 1.95;
          if (p.z > 1.05 && !(p.z < teto && t > 0.3)) continue;
          if (Math.abs(p.x) > LINHA + 0.6 || Math.abs(p.y) > 34.6) break;
          if (j.corpo.tempoAte(p) <= t + 0.04) {
            r = { t, p };
            break;
          }
        }
        if (j.corpo.deitado) r = { t: r.t + 1.2, p: r.p };
      }
      this.chegada[j.i] = r;
    }
  }

  // ---------- o pé (ou a cabeça) na bola

  /** Tenta tocar na bola do jeito que a intenção pede. `solta`: o quanto aceita se esticar a mais. */
  tentarTocar(j: Jogador3, solta = 0): void {
    if (this.t < j.prontoEm || this.naMao >= 0) return;
    const b = this.bola;
    const c = j.corpo;
    if (dist(c, b.p) > 5.5) return;
    const i = j.intencao;
    if (!i) {
      if (this.posse !== j.time) this.tentarBote(j);
      return;
    }
    if (this.ultimo === j.i && this.t - this.ultimoEm < 0.16) return;
    if (this.arbitro.cobrou === j.i) return;
    const tecnica = j.notas.tecnica;
    const alcance = 0.42 + 0.22 * tecnica + solta;
    const relativa = Math.hypot(b.v.x - c.vx, b.v.y - c.vy);
    const alta = b.prever(0.2).z > 0.45;
    let jeito: JeitoDeTocar | null;
    if (i.tipo === "chute") {
      const direcao = rumoDe(i.alvo.x - b.p.x, i.alvo.y - b.p.y);
      const perto = dist(b.p, this.golDe(j.time)) < 14;
      jeito = c.jeitoDeTocar(b, {
        tipos: ["chute"],
        direcao,
        alcance: alcance + 0.12,
        ritmos: [1, 1.2],
        altura: 0.34,
        // Bicicleta e peixinho, só perto do gol: de longe não assustam ninguém.
        filtro: (q) => q.toque!.z < 1.05 || perto,
      });
      if (b.prever(0.25).z > 1.2 && perto) {
        const cabeca = c.jeitoDeTocar(b, {
          tipos: ["chute", "passe"],
          direcao,
          alcance: 0.6 + 0.3 * j.notas.impulsao,
          ritmos: [0.9, 1, 1.15],
          altura: 0.3 + 0.12 * j.notas.impulsao,
          filtro: (q) => /header/.test(q.nome),
        });
        if (cabeca && (!jeito || cabeca.custo < jeito.custo)) jeito = cabeca;
      }
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - direcao)) > 0.75)
        jeito = null;
      if (jeito && jeito.custo < 1.9 + solta * 2) c.executar(jeito);
      else if (!solta) this.conduzirSePrecisar(j, direcao, 4.5, relativa, alta, alcance);
      return;
    }
    if (i.tipo === "passe") {
      const direcao = rumoDe(i.ponto.x - b.p.x, i.ponto.y - b.p.y);
      const d = dist(b.p, i.ponto);
      // Apertado, ele se livra logo da bola, mesmo sem estar bem colocado.
      const pressa = solta || limita((this.pressao(c, j.time) - 0.45) * 0.6, 0, 0.3);
      jeito = c.jeitoDeTocar(b, {
        tipos: i.alto && d > 15 ? ["lancamento", "passe"] : ["passe"],
        direcao,
        alcance,
        ritmos: [1, 1.25],
        altura: 0.3,
        filtro: (q) =>
          !/throw/.test(q.nome) && (q.toque!.z < 0.6 || (alta && /header/.test(q.nome) && d < 16)),
      });
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - direcao)) > 0.85 + pressa)
        jeito = null;
      if (jeito && jeito.custo < 1.8 + pressa * 2) c.executar(jeito);
      else if (!solta) this.conduzirSePrecisar(j, direcao, 3.4, relativa, alta, alcance);
      return;
    }
    if (i.tipo === "afastar") {
      const perto = this.pressao(c, j.time) > 0.25;
      jeito = c.jeitoDeTocar(b, {
        tipos: ["lancamento", "passe", "bote"],
        direcao: i.rumo,
        pesoDaDirecao: 0.6,
        alcance: alcance + 0.15,
        ritmos: [1, 1.25],
        altura: 0.36,
        esticado: perto,
        filtro: (q) => !/throw/.test(q.nome),
      });
      if (jeito && jeito.saida !== null && Math.abs(volta(jeito.saida - i.rumo)) > 1.2 && !perto)
        jeito = null;
      if (jeito && jeito.custo < 2.1) c.executar(jeito);
      else this.conduzirSePrecisar(j, i.rumo, 3.6, relativa, alta, alcance);
      return;
    }
    this.conduzirSePrecisar(j, i.rumo, i.rapidez, relativa, alta, alcance);
  }

  /** Domina a bola que vem forte ou dá o próximo toque da condução. */
  private conduzirSePrecisar(
    j: Jogador3,
    rumo: number,
    rapidez: number,
    relativa: number,
    alta: boolean,
    alcance: number,
  ) {
    // A cobrança é um chute ou um passe, nunca um toquinho para sair conduzindo.
    if (this.arbitro.parada) return;
    const c = j.corpo;
    const b = this.bola;
    const f = doRumo(rumo);
    const depois = { x: f.x * rapidez, y: f.y * rapidez };
    const minha = this.ultimo === j.i;
    // Ela já está indo para onde ele quer, na frente dele: só corre.
    const vb = Math.hypot(b.v.x, b.v.y);
    if (
      minha &&
      vb > c.velocidade * 0.86 &&
      vb > 1.5 &&
      Math.abs(volta(rumoDe(b.v.x, b.v.y) - rumo)) < 0.3
    )
      return;
    const forte = relativa > 6.5 || alta;
    const jeito = c.jeitoDeTocar(b, {
      tipos: forte ? ["dominio"] : ["conducao", "dominio"],
      depois,
      alcance: alcance + (forte ? 0.12 : 0),
      ritmos: forte ? [0.9, 1, 1.15, 1.3] : [1, 1.15],
      altura: alta ? 0.32 : 0.26,
      esticado: !minha,
    });
    if (jeito && jeito.custo < 2.4) {
      c.executar(jeito);
      return;
    }
    // Ela já está chegando e nenhum jeito natural serve: se estica como dá.
    if (minha || relativa < 4 || (this.chegada[j.i]?.t ?? 9) > 0.3) return;
    const estica = c.jeitoDeTocar(b, {
      tipos: ["dominio", "conducao"],
      alcance: alcance + 0.4,
      ritmos: [0.8, 1.2, 1.4, 1.6],
      altura: 0.42,
      esticado: true,
    });
    if (estica && estica.custo < 3.4) c.executar(estica);
  }

  /** O bote: só vai quando a bola se descola do pé do outro (ou no desespero, de carrinho). */
  private tentarBote(j: Jogador3) {
    const b = this.bola;
    const c = j.corpo;
    const deles = this.jogadores[this.ultimo];
    if (!deles || deles.time === j.time) return;
    const d = dist(c, b.p);
    if (d > 4 || b.p.z > 0.6) return;
    const des = j.notas.desarme;
    const r = this.rng;
    const dRival = dist(deles.corpo, b.p);
    const exposta = limita((dRival - 0.55) / 0.8, 0, 1);
    const s = this.ataca[deles.time];
    const plano = this.times[j.time].plano;
    const agride = (this.cabeca.valor(this.q(deles.time, b.p)) > 0.13 ? 1.7 : 1) * plano.bote(j);
    const naArea = this.naAreaDe(j.time, b.p);
    if (this.faltaTatica(j, deles)) return;
    // Na própria área ele só dá o bote com a bola exposta: pênalti custa caro.
    const calma = naArea ? 0.1 + 0.6 * exposta : 1;
    if (d < 2.3 && r.chance((0.012 + 0.05 * exposta) * (0.55 + 0.75 * des) * agride * calma)) {
      // O bote duro vai de mais longe (e acerta mais canela).
      const duro = plano.tatica.instrucoes.bote + (j.ind.bote ?? 0);
      const jeito = c.jeitoDeTocar(b, {
        tipos: ["bote"],
        alcance: 0.4 + 0.3 * des + 0.1 * duro,
        ritmos: [1, 1.2],
        filtro: (q) => q.toque!.z < 0.5,
        esticado: true,
      });
      if (jeito && jeito.custo < 2) {
        c.executar(jeito);
        return;
      }
    }
    const fugindo = deles.corpo.x * s > c.x * s - 0.5 && deles.corpo.velocidade > 5;
    // De carrinho na própria área, só se não houver outro jeito; com amarelo, pensa duas vezes.
    const freio =
      (naArea ? 0.15 : 1) * (j.amarelos ? 0.4 : 1) * (0.6 + 0.8 * j.notas.agressividade);
    if (
      d > 1.7 &&
      d < 4 &&
      r.chance(0.0035 * agride * (fugindo ? 5 : 1) * (0.7 + 0.6 * des) * freio)
    ) {
      const jeito = c.jeitoDeTocar(b, {
        tipos: ["carrinho"],
        alcance: 0.5 + 0.35 * des,
        ritmos: [1, 1.15],
      });
      if (jeito && jeito.custo < 2.2) {
        c.executar(jeito);
        this.evento("carrinho", j.i, { outro: deles.i });
      }
    }
  }

  /**
   * Falta tática (especial): logo depois de perder a bola, no meio do campo, quem chega junto
   * derruba para parar o contra-ataque. Com amarelo ele não arrisca, e o time não abusa.
   */
  private faltaTatica(j: Jogador3, deles: Jogador3): boolean {
    const { plano } = this.times[j.time];
    if (!plano.tem("falta-tatica") || j.amarelos || this.t < plano.podeFaltaTatica) return false;
    if (this.t - this.posseEm > 6 || this.naMao >= 0) return false;
    const v = deles.corpo;
    const q = this.q(j.time, v);
    if (q.x < -26 || q.x > 28 || dist(j.corpo, v) > 2.6) return false;
    // Vai na perna de apoio, não na bola.
    const pe = v.junta(PE_DIREITO);
    const perna = {
      v: { x: v.vx, y: v.vy, z: 0 },
      prever: (t: number) => ({ x: pe.x + v.vx * t, y: pe.y + v.vy * t, z: 0.15 }),
    };
    const jeito = j.corpo.jeitoDeTocar(perna, {
      tipos: ["bote", "carrinho"],
      alcance: 0.8,
      ritmos: [1, 1.2, 1.35],
      esticado: true,
    });
    if (!jeito) return false;
    plano.podeFaltaTatica = this.t + 70;
    j.corpo.executar(jeito);
    return true;
  }

  // ---------- com as mãos

  /** Arma o arremesso (lateral ou reposição do goleiro) ou o chutão, com a bola nas mãos. */
  arremessar(j: Jogador3, i: Extract<Intencao, { tipo: "passe" }>, chutao = false): boolean {
    const c = j.corpo;
    if (!c.livre || this.naMao !== j.i) return false;
    arremessos ??= ARREMESSOS();
    const direcao = rumoDe(i.ponto.x - c.x, i.ponto.y - c.y);
    const lista = chutao
      ? clipesDoTipo("lancamento").filter(
          (q) => q.toque && q.toque.z < 0.6 && !/throw/.test(q.nome),
        )
      : arremessos;
    let melhor: Clipe | null = null;
    let menor = Infinity;
    let rumo = 0;
    for (const q of lista) {
      const v0 = Math.hypot(q.vx0, q.vy0);
      if (Math.abs(v0 - c.velocidade) > 2.5) continue;
      const natural = c.rumoPara(q);
      const sai = q.saida ? volta(natural + rumoDe(q.saida.x, q.saida.y)) : natural + q.olha0;
      const falta = volta(direcao - sai);
      const custo = Math.abs(falta) + Math.abs(v0 - c.velocidade) * 0.3 + q.toque!.quadro * 0.004;
      if (custo < menor) {
        menor = custo;
        melhor = q;
        rumo = natural + limita(falta, -0.7, 0.7);
      }
    }
    if (!melhor || menor > 1.3) return false;
    j.intencao = i;
    c.executar({
      clipe: melhor,
      rumo,
      escala: 1,
      taxa: 1,
      ajuste: { x: 0, y: 0 },
      tempo: melhor.toque!.quadro / 100,
      custo: 0,
      saida: null,
      folga: 0,
    });
    return true;
  }

  /** A bola sai das mãos (ou do pé, no chutão). */
  private soltar(j: Jogador3) {
    const i = j.intencao;
    const b = this.bola;
    const r = this.rng;
    this.naMao = -1;
    const ponto = i?.tipo === "passe" ? i.ponto : this.golDe(j.time);
    const m = i?.tipo === "passe" ? this.jogadores[i.para]! : null;
    const d = dist(b.p, ponto);
    const comOPe = !/throw/.test(j.corpo.clipe.nome);
    const lateral = this.arbitro.parada?.tipo === "lateral";
    const erro = r.normal(0, comOPe ? 0.06 + 0.06 * (1 - j.notas.lancamento) : 0.04);
    const rapidez = comOPe
      ? limita(10 + d * 0.24, 14, 25)
      : limita(5 + d * 0.42, 6.5, lateral ? 13.5 : 17);
    const v = mirar(b.p, { x: ponto.x, y: ponto.y, z: comOPe ? 0.5 : 0.7 }, rapidez);
    const g = gira(v.x, v.y, erro);
    b.tocar({ x: g.x, y: g.y, z: v.z });
    this.tocou(j, comOPe ? "passe" : "mao", m?.i);
    j.intencao = null;
  }

  // ---------- o instante do toque

  /** A bola está mesmo onde o pé chegou? */
  private resolverToque(j: Jogador3) {
    if (this.naMao === j.i) {
      this.soltar(j);
      return;
    }
    const c = j.corpo;
    const onde = c.pontoDoToque();
    const b = this.bola;
    if (!onde || this.naMao >= 0 || !this.arbitro.bolaEmJogo(j)) return;
    const d = Math.hypot(b.p.x - onde.x, b.p.y - onde.y);
    const dz = Math.abs(b.p.z - onde.z);
    const tipo = c.clipe.tipo;
    if (tipo === "defesa") {
      this.defender(j, d, dz);
      return;
    }
    if (d > 0.42 || dz > 0.45) {
      // Errou o tempo: a bola não estava mais ali.
      j.prontoEm = this.t + 0.25;
      return;
    }
    if (!this.arbitro.podeTocar(j, "toque")) return;
    const antes = this.jogadores[this.ultimo];
    const r = this.rng;
    const n = j.notas;
    const aperto = this.pressao(c, j.time);
    const i = j.intencao;
    if (tipo === "bote" || tipo === "carrinho") {
      const roubou = antes && antes.time !== j.time;
      const f = doRumo(c.velocidade > 1 ? rumoDe(c.vx, c.vy) : c.frente);
      // Em pé, quem desarma bem já sai com a bola perto; de carrinho, ela vai para longe.
      const v = tipo === "carrinho" ? r.float(6, 11) : r.float(1.6, 4.6) * (1.2 - 0.5 * n.desarme);
      const g = gira(f.x * v, f.y * v, r.float(-0.7, 0.7));
      b.tocar({
        x: g.x + this.ataca[j.time] * 1.5,
        y: g.y,
        z: r.float(0, tipo === "carrinho" ? 2.2 : 0.8),
      });
      this.tocou(j, roubou ? "desarme" : "afastou");
      return;
    }
    if ((tipo === "conducao" || tipo === "dominio") && i) {
      this.levarBola(j, i, aperto);
      return;
    }
    const natural = c.clipe.saida
      ? volta(c.rumo + rumoDe(c.clipe.saida.x, c.clipe.saida.y))
      : c.frente;
    const cabeca = onde.z > 1.3;
    if (i?.tipo === "chute") {
      const alvo = i.alvo;
      const torto = Math.abs(volta(natural - rumoDe(alvo.x - b.p.x, alvo.y - b.p.y)));
      const longe = limita((dist(b.p, alvo) - 14) / 12, 0, 1);
      const ch = cabeca ? n.cabeca : mistura(n.chute, n.longe, longe);
      const sigma =
        0.032 + 0.07 * (1 - ch) + 0.042 * aperto + 0.07 * torto + 0.05 * d + (cabeca ? 0.05 : 0);
      const forca = cabeca
        ? 13 + 4 * ch + r.float(-1, 1.5)
        : (22 + 9 * ch) * r.float(0.86, 1.02) * (c.velocidade < 1.5 ? 0.9 : 1);
      const curva = cabeca ? 0 : r.normal(0, 14) * ch;
      const v = mirar(b.p, alvo, forca, curva, cabeca ? 0 : 6 * ch);
      const g = gira(v.x, v.y, r.normal(0, sigma));
      b.tocar(
        { x: g.x, y: g.y, z: Math.max(-1, v.z + forca * r.normal(0.004, sigma * 0.62)) },
        curva,
        cabeca ? 0 : 6 * ch,
      );
      this.tocou(j, cabeca ? "cabeceio" : "chute");
      return;
    }
    if (i?.tipo === "passe") {
      this.passar(j, i, natural, aperto, d);
      return;
    }
    // Afastar.
    const rumo = i?.tipo === "afastar" ? i.rumo : natural;
    const usa = natural + limita(volta(rumo - natural), -0.7, 0.7);
    const f = doRumo(usa + r.normal(0, 0.16));
    const v = cabeca ? r.float(9, 13) : r.float(14, 22);
    b.tocar({ x: f.x * v, y: f.y * v, z: cabeca ? r.float(2, 5) : r.float(4, 9) });
    this.tocou(j, "afastou");
  }

  /** O toque da condução: a bola sai na frente, mais perto do pé quanto melhor a técnica. */
  private levarBola(j: Jogador3, i: Intencao, aperto: number) {
    const c = j.corpo;
    const b = this.bola;
    const r = this.rng;
    const tec = j.notas.tecnica;
    let rumo =
      i.tipo === "conduzir" || i.tipo === "afastar"
        ? i.rumo
        : i.tipo === "chute"
          ? rumoDe(i.alvo.x - b.p.x, i.alvo.y - b.p.y)
          : rumoDe(i.ponto.x - b.p.x, i.ponto.y - b.p.y);
    const s = gira(c.clipe.vx1 * c.escala, c.clipe.vy1 * c.escala, c.rumo);
    const vaiA = Math.hypot(s.x, s.y);
    // A bola não vai para um lado que o corpo não consegue acompanhar.
    if (vaiA > 1.5) {
      const corpo = rumoDe(s.x, s.y);
      rumo = corpo + limita(volta(rumo - corpo), -0.45, 0.45);
    }
    rumo += r.normal(0, 0.05 + 0.11 * (1 - tec));
    // Com gente em cima, ele encurta o toque.
    const cerco = limita((aperto - 0.25) * 1.6, 0, 1);
    const quer = Math.min(
      i.tipo === "conduzir" ? i.rapidez : 2.2,
      mistura(9, 3.6 + 1.6 * tec, cerco),
    );
    // Ela sai no ritmo que o corpo consegue acompanhar logo depois do toque, não no que ele queria:
    // quem domina parado deixa a bola perto do pé.
    const vai = Math.min(vaiA, c.velocidade + 1.6);
    const depois = limita(quer, Math.max(0.3, vai * 0.75), vai + 0.6 + 0.7 * c.fisico.agil);
    // A bola sai um pouco mais rápido que ele: o bastante para dois ou três passos, sem fugir.
    const solta =
      (0.55 + 0.55 * (1 - tec) + 0.09 * depois - (0.15 + 0.25 * tec) * cerco) * r.float(0.88, 1.14);
    const v = depois * 1.02 + solta;
    const f = doRumo(rumo);
    if (b.p.z > 0.5) b.tocar({ x: s.x * 0.7 + f.x, y: s.y * 0.7 + f.y, z: 0.4 });
    else b.tocar({ x: f.x * v, y: f.y * v, z: 0 });
    this.tocou(j, "toque");
  }

  private passar(
    j: Jogador3,
    i: Extract<Intencao, { tipo: "passe" }>,
    natural: number,
    aperto: number,
    d: number,
  ) {
    const b = this.bola;
    const r = this.rng;
    const n = j.notas;
    const m = this.jogadores[i.para]!;
    // Mira de novo: o companheiro andou enquanto ele armava o passe.
    const longe = dist(b.p, i.ponto);
    const p = i.cruza ? n.cruzamento : longe > 24 ? n.lancamento : n.passe;
    const l = i.frente ? this.mirarPasse(i, m) : null;
    const t = i.alto ? longe / 15 : longe / 14;
    const agora = { x: m.corpo.x + m.corpo.vx * t, y: m.corpo.y + m.corpo.vy * t };
    const ponto = l
      ? { ...l.ponto }
      : { x: mistura(i.ponto.x, agora.x, 0.55), y: mistura(i.ponto.y, agora.y, 0.55) };
    ponto.x = limita(ponto.x, -LINHA + 3, LINHA - 3);
    const k = dist(b.p, ponto);
    const rumo = rumoDe(ponto.x - b.p.x, ponto.y - b.p.y);
    const torto = Math.abs(volta(natural - rumo));
    const { plano } = this.times[j.time];
    // De primeira, com a bola vindo forte, o pé acerta menos.
    const vindo =
      this.ultimo === j.i
        ? 0
        : limita(Math.hypot(b.v.x - j.corpo.vx, b.v.y - j.corpo.vy) / 14, 0, 1) *
          (1.1 - 0.8 * n.tecnica);
    const erro =
      plano.capricho(this.q(j.time, b.p), k) *
      r.normal(
        0,
        0.012 +
          0.055 * (1 - p) +
          0.018 * aperto +
          0.05 * torto +
          0.05 * d +
          0.05 * vindo +
          // O lançamento longo sai menos certo que o passe perto.
          0.02 * limita((k - 24) / 20, 0, 1),
      );
    const forca = 1 + r.normal(0, 0.03 + 0.07 * (1 - p));
    if (i.alto) {
      const z = i.cruza ? r.float(1.45, 1.95) : 0.5;
      const v = mirar(b.p, { x: ponto.x, y: ponto.y, z }, limita(9 + k * 0.36, 12, 24));
      const g = gira(v.x * forca, v.y * forca, erro);
      b.tocar({ x: g.x, y: g.y, z: v.z });
    } else {
      const v = (l?.rapidez ?? forcaDoPasse(k, 6.2)) * forca;
      const g = gira(doRumo(rumo).x * v, doRumo(rumo).y * v, erro);
      b.tocar({ x: g.x, y: g.y, z: r.float(0, 0.5) });
    }
    this.tocou(j, i.cruza ? "cruzamento" : "passe", i.para);
    j.intencao = null;
    // Tocou e se mexeu.
    if (r.chance(0.35)) j.infiltra = this.t + 1.3;
  }

  /** Na hora do toque, olha de novo: o companheiro e os rivais andaram enquanto ele armava o passe. */
  private mirarPasse(i: Extract<Intencao, { tipo: "passe" }>, m: Jogador3): Leitura {
    const deles = this.doTime(outro(m.time));
    const { p } = this.bola;
    const frente = i.frente!;
    if (i.alto) return passePeloAlto(p, m, deles, frente);
    const suave = passeRasteiro(p, m, deles, frente, false);
    const firme = passeRasteiro(p, m, deles, frente, true);
    return firme.chance > suave.chance + 0.04 ? firme : suave;
  }

  // ---------- contato entre os corpos

  /** Durante o bote ou o carrinho: a perna acertou o outro? */
  private verContato(j: Jogador3) {
    const c = j.corpo;
    const tipo = c.clipe.tipo;
    if (tipo !== "bote" && tipo !== "carrinho") return;
    const toque = c.clipe.toque!.quadro;
    if (c.quadro < toque - 4 || c.quadro > toque + (tipo === "carrinho" ? 14 : 4)) return;
    if (this.passo % 2) return;
    const pes = [c.junta(PE_ESQUERDO, 0, -0.1, -0.03), c.junta(PE_DIREITO, 0, -0.1, -0.03)];
    for (const q of this.jogadores) {
      if (q.time === j.time || q.fora || q.corpo.deitado || q.corpo.clipe.tipo === "tropeco")
        continue;
      const v = q.corpo;
      if (dist(v, c) > 3.4) continue;
      const deles = [v.junta(PE_ESQUERDO), v.junta(PE_DIREITO)];
      const acertou = pes.some((p) =>
        deles.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < 0.24 && Math.abs(p.z - o.z) < 0.35),
      );
      if (!acertou) continue;
      const naBola = this.ultimo === j.i && this.t - this.ultimoEm < 0.3;
      const de = { x: v.x - c.x, y: v.y - c.y };
      this.derrubar(q, de, tipo === "carrinho" ? 3 : 2);
      if (!naBola && this.t - j.faltouEm > 1) {
        j.faltouEm = this.t;
        const corre = rumoDe(v.vx, v.vy);
        const porTras = v.velocidade > 1.5 && Math.abs(volta(rumoDe(de.x, de.y) - corre)) < 0.9;
        this.arbitro.falta(j, q, { carrinho: tipo === "carrinho", porTras });
      }
    }
  }

  derrubar(j: Jogador3, de: V2, forca: 1 | 2 | 3) {
    const c = j.corpo;
    const v = c.velocidade;
    let melhor: Clipe | null = null;
    let menor = Infinity;
    const movimento = v > 1.2 ? rumoDe(c.vx, c.vy) : c.frente;
    for (const q of clipesDoTipo("tropeco")) {
      const nivel = Number(/trip_t(\d)/.exec(q.nome)?.[1] ?? 1);
      if (forca === 1 ? nivel !== 1 : nivel < 2) continue;
      const v0 = Math.hypot(q.vx0, q.vy0);
      const vem = q.trombada ? volta(movimento + rumoDe(q.trombada.x, q.trombada.y)) : movimento;
      const custo =
        Math.abs(v0 - v) * 0.5 +
        Math.abs(volta(vem - rumoDe(de.x, de.y))) * 0.8 +
        Math.abs(volta(movimento + q.olha0 - c.frente)) * 0.6 +
        Math.abs(nivel - forca) * 0.5 +
        this.rng.float(0, 0.2);
      if (custo < menor) {
        menor = custo;
        melhor = q;
      }
    }
    if (!melhor) return;
    const v0 = Math.hypot(melhor.vx0, melhor.vy0);
    c.agir(melhor, movimento, v0 > 1.5 ? limita(v / v0, 0.6, 1.25) : 1);
    j.intencao = null;
  }

  /** Dois corpos não ocupam o mesmo lugar: ombro com ombro, e o mais forte sente menos. */
  private afastarCorpos() {
    const js = this.jogadores;
    for (let a = 0; a < js.length; a++) {
      if (js[a]!.fora) continue;
      const p = js[a]!.corpo;
      for (let b = a + 1; b < js.length; b++) {
        const q = js[b]!.corpo;
        const dx = q.x - p.x;
        if (dx > 0.6 || dx < -0.6 || js[b]!.fora) continue;
        const dy = q.y - p.y;
        const d = Math.hypot(dx, dy);
        const minimo = p.deitado || q.deitado ? 0.4 : 0.56;
        if (d >= minimo || d === 0) continue;
        const fa = js[a]!.notas.forca;
        const fb = js[b]!.notas.forca;
        const f = ((minimo - d) / d) * 0.18;
        const pesoA = 0.5 + 0.35 * (fb - fa);
        p.empurrao.x -= dx * f * pesoA;
        p.empurrao.y -= dy * f * pesoA;
        q.empurrao.x += dx * f * (1 - pesoA);
        q.empurrao.y += dy * f * (1 - pesoA);
        const impacto = -((q.vx - p.vx) * dx + (q.vy - p.vy) * dy) / d;
        if (
          impacto > 3.2 &&
          js[a]!.time !== js[b]!.time &&
          p.livre &&
          q.livre &&
          this.arbitro.fase === "jogo" &&
          this.rng.chance(0.2)
        ) {
          const aCai = fa + this.rng.float(-0.35, 0.35) < fb;
          const [cai, bate] = aCai ? [js[a]!, js[b]!] : [js[b]!, js[a]!];
          this.derrubar(cai, aCai ? { x: -dx, y: -dy } : { x: dx, y: dy }, 1);
          // O tranco por trás em quem está com a bola é falta (o ombro a ombro, não).
          const v = cai.corpo;
          const deTras =
            v.velocidade > 1.5 &&
            Math.abs(volta(rumoDe(v.x - bate.corpo.x, v.y - bate.corpo.y) - rumoDe(v.vx, v.vy))) <
              0.8;
          if (deTras && dist(v, this.bola.p) < 2 && this.t - bate.faltouEm > 1) {
            bate.faltouEm = this.t;
            const cuida = this.naAreaDe(bate.time, v) ? 0.3 : 1;
            if (this.rng.chance((0.35 + 0.4 * bate.notas.agressividade) * cuida))
              this.arbitro.falta(bate, cai, { carrinho: false, porTras: true });
          }
        }
      }
    }
  }

  // ---------- a mão do goleiro

  /** A mão na bola: agarra, espalma ou só desvia, conforme a força dela e onde pegou. */
  private defender(j: Jogador3, d: number, dz: number) {
    const c = j.corpo;
    const b = this.bola;
    const longe = Math.hypot(d, dz);
    if (longe > 0.55 || !this.arbitro.podeTocar(j, "defesa")) return;
    const r = this.rng;
    const ref = j.notas.reflexo;
    const vel = Math.hypot(b.v.x, b.v.y, b.v.z);
    const segura =
      c.clipe.segura && vel < 15 + 13 * ref && longe < 0.3 && Math.abs(b.p.x) < LINHA + 0.05;
    if (segura) {
      this.naMao = j.i;
      this.maosDesde = this.t;
      this.tocou(j, "mao");
      this.evento("agarrou", j.i);
      return;
    }
    // De mão cheia ele manda para longe; na ponta dos dedos, só desvia (e às vezes ela ainda entra).
    const lado = Math.sign(b.p.y - c.y) || (r.chance(0.5) ? 1 : -1);
    const cheio = limita(1.35 - longe / (0.42 + 0.2 * ref), 0.3, 1);
    const campo = this.ataca[j.time];
    const naLinha = Math.abs(LINHA - Math.abs(b.p.x));
    const porCima = b.p.z > 1.75;
    const fuga = porCima
      ? { x: -campo * 5, y: lado * r.float(0.5, 3), z: 3.2 + 14 * Math.min(0.5, naLinha / 5) }
      : {
          x: campo * vel * r.float(0.1, 0.24),
          y: lado * Math.max(5, vel * r.float(0.3, 0.45)),
          z: r.float(0.4, 2.6),
        };
    b.tocar({
      x: mistura(b.v.x, fuga.x, cheio),
      y: mistura(b.v.y, fuga.y, cheio),
      z: mistura(b.v.z, fuga.z, cheio),
    });
    this.tocou(j, "defesa");
  }
}
