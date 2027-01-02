/**
 * A partida com corpo na tela: o motor anda em passos fixos de 10 ms e a tela, no tempo dela. Entre
 * dois passos, cada corpo e a bola ficam no meio do caminho (sem isso, o movimento treme).
 */
import {
  LINHA,
  misturarPose,
  PASSO,
  POR_QUADRO,
  Trio,
  type Jogo3D,
  type LinhasDoImpedimento,
  type Repeticao,
} from "@newbras/engine/futebol3d";
import type { CenaPronta, CorpoNaTela, Tomada } from "./cena3d";
import { tomadaDaFesta } from "./festa3d";
import { abracar, tomadaDaDisputa } from "./disputa3d";
import { CameraDaFalta } from "./falta3d";
import { CameraDoEscanteio } from "./escanteio3d";
import { CameraAberta } from "./aberta3d";
import { andamento, CONGELA, Gravador, SEGUNDO_ANGULO, tomadaDoReplay, tracado } from "./replay3d";

/** Quanto a bola leva para sumir e aparecer quando é reposta em outro lugar (s). */
const TROCA = 0.16;

/** A tela apaga, a cena troca no escuro e a tela acende (s). */
const APAGA = 0.2;
const ACENDE = 0.28;

interface Antes {
  x: number;
  y: number;
  rumo: number;
  clipe: unknown;
  pose: Float32Array;
}

export class JogoNaTela {
  private acumulado = 0;
  private readonly antes: Antes[] = [];
  private bolaAntes: { x: number; y: number; z: number };
  private readonly corpos: CorpoNaTela[] = [];
  private cortes: number;
  private reposicoes: number;
  private troca: { de: { x: number; y: number; z: number }; em: number } | null = null;

  private readonly gravador = new Gravador();
  /** O que falta acontecer antes de o jogo voltar: apagar a tela, o replay, apagar de novo. */
  private pausa: {
    fase: "apaga" | "replay" | "apaga-replay";
    em: number;
    /** `angulo`: o gol passa duas vezes, a segunda de trás da rede. */
    replay: { r: Repeticao; de: number; ate: number; angulo: 0 | 1 } | null;
  } | null = null;
  private acende = 0;
  private ultimaTomada: Tomada | null = null;
  /** A pessoa pode desligar os replays. */
  comReplay = true;

  /** Está passando um replay (a tela mostra o aviso e deixa pular). */
  get replay(): boolean {
    return this.pausa !== null && this.pausa.replay !== null && this.pausa.fase !== "apaga";
  }
  pularReplay() {
    if (this.pausa?.fase === "replay") this.pausa = { ...this.pausa, fase: "apaga-replay", em: 0 };
  }

  /** Alguém está comemorando o gol (a tela deixa pular). */
  get comemorando(): boolean {
    const { fase, comemora, faseEm, disputa } = this.jogo.arbitro;
    return !this.pausa && !disputa && fase === "gol" && !!comemora && this.jogo.t - faseEm > 1.2;
  }
  /** O resto da comemoração corre sem a tela, até a hora do replay. */
  pularComemoracao() {
    const g = this.jogo;
    if (!this.comemorando) return;
    while (g.arbitro.fase === "gol") {
      g.umPasso();
      this.trio.andar();
    }
    this.visto = g.t;
    this.guardar();
  }

  constructor(readonly jogo: Jogo3D) {
    this.bolaAntes = { ...jogo.bola.p };
    this.trio = new Trio(jogo);
    this.trioNaTela = this.trio.corpos.map(() => ({
      presente: true,
      x: 0,
      y: 0,
      rumo: 0,
      pose: new Float32Array(POR_QUADRO),
    }));
    this.cortes = jogo.cortes;
    this.reposicoes = jogo.reposicoes;
    this.guardar();
  }

  private readonly trio: Trio;
  private readonly trioNaTela: CorpoNaTela[];

