/**
 * Motor em tempo real (17p), etapa 2: a partida. Junta a física, as disputas, o movimento sem a
 * bola pela tática e a personalidade numa partida de 10 minutos de jogo de verdade (600 s em
 * passos de 0,1 s), que o relógio mostra como 90 minutos. Cada jogador decide na hora em que
 * precisa: quem está com a bola escolhe entre passar, conduzir, driblar, cruzar e chutar pelos
 * atributos, pela tática e pelo jeito dele; sem a bola, cada um vai para o seu lugar, pressiona,
 * corta o passe ou disputa.
 *
 * Ainda fora do jogo: a calibração dos números é a etapa 4 e a troca é a etapa 5. Toda sorte
 * passa pelo `Rng` (mesma semente, mesma partida).
 */
import { detalhesDosAtributos, type Detalhes, type PapelEmCampo } from "@newbras/data";
import type { JogadorPartida, LadoCampo, TimePartida } from "../partida/tipos";
import { papelNaVaga, vagasDaEscalacao } from "../partida/escalacao";
import type { Vaga } from "../partida/formacoes";
import { COMPORTAMENTO, type Comportamento } from "../partida/funcoes";
import { normalizarTatica, type Instrucoes } from "../partida/tatica";
import { Rng } from "../rng";
import {
  arrancada,
  chanceDeVencer,
  conducao,
  desarme,
  dribleUmContraUm,
  impedido,
  organizacaoDaZaga,
  tempoDeReacao,
  type Valencias,
} from "./duelos";
import {
  ALCANCE_DE_ALTURA,
  bolaPeloAlto,
  interceptacao,
  cansar,
  corpoDoJogador,
  forcaDoPasseRasteiro,
  moverBola,
  moverCorpo,
  PASSO,
  quemChegaPrimeiro,
  type Bola,
  type Corpo,
  type Ritmo,
  type Vetor,
} from "./fisica";
import { alvoSemBola, COMPRIMENTO, LARGURA, ritmoAte, type Fase } from "./forma";
import { personalidade, type Personalidade } from "./personalidade";

/** Segundos de jogo na tela por tempo (2 tempos de 5 minutos = 90 do relógio). */
export const SEGUNDOS_POR_TEMPO = 300;
/** O relógio corre nove vezes mais rápido que a ação (10 minutos valem 90). */
const RELOGIO = 9;
const MEIO_X = COMPRIMENTO / 2;
const MEIO_Y = LARGURA / 2;
/** O gol: traves em y = 34 ± 3,66, travessão a 2,44 m. */
const MEIA_BOCA = 3.66;
const TRAVESSAO = 2.44;

export interface Jogador {
  id: string;
  nome: string;
  lado: LadoCampo;
  /** Índice na lista de 22 (casa de 0 a 10, fora de 11 a 21). */
  i: number;
  goleiro: boolean;
  vaga: Vaga;
  papel: PapelEmCampo;
  comp: Comportamento;
  v: Valencias;
  /** Outros sub-atributos usados nas decisões (passe, chute, goleiro). */
  d: Detalhes;
  p: Personalidade;
  corpo: Corpo;
  folego: number;
  recuperacao: number;
  /** Até quando fica sem conseguir agir (depois de perder uma disputa, de cair). */
  atordoadoAte: number;
}

export type TipoDeEventoTR =
  | "gol"
  | "chute"
  | "defesa"
  | "fora"
  | "falta"
  | "impedimento"
  | "escanteio"
  | "lateral"
  | "tiro-de-meta"
  | "desarme"
  | "drible"
  | "intervalo"
  | "fim";

export interface EventoTR {
  /** Segundo de jogo (0 a 600) e minuto do relógio. */
  t: number;
  minuto: number;
  tipo: TipoDeEventoTR;
  lado: LadoCampo;
  jogador?: string;
}

export interface EstatisticasTR {
  gols: number;
  chutes: number;
  chutesNoGol: number;
  passes: number;
  passesCertos: number;
  faltas: number;
  escanteios: number;
  impedimentos: number;
  desarmes: number;
  dribles: number;
  /** Segundos com a bola. */
  posse: number;
}

const estatisticasVazias = (): EstatisticasTR => ({
  gols: 0,
  chutes: 0,
  chutesNoGol: 0,
  passes: 0,
  passesCertos: 0,
  faltas: 0,
  escanteios: 0,
  impedimentos: 0,
  desarmes: 0,
  dribles: 0,
  posse: 0,
});

/** O que a tela precisa a cada passo. */
export interface QuadroTR {
  t: number;
  minuto: number;
  /** x e y de cada um dos 22, na ordem dos índices. */
  posicoes: number[];
  bola: [number, number, number];
  dono: number | null;
  placar: [number, number];
}

interface Time {
  lado: LadoCampo;
  jogadores: Jogador[];
  inst: Instrucoes;
  est: EstatisticasTR;
}

const nota = (d: Detalhes, k: string, padrao = 50) => (d as Record<string, number>)[k] ?? padrao;

function valencias(d: Detalhes): Valencias {
  const n = (k: string) => nota(d, k);
  return {
    aceleracao: n("aceleracao"),
    pique: n("pique"),
    forca: n("forca"),
    impulsao: n("impulsao"),
    agressividade: n("agressividade"),
    drible: n("drible"),
    controle: n("controle"),
    agilidade: n("agilidade"),
    equilibrio: n("equilibrio"),
    desarme: n("desarme"),
    carrinho: n("carrinho"),
    marcacao: n("marcacao"),
    interceptacao: n("interceptacao"),
    reacao: n("reacao"),
    precisaoDeCabeca: n("precisaoDeCabeca"),
    tempoDeBola: n("tempoDeBola"),
  };
}

