/**
 * Motor em tempo real (17p), etapa 5: a partida com tudo o que o jogo usa. Por fora, as mesmas
 * perguntas e ordens do motor de lances (relógio, lances, quadros, trocas, tática, formação,
 * planos B e C, grito do técnico, notas e estatísticas); por dentro, a partida de 10 minutos de
 * `PartidaTempoReal`.
 *
 * O relógio: `avancar(n)` anda n segundos do relógio de 90 minutos, que corre nove vezes mais
 * rápido que a ação (10 minutos de jogo na tela são os 90 minutos).
 */
import { DADOS_FUNCAO, type PapelEmCampo } from "@newbras/data";
import { clonarProfundo } from "../partida/clonar";
import { papelNaVaga } from "../partida/escalacao";
import { FORMACOES, type Formacao, type Vaga } from "../partida/formacoes";
import { COMPORTAMENTO } from "../partida/funcoes";
import type { GritoDoTecnico, ReacaoAoGrito } from "../partida/motor";
import type { InstrucoesIndividuais } from "../partida/individuais";
import { notaDoJogador } from "../partida/notas";
import { gatilhoBate, normalizarPlanos, type LetraDoPlano, type Planos } from "../partida/planos";
import {
  comInstrucoes,
  normalizarTatica,
  taticaDoEstilo,
  type EstiloPronto,
  type Instrucoes,
  type Tatica,
} from "../partida/tatica";
import type {
  EstatisticasJogador,
  EstatisticasTime,
  Evento,
  Humor,
  LadoCampo,
  OpcoesPartida,
  Periodo,
  Quadro,
  ResultadoPartida,
  TipoEvento,
} from "../partida/tipos";
import { vagasDaEscalacao } from "../partida/escalacao";
import { chave } from "@newbras/textos";
import { PartidaTempoReal, RELOGIO, type EventoTR, type Jogador } from "./partida";

const LADOS: readonly LadoCampo[] = ["casa", "fora"];
/** O grito vale 10 minutos do relógio. */
const DURACAO_DO_GRITO = 600;

/** Lances do motor que viram lances do jogo (os outros ficam só por dentro). */
const TIPOS: Partial<Record<EventoTR["tipo"], TipoEvento>> = {
  inicio: "inicio",
  intervalo: "intervalo",
  reinicio: "reinicio",
  "fim-tempo-normal": "fim-tempo-normal",
  "inicio-prorrogacao": "inicio-prorrogacao",
  fim: "fim",
  gol: "gol",
  "gol-contra": "gol-contra",
  "chute-fora": "chute-fora",
  "chute-trave": "chute-trave",
  defesa: "defesa",
  bloqueio: "bloqueio",
  falta: "falta",
  "cartao-amarelo": "cartao-amarelo",
  "cartao-vermelho": "cartao-vermelho",
  escanteio: "escanteio",
  impedimento: "impedimento",
  penalti: "penalti",
  "penalti-perdido": "penalti-perdido",
  lesao: "lesao",
  substituicao: "substituicao",
  "disputa-penaltis": "disputa-penaltis",
  acrescimo: "acrescimo",
};
/** Lances sem time (o relógio). */
const SEM_TIME = new Set<TipoEvento>([
  "inicio",
  "intervalo",
  "reinicio",
  "fim-tempo-normal",
  "inicio-prorrogacao",
  "fim",
  "acrescimo",
]);

interface Comando {
  tatica: Tatica;
  /** O plano A: a tática e as vagas de início. */
  planoA: { tatica: Tatica; vagas: readonly Vaga[] };
  planos: Planos | null;
  planoAtivo: LetraDoPlano;
  planoSugerido: LetraDoPlano | null;
  gatilhosUsados: Set<number>;
  papeisEscolhidos: (PapelEmCampo | null)[];
  individuais: Record<string, InstrucoesIndividuais>;
  cpu: boolean;
  decideNaHora: boolean;
  grito: { tipo: GritoDoTecnico; ate: number } | null;
  ultimoGrito: number | null;
  /** Último minuto em que o técnico da CPU olhou o jogo. */
  cpuOlhou: number;
}

