/**
 * Quem rege a partida em tela cheia: anda com o jogo no tempo dele, pausa, pula o resto, guarda as
 * placas e avisa a tela só quando algo que ela mostra mudou. O jogo só tem uma velocidade, a de verdade.
 */
import type { Especialidade, NivelEspecialidade } from "@newbras/data";
import { capitaoEmCampo } from "@newbras/engine";
import type { Evento, LadoCampo, LetraDoPlano, OpcoesPartida } from "@newbras/engine";
import {
  GravadorDaPartida,
  LATERAL,
  LINHA,
  Partida3D,
  type Jogador3,
} from "@newbras/engine/futebol3d";
import { OuvidoDoJuiz, type Apito } from "./apito3d";
import { LeitorDoControle, type AcaoDaTela } from "./controle3d";
import type { Aparencia } from "./jogador3d";
import type { Cena3D } from "./cena3d";
import type { Uniforme } from "./jogador3d";
import { JogoNaTela } from "./jogoNaTela";
import { CenaDeCampo, type TipoDeCena3D } from "./cenas3d";
import { uniformeDoTrio } from "./aparencia3d";
import { placaDaVantagem, placaDoLance, placaDaMarca, type Placa } from "./placas3d";
import { APP_VERSION } from "../version";

export type Camera = "tv" | "alto" | "campo";
export const CAMERAS: readonly Camera[] = ["tv", "alto", "campo"];

/** Quanto do quadro a simulação do resto do jogo pode gastar (ms). */
const FATIA = 40;

/** O jogo parou esperando a pessoa decidir. */
export type Decisao = { tipo: "lesao"; id: string } | { tipo: "plano"; plano: LetraDoPlano };
/** A partida chegou num ponto em que a tela mostra os números. */
export type Momento = "intervalo" | "prorrogacao" | "penaltis" | "fim";

export interface Aspecto {
  uniforme: (lado: LadoCampo, goleiro: boolean) => Uniforme;
  aparencia: (id: string) => Aparencia;
}

/** O que a página de teste liga a mais na partida. */
export interface Extras {
  /** A pessoa controla os jogadores do time que comanda. */
  controlar?: boolean;
  /** Guarda tudo o que acontece, para rever depois os lances que a pessoa marcar. */
  gravar?: boolean;
}

/** Quanto tempo o desenho da especialidade fica em cima da cabeça (s). */
const HABILIDADE_NA_TELA = 1.6;

export interface HabilidadeNaTela {
  chave: string;
  qual: Especialidade;
  nivel: NivelEspecialidade;
  /** Em fração da largura e da altura. */
  x: number;
  y: number;
  /** O nome dele também está na tela: o desenho vai por cima. */
  comNome: boolean;
}

export class Regente {
  readonly leitor: LeitorDoControle | null = null;
  readonly gravador: GravadorDaPartida | null = null;
  readonly partida: Partida3D;
  private readonly tela: JogoNaTela;
  readonly numeros = new Map<string, number>();
  readonly nomes = new Map<string, string>();
  camera: Camera = "tv";
  pausado = false;
  pulando = false;
  decisao: Decisao | null = null;
  momento: Momento | null = null;
  placas: Placa[] = [];
  private vantagemVista = -1;
  /** Quem teve a bola por último, em cada time. */
  comABola: Jogador3 | null = null;

  private lidos = 0;
  private ultimoLido: Evento | null = null;
  private n = 0;
  private relogio = 0;
  private fimEm = 0;
  private periodoVisto = 0;
  private escalados = "";
  private suja = true;
  private chave = "";
  private readonly ouvintes = new Set<() => void>();
  versao = 0;

  constructor(
    readonly opcoes: OpcoesPartida,
    private readonly aspecto: Aspecto,
    readonly humano: LadoCampo | null,
    /** Mostra a entrada, a saída e a volta do intervalo e o fim. */
    private readonly comCenas = false,
    extras: Extras = {},
  ) {
    this.partida = new Partida3D(opcoes);
    const controla = extras.controlar && humano ? humano : null;
    // (Antes de qualquer mudança: o que a tela pede ao jogo também é gravado.)
    if (extras.gravar) this.gravador = new GravadorDaPartida(this.partida, opcoes, controla);
    if (controla) this.partida.assumir(controla);
    if (controla || extras.gravar) this.leitor = new LeitorDoControle();
    this.tela = new JogoNaTela(this.partida.jogo);
    if (comCenas) this.abrirCena("entrada");
    if (humano) this.partida.decidirNaHora(humano, true);
    for (const lado of ["casa", "fora"] as const) {
      const { jogadores, escalacao } = opcoes[lado];
      const ordem = [...escalacao.titulares, ...escalacao.reservas];
      for (const j of jogadores) {
        this.nomes.set(j.id, j.nome);
        this.numeros.set(j.id, j.numero ?? ordem.indexOf(j.id) + 1);
      }
    }
  }