/** Uma partida do motor em tempo real. */
export class PartidaTempoReal {
  readonly rng: Rng;
  readonly times: Record<LadoCampo, Time>;
  readonly todos: Jogador[] = [];
  readonly eventos: EventoTR[] = [];
  bola: Bola = { x: MEIO_X, y: MEIO_Y, z: 0, vx: 0, vy: 0, vz: 0, efeito: 0 };
  /** Segundo de jogo (0 a 600). */
  t = 0;
  periodo: 1 | 2 = 1;
  placar: [number, number] = [0, 0];
  /** Quem está com a bola no pé (índice) ou null com a bola solta/viajando. */
  dono: number | null = null;
  /** Último time a tocar (para lateral, escanteio e tiro de meta) e quem tocou por último. */
  ultimoToque: LadoCampo = "casa";
  ultimoJogador: number | null = null;
  /** Time com a posse (a bola pode estar viajando num passe dele). */
  posse: LadoCampo = "casa";
  /** Até quando a bola fica parada (reinício) e quem cobra. */
  private paradaAte = 0;
  private cobrador: number | null = null;
  /** Passe em andamento: para quem (para o impedimento e a estatística). */
  private passe: { de: number; para: number } | null = null;
  /** Quando o dono decide de novo. */
  private decideEm = 0;
  /** Quando cada defensor pode tentar outro desarme. */
  private proximoBote = new Map<number, number>();
  /** Da última vez que a posse mudou (transição: quem precisa chegar vai no pique). */
  private posseMudouEm = 0;
  terminada = false;
  /** Contagens internas para a calibração (etapa 4): tipos de passe, impedimentos, gols. */
  contagens: Record<string, number> = {};
  private d(k: string): void {
    this.contagens[k] = (this.contagens[k] ?? 0) + 1;
  }

  constructor(opcoes: { semente: string; casa: TimePartida; fora: TimePartida }) {
    this.rng = new Rng(`tr:${opcoes.semente}`);
    this.times = {
      casa: this.montar("casa", opcoes.casa),
      fora: this.montar("fora", opcoes.fora),
    };
    this.todos.push(...this.times.casa.jogadores, ...this.times.fora.jogadores);
    this.saidaDeBola("casa");
  }

  private montar(lado: LadoCampo, dados: TimePartida): Time {
    const vagas = vagasDaEscalacao(dados.escalacao);
    const porId = new Map(dados.jogadores.map((j) => [j.id, j]));
    const jogadores: Jogador[] = [];
    dados.escalacao.titulares.forEach((id, k) => {
      const j = porId.get(id);
      const vaga = vagas[k];
      if (!j || !vaga) return;
      jogadores.push(this.criar(j, vaga, lado, k, dados.escalacao.papeis?.[k] ?? null));
    });
    return {
      lado,
      jogadores,
      inst: normalizarTatica(dados.tatica).instrucoes,
      est: estatisticasVazias(),
    };
  }

  private criar(
    j: JogadorPartida,
    vaga: Vaga,
    lado: LadoCampo,
    k: number,
    escolhido: PapelEmCampo | null,
  ): Jogador {
    const d = detalhesDosAtributos(
      j.id,
      j.posicao,
      j.atributos,
      undefined,
      undefined,
      j.detalhes ?? {},
    );
    const v = valencias(d);
    const papel = papelNaVaga(j, vaga, escolhido);
    return {
      id: j.id,
      nome: j.nome,
      lado,
      i: (lado === "casa" ? 0 : 11) + k,
      goleiro: vaga.posicao === "G",
      vaga,
      papel,
      comp: COMPORTAMENTO[papel.funcao],
      v,
      d,
      p: personalidade(j.id, {
        drible: v.drible,
        agilidade: v.agilidade,
        finalizacao: nota(d, "finalizacao"),
        chuteLonge: nota(d, "chuteLonge"),
        visao: nota(d, "visao"),
        passeLongo: nota(d, "passeLongo"),
        marcacao: v.marcacao,
        folego: nota(d, "folego"),
        pique: v.pique,
        posicionamento: nota(d, "posicionamento"),
        reacao: v.reacao,
      }),
      corpo: {
        ...corpoDoJogador({ x: MEIO_X, y: MEIO_Y }, v.pique, v.aceleracao),
        energia: (j.condicao ?? 100) / 100,
      },
      folego: nota(d, "folego"),
      recuperacao: nota(d, "recuperacao"),
      atordoadoAte: 0,
    };
  }

  // ---------------------------------------------------------------- campo e quadros

  /** O time ataca para x crescente? (a casa no 1º tempo; troca no intervalo). */
  private atacaParaDireita(lado: LadoCampo): boolean {
    return (lado === "casa") === (this.periodo === 1);
  }

  /** Ponto do campo no quadro do time (atacando para x crescente) e de volta (é o mesmo cálculo). */
  private q(lado: LadoCampo, p: Vetor): Vetor {
    return this.atacaParaDireita(lado)
      ? { x: p.x, y: p.y }
      : { x: COMPRIMENTO - p.x, y: LARGURA - p.y };
  }

  private outro(lado: LadoCampo): LadoCampo {
    return lado === "casa" ? "fora" : "casa";
  }

  /** O gol que o time ataca, no campo. */
  private golQueAtaca(lado: LadoCampo): Vetor {
    return this.q(lado, { x: COMPRIMENTO, y: MEIO_Y });
  }

  private evento(tipo: TipoDeEventoTR, lado: LadoCampo, jogador?: Jogador): void {
    this.eventos.push({
      t: this.t,
      minuto: Math.min(90, Math.floor((this.t * RELOGIO) / 60)),
      tipo,
      lado,
      ...(jogador ? { jogador: jogador.id } : {}),
    });
  }

  quadro(): QuadroTR {
    const posicoes: number[] = [];
    for (const j of this.todos) posicoes.push(j.corpo.pos.x, j.corpo.pos.y);
    return {
      t: this.t,
      minuto: Math.min(90, Math.floor((this.t * RELOGIO) / 60)),
      posicoes,
      bola: [this.bola.x, this.bola.y, this.bola.z],
      dono: this.dono,
      placar: [...this.placar],
    };
  }

  // ---------------------------------------------------------------- reinícios

  /** Todos nos lugares da formação, no próprio campo, e a bola no meio com quem sai. */
  private saidaDeBola(lado: LadoCampo): void {
    for (const j of this.todos) {
      const base = { x: Math.min(j.vaga.x * 0.48, MEIO_X - 1.5), y: j.vaga.y };
      j.corpo.pos = this.q(j.lado, base);
      j.corpo.vel = { x: 0, y: 0 };
    }
    const quem =
      this.times[lado].jogadores.find((j) => j.vaga.posicao === "A") ??
      this.times[lado].jogadores.at(-1)!;
    quem.corpo.pos = this.q(lado, { x: MEIO_X - 0.5, y: MEIO_Y });
    this.bola = { x: MEIO_X, y: MEIO_Y, z: 0, vx: 0, vy: 0, vz: 0, efeito: 0 };
    this.darBola(quem);
    this.paradaAte = this.t + 1.5;
    this.cobrador = quem.i;
  }