export class PartidaTR {
  readonly motor: PartidaTempoReal;
  private readonly opcoes: OpcoesPartida;
  private readonly comando: Record<LadoCampo, Comando>;
  private readonly eventosRegistrados: Evento[] = [];
  private lidos = 0;
  private readonly quadros: Quadro[] = [];
  private ultimoMinuto = 0;
  /** Sem técnico na tela (simulação): o gatilho troca o plano direto. */
  private semTecnicoNaTela = false;

  constructor(opcoes: OpcoesPartida) {
    this.opcoes = opcoes;
    this.motor = new PartidaTempoReal({
      semente: opcoes.semente,
      casa: opcoes.casa,
      fora: opcoes.fora,
      trocasAutomaticas: LADOS.filter((l) => opcoes[l].cpu),
      ...(opcoes.neutro ? { neutro: true } : {}),
      ...(opcoes.desempate ? { desempate: opcoes.desempate } : {}),
      ...(opcoes.agregado ? { agregado: opcoes.agregado } : {}),
      ...(opcoes.gravarMapas ? { gravarMapas: true } : {}),
    });
    if (opcoes.substituicoes !== undefined) this.motor.maxTrocas = opcoes.substituicoes;
    const comando = (lado: LadoCampo): Comando => {
      const dados = opcoes[lado];
      const tatica = normalizarTatica(dados.tatica);
      return {
        tatica,
        planoA: { tatica, vagas: vagasDaEscalacao(dados.escalacao) },
        planos: dados.planos ? normalizarPlanos(dados.planos) : null,
        planoAtivo: "A",
        planoSugerido: null,
        gatilhosUsados: new Set(),
        papeisEscolhidos: vagasDaEscalacao(dados.escalacao).map(
          (_, i) => dados.escalacao.papeis?.[i] ?? null,
        ),
        individuais: { ...(dados.individuais ?? {}) },
        cpu: !!dados.cpu,
        decideNaHora: false,
        grito: null,
        ultimoGrito: null,
        cpuOlhou: 0,
      };
    };
    this.comando = { casa: comando("casa"), fora: comando("fora") };
    this.lerEventos();
    if (opcoes.gravarQuadros) this.quadros.push(this.instantaneo());
  }

  // ---------------------------------------------------------------- consultas

  /** Segundos do relógio desde o começo do jogo. */
  get tempo(): number {
    return Math.round(this.motor.t * RELOGIO);
  }
  get terminada(): boolean {
    return this.motor.terminada;
  }
  get placar(): readonly [number, number] {
    return this.motor.placar;
  }
  get eventos(): readonly Evento[] {
    return this.eventosRegistrados;
  }
  get relogio(): { periodo: Periodo; minuto: number; acrescimo?: number } {
    const r = this.motor.relogio;
    return {
      periodo: r.periodo,
      minuto: r.minuto,
      ...(r.acrescimo ? { acrescimo: r.acrescimo } : {}),
    };
  }
  get acrescimoDado(): number | null {
    return this.motor.acrescimo;
  }
  get jogoParado(): boolean {
    return this.motor.cobranca !== null;
  }

  /** Os jogadores do time na ordem das vagas (o expulso continua na vaga dele, fora de campo). */
  private doTime(lado: LadoCampo): Jogador[] {
    return this.motor.todos.filter((j) => j.lado === lado).sort((a, b) => a.i - b.i);
  }

  /** Quem está em cada vaga (null = vaga vazia, por expulsão). */
  emCampo(lado: LadoCampo): readonly (string | null)[] {
    return this.doTime(lado).map((j) => (j.expulso ? null : j.id));
  }

  humor(lado: LadoCampo): ReadonlyMap<string, Humor> {
    return new Map(this.doTime(lado).map((j) => [j.id, j.humor]));
  }

