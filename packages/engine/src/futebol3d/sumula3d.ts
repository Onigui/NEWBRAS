/**
 * A súmula: lê cada toque e cada apito da partida e escreve os números de cada um e os lances que a
 * tela, a narração e a carreira usam. Só observa: não muda nem sorteia nada.
 *
 * Bola no alto disputada por dois é um duelo, não um passe errado: quem perde o duelo não estraga o
 * acerto de quem lançou.
 */
import {
  MAPA_COLUNAS,
  MAPA_LINHAS,
  type Evento,
  type LadoCampo,
  type PasseGravado,
  type Periodo,
} from "../partida/tipos";
import { LINHA, TRAVE } from "./bola";
import { gestoDoChute, type Gesto } from "./efeito3d";
import type { EventoDoJogo, Jogador3, Jogo3D, Lado } from "./jogo3d";
import { dist, limita } from "./vetor";

export const NOME_DO_LADO: readonly [LadoCampo, LadoCampo] = ["casa", "fora"];
const COMPRIMENTO = 105;
const LARGURA = 68;

/** O que um jogador fez até agora. */
export interface Feitos {
  gols: number;
  golsContra: number;
  assistencias: number;
  chutes: number;
  chutesNoGol: number;
  passes: number;
  passesCertos: number;
  passesDecisivos: number;
  dribles: number;
  desarmes: number;
  interceptacoes: number;
  faltas: number;
  faltasSofridas: number;
  defesas: number;
  golsSofridos: number;
  /** Bolas pelo alto que disputou e ganhou. */
  duelos: number;
  duelosGanhos: number;
  /** Metros corridos na partida de verdade (a de 8 minutos de bola rolando). */
  distancia: number;
}
const vazio = (): Feitos => ({
  gols: 0,
  golsContra: 0,
  assistencias: 0,
  chutes: 0,
  chutesNoGol: 0,
  passes: 0,
  passesCertos: 0,
  passesDecisivos: 0,
  dribles: 0,
  desarmes: 0,
  interceptacoes: 0,
  faltas: 0,
  faltasSofridas: 0,
  defesas: 0,
  golsSofridos: 0,
  duelos: 0,
  duelosGanhos: 0,
  distancia: 0,
});

/** O que o time fez e não é de ninguém em especial. */
export interface FeitosDoTime {
  posse: number;
  xg: number;
  driblesTentados: number;
  cruzamentos: number;
  escanteios: number;
  impedimentos: number;
  amarelos: number;
  vermelhos: number;
  penaltis: number;
  substituicoes: number;
  recuperacoesNoAtaque: number;
  /** Soma e contagem da altura da linha de zagueiros e laterais. */
  linhaSoma: number;
  linhaVezes: number;
}
const vazioDoTime = (): FeitosDoTime => ({
  posse: 0,
  xg: 0,
  driblesTentados: 0,
  cruzamentos: 0,
  escanteios: 0,
  impedimentos: 0,
  amarelos: 0,
  vermelhos: 0,
  penaltis: 0,
  substituicoes: 0,
  recuperacoesNoAtaque: 0,
  linhaSoma: 0,
  linhaVezes: 0,
});

export type TipoDeChute = "jogo" | "falta" | "cabeca" | "penalti";

/** Chance de gol do chute (xG): a distância, a abertura do gol vista dali e o tipo. */
export function chanceDoChute(dx: number, dy: number, tipo: TipoDeChute): number {
  if (tipo === "penalti") return 0.76;
  const x = Math.max(0.5, dx);
  let angulo = Math.atan2(2 * TRAVE * x, x * x + dy * dy - TRAVE * TRAVE);
  if (angulo < 0) angulo += Math.PI;
  let v = 1 / (1 + Math.exp(-(-2.3 + 2.4 * angulo - 0.045 * Math.hypot(x, dy))));
  if (tipo === "cabeca") v *= 0.6;
  if (tipo === "falta") v = Math.min(v, 0.08);
  return Math.round(limita(v, 0.01, 0.95) * 1000) / 1000;
}

interface ChuteNoAr {
  de: Jogador3;
  em: number;
  tipo: TipoDeChute;
  xg: number;
  x: number;
  y: number;
  /** Quem deu o passe para ele chutar. */
  passou: Jogador3 | null;
  naTrave: boolean;
  gesto: Gesto | undefined;
}
interface PasseNoAr {
  de: Jogador3;
  para: number;
  em: number;
  x: number;
  y: number;
}