  /** Bola parada num ponto para o time cobrar: o mais perto do time vai até ela e cobra. */
  private reinicio(lado: LadoCampo, ponto: Vetor, espera = 2): void {
    this.bola = { x: ponto.x, y: ponto.y, z: 0, vx: 0, vy: 0, vz: 0, efeito: 0 };
    const goleiro = this.times[lado].jogadores.find((j) => j.goleiro);
    const doGol = Math.abs(this.q(lado, ponto).x - 5.5) < 0.1;
    const quem = doGol && goleiro ? goleiro : this.maisPerto(lado, ponto, false);
    quem.corpo.pos = { x: ponto.x - (this.atacaParaDireita(lado) ? 0.6 : -0.6), y: ponto.y };
    quem.corpo.vel = { x: 0, y: 0 };
    // Adversários a pelo menos 9,15 m (falta, escanteio) do ponto.
    for (const o of this.times[this.outro(lado)].jogadores) {
      const d = Math.hypot(o.corpo.pos.x - ponto.x, o.corpo.pos.y - ponto.y);
      if (d < 9.15 && !o.goleiro) {
        const k = 9.4 / Math.max(0.1, d);
        o.corpo.pos = {
          x: Math.max(0.5, Math.min(COMPRIMENTO - 0.5, ponto.x + (o.corpo.pos.x - ponto.x) * k)),
          y: Math.max(0.5, Math.min(LARGURA - 0.5, ponto.y + (o.corpo.pos.y - ponto.y) * k)),
        };
      }
    }
    this.darBola(quem);
    this.paradaAte = this.t + espera;
    this.cobrador = quem.i;
  }

  private maisPerto(lado: LadoCampo, p: Vetor, comGoleiro: boolean): Jogador {
    let melhor = this.times[lado].jogadores[0]!;
    let dm = Infinity;
    for (const j of this.times[lado].jogadores) {
      if (j.goleiro && !comGoleiro) continue;
      const d = Math.hypot(j.corpo.pos.x - p.x, j.corpo.pos.y - p.y);
      if (d < dm) {
        dm = d;
        melhor = j;
      }
    }
    return melhor;
  }

  private darBola(j: Jogador): void {
    if (this.posse !== j.lado) this.posseMudouEm = this.t;
    this.dono = j.i;
    this.posse = j.lado;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
    this.passe = null;
    // Quem acabou de dominar olha o jogo um instante (os que leem melhor, menos).
    this.decideEm = this.t + 0.25 + tempoDeReacao(j.v) * 1.4;
    this.bola.vx = 0;
    this.bola.vy = 0;
    this.bola.vz = 0;
    this.bola.z = 0;
  }

  // ---------------------------------------------------------------- o passo

  /** Avança `segundos` de jogo (em passos de 0,1 s). */
  avancar(segundos: number): void {
    const passos = Math.round(segundos / PASSO);
    for (let k = 0; k < passos && !this.terminada; k++) this.passo();
  }

  private passo(): void {
    const parado = this.t < this.paradaAte;
    if (!parado) {
      if (this.dono !== null) this.agirComBola(this.todos[this.dono]!);
      else this.bolaSolta();
    }
    this.moverTodos(parado);
    if (this.dono !== null) {
      // A bola vai no pé de quem conduz, meio metro à frente.
      const j = this.todos[this.dono]!;
      const v = Math.hypot(j.corpo.vel.x, j.corpo.vel.y);
      const fx = v > 0.3 ? j.corpo.vel.x / v : this.atacaParaDireita(j.lado) ? 1 : -1;
      const fy = v > 0.3 ? j.corpo.vel.y / v : 0;
      this.bola.x = j.corpo.pos.x + fx * 0.5;
      this.bola.y = j.corpo.pos.y + fy * 0.5;
      this.bola.z = 0;
      this.times[j.lado].est.posse += PASSO;
    } else if (!parado) {
      moverBola(this.bola);
      this.verificarSaida();
    }
    for (const j of this.todos) cansar(j.corpo, j.folego, j.recuperacao);
    this.t = Math.round((this.t + PASSO) * 10) / 10;
    if (this.periodo === 1 && this.t >= SEGUNDOS_POR_TEMPO && !parado) {
      this.periodo = 2;
      this.evento("intervalo", "casa");
      // No intervalo, todos recuperam parte da energia.
      for (const j of this.todos)
        j.corpo.energia = Math.min(1, (j.corpo.energia ?? 1) + 0.12 * (0.5 + j.recuperacao / 100));
      this.saidaDeBola("fora");
    } else if (this.t >= 2 * SEGUNDOS_POR_TEMPO && !parado) {
      this.terminada = true;
      this.evento("fim", "casa");
    }
  }

  // ---------------------------------------------------------------- sem a bola