  /** Posição dos 22 e da bola (com a altura dela), quem está com a bola e se é nas mãos. */
  instantaneo(): Quadro & { dono: number | null; maos?: boolean; altura: number } {
    const q = this.motor.quadro();
    const um = (n: number) => Math.round(n * 10) / 10;
    const posicoes: number[] = [];
    this.motor.todos.forEach((j, k) => {
      if (j.expulso) posicoes.push(Number.NaN, Number.NaN);
      else posicoes.push(um(q.posicoes[2 * k]!), um(q.posicoes[2 * k + 1]!));
    });
    return {
      t: this.tempo,
      bola: [um(q.bola[0]), um(q.bola[1])],
      altura: Math.round(q.bola[2] * 100) / 100,
      posicoes,
      dono: q.dono,
      ...(q.maos && q.dono !== null ? { maos: true } : {}),
    };
  }

  // ---------------------------------------------------------------- o jogo andando

  /** Anda `segundos` do relógio (cada segundo do relógio é 1/9 de segundo de jogo na tela). */
  avancar(segundos: number): Evento[] {
    const antes = this.eventosRegistrados.length;
    const alvo = this.motor.t + segundos / RELOGIO - 1e-9;
    while (this.motor.t < alvo && !this.motor.terminada) {
      const segundoAntes = this.tempo;
      this.motor.avancar(0.1);
      this.lerEventos();
      this.aCadaMinuto();
      if (this.opcoes.gravarQuadros && this.tempo !== segundoAntes)
        this.quadros.push(this.instantaneo());
    }
    return this.eventosRegistrados.slice(antes);
  }

  /** Joga até o fim. */
  simular(): ResultadoPartida {
    this.semTecnicoNaTela = true;
    for (const l of LADOS) this.motor.trocarSozinho(l, true);
    while (!this.motor.terminada) this.avancar(60);
    return this.resultado();
  }

  /** Copia a partida (a cópia avança sozinha e mostra o que vai acontecer). */
  prever(): PartidaTR {
    return clonarProfundo(this as PartidaTR, new Set(["eventosRegistrados", "quadros"]));
  }

  private lerEventos(): void {
    const novos = this.motor.eventos;
    for (; this.lidos < novos.length; this.lidos++) {
      const e = novos[this.lidos]!;
      const tipo = TIPOS[e.tipo];
      if (!tipo) continue;
      const ev: Evento = {
        tipo,
        periodo: e.periodo,
        segundo: e.segundo,
        minuto: e.minuto,
        ...(e.acrescimo ? { acrescimo: e.acrescimo } : {}),
        ...(SEM_TIME.has(tipo) ? {} : { time: e.lado }),
        ...(e.jogador ? { jogador: e.jogador } : {}),
        ...(e.outro ? { outro: e.outro } : e.entra ? { outro: e.entra } : {}),
        ...(e.x !== undefined ? { x: e.x } : {}),
        ...(e.y !== undefined ? { y: e.y } : {}),
        ...(e.valor !== undefined ? { valor: e.valor } : {}),
        ...(e.destino ? { destino: e.destino } : {}),
        ...(e.penalti ? { penalti: true } : {}),
        ...(e.placar ? { placar: e.placar } : {}),
      };
      this.eventosRegistrados.push(ev);
      // Gol e expulsão: o técnico da CPU relê o jogo na hora.
      if (tipo === "gol" || tipo === "gol-contra" || tipo === "cartao-vermelho")
        for (const l of LADOS) this.comando[l].cpuOlhou = -1;
    }
  }

  /** A cada minuto do relógio: o grito passa, os gatilhos dos planos e o técnico da CPU. */
  private aCadaMinuto(): void {
    const { minuto, periodo } = this.motor.relogio;
    if (periodo === 5 || minuto === this.ultimoMinuto) return;
    this.ultimoMinuto = minuto;
    for (const lado of LADOS) {
      const c = this.comando[lado];
      if (c.grito && this.tempo >= c.grito.ate) {
        c.grito = null;
        this.motor.times[lado].grito = null;
      }
      this.verGatilhos(lado, minuto);
      if (c.cpu && minuto >= 20 && (minuto % 5 === 0 || c.cpuOlhou < 0)) {
        c.cpuOlhou = minuto;
        this.tecnicoCpu(lado, minuto);
      }
    }
  }

  // ---------------------------------------------------------------- planos