export class Sumula {
  /** Os lances, no formato que a narração e a carreira conhecem. */
  readonly lances: Evento[] = [];
  readonly times: readonly [FeitosDoTime, FeitosDoTime] = [vazioDoTime(), vazioDoTime()];
  private readonly feitos = new Map<number, Feitos>();
  private readonly calor = new Map<string, number[]>();
  readonly passes: PasseGravado[] = [];
  private passe: PasseNoAr | null = null;
  private chute: ChuteNoAr | null = null;
  /** A falta que o juiz viu e ainda não decidiu. */
  private falta: { j: Jogador3; extra: Partial<Evento> } | null = null;
  /** O último passe que chegou: vira assistência se quem recebeu chutar. */
  private ultimoPasse: { de: Jogador3; para: number; em: number } | null = null;
  private medidaDaLinha = 0;

  constructor(private readonly jogo: Jogo3D) {}

  de(j: Jogador3): Feitos {
    let f = this.feitos.get(j.i);
    if (!f) this.feitos.set(j.i, (f = vazio()));
    return f;
  }

  // ---------- o que se mede o tempo todo

  passou(j: Jogador3, dt: number) {
    const g = this.jogo;
    if (g.arbitro.fase !== "jogo" || g.arbitro.disputa) return;
    this.de(j).distancia += j.corpo.velocidade * dt;
    const q = this.noQuadro(j.time, j.corpo.x, j.corpo.y);
    const c = limita(Math.floor((q.x / COMPRIMENTO) * MAPA_COLUNAS), 0, MAPA_COLUNAS - 1);
    const l = limita(Math.floor((q.y / LARGURA) * MAPA_LINHAS), 0, MAPA_LINHAS - 1);
    let mapa = this.calor.get(j.id);
    if (!mapa) this.calor.set(j.id, (mapa = Array<number>(MAPA_COLUNAS * MAPA_LINHAS).fill(0)));
    mapa[l * MAPA_COLUNAS + c]! += dt;
    // Uma vez por volta (o primeiro da lista em campo): a posse e a linha de trás.
    if (g.t === this.medidaDaLinha) return;
    this.medidaDaLinha = g.t;
    this.times[g.posse].posse += dt;
    for (const time of [0, 1] as const) {
      const tras = g.doTime(time).filter((o) => o.vaga.posicao === "Z" || o.vaga.posicao === "L");
      if (!tras.length) continue;
      const t = this.times[time];
      t.linhaSoma += tras.reduce((s, o) => s + g.q(time, o.corpo).x + LINHA, 0) / tras.length;
      t.linhaVezes++;
    }
  }

  mapaDeCalor(): Record<string, readonly number[]> {
    return Object.fromEntries(
      [...this.calor].map(([id, m]) => [id, m.map((s) => Math.round(s * 10) / 10)]),
    );
  }

  /** O campo de 105 × 68 com o canto na origem, o time atacando para a direita. */
  private noQuadro(time: Lado, x: number, y: number) {
    const q = this.jogo.q(time, { x, y });
    return { x: q.x + COMPRIMENTO / 2, y: q.y + LARGURA / 2 };
  }

  // ---------- lances

  dribleErrado(j: Jogador3) {
    this.times[j.time].driblesTentados++;
  }

  private lance(
    tipo: Evento["tipo"],
    j: Jogador3 | null,
    extra: Partial<Evento> = {},
    time?: Lado,
  ) {
    const { arbitro } = this.jogo;
    const depois = arbitro.minutoDoAcrescimo;
    const lado = j?.time ?? time;
    this.lances.push({
      tipo,
      periodo: arbitro.periodo as Periodo,
      segundo: arbitro.segundo,
      minuto: depois > 0 || arbitro.periodo === 5 ? arbitro.minuto : Math.floor(arbitro.minuto) + 1,
      ...(depois > 0 ? { acrescimo: Math.floor(depois) + 1 } : {}),
      ...(lado === undefined ? {} : { time: NOME_DO_LADO[lado] }),
      ...(j ? { jogador: j.id } : {}),
      ...extra,
    });
  }
  private onde(x: number, y: number) {
    const um = (n: number) => Math.round(n * 10) / 10;
    return { x: um(limita(x + 52.5, 0, COMPRIMENTO)), y: um(limita(y + 34, 0, LARGURA)) };
  }

