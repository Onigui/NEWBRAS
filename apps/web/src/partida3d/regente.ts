/**
 * Quem rege a partida em tela cheia: anda com o jogo no tempo dele, pausa, pula o resto, guarda as
 * placas e avisa a tela só quando algo que ela mostra mudou. O jogo só tem uma velocidade, a de verdade.
 */
import type { LadoCampo, LetraDoPlano, OpcoesPartida } from "@newbras/engine";
import { Partida3D, type Jogador3 } from "@newbras/engine/futebol3d";
import type { Aparencia } from "./jogador3d";
import type { Cena3D } from "./cena3d";
import type { Uniforme } from "./jogador3d";
import { JogoNaTela } from "./jogoNaTela";
import { uniformeDoTrio } from "./aparencia3d";
import { placaDoLance, type Placa } from "./placas3d";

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
  altura: (id: string) => number;
}

export class Regente {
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
  /** Quem teve a bola por último, em cada time. */
  comABola: Jogador3 | null = null;

  private lidos = 0;
  private n = 0;
  private relogio = 0;
  private fimEm = 0;
  private periodoVisto = 0;
  private escalados = 0;
  private suja = true;
  private chave = "";
  private readonly ouvintes = new Set<() => void>();
  versao = 0;

  constructor(
    readonly opcoes: OpcoesPartida,
    private readonly aspecto: Aspecto,
    readonly humano: LadoCampo | null,
  ) {
    this.partida = new Partida3D(opcoes, aspecto.altura);
    this.tela = new JogoNaTela(this.partida.jogo);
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
  pularReplay() {
    this.tela.pularReplay();
  }
  /** Sai do intervalo, ou da decisão que parou o jogo. */
  seguir() {
    this.momento = null;
    this.decisao = null;
    this.pausado = false;
    this.mudou();
  }
  /** O resto do jogo corre sem a tela, a partir do placar de agora. */
  pular() {
    if (this.partida.terminada) return;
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
    if (this.pulando) {
      const ate = performance.now() + FATIA;
      while (!this.partida.terminada && performance.now() < ate) jogo.umPasso();
      this.lidos = this.partida.eventos.length;
      if (this.partida.terminada) {
        this.pulando = false;
        this.momento = "fim";
      }
      this.avisar();
      return 1;
    }
    if (this.pausado && !this.suja) return cena.corte;
    const anda = this.pausado ? 0 : dt;
    this.suja = false;
    this.relogio += anda;
    const pronta = this.tela.avancar(anda, this.camera);
    if (this.escalados !== jogo.jogadores.length) this.escalar(cena);
    cena.pintar(pronta, anda);
    if (!this.pausado) {
      this.lerLances();
      this.verMomento(anda);
    }
    this.comABola = this.partida.comABola ?? this.comABola;
    this.avisar();
    return cena.corte;
  }

  private escalar(cena: Cena3D) {
    const { jogadores } = this.partida.jogo;
    this.escalados = jogadores.length;
    cena.escalar(
      jogadores.map((j) => ({
        id: j.id,
        numero: this.numeros.get(j.id) ?? 0,
        goleiro: j.goleiro,
        altura: j.corpo.fisico.altura,
        aparencia: this.aspecto.aparencia(j.id),
        uniforme: this.aspecto.uniforme(j.time ? "fora" : "casa", j.goleiro),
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
    for (; this.lidos < eventos.length; this.lidos++) {
      const e = eventos[this.lidos]!;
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
      if (this.fimEm < 1.2) return;
      this.momento = "fim";
      this.pausado = true;
    } else if (
      arbitro.fase === "intervalo" &&
      this.periodoVisto !== arbitro.periodo &&
      t - arbitro.faseEm > 1.6
    ) {
      this.periodoVisto = arbitro.periodo;
      const { periodo } = arbitro;
      this.momento =
        periodo % 2
          ? "intervalo"
          : periodo === 2 && this.opcoes.desempate === "prorrogacao"
            ? "prorrogacao"
            : "penaltis";
      this.pausado = true;
    }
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
      this.pausado,
      this.pulando,
      this.momento,
      this.decisao?.tipo,
      d ? d.cobrancas.map((c) => c.length).join() : "",
    ].join("|");
    if (chave === this.chave) return;
    this.chave = chave;
    this.versao++;
    for (const f of this.ouvintes) f();
  }
}