  planoAtivo(lado: LadoCampo): LetraDoPlano {
    return this.comando[lado].planoAtivo;
  }
  planoSugerido(lado: LadoCampo): LetraDoPlano | null {
    return this.comando[lado].planoSugerido;
  }
  recusarPlano(lado: LadoCampo): void {
    this.comando[lado].planoSugerido = null;
  }

  usarPlano(lado: LadoCampo, letra: LetraDoPlano, motivo?: string): boolean {
    const c = this.comando[lado];
    const plano =
      letra === "A" ? { tatica: c.planoA.tatica, formacao: null } : (c.planos?.[letra] ?? null);
    if (!plano) return false;
    c.planoSugerido = null;
    c.planoAtivo = letra;
    this.mudarTatica(lado, plano.tatica);
    const vagas =
      letra === "A"
        ? c.planoA.vagas
        : plano.formacao
          ? FORMACOES[plano.formacao as Formacao]
          : undefined;
    if (vagas) this.mudarFormacao(lado, vagas);
    this.mudancaTatica(
      lado,
      motivo ??
        (letra === "A"
          ? chave("volta ao plano A")
          : letra === "B"
            ? chave("passa para o plano B")
            : chave("passa para o plano C")),
      plano.formacao ?? undefined,
    );
    return true;
  }

  private mudancaTatica(lado: LadoCampo, detalhe: string, formacao?: string): void {
    const r = this.motor.relogio;
    this.eventosRegistrados.push({
      tipo: "mudanca-tatica",
      periodo: r.periodo,
      segundo: r.segundo,
      minuto: r.minuto,
      ...(r.acrescimo ? { acrescimo: r.acrescimo } : {}),
      time: lado,
      detalhe,
      tatica: { ...(formacao ? { formacao } : {}), estilo: this.comando[lado].tatica.estilo },
    });
  }

  private verGatilhos(lado: LadoCampo, minuto: number): void {
    const c = this.comando[lado];
    if (!c.planos || c.cpu || c.planoSugerido) return;
    const [gc, gf] = this.motor.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const umAMenos =
      this.emCampo(lado).filter(Boolean).length <
      this.emCampo(lado === "casa" ? "fora" : "casa").filter(Boolean).length;
    c.planos.gatilhos.forEach((g, i) => {
      if (c.gatilhosUsados.has(i) || c.planoSugerido) return;
      if (!gatilhoBate(g, saldo, minuto, umAMenos)) return;
      c.gatilhosUsados.add(i);
      if (g.plano === c.planoAtivo) return;
      if (g.plano !== "A" && !c.planos?.[g.plano]) return;
      if (c.planos?.aoDisparar === "trocar" || this.semTecnicoNaTela) this.usarPlano(lado, g.plano);
      else c.planoSugerido = g.plano;
    });
  }

  /**
   * O técnico da CPU lê placar e minuto, como no motor de lances: perdendo no fim vai para cima,
   * ganhando segura, levando goleada recua.
   */
  private tecnicoCpu(lado: LadoCampo, minuto: number): void {
    const [gc, gf] = this.motor.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const final = minuto >= 60;
    let estilo: EstiloPronto | null = null;
    let motivo = "";
    if (final) {
      if (saldo === -1 && minuto >= 65) {
        estilo = minuto >= 82 ? "ataque-total" : "pressao-alta";
        motivo =
          minuto >= 82
            ? chave("vai para o tudo ou nada atrás do empate")
            : chave("adianta o time atrás do empate");
      } else if (saldo === -2) {
        estilo = "ataque-total";
        motivo = chave("se lança ao ataque para tentar a virada");
      } else if (saldo <= -3) {
        estilo = "contra-ataque";
        motivo = chave("recua para não tomar uma goleada ainda maior");
      } else if (saldo === 1 && minuto >= 80) {
        estilo = "segurar";
        motivo = chave("fecha a defesa para segurar a vantagem");
      } else if (saldo >= 2) {
        estilo = "segurar";
        motivo = chave("cadencia o jogo com a vantagem garantida");
      }
    } else if (saldo <= -2) {
      estilo = "pressao-alta";
      motivo = chave("adianta o time para diminuir o placar");
    } else if (saldo >= 2) {
      estilo = "posse";
      motivo = chave("toca a bola e administra o placar");
    }
    const c = this.comando[lado];
    if (!estilo || c.tatica.estilo === estilo) return;
    this.mudarTatica(lado, taticaDoEstilo(estilo, c.tatica));
    this.mudancaTatica(lado, motivo);
  }