  /** O chute se resolveu: conta o que ele virou. */
  private resolverChute(como: "gol" | "defesa" | "fora" | "bloqueio" | "nada", quem?: Jogador3) {
    const c = this.chute;
    if (!c) return;
    this.chute = null;
    const f = this.de(c.de);
    const { p } = this.jogo.bola;
    const extra: Partial<Evento> = {
      ...this.onde(c.x, c.y),
      valor: c.xg,
      destino: this.onde(p.x, p.y),
      ...(c.tipo === "penalti" ? { penalti: true } : {}),
      ...(c.gesto ? { gesto: c.gesto } : {}),
    };
    if (como === "gol" || como === "defesa") f.chutesNoGol++;
    if (como === "defesa" && quem) {
      this.de(quem).defesas++;
      this.lance(c.tipo === "penalti" ? "penalti-perdido" : "defesa", c.de, {
        ...extra,
        outro: quem.id,
      });
    } else if (como === "bloqueio" && quem)
      this.lance("bloqueio", c.de, { ...extra, outro: quem.id });
    else if (como === "fora" || (como === "nada" && c.naTrave)) {
      if (c.tipo === "penalti") this.lance("penalti-perdido", c.de, extra);
      else this.lance(c.naTrave ? "chute-trave" : "chute-fora", c.de, extra);
    } else if (como === "gol") {
      const passou = c.passou && c.tipo !== "penalti" ? c.passou : null;
      f.gols++;
      if (passou) this.de(passou).assistencias++;
      this.lance("gol", c.de, {
        ...extra,
        ...(passou ? { outro: passou.id } : {}),
        placar: [...this.jogo.placar],
      });
    }
  }

  /** O passe acabou: em quem ele chegou (null: ninguém, a bola saiu ou o jogo parou). */
  private fecharPasse(em: Jogador3 | null, valeu: boolean) {
    const p = this.passe;
    this.passe = null;
    if (!p || !valeu) return;
    const certo = !!em && em.time === p.de.time;
    const f = this.de(p.de);
    f.passes++;
    if (certo) {
      f.passesCertos++;
      this.ultimoPasse = { de: p.de, para: em.i, em: this.jogo.t };
    }
    const a = this.noQuadro(p.de.time, p.x, p.y);
    const b = this.noQuadro(p.de.time, this.jogo.bola.p.x, this.jogo.bola.p.y);
    const um = (n: number) => Math.round(n * 10) / 10;
    this.passes.push({
      t: Math.round(this.jogo.t),
      time: NOME_DO_LADO[p.de.time],
      de: p.de.id,
      para: (em && certo ? em : this.jogo.jogadores[p.para])?.id ?? "",
      x1: um(a.x),
      y1: um(a.y),
      x2: um(b.x),
      y2: um(b.y),
      certo,
    });
  }

  private naFrente(time: Lado, e: EventoDoJogo): boolean {
    return this.jogo.q(time, e).x > 0;
  }

  private chutou(j: Jogador3, e: EventoDoJogo) {
    const g = this.jogo;
    this.resolverChute("nada");
    const doApito = g.arbitro.parada?.tipo;
    const tipo: TipoDeChute =
      doApito === "penalti"
        ? "penalti"
        : doApito === "falta"
          ? "falta"
          : e.tipo === "cabeceio"
            ? "cabeca"
            : "jogo";
    const q = g.q(j.time, e);
    const xg = chanceDoChute(LINHA - q.x, Math.abs(q.y), tipo);
    const u = this.ultimoPasse;
    const passou = u && u.para === j.i && g.t - u.em < 5 ? u.de : null;
    this.de(j).chutes++;
    if (passou) this.de(passou).passesDecisivos++;
    this.times[j.time].xg += xg;
    this.chute = {
      de: j,
      em: g.t,
      tipo,
      xg,
      x: e.x,
      y: e.y,
      passou,
      naTrave: false,
      gesto: gestoDoChute(g.eventos, e),
    };
  }