  /** Quanto o trio andou desde o passo de antes: a tela fica entre um e outro. */
  private porTrio(corta: boolean, f: number) {
    this.trio.corpos.forEach((c, k) => {
      const t = this.trioNaTela[k]!;
      const a = this.trioAntes[k]!;
      const v = corta || Math.hypot(c.x - a.x, c.y - a.y) > 1 ? 1 : f;
      t.presente = true;
      t.x = a.x + (c.x - a.x) * v;
      t.y = a.y + (c.y - a.y) * v;
      t.rumo = c.rumo;
      t.pose.set(this.trio.poses[k]!);
    });
  }
  private readonly trioAntes = [0, 1, 2].map(() => ({ x: 0, y: 0 }));

  /** Como o jogador está na tela agora. */
  corpo(i: number): CorpoNaTela | undefined {
    return this.corpos[i];
  }

  lugarDoTrio(): { x: number; y: number }[] {
    return this.trio.corpos.map(({ x, y }) => ({ x, y }));
  }

  /** O motor andou sem a tela até um corte: recomeça a mostrar dali. */
  voltarDoCorte() {
    this.trio.andar();
    this.cortes = this.jogo.cortes;
    this.visto = this.jogo.t;
    this.gravador.esquecer();
    this.cortou = true;
    this.guardar();
  }

  private guardar() {
    this.trio.corpos.forEach((c, k) => Object.assign(this.trioAntes[k]!, { x: c.x, y: c.y }));
    this.jogo.jogadores.forEach((j, i) => {
      // Quem entra do banco ganha um lugar no fim da lista.
      const a = (this.antes[i] ??= {
        x: 0,
        y: 0,
        rumo: 0,
        clipe: null,
        pose: new Float32Array(POR_QUADRO),
      });
      this.corpos[i] ??= {
        presente: false,
        x: 0,
        y: 0,
        rumo: 0,
        pose: new Float32Array(POR_QUADRO),
      };
      const c = j.corpo;
      a.x = c.x;
      a.y = c.y;
      a.rumo = c.rumo;
      a.clipe = c.clipe;
      a.pose.set(c.pose);
    });
    this.bolaAntes = { ...this.jogo.bola.p };
  }