  // ---------------------------------------------------------------- trocas

  substituir(lado: LadoCampo, saiId: string, entraId: string): boolean {
    return this.motor.pedirTroca(lado, saiId, entraId);
  }
  trocasEsperando(lado: LadoCampo): readonly (readonly [string, string])[] {
    return this.motor.times[lado].pedidas.map((p) => [p.sai, p.entra] as const);
  }
  reservas(lado: LadoCampo): readonly string[] {
    const t = this.motor.times[lado];
    return t.reservas.filter((r) => !t.pedidas.some((p) => p.entra === r.id)).map((r) => r.id);
  }
  trocasRestantes(lado: LadoCampo): number {
    const t = this.motor.times[lado];
    return Math.max(0, this.motor.maxTrocas - t.trocas - t.pedidas.length);
  }
  machucadosEmCampo(lado: LadoCampo): readonly string[] {
    return this.doTime(lado)
      .filter((j) => !j.expulso && j.lesionado)
      .map((j) => j.id);
  }
  decidirNaHora(lado: LadoCampo, sim: boolean): void {
    this.comando[lado].decideNaHora = sim;
    if (!this.comando[lado].cpu) this.motor.trocarSozinho(lado, !sim);
  }
  entregarParaCpu(lado: LadoCampo): void {
    const c = this.comando[lado];
    c.cpu = true;
    c.cpuOlhou = -1;
    this.motor.trocarSozinho(lado, true);
  }

  // ---------------------------------------------------------------- tática e formação

  tatica(lado: LadoCampo): Tatica {
    return this.comando[lado].tatica;
  }
  mudarTatica(lado: LadoCampo, tatica: Tatica): void {
    const t = normalizarTatica(tatica);
    this.comando[lado].tatica = t;
    this.motor.times[lado].inst = t.instrucoes;
  }
  mudarInstrucoes(lado: LadoCampo, mudancas: Partial<Instrucoes>): void {
    this.mudarTatica(lado, comInstrucoes(this.comando[lado].tatica, mudancas));
  }
  individuais(lado: LadoCampo): Record<string, InstrucoesIndividuais> {
    return { ...this.comando[lado].individuais };
  }
  mudarIndividuais(lado: LadoCampo, id: string, ind: InstrucoesIndividuais): void {
    this.comando[lado].individuais[id] = ind;
  }

  /** As vagas de agora, na ordem das vagas do time. */
  vagas(lado: LadoCampo): readonly Vaga[] {
    return this.doTime(lado).map((j) => j.vaga);
  }
  /** Condição física de quem está em campo (0 a 100; null = vaga vazia). */
  condicoes(lado: LadoCampo): readonly (number | null)[] {
    return this.doTime(lado).map((j) =>
      j.expulso ? null : Math.round((j.corpo.energia ?? 1) * 100),
    );
  }
  papeis(lado: LadoCampo): readonly (PapelEmCampo | null)[] {
    return this.doTime(lado).map((j) => (j.expulso ? null : j.papel));
  }
  papeisEscolhidos(lado: LadoCampo): readonly (PapelEmCampo | null)[] {
    return this.comando[lado].papeisEscolhidos;
  }

  /** Põe o jogador numa vaga (e a função que cabe nela). */
  private colocar(j: Jogador, vaga: Vaga, escolhido: PapelEmCampo | null): void {
    j.vaga = vaga;
    j.papel = papelNaVaga(j.dados, vaga, escolhido);
    j.comp = COMPORTAMENTO[j.papel.funcao];
    j.goleiro = vaga.posicao === "G";
  }