  /** Chamado a cada lance do jogo, na hora. */
  anotar(e: EventoDoJogo) {
    const g = this.jogo;
    const { arbitro } = g;
    const j = g.jogadores[e.jogador];
    const o = g.jogadores[e.outro ?? -1];
    if (arbitro.disputa && e.tipo !== "penalti-da-disputa" && e.tipo !== "fim") return;
    switch (e.tipo) {
      case "passe":
      case "cruzamento":
      case "toque":
      case "afastou":
      case "desarme":
      case "bloqueio":
      case "defesa":
      case "mao":
      case "chute":
      case "cabeceio":
        if (j) this.toque(j, e);
        return;
      case "disputa":
        if (!j || !o) return;
        this.de(j).duelos++;
        this.de(o).duelos++;
        this.de(j).duelosGanhos++;
        // Lançamento disputado: ganhou quem subiu mais, e o passe não conta como erro.
        if (this.passe && j.time !== this.passe.de.time) this.fecharPasse(null, false);
        return;
      case "drible":
        if (!j) return;
        this.de(j).dribles++;
        this.times[j.time].driblesTentados++;
        return;
      case "trave":
        if (this.chute) this.chute.naTrave = true;
        return;
      case "gol":
        if (j) this.gol(j, e.valor as Lado);
        return;
      case "gol-contra": {
        const time = e.valor as Lado;
        this.chute = null;
        if (j) this.de(j).golsContra++;
        this.sofreram(time);
        this.lance(
          "gol-contra",
          null,
          { ...(j ? { jogador: j.id } : {}), ...this.onde(e.x, e.y), placar: [...g.placar] },
          time,
        );
        return;
      }
      case "lateral":
      case "tiro-de-meta":
      case "escanteio":
        this.fecharPasse(null, true);
        this.resolverChute("fora");
        this.ultimoPasse = null;
        if (e.tipo === "escanteio") {
          this.times[e.valor as Lado].escanteios++;
          this.lance("escanteio", null, this.onde(e.x, e.y), e.valor as Lado);
        }
        return;
      case "impedimento":
        this.fecharPasse(null, false);
        if (!j) return;
        this.times[j.time].impedimentos++;
        this.lance("impedimento", j, this.onde(e.x, e.y));
        return;
      case "falta":
        if (!j || !o) return;
        this.de(j).faltas++;
        this.de(o).faltasSofridas++;
        // O lance só aparece quando o juiz decide: apita, ou deixa seguir até o fim da vantagem.
        this.falta = { j, extra: { outro: o.id, ...this.onde(e.x, e.y) } };
        return;
      case "mao-na-bola":
        if (!j) return;
        this.de(j).faltas++;
        this.falta = {
          j,
          extra: {
            mao: e.valor ? "gol-anulado" : "falta",
            ...(o ? { outro: o.id } : {}),
            ...this.onde(e.x, e.y),
          },
        };
        // O gol anulado já sai apitado.
        if (e.valor) this.marcou({});
        return;
      case "vantagem":
        this.marcou({ vantagem: true });
        return;
      case "apitou":
        this.marcou(e.valor ? { voltou: true } : {});
        return;
      case "penalti":
        this.fecharPasse(null, false);
        if (!j) return;
        this.times[j.time].penaltis++;
        this.lance("penalti", j, { ...(o ? { outro: o.id } : {}), ...this.onde(e.x, e.y) });
        return;
      case "amarelo":
        if (!j) return;
        this.times[j.time].amarelos++;
        this.lance("cartao-amarelo", j);
        return;
      case "vermelho":
        if (!j) return;
        this.times[j.time].vermelhos++;
        this.lance("cartao-vermelho", j);
        return;
      case "lesao":
        if (j) this.lance("lesao", j);
        return;
      case "substituicao":
        if (!j || !o) return;
        this.times[j.time].substituicoes++;
        this.lance("substituicao", j, { outro: o.id });
        return;
      case "acrescimo":
        this.lance("acrescimo", null, { valor: e.valor ?? 0 });
        return;
      case "intervalo":
      case "fim-do-tempo-normal":
      case "fim":
        this.fecharPasse(null, false);
        this.resolverChute("nada");
        this.lance(e.tipo === "fim-do-tempo-normal" ? "fim-tempo-normal" : e.tipo, null);
        return;
      case "comeco":
        this.lance(
          e.valor === 1 ? "inicio" : e.valor === 3 ? "inicio-prorrogacao" : "reinicio",
          null,
        );
        return;
      case "penalti-da-disputa":
        if (j) this.lance("disputa-penaltis", j, { valor: e.valor ?? 0, penalti: true });
        return;
      default:
        return;
    }
  }

  private marcou(como: { vantagem?: true; voltou?: true }) {
    const f = this.falta;
    this.falta = null;
    if (f) this.lance("falta", f.j, { ...f.extra, ...como });
  }