  /** Anda `dt` segundos e devolve a cena pronta para desenhar. */
  avancar(dt: number, camera: CenaPronta["camera"]): CenaPronta {
    if (this.pausa) return this.pausado(dt, camera);
    const g = this.jogo;
    // O que passou antes do corte já foi visto.
    if (this.cortou) this.gravador.esquecer();
    // O jogo andou sem a tela (pulou um pedaço): começa daqui.
    if (g.t - this.visto > 0.5) {
      this.gravador.esquecer();
      this.cortes = g.cortes;
      this.cortou = true;
      this.guardar();
    }
    this.acumulado += dt;
    while (this.acumulado >= PASSO && !g.arbitro.acabou) {
      this.acumulado -= PASSO;
      this.guardar();
      g.umPasso();
      this.trio.andar();
      if (g.cortes !== this.cortes) {
        // A cena cortou: o motor já pôs todo mundo no lugar; a tela ainda mostra o fim do lance.
        this.acumulado = 0;
        this.cortes = g.cortes;
        this.guardar();
        if (this.gravador.vazio) {
          this.voltar();
          continue;
        }
        const { repetir } = g.arbitro;
        const trecho = this.comReplay && repetir ? this.gravador.trecho(repetir) : null;
        this.pausa = {
          fase: "apaga",
          em: 0,
          replay: trecho && repetir ? { r: repetir, ...trecho, angulo: 0 } : null,
        };
        g.arbitro.repetir = null;
        return this.pausado(0, camera);
      }
      // Da comemoração o replay não precisa, e ela não pode empurrar o gol para fora da memória.
      if (g.arbitro.fase !== "gol" || g.t - g.arbitro.faseEm < 1.5) this.gravador.gravar(g);
      if (g.reposicoes !== this.reposicoes) {
        this.reposicoes = g.reposicoes;
        this.troca = { de: { ...this.bolaAntes }, em: 0 };
        this.bolaAntes = { ...g.bola.p };
      }
    }
    this.visto = g.t;
    if (g.arbitro.acabou) this.acumulado = 0;
    const corta = this.cortou;
    this.cortou = false;
    this.acende = Math.max(0, this.acende - dt / ACENDE);
    const f = corta ? 1 : Math.min(1, this.acumulado / PASSO);
    g.jogadores.forEach((j, i) => {
      const a = this.antes[i]!;
      const c = j.corpo;
      const t = this.corpos[i]!;
      t.presente = !j.fora;
      const pulou = corta || Math.hypot(c.x - a.x, c.y - a.y) > 1;
      const k = pulou ? 1 : f;
      t.x = a.x + (c.x - a.x) * k;
      t.y = a.y + (c.y - a.y) * k;
      t.pose.set(c.pose);
      t.rumo = c.rumo;
      // Na troca de movimento, a pose de antes está em outro giro: vale a de agora.
      if (a.clipe === c.clipe && !pulou) {
        misturarPose(a.pose, t.pose, k);
        t.rumo = a.rumo + (c.rumo - a.rumo) * k;
      }
    });
    abracar(g, this.corpos);
    this.porTrio(corta, f);
    const p = g.bola.p;
    const b = this.bolaAntes;
    let bola = {
      x: b.x + (p.x - b.x) * f,
      y: b.y + (p.y - b.y) * f,
      z: b.z + (p.z - b.z) * f,
    };
    let aparece = 1;
    if (this.troca) {
      this.troca.em += dt;
      aparece = Math.min(1, Math.abs(1 - this.troca.em / TROCA));
      if (this.troca.em < TROCA) bola = { ...this.troca.de };
      else if (this.troca.em >= TROCA * 2) this.troca = null;
    }
    const { arbitro } = g;
    const chutou =
      arbitro.fase === "jogo" &&
      (g.ultimoToque === "chute" || g.ultimoToque === "cabeceio") &&
      g.t - g.ultimoEm < 1.3;
    const quem = g.jogadores[g.ultimo];
    const autor =
      arbitro.fase === "gol" && g.t - arbitro.faseEm > 0.9 ? arbitro.autorDoGol : this.quemCaiu();
    this.olhando = autor;
    const arma =
      arbitro.fase === "jogo" &&
      (g.t - g.pancadaEm < 0.08 || g.jogadores.some((j) => j.armaEm >= 0));
    this.aproxima += ((arma ? 1 : 0) - this.aproxima) * (1 - Math.exp(-dt * (arma ? 9 : 7)));
    return {
      corpos: this.corpos,
      trio: this.trioNaTela,
      cartao: this.trio.cartao,
      maos: this.trio.maos,
      bola,
      aparece,
      velocidade: [g.bola.v.x, g.bola.v.y],
      chute: chutou && quem ? [g.golDe(quem.time).x, 0] : null,
      perigo: Math.abs(p.x) > LINHA - 24,
      festa: arbitro.fase === "gol",
      // Na hora do cartão a câmera vai no juiz; no impedimento, na bandeira.
      autor: this.trioNaTela[this.trio.emCena] ?? this.corpos[autor] ?? null,
      camera,
      aproxima: this.aproxima,
      corta,
      preto: this.acende,
      tomada: camera === "tv" ? this.tomada() : null,
    };
  }
  private readonly escanteio = new CameraDoEscanteio();
  private readonly falta = new CameraDaFalta();
  private readonly aberta = new CameraAberta();
  private cortou = false;
  private aproxima = 0;
  private olhando = -1;
  private visto = 0;

  /** Depois do apito a bola segue rolando à toa: o que interessa é quem sofreu a falta. */
  private quemCaiu(): number {
    const { parada } = this.jogo.arbitro;
    if (!parada || parada.arrumada || (parada.tipo !== "falta" && parada.tipo !== "penalti"))
      return -1;
    return this.jogo.eventos.findLast((e) => e.tipo === "falta")?.outro ?? -1;
  }