  /** Muda a formação: quem está na vaga i passa para a nova vaga i. */
  mudarFormacao(
    lado: LadoCampo,
    vagas: readonly Vaga[],
    papeis?: readonly (PapelEmCampo | null)[],
  ): boolean {
    const time = this.doTime(lado);
    if (vagas.length !== time.length || vagas[0]?.posicao !== "G") return false;
    const c = this.comando[lado];
    if (papeis) c.papeisEscolhidos = vagas.map((_, i) => papeis[i] ?? null);
    time.forEach((j, i) => this.colocar(j, vagas[i]!, c.papeisEscolhidos[i] ?? null));
    return true;
  }

  /** Troca dois jogadores de vaga (sem gastar substituição). */
  trocarVagas(lado: LadoCampo, i: number, j: number): boolean {
    const time = this.doTime(lado);
    if (i === j || i < 0 || j < 0 || i >= time.length || j >= time.length) return false;
    const a = time[i]!;
    const b = time[j]!;
    const va = a.vaga;
    const c = this.comando[lado];
    this.colocar(a, b.vaga, c.papeisEscolhidos[j] ?? null);
    this.colocar(b, va, c.papeisEscolhidos[i] ?? null);
    return true;
  }

  mudarPapel(lado: LadoCampo, vaga: number, papel: PapelEmCampo | null): void {
    const time = this.doTime(lado);
    const j = time[vaga];
    if (!j) return;
    this.comando[lado].papeisEscolhidos[vaga] = papel;
    this.colocar(j, j.vaga, papel);
  }

  // ---------------------------------------------------------------- grito

  podeGritar(lado: LadoCampo): boolean {
    const c = this.comando[lado];
    return (
      !this.motor.terminada && this.tempo - (c.ultimoGrito ?? -DURACAO_DO_GRITO) >= DURACAO_DO_GRITO
    );
  }

  /** Grito da beira do campo, com os mesmos efeitos do motor de lances (vale 10 minutos). */
  gritar(lado: LadoCampo, tipo: GritoDoTecnico): ReacaoAoGrito | null {
    if (!this.podeGritar(lado)) return null;
    const [gc, gf] = this.motor.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const minuto = this.motor.relogio.minuto;
    const moral = this.opcoes[lado].moral ?? 50;
    const fator =
      tipo === "exigir"
        ? saldo <= 0
          ? moral < 40
            ? 0.99
            : 1.03
          : saldo === 1
            ? 1.015
            : 1
        : tipo === "elogiar"
          ? saldo >= 3
            ? 0.99
            : saldo >= 0
              ? 1.02
              : 1
          : tipo === "acalmar"
            ? 0.995
            : minuto >= 75
              ? 1.025
              : 1.01;
    const c = this.comando[lado];
    c.ultimoGrito = this.tempo;
    c.grito = { tipo, ate: this.tempo + DURACAO_DO_GRITO };
    this.motor.times[lado].grito = { fator, faltas: tipo === "acalmar" ? 0.7 : 1 };
    return tipo === "acalmar" ? "bem" : fator > 1 ? "bem" : fator < 1 ? "mal" : "nada";
  }

  gritoAtivo(lado: LadoCampo): GritoDoTecnico | null {
    const g = this.comando[lado].grito;
    return g && this.tempo < g.ate ? g.tipo : null;
  }

  // ---------------------------------------------------------------- números

  private estatisticasDoTime(lado: LadoCampo): EstatisticasTime {
    const e = this.motor.times[lado].est;
    const posses = this.motor.times.casa.est.posse + this.motor.times.fora.est.posse || 1;
    const posseCasa = Math.round((this.motor.times.casa.est.posse / posses) * 100);
    return {
      gols: e.gols,
      posse: lado === "casa" ? posseCasa : 100 - posseCasa,
      chutes: e.chutes,
      chutesNoGol: e.chutesNoGol,
      xg: Math.round(e.xg * 100) / 100,
      passes: e.passes,
      passesCertos: e.passesCertos,
      dribles: e.driblesTentados,
      driblesCertos: e.dribles,
      desarmes: e.desarmes,
      interceptacoes: e.interceptacoes,
      cruzamentos: e.cruzamentos,
      escanteios: e.escanteios,
      faltas: e.faltas,
      impedimentos: e.impedimentos,
      amarelos: e.amarelos,
      vermelhos: e.vermelhos,
      defesas: e.defesas,
      substituicoes: e.substituicoes,
      ...(e.linhaVezes ? { linhaMedia: Math.round((e.linhaSoma / e.linhaVezes) * 10) / 10 } : {}),
      recuperacoesNoAtaque: e.recuperacoesNoAtaque,
    };
  }