  descartar() {
    this.leitor?.descartar();
  }

  // ---------- o controle na mão

  /** Lê o controle e entrega ao jogo; devolve o que a pessoa pediu para a tela (pausar, pular). */
  private lerControle(): AcaoDaTela[] {
    const { leitor, partida } = this;
    if (!leitor) return [];
    const l = leitor.ler();
    partida.jogo.controle?.mandar(l);
    if (l.acoes.includes("marcar")) this.marcarLance();
    return l.acoes;
  }
  /** O juiz apitou: a tela toca o som. */
  private aoApitar: ((a: Apito) => void) | null = null;
  ouvirJuiz(f: (a: Apito) => void) {
    this.aoApitar = f;
    return () => void (this.aoApitar = null);
  }
  private readonly juiz = new OuvidoDoJuiz();

  /** O que o controle pediu e a tela ainda não fez. */
  private aoPedir: ((a: AcaoDaTela) => void) | null = null;
  ouvirBotoes(f: (a: AcaoDaTela) => void) {
    this.aoPedir = f;
    return () => void (this.aoPedir = null);
  }

  /** "Este lance saiu errado": fica guardado na gravação. */
  marcarLance() {
    const { gravador, partida } = this;
    if (!gravador || partida.terminada || this.cena) return;
    gravador.marcar();
    const p = placaDaMarca(gravador.marcas.length);
    this.placas = [...this.placas, { ...p, n: ++this.n, dura: this.relogio + p.dura }].slice(-2);
    this.mudou();
  }
  /** A gravação pronta para virar arquivo. */
  gravacao(): string | null {
    return this.gravador
      ? JSON.stringify(this.gravador.gravacao(APP_VERSION, new Date().toISOString()))
      : null;
  }
  /** A barra de força do chute e do passe (0 a 1), enquanto o botão está apertado. */
  get forca(): number | null {
    return this.pausado ? null : (this.partida.jogo.controle?.forca ?? null);
  }