  private moverTodos(parado: boolean): void {
    const bola = { x: this.bola.x, y: this.bola.y };
    const transicao = this.t - this.posseMudouEm < 3;
    // Quem vai na bola solta: o de cada time que chega primeiro.
    const caca = new Set<number>();
    if (this.dono === null && !parado) {
      for (const lado of ["casa", "fora"] as const) {
        // No passe, quem vai é quem o passe procurou; quem passou não corre atrás da própria bola.
        if (this.passe && this.todos[this.passe.para]!.lado === lado) {
          caca.add(this.passe.para);
          continue;
        }
        const candidatos = this.times[lado].jogadores.filter(
          (j) => !(j.i === this.ultimoJogador && this.t - this.bateuEm < 1.2),
        );
        const r = quemChegaPrimeiro(
          candidatos.map((j) => j.corpo),
          this.bola,
          4,
        );
        if (r) caca.add(candidatos[r.indice]!.i);
      }
    }
    const dono = this.dono !== null ? this.todos[this.dono]! : null;
    for (const lado of ["casa", "fora"] as const) {
      const time = this.times[lado];
      const fase: Fase = this.posse === lado ? "ataque" : "defesa";
      const bolaQ = this.q(lado, bola);
      const linha = this.linhaDoAdversario(lado);
      // Quem pressiona quem está com a bola (o mais perto; com pressão pesada, dois).
      const pressionam = new Set<number>();
      if (dono && dono.lado !== lado && !parado) {
        const perto = [...time.jogadores]
          .filter((j) => !j.goleiro)
          .sort((a, b) => dist(a.corpo.pos, dono.corpo.pos) - dist(b.corpo.pos, dono.corpo.pos));
        const quantos = time.inst.pressao === "leve" ? 1 : time.inst.pressao === "pesada" ? 1 : 2;
        for (const j of perto.slice(0, quantos)) pressionam.add(j.i);
      }
      for (const j of time.jogadores) {
        if (j.i === this.dono) continue;
        if (j.atordoadoAte > this.t) {
          moverCorpo(j.corpo, j.corpo.pos, "parado");
          continue;
        }
        let alvo: Vetor;
        let ritmo: Ritmo;
        if (j.goleiro && this.chuteContra(j)) {
          alvo = this.destinoDoChute(j);
          ritmo = "pique";
        } else if (caca.has(j.i)) {
          const r = quemChegaPrimeiro([j.corpo], this.bola, 4);
          alvo = r ? r.ponto : bola;
          ritmo = "pique";
        } else if (pressionam.has(j.i) && dono) {
          // Pressiona entre quem tem a bola e o próprio gol.
          const meu = this.q(lado, { x: 0, y: MEIO_Y });
          const dx = meu.x - dono.corpo.pos.x;
          const dy = meu.y - dono.corpo.pos.y;
          const n = Math.hypot(dx, dy) || 1;
          alvo = { x: dono.corpo.pos.x + (dx / n) * 1.1, y: dono.corpo.pos.y + (dy / n) * 1.1 };
          ritmo = dist(j.corpo.pos, dono.corpo.pos) > 8 ? "correr" : "trote";
          if (time.inst.pressao === "muito-pesada" || transicao) ritmo = "pique";
        } else {
          const q = alvoSemBola(
            j.vaga,
            j.comp,
            time.inst,
            { fase, bola: bolaQ, linhaDoAdversario: linha },
            {
              id: j.id,
              p: j.p,
              t: this.t,
            },
          );
          alvo = this.q(lado, q);
          ritmo = parado ? "trote" : ritmoAte(dist(j.corpo.pos, alvo), transicao);
        }
        moverCorpo(j.corpo, alvo, ritmo);
        this.dentro(j.corpo);
      }
    }
    if (dono && !parado) this.conduzir(dono);
    else if (dono) moverCorpo(dono.corpo, dono.corpo.pos, "parado");
  }

  private dentro(c: Corpo): void {
    c.pos.x = Math.max(-1, Math.min(COMPRIMENTO + 1, c.pos.x));
    c.pos.y = Math.max(-1, Math.min(LARGURA + 1, c.pos.y));
  }

  /** Linha de impedimento do adversário (o penúltimo deles), no quadro do time. */
  private linhaDoAdversario(lado: LadoCampo): number {
    const xs = this.times[this.outro(lado)].jogadores
      .map((o) => this.q(lado, o.corpo.pos).x)
      .sort((a, b) => b - a);
    return Math.max(MEIO_X, xs[1] ?? MEIO_X, this.q(lado, this.bola).x);
  }

  // ---------------------------------------------------------------- com a bola