  private estatisticasDosJogadores(): EstatisticasJogador[] {
    const lista: EstatisticasJogador[] = [];
    const agora = this.tempo;
    // Quem jogou: os de agora e os que saíram (trocados e expulsos ficam guardados no motor).
    const jogaram = new Map<string, Jogador>();
    for (const j of [...this.motor.saidos, ...this.motor.todos]) jogaram.set(j.id, j);
    const titulares = new Set([
      ...this.opcoes.casa.escalacao.titulares,
      ...this.opcoes.fora.escalacao.titulares,
    ]);
    for (const j of jogaram.values()) {
      const f = j.feitos;
      const [gc, gf] = this.motor.placar;
      const feitos = j.lado === "casa" ? gc : gf;
      const sofridos = j.lado === "casa" ? gf : gc;
      const minutos = Math.max(1, Math.round(((f.saiuEm ?? agora) - f.entrouEm) / 60));
      const e: EstatisticasJogador = {
        id: j.id,
        time: j.lado,
        titular: titulares.has(j.id),
        humor: j.humor,
        papel: j.papel,
        minutos,
        gols: f.gols,
        golsContra: f.golsContra,
        assistencias: f.assistencias,
        chutes: f.chutes,
        chutesNoGol: f.chutesNoGol,
        passes: f.passes,
        passesCertos: f.passesCertos,
        passesDecisivos: f.passesDecisivos,
        dribles: f.dribles,
        desarmes: f.desarmes,
        interceptacoes: f.interceptacoes,
        faltas: f.faltas,
        faltasSofridas: f.faltasSofridas,
        defesas: f.defesas,
        golsSofridos: f.golsSofridos,
        amarelos: j.amarelos,
        vermelho: j.expulso,
        lesionado: j.lesionado,
        distancia: Math.round(f.distancia),
        condicaoFinal: Math.round((j.corpo.energia ?? 1) * 100),
        nota: 6,
      };
      e.nota = notaDoJogador(DADOS_FUNCAO[j.papel.funcao].familia, e, feitos, sofridos);
      lista.push(e);
    }
    return lista;
  }

  /** Estatísticas e notas até agora (a tela mostra durante o jogo). */
  parcial(): {
    estatisticas: Record<LadoCampo, EstatisticasTime>;
    jogadores: EstatisticasJogador[];
  } {
    return {
      estatisticas: {
        casa: this.estatisticasDoTime("casa"),
        fora: this.estatisticasDoTime("fora"),
      },
      jogadores: this.estatisticasDosJogadores(),
    };
  }

  resultado(): ResultadoPartida {
    const [c, f] = this.motor.placar;
    const p = this.motor.penaltis;
    const vencedor: LadoCampo | "empate" =
      c > f ? "casa" : f > c ? "fora" : p ? (p[0] > p[1] ? "casa" : "fora") : "empate";
    const { estatisticas, jogadores } = this.parcial();
    return {
      placar: [c, f],
      ...(p ? { penaltis: [p[0], p[1]] as const } : {}),
      vencedor,
      eventos: this.eventosRegistrados,
      estatisticas,
      jogadores,
      vagas: {
        casa: this.opcoes.casa.escalacao.titulares,
        fora: this.opcoes.fora.escalacao.titulares,
      },
      ...(this.opcoes.gravarQuadros ? { quadros: this.quadros } : {}),
      ...(this.opcoes.gravarMapas && this.motor.calor && this.motor.passesGravados
        ? { mapas: { calor: this.motor.calor, passes: this.motor.passesGravados } }
        : {}),
      duracao: this.tempo,
    };
  }
}

/** Simula a partida inteira no motor em tempo real. */
export function simularPartidaTR(opcoes: OpcoesPartida): ResultadoPartida {
  return new PartidaTR(opcoes).simular();
}