  /** A câmera do lance: a disputa, a festa, o escanteio, a bandeira, a falta perto da área. */
  private tomada(): Tomada | null {
    const g = this.jogo;
    if (g.arbitro.disputa) {
      // Se a tela apaga logo depois, continua no que estava mostrando.
      const t = tomadaDaDisputa(g);
      this.ultimaTomada = t;
      return t;
    }
    const festa = this.comemorando ? tomadaDaFesta(g) : null;
    if (festa) {
      this.ultimaTomada = festa;
      return festa;
    }
    // Com o controle na mão, a bola parada é para jogar: a câmera abre e não muda de lado.
    const canto = g.controle ? this.aberta.tomada(g) : this.escanteio.tomada(g);
    if (canto) {
      this.ultimaTomada = canto;
      return canto;
    }
    // O assistente de perto fica embaixo da câmera: ela recua para mostrar a bandeira.
    const bandeira = this.trio.emCena === 2 ? this.trio.corpos[2]! : null;
    if (bandeira) {
      const { x, y } = bandeira;
      const b = g.bola.p;
      const t: Tomada = {
        chave: "bandeira",
        olho: [x + 5, -66, 15],
        alvo: [x, y, 1],
        pontos: [
          [x - 2, y, 0],
          [x + 2, y, 2.9],
          [x + (b.x - x) * 0.4, -12, 1],
        ],
        fluida: true,
        desliza: true,
      };
      this.ultimaTomada = t;
      return t;
    }
    const t = g.controle ? null : this.falta.tomada(g);
    this.ultimaTomada = t;
    return t;
  }

  /** Um quadro com o jogo parado: apagando a tela ou passando o replay. */
  private pausado(dt: number, camera: CenaPronta["camera"]): CenaPronta {
    const p = this.pausa!;
    p.em += dt;
    let preto: number;
    let ritmo = 0;
    let bola: { x: number; y: number; z: number };
    let tomada: Tomada | null;
    if (p.fase === "apaga") {
      bola = this.gravador.mostrar(Infinity, this.corpos);
      tomada = this.ultimaTomada;
      preto = Math.min(1, p.em / APAGA);
      if (p.em >= APAGA) {
        this.congelado = 0;
        if (p.replay) Object.assign(p, { fase: "replay", em: p.replay.de });
        else this.voltar();
      }
    } else {
      const { r, de, ate, angulo } = p.replay!;
      if (p.fase === "replay") {
        // `em` é o instante do jogo que está na tela.
        p.em += dt * (andamento(r, p.em, ate, angulo) - 1);
        if (r.linhas && p.em >= r.linhas.em && this.congelado < CONGELA) {
          this.congelado += dt;
          p.em = r.linhas.em;
        }
        ritmo = dt > 0 ? (p.em - this.noReplay) / dt : 0;
        this.noReplay = p.em;
        preto = Math.max(0, 1 - (p.em - de) / 0.16);
        if (p.em >= ate) {
          if (r.tipo === "gol" && angulo === 0) {
            const outra = Math.max(de, ate - SEGUNDO_ANGULO);
            Object.assign(p, { em: outra, replay: { r, de: outra, ate, angulo: 1 } });
          } else Object.assign(p, { fase: "apaga-replay", em: 0 });
        }
      } else {
        preto = Math.min(1, p.em / APAGA);
        if (p.em >= APAGA) this.voltar();
      }
      bola = this.gravador.mostrar(this.noReplay, this.corpos);
      tomada = tomadaDoReplay(r, this.corpos, bola, p.replay!.angulo);
    }
    return {
      corpos: this.corpos,
      // No replay o trio não aparece: só o lance foi gravado.
      trio: p.fase === "apaga" ? this.trioNaTela : [],
      bola,
      aparece: 1,
      linhas:
        p.fase !== "apaga" && p.replay?.r.linhas
          ? { l: p.replay.r.linhas, ...tracado(this.congelado) }
          : null,
      velocidade: [0, 0],
      chute: null,
      perigo: false,
      festa: p.replay?.r.tipo === "gol",
      // Enquanto a tela apaga, a câmera continua em quem ela já olhava.
      autor: p.fase === "apaga" ? (this.corpos[this.olhando] ?? null) : null,
      camera,
      corta: false,
      preto,
      ritmo,
      tomada,
    };
  }
  private noReplay = 0;
  /** Há quanto tempo a imagem está parada no impedimento (s). */
  private congelado = 0;

  /** O impedimento que o replay está mostrando, com as duas linhas já traçadas. */
  get impedimento(): LinhasDoImpedimento | null {
    const l = this.replay ? this.pausa?.replay?.r.linhas : undefined;
    return l && tracado(this.congelado).ataque >= 1 ? l : null;
  }

  private voltar() {
    this.pausa = null;
    this.ultimaTomada = null;
    this.acende = 1;
    this.cortou = true;
  }
}