  /** Para onde quem conduz leva a bola: frente e longe de quem chega. */
  private destinoDaConducao(j: Jogador): Vetor {
    const q = this.q(j.lado, j.corpo.pos);
    let vx = 1;
    let vy = (MEIO_Y - q.y) * 0.015 * (1 - j.comp.corta[0]);
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      const oq = this.q(j.lado, o.corpo.pos);
      const d = Math.hypot(oq.x - q.x, oq.y - q.y);
      if (d < 7 && oq.x > q.x - 1) {
        vx -= ((oq.x - q.x) / d) * (7 - d) * 0.12;
        vy -= ((oq.y - q.y) / d) * (7 - d) * 0.18;
      }
    }
    const n = Math.hypot(vx, vy) || 1;
    return this.q(j.lado, {
      x: Math.min(COMPRIMENTO - 1, q.x + (vx / n) * 4),
      y: Math.max(1.5, Math.min(LARGURA - 1.5, q.y + (vy / n) * 4)),
    });
  }

  private conduzir(j: Jogador): void {
    const c = conducao(j.v);
    const corpo: Corpo = { ...j.corpo, maxima: c.maxima, aceleracao: c.aceleracao };
    moverCorpo(corpo, this.destinoDaConducao(j), this.rumoLivre(j) ? "pique" : "correr");
    j.corpo.pos = corpo.pos;
    j.corpo.vel = corpo.vel;
    this.dentro(j.corpo);
  }

  /** Espaço livre à frente (ninguém a menos de 8 m no caminho para o gol). */
  private rumoLivre(j: Jogador): boolean {
    const q = this.q(j.lado, j.corpo.pos);
    return !this.times[this.outro(j.lado)].jogadores.some((o) => {
      const oq = this.q(j.lado, o.corpo.pos);
      return oq.x > q.x && Math.hypot(oq.x - q.x, oq.y - q.y) < 8;
    });
  }

  private agirComBola(j: Jogador): void {
    // Disputas: quem pressiona colado tenta o desarme.
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      if (o.goleiro || o.atordoadoAte > this.t) continue;
      if (dist(o.corpo.pos, j.corpo.pos) > 1.3) continue;
      if ((this.proximoBote.get(o.i) ?? 0) > this.t) continue;
      this.proximoBote.set(o.i, this.t + 1.2);
      // Vontade de dar o bote: a instrução e a agressividade.
      const time = this.times[o.lado];
      const vontade = 0.55 + 0.15 * time.inst.bote + 0.25 * (o.v.agressividade / 100);
      if (!this.rng.chance(vontade)) continue;
      // Por trás: o defensor está atrás do atacante em relação ao gol dele.
      const golDele = this.golQueAtaca(j.lado);
      const porTras = dist(o.corpo.pos, golDele) > dist(j.corpo.pos, golDele) + 0.5;
      const vj = Math.hypot(j.corpo.vel.x, j.corpo.vel.y);
      const vo = Math.hypot(o.corpo.vel.x, o.corpo.vel.y);
      const r = desarme(j.v, o.v, this.rng, {
        porTras,
        atrasado: Math.max(0, (vj - vo) / 6),
        carrinho: o.v.carrinho > 70 && this.rng.chance(0.2),
      });
      j.corpo.vel.x *= r.velocidadeAtaque;
      j.corpo.vel.y *= r.velocidadeAtaque;
      o.corpo.vel.x *= r.velocidadeDefesa;
      o.corpo.vel.y *= r.velocidadeDefesa;
      if (r.falta) {
        this.times[o.lado].est.faltas++;
        this.evento("falta", o.lado, o);
        this.reinicio(j.lado, { x: this.bola.x, y: this.bola.y }, 3);
        return;
      }
      if (r.venceu === "defesa") {
        this.times[o.lado].est.desarmes++;
        this.evento("desarme", o.lado, o);
        j.atordoadoAte = this.t + 0.6;
        // Às vezes fica com a bola, às vezes ela sobra.
        if (this.rng.chance(0.55)) this.darBola(o);
        else this.soltar(j, o);
        return;
      }
    }
    if (this.t < this.decideEm) return;
    this.decidir(j);
  }

  /** A bola sobra da disputa para um lado qualquer. */
  private soltar(j: Jogador, o: Jogador): void {
    const ang = this.rng.float(0, Math.PI * 2);
    const v = this.rng.float(3, 7);
    this.dono = null;
    this.ultimoToque = o.lado;
    this.ultimoJogador = o.i;
    this.bola = {
      x: j.corpo.pos.x,
      y: j.corpo.pos.y,
      z: 0,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v,
      vz: 0,
      efeito: 0,
    };
  }

  /** Quem está com a bola decide: chutar, cruzar, passar, driblar ou seguir conduzindo. */
  private decidir(j: Jogador): void {
    const q = this.q(j.lado, j.corpo.pos);
    const gol = this.golQueAtaca(j.lado);
    const distGol = dist(j.corpo.pos, gol);
    const pressao = this.pressaoEm(j);
    // Chute: perto do gol, com ângulo; o egoísta e o bom finalizador arriscam mais.
    if (!j.goleiro && distGol < 30 && q.x > 70) {
      const angulo = Math.abs(Math.atan2(q.y - MEIO_Y, COMPRIMENTO - q.x));
      const qualidade = (1 - distGol / 32) * (1 - angulo / 1.6);
      const habilidade = distGol > 18 ? nota(j.d, "chuteLonge") : nota(j.d, "finalizacao");
      const vontade =
        qualidade * (0.6 + 0.8 * j.p.egoismo) * j.comp.chute * (0.5 + habilidade / 100);
      if (this.rng.chance(Math.min(0.9, vontade * 0.9))) return this.chutar(j, distGol);
    }
    // Cruzamento: pelos lados no último terço.
    if (!j.goleiro && q.x > 78 && (q.y < 16 || q.y > LARGURA - 16)) {
      const naArea = this.times[j.lado].jogadores.filter((c) => {
        const cq = this.q(j.lado, c.corpo.pos);
        return c !== j && cq.x > 88 && Math.abs(cq.y - MEIO_Y) < 12;
      });
      if (naArea.length && this.rng.chance(0.45 * j.comp.cruza)) return this.cruzar(j, naArea);
    }
    // Passe: escolhe o melhor companheiro (avanço e segurança), com o jeito dele.
    const passe = this.melhorPasse(j);
    const querDriblar =
      !j.goleiro && pressao > 0.5 && this.rng.chance(0.35 * j.p.ousadia * j.comp.drible);
    if (querDriblar) {
      const marcador = this.marcadorMaisPerto(j);
      if (marcador && dist(marcador.corpo.pos, j.corpo.pos) < 2.5) {
        const r = dribleUmContraUm(j.v, marcador.v, this.rng);
        if (r.venceu === "ataque") {
          this.times[j.lado].est.dribles++;
          this.evento("drible", j.lado, j);
          marcador.atordoadoAte = this.t + 0.9;
          j.corpo.vel.x *= r.velocidadeAtaque;
          j.corpo.vel.y *= r.velocidadeAtaque;
          this.decideEm = this.t + 0.6;
          return;
        }
        this.times[marcador.lado].est.desarmes++;
        j.atordoadoAte = this.t + 0.6;
        if (r.falta) {
          this.times[marcador.lado].est.faltas++;
          this.evento("falta", marcador.lado, marcador);
          return this.reinicio(j.lado, { x: this.bola.x, y: this.bola.y }, 3);
        }
        return this.darBola(marcador);
      }
    }
    const segurar = !passe || (passe.valor < 0.15 + 0.25 * (1 - pressao) && this.rumoLivre(j));
    if (!segurar && passe)
      return this.passar(j, passe.alvo, passe.para, passe.peloAlto, passe.profundidade);
    // Segue conduzindo e decide de novo daqui a pouco.
    this.decideEm = this.t + 0.35 + 0.3 * (1 - pressao);
  }

  /** De 0 (livre) a 1 (marcador colado). */
  private pressaoEm(j: Jogador): number {
    const m = this.marcadorMaisPerto(j);
    if (!m) return 0;
    return Math.max(0, Math.min(1, (6 - dist(m.corpo.pos, j.corpo.pos)) / 5));
  }

  private marcadorMaisPerto(j: Jogador): Jogador | null {
    let melhor: Jogador | null = null;
    let dm = Infinity;
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      const d = dist(o.corpo.pos, j.corpo.pos);
      if (d < dm) {
        dm = d;
        melhor = o;
      }
    }
    return melhor;
  }

  /** O melhor passe: para cada companheiro, para o pé ou em profundidade; quem chega primeiro decide. */
  private melhorPasse(j: Jogador): {
    para: Jogador;
    alvo: Vetor;
    valor: number;
    peloAlto: boolean;
    profundidade: boolean;
  } | null {
    const time = this.times[j.lado];
    const adversarios = this.times[this.outro(j.lado)].jogadores;
    const qj = this.q(j.lado, j.corpo.pos);
    const linha = this.linhaDoAdversario(j.lado);
    let melhor: {
      para: Jogador;
      alvo: Vetor;
      valor: number;
      peloAlto: boolean;
      profundidade: boolean;
    } | null = null;
    for (const c of time.jogadores) {
      if (c === j) continue;
      const opcoes: { alvo: Vetor; profundidade: boolean }[] = [];
      // No pé, um pouco à frente de onde ele está indo.
      opcoes.push({
        alvo: { x: c.corpo.pos.x + c.corpo.vel.x * 0.6, y: c.corpo.pos.y + c.corpo.vel.y * 0.6 },
        profundidade: false,
      });
      // Em profundidade, no espaço à frente de quem corre (quem arrisca procura mais).
      const cq = this.q(j.lado, c.corpo.pos);
      const procuraProfundidade = this.rng.chance(
        0.2 + 0.45 * j.p.arrisca * (nota(j.d, "visao") / 100),
      );
      if (procuraProfundidade && !c.goleiro && cq.x > qj.x + 3 && cq.x > linha - 7 && linha < 92) {
        const frente = this.q(j.lado, { x: Math.min(100, cq.x + 9), y: cq.y });
        opcoes.push({ alvo: frente, profundidade: true });
      }
      for (const op of opcoes) {
        const d = dist(j.corpo.pos, op.alvo);
        if (d < 4 || d > 55) continue;
        const peloAlto = d > 32 || (op.profundidade && d > 22);
        // Quem está impedido não é procurado: o passador vê (quem tem pouca visão às vezes erra).
        const dq = this.q(j.lado, c.corpo.pos);
        const tolerancia = 1.2 * (1 - nota(j.d, "visao") / 100);
        if (dq.x > linha - 0.3 + tolerancia) continue;
        const bola = peloAlto
          ? bolaPeloAlto(j.corpo.pos, op.alvo, 0.9 + d / 30)
          : this.passeRasteiro(j.corpo.pos, op.alvo, d);
        // Seguro: o companheiro chega com folga antes de qualquer adversário (quem lê melhor o
        // jogo exige menos folga e arrisca o passe mais apertado).
        const meu = interceptacao(c.corpo, bola, 4);
        if (!meu) continue;
        const deles = quemChegaPrimeiro(
          adversarios.map((o) => o.corpo),
          bola,
          meu.tempo,
        );
        const folga = 0.35 - 0.2 * j.p.arrisca;
        if (deles && deles.tempo < meu.tempo + folga) continue;
        const aq = this.q(j.lado, op.alvo);
        const avanco = (aq.x - qj.x) / 30;
        const marcado = Math.max(
          0,
          1 - Math.min(...adversarios.map((o) => dist(o.corpo.pos, op.alvo))) / 6,
        );
        const risco = op.profundidade ? 0.25 * (1 - j.p.arrisca) : 0;
        const valor =
          avanco *
            (0.6 + 0.6 * j.p.arrisca) *
            (op.profundidade ? j.comp.profundidade * c.comp.alvoProfundidade : 1) -
          marcado * 0.3 -
          risco +
          0.15 +
          this.rng.float(0, 0.12);
        if (!melhor || valor > melhor.valor)
          melhor = { para: c, alvo: op.alvo, valor, peloAlto, profundidade: op.profundidade };
      }
    }
    return melhor;
  }

  private passeRasteiro(de: Vetor, para: Vetor, d: number): Bola {
    const v = forcaDoPasseRasteiro(d, 3.5);
    return {
      x: de.x,
      y: de.y,
      z: 0,
      vx: ((para.x - de.x) / d) * v,
      vy: ((para.y - de.y) / d) * v,
      vz: 0,
      efeito: 0,
    };
  }

  private passar(
    j: Jogador,
    alvo: Vetor,
    para: Jogador,
    peloAlto: boolean,
    profundidade: boolean,
  ): void {
    // Impedimento na hora do passe. Na bola em profundidade, quem lê a linha sai no tempo certo
    // (e ganha uns metros); quem lê mal sai antes e fica impedido.
    const adversarios = this.times[this.outro(j.lado)].jogadores;
    const xs = adversarios.map((o) => this.q(j.lado, o.corpo.pos).x);
    const rq = this.q(j.lado, para.corpo.pos);
    this.estavaImpedido = impedido(rq.x, this.q(j.lado, j.corpo.pos).x, xs, MEIO_X);
    if (this.estavaImpedido) this.d("imp-direto");
    this.d(profundidade ? "passe-prof" : "passe-pe");
    if (profundidade && !this.estavaImpedido) {
      const zagueiros = adversarios.filter((o) => o.vaga.posicao === "Z" || o.vaga.posicao === "L");
      const r = arrancada(
        { leituraDaLinha: para.p.leituraDaLinha, aceleracao: para.v.aceleracao },
        {
          organizacao: organizacaoDaZaga(zagueiros.map((z) => z.v)),
          linha: this.times[this.outro(j.lado)].inst.linha,
        },
        this.rng,
      );
      if (!r.emCondicao) {
        this.estavaImpedido = true;
        this.d("imp-arrancada");
      } else {
        // Saiu no tempo certo: já está embalado na direção da bola.
        const dx = alvo.x - para.corpo.pos.x;
        const dy = alvo.y - para.corpo.pos.y;
        const n = Math.hypot(dx, dy) || 1;
        const v = Math.min(para.corpo.maxima, 3 + r.vantagem * 1.5);
        para.corpo.vel = { x: (dx / n) * v, y: (dy / n) * v };
      }
    }
    const d = dist(j.corpo.pos, alvo);
    // Erro do passe: passe curto ou longo, pressão e cansaço.
    const qualidade = nota(j.d, d > 25 ? "passeLongo" : "passeCurto") / 100;
    const erro = (0.04 + 0.12 * (1 - qualidade) + 0.08 * this.pressaoEm(j)) * d;
    const destino = {
      x: alvo.x + this.rng.normal(0, erro * 0.5),
      y: alvo.y + this.rng.normal(0, erro * 0.5),
    };
    const dd = dist(j.corpo.pos, destino);
    this.bola = peloAlto
      ? bolaPeloAlto(j.corpo.pos, destino, 0.9 + dd / 30)
      : this.passeRasteiro(j.corpo.pos, destino, dd);
    this.times[j.lado].est.passes++;
    this.passe = { de: j.i, para: para.i };
    this.dono = null;
    this.bateuEm = this.t;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
  }

  private cruzar(j: Jogador, naArea: Jogador[]): void {
    const alvo = naArea[this.rng.int(0, naArea.length - 1)]!;
    const ponto = { x: alvo.corpo.pos.x, y: alvo.corpo.pos.y };
    const qualidade = nota(j.d, "cruzamento") / 100;
    const destino = {
      x: ponto.x + this.rng.normal(0, 2.5 * (1.3 - qualidade)),
      y: ponto.y + this.rng.normal(0, 2.5 * (1.3 - qualidade)),
    };
    this.bola = bolaPeloAlto(j.corpo.pos, destino, 1.1 + dist(j.corpo.pos, destino) / 35);
    this.times[j.lado].est.passes++;
    this.passe = { de: j.i, para: alvo.i };
    this.dono = null;
    this.bateuEm = this.t;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
  }

  private chutar(j: Jogador, distGol: number): void {
    const gol = this.golQueAtaca(j.lado);
    const habilidade = nota(j.d, distGol > 18 ? "chuteLonge" : "finalizacao") / 100;
    const forca = nota(j.d, "forcaDoChute") / 100;
    // Mira num canto; o erro cresce com a distância, a pressão e a falta de habilidade.
    const canto = this.rng.chance(0.5) ? 1 : -1;
    const miraY = gol.y + canto * MEIA_BOCA * 0.75;
    const erro = (0.9 + distGol * 0.13) * (1.45 - habilidade) * (1 + 0.8 * this.pressaoEm(j));
    const alvo = { x: gol.x, y: miraY + this.rng.normal(0, erro) };
    const alto = Math.max(0, this.rng.normal(1.0, (0.6 + distGol * 0.05) * (1.4 - habilidade)));
    const v = 17 + 13 * forca;
    const d = dist(j.corpo.pos, alvo);
    const tempo = d / v;
    this.bola = {
      x: j.corpo.pos.x,
      y: j.corpo.pos.y,
      z: 0.1,
      vx: ((alvo.x - j.corpo.pos.x) / d) * v,
      vy: ((alvo.y - j.corpo.pos.y) / d) * v,
      vz: (alto + 0.5 * 9.81 * tempo * tempo) / tempo,
      efeito: 0,
    };
    this.times[j.lado].est.chutes++;
    this.evento("chute", j.lado, j);
    this.chute = { em: this.t, lado: j.lado };
    this.bateuEm = this.t;
    if (Math.abs(alvo.y - MEIO_Y) < MEIA_BOCA && alto < TRAVESSAO)
      this.times[j.lado].est.chutesNoGol++;
    // Bloqueio: um defensor no caminho, nos primeiros metros, se joga na frente.
    for (const o of this.times[this.outro(j.lado)].jogadores) {
      if (o.goleiro) continue;
      const rx = o.corpo.pos.x - j.corpo.pos.x;
      const ry = o.corpo.pos.y - j.corpo.pos.y;
      const ao = (rx * (alvo.x - j.corpo.pos.x) + ry * (alvo.y - j.corpo.pos.y)) / d;
      if (ao < 0.8 || ao > 11) continue;
      const lateral = Math.abs(rx * (alvo.y - j.corpo.pos.y) - ry * (alvo.x - j.corpo.pos.x)) / d;
      if (lateral > 1.1) continue;
      if (!this.rng.chance(0.25 + 0.35 * (o.v.marcacao / 100))) continue;
      this.chute = null;
      this.ultimoToque = o.lado;
      this.ultimoJogador = o.i;
      this.dono = null;
      this.passe = null;
      if (this.rng.chance(0.4)) {
        this.times[j.lado].est.escanteios++;
        this.evento("escanteio", j.lado);
        const gx = this.golQueAtaca(j.lado).x;
        return this.reinicio(
          j.lado,
          {
            x: gx === 0 ? 0.3 : COMPRIMENTO - 0.3,
            y: o.corpo.pos.y < MEIO_Y ? 0.3 : LARGURA - 0.3,
          },
          3,
        );
      }
      return this.soltar(j, o);
    }
    this.passe = null;
    this.dono = null;
    this.ultimoToque = j.lado;
    this.ultimoJogador = j.i;
  }

  // ---------------------------------------------------------------- bola solta

  private bolaSolta(): void {
    const b = this.bola;
    if (b.z > ALCANCE_DE_ALTURA + 0.5) return;
    // Quem está ao alcance da bola tenta dominar; havendo dois perto, disputa.
    const perto = this.todos
      .filter(
        (j) =>
          j.atordoadoAte <= this.t &&
          !(j.i === this.ultimoJogador && this.t - this.bateuEm < 1.0) &&
          (j.goleiro ? this.alcanceDoGoleiro(j) : b.z <= ALCANCE_DE_ALTURA ? 0.9 : 0) >
            dist(j.corpo.pos, b),
      )
      .sort((a, c) => dist(a.corpo.pos, b) - dist(c.corpo.pos, b));
    if (!perto.length) return;
    const j = perto[0]!;
    // O goleiro na área dele: defende o chute com as mãos.
    if (j.goleiro && this.naAreaDe(j)) return this.defender(j);
    const velocidade = Math.hypot(b.vx, b.vy);
    // Dominar bola forte depende do controle.
    const domina = chanceDeVencer(j.v.controle / 100, Math.min(1, velocidade / 22), 5, 1);
    const rival = perto.find((o) => o.lado !== j.lado);
    if (rival && rival !== j && b.z > 1.2) {
      // Bola alta disputada: cabeceio de quem ganhar (aqui, só desvia para um lado).
      this.soltar(j, this.rng.chance(0.5) ? j : rival);
      return;
    }
    if (!this.rng.chance(domina)) {
      // Escapou do domínio: a bola espirra.
      const lado = this.rng.float(-1, 1);
      const vx = b.vx;
      b.vx = b.vx * 0.45 - b.vy * 0.35 * lado;
      b.vy = b.vy * 0.45 + vx * 0.35 * lado;
      j.atordoadoAte = this.t + 0.3;
      return;
    }
    // Impedimento: o passe era para ele e ele estava impedido na hora do passe.
    if (this.passe && this.passe.para === j.i && this.estavaImpedido) {
      this.estavaImpedido = false;
      this.times[j.lado].est.impedimentos++;
      this.evento("impedimento", j.lado, j);
      return this.reinicio(this.outro(j.lado), { x: j.corpo.pos.x, y: j.corpo.pos.y }, 2.5);
    }
    if (this.passe && this.passe.de !== j.i && this.todos[this.passe.de]!.lado === j.lado)
      this.times[j.lado].est.passesCertos++;
    if (this.passe)
      this.d(this.todos[this.passe.de]!.lado === j.lado ? "rec-companheiro" : "rec-adversario");
    this.darBola(j);
  }

  private estavaImpedido = false;
  /** Quem acabou de bater na bola não toca nela de novo logo em seguida. */
  private bateuEm = 0;
  /** O último chute: quando saiu e de que time (o goleiro reage e mergulha). */
  private chute: { em: number; lado: LadoCampo } | null = null;

  /** Chute em andamento contra este goleiro. */
  private chuteContra(g: Jogador): boolean {
    return (
      !!this.chute &&
      this.chute.lado !== g.lado &&
      this.dono === null &&
      this.t - this.chute.em < 2.5
    );
  }

  /**
   * Até onde o goleiro alcança: parado, o braço (1,1 m); num chute, depois de reagir, o mergulho
   * cresce com a elasticidade até uns 2,6 m.
   */
  private alcanceDoGoleiro(g: Jogador): number {
    if (!this.naAreaDe(g)) return 0.9;
    // Bem colocado, o goleiro já cobre mais do gol antes de se mexer.
    const base = 1.0 + 0.5 * (nota(g.d, "colocacao") / 100);
    if (!this.chuteContra(g)) return base;
    const reacao = 0.26 - 0.12 * (nota(g.d, "reflexo") / 100);
    const mergulho = Math.max(0, Math.min(1, (this.t - this.chute!.em - reacao) / 0.4));
    return base + mergulho * (1.0 + 1.1 * (nota(g.d, "elasticidade") / 100));
  }

  /** Onde a bola do chute cruza a linha do gol (para o goleiro se jogar). */
  private destinoDoChute(g: Jogador): Vetor {
    const golX = this.q(g.lado, { x: 0, y: MEIO_Y }).x;
    const b = this.bola;
    const tempo = b.vx !== 0 ? (golX - b.x) / b.vx : 0;
    const y = tempo > 0 ? b.y + b.vy * tempo : b.y;
    const frente = golX === 0 ? 0.6 : -0.6;
    return {
      x: golX + frente,
      y: Math.max(MEIO_Y - MEIA_BOCA - 0.5, Math.min(MEIO_Y + MEIA_BOCA + 0.5, y)),
    };
  }

  private naAreaDe(j: Jogador): boolean {
    const q = this.q(j.lado, j.corpo.pos);
    return q.x < 16.5 && Math.abs(q.y - MEIO_Y) < 20.16;
  }

  /** O goleiro chega na bola: agarra, espalma ou rebate, pelos reflexos e pela força do chute. */
  private defender(g: Jogador): void {
    const b = this.bola;
    const v = Math.hypot(b.vx, b.vy, b.vz);
    const reflexo = (nota(g.d, "reflexo") + nota(g.d, "elasticidade") + nota(g.d, "encaixe")) / 300;
    const agarra = chanceDeVencer(reflexo, v / 32, 6, 0.6);
    const chuteDeAdversario = this.ultimoToque !== g.lado;
    if (chuteDeAdversario) {
      this.evento("defesa", g.lado, g);
    }
    // Mergulhando no limite, nem sempre chega: a bola passa.
    const esticada = dist(g.corpo.pos, b) / Math.max(1, this.alcanceDoGoleiro(g));
    if (
      chuteDeAdversario &&
      esticada > 0.6 &&
      !this.rng.chance(1.15 - 0.6 * esticada + 0.25 * reflexo)
    ) {
      g.atordoadoAte = this.t + 1.5;
      this.eventos.pop();
      return;
    }
    if (this.rng.chance(agarra * (1.2 - 0.5 * esticada))) return this.darBola(g);
    g.atordoadoAte = this.t + 0.8;
    this.chute = null;
    // Espalma: muitas vezes pela linha de fundo (escanteio), senão para o lado.
    if (chuteDeAdversario && this.rng.chance(0.45)) {
      const ataca = this.outro(g.lado);
      this.times[ataca].est.escanteios++;
      this.evento("escanteio", ataca);
      const x = this.q(g.lado, { x: 0.3, y: 0 }).x;
      return this.reinicio(ataca, { x, y: b.y < MEIO_Y ? 0.3 : LARGURA - 0.3 }, 3);
    }
    const lado = this.rng.chance(0.5) ? 1 : -1;
    const fora = this.atacaParaDireita(g.lado) ? 1 : -1;
    this.bola = {
      x: g.corpo.pos.x,
      y: g.corpo.pos.y,
      z: 0.5,
      vx: fora * this.rng.float(4, 9),
      vy: lado * this.rng.float(5, 10),
      vz: 2,
      efeito: 0,
    };
    this.ultimoToque = g.lado;
    this.ultimoJogador = g.i;
  }

  /** Bola saindo do campo: gol, lateral, escanteio ou tiro de meta. */
  private verificarSaida(): void {
    const b = this.bola;
    if (b.y < 0 || b.y > LARGURA) {
      const lado = this.outro(this.ultimoToque);
      this.evento("lateral", lado);
      return this.reinicio(
        lado,
        { x: Math.max(1, Math.min(COMPRIMENTO - 1, b.x)), y: b.y < 0 ? 0.3 : LARGURA - 0.3 },
        2,
      );
    }
    if (b.x >= 0 && b.x <= COMPRIMENTO) return;
    // Passou a linha de fundo: de quem é esse gol?
    const doLado: LadoCampo = b.x > COMPRIMENTO === this.atacaParaDireita("casa") ? "fora" : "casa";
    const entre = Math.abs(b.y - MEIO_Y) < MEIA_BOCA && b.z < TRAVESSAO;
    if (entre) {
      const marcou = this.outro(doLado);
      this.placar[marcou === "casa" ? 0 : 1]++;
      this.times[marcou].est.gols++;
      const autor = this.ultimoJogador !== null ? this.todos[this.ultimoJogador] : undefined;
      this.evento("gol", marcou, autor);
      this.d(this.chute && this.chute.lado === marcou ? "gol-de-chute" : "gol-outro");
      if (this.chute) this.d("gol-t" + Math.round(this.t - this.chute.em));
      return this.saidaDeBola(doLado);
    }
    if (this.ultimoToque === doLado) {
      // Quem defende tocou por último: escanteio.
      const ataca = this.outro(doLado);
      this.times[ataca].est.escanteios++;
      this.evento("escanteio", ataca);
      const x = b.x > COMPRIMENTO ? COMPRIMENTO - 0.3 : 0.3;
      return this.reinicio(ataca, { x, y: b.y < MEIO_Y ? 0.3 : LARGURA - 0.3 }, 3);
    }
    this.evento("tiro-de-meta", doLado);
    this.reinicio(
      doLado,
      this.q(doLado, {
        x: 5.5,
        y: MEIO_Y + (b.y < MEIO_Y ? -9 : 9) * (this.atacaParaDireita(doLado) ? 1 : -1),
      }),
      3,
    );
  }
}

function dist(a: Vetor, b: Vetor): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Uma partida inteira de uma vez (simulação de fundo e testes). */
export function simularTempoReal(opcoes: {
  semente: string;
  casa: TimePartida;
  fora: TimePartida;
}) {
  const p = new PartidaTempoReal(opcoes);
  while (!p.terminada) p.avancar(10);
  return {
    placar: p.placar,
    estatisticas: { casa: p.times.casa.est, fora: p.times.fora.est },
    eventos: p.eventos,
  };
}