  private toque(j: Jogador3, e: EventoDoJogo) {
    const g = this.jogo;
    const p = this.passe;
    const c = this.chute;
    const meu = e.tipo === "passe" || e.tipo === "cruzamento" || e.tipo === "mao";
    if (c && c.de !== j) {
      const rival = c.de.time !== j.time;
      if (rival && (e.tipo === "defesa" || e.tipo === "mao")) {
        // Só conta como defesa a bola que ia no gol (o goleiro também recolhe chute que ia para fora).
        this.resolverChute(this.iaNoGol(c, e) ? "defesa" : "fora", j);
      } else if (rival && e.tipo === "bloqueio") this.resolverChute("bloqueio", j);
      else this.resolverChute("nada");
    }
    if (p && p.de !== j) {
      const rival = p.de.time !== j.time;
      if (rival && e.tipo !== "bloqueio" && e.tipo !== "defesa") {
        this.de(j).interceptacoes++;
        if (this.naFrente(j.time, e)) this.times[j.time].recuperacoesNoAtaque++;
      }
      // A bola que só bateu em alguém ainda não tem dono.
      if (!(rival && e.tipo === "bloqueio")) this.fecharPasse(j, true);
    }
    if (this.ultimoPasse && this.ultimoPasse.de.time !== j.time && e.tipo !== "bloqueio")
      this.ultimoPasse = null;
    if (e.tipo === "desarme") {
      this.de(j).desarmes++;
      if (this.naFrente(j.time, e)) this.times[j.time].recuperacoesNoAtaque++;
    }
    if (e.tipo === "chute" || e.tipo === "cabeceio") {
      this.passe = null;
      this.chutou(j, e);
    } else if (meu && e.outro !== undefined) {
      if (e.tipo === "cruzamento") this.times[j.time].cruzamentos++;
      this.passe = { de: j, para: e.outro, em: g.t, x: e.x, y: e.y };
    }
  }

  private iaNoGol(c: ChuteNoAr, e: EventoDoJogo): boolean {
    if (c.naTrave) return false;
    const g = this.jogo;
    const s = g.ataca[c.de.time];
    const dx = (e.x - c.x) * s;
    const falta = LINHA - e.x * s;
    // Segue a reta do chute até a linha do gol.
    const y = dx > 0.5 ? e.y + ((e.y - c.y) / dx) * falta : e.y;
    return Math.abs(y) < TRAVE + 0.35 && dist(e, g.golDe(c.de.time)) < 25;
  }

  private sofreram(quemFez: Lado) {
    for (const o of this.jogo.jogadores)
      if (o.time !== quemFez && o.ativo) this.de(o).golsSofridos++;
  }

  private gol(j: Jogador3, time: Lado) {
    const g = this.jogo;
    this.sofreram(time);
    // Entrou depois da defesa ou do desvio: o chute já estava fechado, e o gol é dele do mesmo jeito.
    if (!this.chute || this.chute.de !== j) {
      const antes = this.lances.at(-1);
      const f = this.de(j);
      if (antes?.jogador === j.id && antes.tipo === "defesa") {
        this.lances.pop();
        const gol = g.jogadores.find((o) => o.id === antes.outro);
        if (gol) this.de(gol).defesas--;
      } else if (antes?.jogador === j.id && antes.tipo === "bloqueio") {
        this.lances.pop();
        f.chutesNoGol++;
      } else if (!antes || antes.jogador !== j.id) {
        // Empurrou para dentro sem chutar.
        f.chutes++;
        f.chutesNoGol++;
      }
      f.gols++;
      const u = this.ultimoPasse;
      const passou = u && u.para === j.i && g.t - u.em < 6 ? u.de : null;
      if (passou) this.de(passou).assistencias++;
      this.lance("gol", j, {
        ...(antes?.jogador === j.id && antes.x !== undefined
          ? {
              x: antes.x,
              y: antes.y!,
              ...(antes.valor !== undefined ? { valor: antes.valor } : {}),
              ...(antes.gesto ? { gesto: antes.gesto } : {}),
            }
          : this.onde(g.bola.p.x, g.bola.p.y)),
        destino: this.onde(g.bola.p.x, g.bola.p.y),
        ...(passou ? { outro: passou.id } : {}),
        placar: [...g.placar],
      });
      return;
    }
    this.resolverChute("gol");
  }
}