  // ---------- a tela escuta

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => void this.ouvintes.delete(f);
  };
  lerVersao = () => this.versao;
  mudou() {
    this.versao++;
    this.suja = true;
    for (const f of this.ouvintes) f();
  }

  // ---------- as cenas fora do lance

  /** A cena que está passando (a partida espera). */
  cena: CenaDeCampo | null = null;
  /** O que falta clarear depois do corte da cena (1 a 0). */
  private clareia = 0;

  private abrirCena(tipo: TipoDeCena3D) {
    const { jogo, placar, penaltis } = this.partida;
    // Empatou no campo e decidiu nos pênaltis: a festa é de quem ganhou a disputa.
    const [a, b] = penaltis ?? placar;
    const vencedor = a === b ? null : a > b ? 0 : 1;
    this.escalaDeAgora();
    this.cena = new CenaDeCampo(tipo, jogo, this.tela.lugarDoTrio(), vencedor, this.capitaes);
  }
  pularCena() {
    this.cena?.pular();
    this.mudou();
  }

  // ---------- o que a pessoa manda

  pausar(sim = !this.pausado) {
    if (this.momento || this.decisao || this.partida.terminada) return;
    this.pausado = sim;
    this.mudou();
  }
  trocarCamera() {
    this.porCamera(CAMERAS[(CAMERAS.indexOf(this.camera) + 1) % CAMERAS.length]!);
  }
  porCamera(c: Camera) {
    this.camera = c;
    this.mudou();
  }
  get replays() {
    return this.tela.comReplay;
  }
  ligarReplays(sim: boolean) {
    this.tela.comReplay = sim;
    this.mudou();
  }
  get noReplay() {
    return this.tela.replay;
  }
  /** No replay do impedimento, com as linhas traçadas: quem estava, e por quanto (m). */
  get impedimento(): { nome: string; metros: number } | null {
    const l = this.tela.impedimento;
    if (!l) return null;
    const { atacante, defensor } = l;
    const j = this.partida.jogo.jogadores[atacante.i];
    return j ? { nome: j.nome, metros: Math.abs(atacante.p.x - defensor.p.x) } : null;
  }
  pularReplay() {
    this.tela.pularReplay();
  }
  get comemorando() {
    return !this.cena && !this.pausado && this.tela.comemorando;
  }
  pularComemoracao() {
    this.tela.pularComemoracao();
    this.mudou();
  }
  /** Sai do intervalo, ou da decisão que parou o jogo. */
  seguir() {
    // Volta do intervalo: o motor arruma a saída no escuro, e os times entram correndo até ela.
    if (this.comCenas && this.momento === "intervalo") {
      const { jogo } = this.partida;
      for (let k = 0; k < 800 && !jogo.arbitro.parada?.arrumada; k++) jogo.umPasso();
      this.tela.voltarDoCorte();
      this.abrirCena("volta");
    } else if (this.momento) this.cena = null;
    this.momento = null;
    this.decisao = null;
    this.pausado = false;
    this.mudou();
  }
  /** O resto do jogo corre sem a tela, a partir do placar de agora. */
  pular() {
    if (this.partida.terminada) return;
    this.cena = null;
    this.momento = null;
    this.decisao = null;
    this.pausado = false;
    this.pulando = true;
    this.placas = [];
    this.partida.simularSozinha();
    this.mudou();
  }

  // ---------- quadro a quadro

  /** Anda `dt` segundos e pinta. Devolve quanto a tela está escura (0 a 1). */
  quadro(dt: number, cena: Cena3D): number {
    const { jogo } = this.partida;
    for (const a of this.lerControle()) if (a !== "marcar") this.aoPedir?.(a);
    if (this.pulando) {
      const ate = performance.now() + FATIA;
      while (!this.partida.terminada && performance.now() < ate) jogo.umPasso();
      this.lidos = this.partida.eventos.length;
      this.ultimoLido = this.partida.eventos.at(-1) ?? null;
      if (this.partida.terminada) {
        this.pulando = false;
        this.momento = "fim";
      }
      this.avisar();
      return 1;
    }
    if (this.cena) return this.quadroDaCena(dt, cena);
    if (this.pausado && !this.suja) return cena.corte;
    const anda = this.pausado ? 0 : dt;
    this.suja = false;
    this.relogio += anda;
    const pronta = this.tela.avancar(anda, this.camera);
    if (this.escalados !== this.escalaDeAgora()) this.escalar(cena);
    if (this.clareia > 0) {
      this.clareia = Math.max(0, this.clareia - anda / 0.45);
      pronta.preto = Math.max(pronta.preto ?? 0, this.clareia);
    }
    pronta.marca = this.marcaNoChao();
    pronta.mira = this.miraNoChao();
    cena.pintar(pronta, anda);
    if (!this.pausado) {
      const a = this.juiz.ouvir(jogo.arbitro);
      if (a) this.aoApitar?.(a);
      this.lerLances();
      this.verMomento(anda);
    }
    this.comABola = this.partida.comABola ?? this.comABola;
    this.avisar();
    return cena.corte;
  }

  private quadroDaCena(dt: number, palco: Cena3D): number {
    const c = this.cena!;
    if (this.escalados !== this.escalaDeAgora()) this.escalar(palco);
    c.andar(dt);
    this.relogio += dt;
    this.placas = this.placas.filter((p) => p.dura > this.relogio);
    palco.pintar(
      {
        corpos: c.jogadores,
        trio: c.trio,
        bola: { x: 0, y: 0, z: 0 },
        aparece: 0,
        velocidade: [0, 0],
        chute: null,
        perigo: false,
        festa: c.tipo === "fim" || c.tipo === "entrada",
        autor: null,
        camera: "tv",
        corta: false,
        tomada: c.tomada(),
        preto: c.preto,
      },
      dt,
    );
    if (c.acabou) {
      // Com os números na tela (intervalo e fim), o campo fica vazio atrás deles.
      if (c.tipo === "entrada" || c.tipo === "volta") {
        this.cena = null;
        this.clareia = 1;
      } else if (!this.momento) this.mostrarMomento();
    }
    this.avisar();
    return palco.corte;
  }

  /**
   * De quem é o nome que vai em cima do jogador: quem conduz, quem vai cobrar, quem fez o gol. Com o
   * passe no ar, passa para quem vai receber; com a bola solta, ninguém.
   */
  quemTemNome(): Jogador3 | null {
    const { jogo } = this.partida;
    const { arbitro, bola } = jogo;
    if (this.cena || this.pulando || this.momento || this.noReplay || arbitro.disputa) return null;
    if (jogo.controle) return this.naMao();
    if (arbitro.fase !== "jogo") {
      if (arbitro.fase === "parada" && !arbitro.parada?.arrumada) return null;
      return this.partida.comABola;
    }
    if (jogo.naMao >= 0) return jogo.jogadores[jogo.naMao] ?? null;
    const longe = (j: Jogador3) => Math.hypot(j.corpo.x - bola.p.x, j.corpo.y - bola.p.y);
    const dono = jogo.jogadores[jogo.ultimo];
    if (dono && !dono.fora && longe(dono) < 4) return dono;
    const recebe = jogo.jogadores[jogo.destinatario];
    return recebe && !recebe.fora && recebe.time === dono?.time && longe(recebe) < 16
      ? recebe
      : null;
  }
  /** Quem está na mão da pessoa agora. */
  private naMao(): Jogador3 | null {
    const { jogo } = this.partida;
    const j = jogo.jogadores[jogo.controle?.cursor ?? -1];
    return j && j.ativo && !j.fora ? j : null;
  }
  /** A seta de quem vai bater a bola parada, ou do goleiro com ela nas mãos. */
  private miraNoChao(): { x: number; y: number; rumo: number } | null {
    const { jogo } = this.partida;
    const c = jogo.controle;
    const j = this.quemTemNome();
    if (!c || !j || c.mira === null) return null;
    const bate = jogo.arbitro.parada?.cobrador === j.i && jogo.arbitro.parada.arrumada;
    if (!bate && jogo.naMao !== j.i) return null;
    return { x: jogo.bola.p.x, y: jogo.bola.p.y, rumo: c.mira };
  }
  /** O anel no chão, embaixo de quem a pessoa controla. */
  private marcaNoChao(): { x: number; y: number } | null {
    const j = this.quemTemNome() && this.naMao();
    const c = j && this.tela.corpo(j.i);
    return c?.presente ? { x: c.x, y: c.y } : null;
  }
  /** O nome em cima do jogador, e onde ele fica na tela (em fração da largura e da altura). */
  nomeNaTela(cena: Cena3D): { j: Jogador3; x: number; y: number } | null {
    const j = this.quemTemNome();
    const corpo = j && this.tela.corpo(j.i);
    if (!j || !corpo?.presente) return null;
    // (A cena conta o campo a partir do canto.)
    const p = cena.naTela(corpo.x + LINHA, corpo.y + LATERAL, j.corpo.fisico.altura + 0.35);
    return p && { j, x: p[0], y: p[1] };
  }

  /** Quem acabou de usar uma especialidade, e onde o desenho dela vai na tela. */
  habilidadesNaTela(cena: Cena3D): HabilidadeNaTela[] {
    const { jogo } = this.partida;
    if (this.cena || this.pulando || this.momento || this.noReplay || jogo.arbitro.disputa)
      return [];
    const r: HabilidadeNaTela[] = [];
    for (const j of jogo.jogadores) {
      const h = j.habilidade;
      if (!h || j.fora || jogo.t - h.em > HABILIDADE_NA_TELA) continue;
      const corpo = this.tela.corpo(j.i);
      if (!corpo?.presente) continue;
      const p = cena.naTela(corpo.x + LINHA, corpo.y + LATERAL, j.corpo.fisico.altura + 0.35);
      if (p)
        r.push({
          chave: `${j.i}-${h.em.toFixed(2)}`,
          qual: h.qual,
          nivel: h.nivel as NivelEspecialidade,
          x: p[0],
          y: p[1],
          comNome: this.quemTemNome() === j,
        });
    }
    return r;
  }

  /** Os capitães de agora (casa e fora): a braçadeira passa para outro na troca e na expulsão. */
  private capitaes: (string | undefined)[] = [];
  private contados = "";
  /** Muda quando entra alguém, ou quando a braçadeira troca de dono. */
  private escalaDeAgora(): string {
    const { jogadores } = this.partida.jogo;
    const conta = `${jogadores.length}|${jogadores.reduce((n, j) => n + (j.fora ? 0 : 1), 0)}`;
    if (conta !== this.contados) {
      this.contados = conta;
      const de = (lado: LadoCampo, time: number) =>
        capitaoEmCampo(
          this.opcoes[lado],
          jogadores.filter((j) => j.time === time && !j.fora).map((j) => j.id),
        ) ?? this.capitaes[time];
      this.capitaes = [de("casa", 0), de("fora", 1)];
    }
    return `${jogadores.length}|${this.capitaes.join()}`;
  }

  private escalar(cena: Cena3D) {
    const { jogadores } = this.partida.jogo;
    this.escalados = this.escalaDeAgora();
    cena.escalar(
      jogadores.map((j) => ({
        id: j.id,
        numero: this.numeros.get(j.id) ?? 0,
        goleiro: j.goleiro,
        altura: j.corpo.fisico.altura,
        aparencia: this.aspecto.aparencia(j.id),
        uniforme: this.aspecto.uniforme(j.time ? "fora" : "casa", j.goleiro),
        capitao: this.capitaes.includes(j.id),
      })),
    );
    const camisas = (["casa", "fora"] as const).flatMap((l) =>
      [false, true].map((g) => this.aspecto.uniforme(l, g)),
    );
    cena.escalarTrio(uniformeDoTrio(camisas));
  }

  private lerLances() {
    const { eventos } = this.partida;
    this.placas = this.placas.filter((p) => p.dura > this.relogio);
    // A defesa que virou gol troca de lugar na lista, sem ela crescer: lê de novo o último.
    if (this.lidos && this.ultimoLido && eventos[this.lidos - 1] !== this.ultimoLido) this.lidos--;
    for (; this.lidos < eventos.length; this.lidos++) {
      const e = eventos[this.lidos]!;
      this.ultimoLido = e;
      const p = placaDoLance(e, (id) => (id ? (this.nomes.get(id) ?? "") : ""), {
        casa: this.opcoes.casa.nome,
        fora: this.opcoes.fora.nome,
      });
      if (p) {
        // `dura` vira a hora em que ela some. Duas de cada vez, no máximo.
        this.placas = [...this.placas, { ...p, n: ++this.n, dura: this.relogio + p.dura }].slice(
          -2,
        );
      }
      if (e.tipo === "lesao" && e.time === this.humano && e.jogador) {
        const { partida, humano } = this;
        if (humano && partida.trocasRestantes(humano) > 0 && partida.reservas(humano).length) {
          this.decisao = { tipo: "lesao", id: e.jogador };
          this.pausado = true;
        }
      }
    }
    const v = this.partida.jogo.arbitro.dandoVantagem;
    if (v && v.desde !== this.vantagemVista) {
      this.vantagemVista = v.desde;
      const p = placaDaVantagem(
        v.time ? "fora" : "casa",
        this.nomes.get(this.partida.jogo.jogadores[v.quem]!.id) ?? "",
      );
      this.placas = [...this.placas, { ...p, n: ++this.n, dura: this.relogio + p.dura }].slice(-2);
    }
    const plano = this.humano && this.partida.planoSugerido(this.humano);
    if (plano && !this.decisao) {
      this.decisao = { tipo: "plano", plano };
      this.pausado = true;
    }
  }

  private verMomento(dt: number) {
    const { arbitro, t } = this.partida.jogo;
    if (arbitro.acabou) {
      this.fimEm += dt;
      // Nos pênaltis a festa já começou: a cena continua dela.
      if (this.fimEm < (this.comCenas && arbitro.disputa ? 0 : 1.2)) return;
      if (this.comCenas) return this.abrirCena("fim");
      this.mostrarMomento();
    } else if (
      arbitro.fase === "intervalo" &&
      this.periodoVisto !== arbitro.periodo &&
      t - arbitro.faseEm > 1.6
    ) {
      this.periodoVisto = arbitro.periodo;
      if (this.comCenas && arbitro.periodo === 1) this.abrirCena("intervalo");
      else this.mostrarMomento();
    }
  }

  /** Os números na tela: intervalo, fim do tempo normal ou fim de jogo. */
  private mostrarMomento() {
    const { arbitro } = this.partida.jogo;
    const { periodo } = arbitro;
    this.momento = arbitro.acabou
      ? "fim"
      : periodo % 2
        ? "intervalo"
        : periodo === 2 && this.opcoes.desempate === "prorrogacao"
          ? "prorrogacao"
          : "penaltis";
    this.pausado = true;
  }

  /** A tela só é refeita quando algo que ela mostra muda. */
  private avisar() {
    const { partida } = this;
    const r = partida.relogio;
    const j = this.comABola;
    const d = partida.jogo.arbitro.disputa;
    const chave = [
      partida.placar.join("x"),
      r.periodo,
      r.minuto,
      r.acrescimo ?? 0,
      j ? `${j.i}-${Math.round(j.gas * 20)}` : "",
      this.placas.map((p) => p.n).join(),
      this.noReplay,
      !!this.tela.impedimento,
      this.pausado,
      this.pulando,
      this.momento,
      this.cena && !this.cena.acabou ? this.cena.tipo : "",
      this.decisao?.tipo,
      d ? d.cobrancas.map((c) => c.length).join() : "",
    ].join("|");
    if (chave === this.chave) return;
    this.chave = chave;
    this.versao++;
    for (const f of this.ouvintes) f();
  }
}
