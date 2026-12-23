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
import { FORMACOES, type Formacao, type Vaga } from "../partida/formacoes";
import type { GritoDoTecnico, ReacaoAoGrito } from "../partida/motor";
import { limparIndividuais, type InstrucoesIndividuais } from "../partida/individuais";
import { notaDoJogador, PESOS_TEMPO_REAL } from "../partida/notas";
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
import { atribuicaoOtima, valorNaVaga, vagasDaEscalacao } from "../partida/escalacao";
import { lerAdversario, taticaDaCpu } from "../partida/leitura";
import { chave } from "@newbras/textos";
import {
  PartidaTempoReal,
  RELOGIO,
  type EventoTR,
  type GestoTR,
  type Jogador,
  type QuadroTR,
} from "./partida";

const LADOS: readonly LadoCampo[] = ["casa", "fora"];
/** O grito vale 10 minutos do relógio. */
const DURACAO_DO_GRITO = 600;

/** Lances do motor que viram lances do jogo (os outros ficam só por dentro). */
/**
 * Estatísticas proporcionais: os números de volume do motor (passes, dribles, desarmes,
 * cruzamentos e distância) contam a ação dos 10 minutos de jogo; a partida mostra os de um jogo de
 * 90 minutos. Fatores medidos em 360 jogos (19/12/2026): passes 181 por jogo viram uns 950, desarmes
 * 16 viram 34, dribles 9 viram 20, cruzamentos 12 viram 36, e cada jogador de linha corre uns 10,5
 * km em vez de 1,75. Chutes, gols, escanteios, faltas, cartões, impedimentos, defesas e
 * interceptações já saem nos números do futebol de verdade e não mudam. O motor e o técnico da CPU
 * continuam usando os números de dentro.
 */
export const PROPORCIONAL = {
  passes: 5.2,
  desarmes: 2.1,
  dribles: 2.2,
  cruzamentos: 3,
  distancia: 6,
} as const;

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
  cpu: boolean;
  decideNaHora: boolean;
  grito: { tipo: GritoDoTecnico; ate: number } | null;
  ultimoGrito: number | null;
  /** Último minuto em que o técnico da CPU olhou o jogo. */
  cpuOlhou: number;
  planoCpu?: string;
  posturaCpu?: number;
}

/** Formação do técnico da CPU por postura (a mesma do motor de lances). */
const FORMACAO_POR_POSTURA: Readonly<Record<number, Formacao>> = {
  2: "4-3-3",
  1: "4-4-2",
  [-1]: "4-5-1",
  [-2]: "4-5-1",
};

export class PartidaTR {
  readonly motor: PartidaTempoReal;
  private readonly opcoes: OpcoesPartida;
  private readonly comando: Record<LadoCampo, Comando>;
  private readonly eventosRegistrados: Evento[] = [];
  private lidos = 0;
  private readonly quadros: Quadro[] = [];
  private ultimoMinuto = 0;
  /** Segundo de jogo (do motor) até onde já pediram para andar. */
  private alvo = 0;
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
      ...(opcoes.formato ? { formato: opcoes.formato } : {}),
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
        cpu: !!dados.cpu,
        decideNaHora: false,
        grito: null,
        ultimoGrito: null,
        cpuOlhou: 0,
      };
    };
    this.comando = { casa: comando("casa"), fora: comando("fora") };
    // O técnico da CPU com perfil lê o adversário e monta a tática do jogo.
    for (const lado of LADOS) {
      const perfil = opcoes[lado].tecnico;
      if (!opcoes[lado].cpu || !perfil) continue;
      const tatica = taticaDaCpu(
        perfil,
        lerAdversario(opcoes[lado], opcoes[lado === "casa" ? "fora" : "casa"]),
      );
      this.mudarTatica(lado, tatica);
      this.comando[lado].planoA = { ...this.comando[lado].planoA, tatica };
    }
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

  /** O quadro do motor antes do último passo e o de agora (a tela fica entre os dois). */
  private quadroAntes: QuadroTR | null = null;
  private quadroAgora: QuadroTR | null = null;

  /** Os gestos dos últimos segundos, com a hora exata de cada toque na bola. */
  get gestos(): readonly GestoTR[] {
    return this.motor.gestos;
  }

  /**
   * Posição dos 22 e da bola (com a altura dela), quem está com a bola e se é nas mãos. `tr` é o
   * instante da ação em segundos: o relógio anda em nonos de segundo e o motor em décimos, então o
   * quadro sai no meio de dois passos (antes, uma vez por segundo, dois passos vinham juntos e os
   * jogadores davam um tranco).
   */
  instantaneo(): Quadro & {
    dono: number | null;
    maos?: boolean;
    altura: number;
    tr: number;
    barreira?: number[];
  } {
    const agora = this.quadroAgora ?? this.motor.quadro();
    const antes = this.quadroAntes ?? agora;
    const tr = Math.max(antes.t, Math.min(agora.t, this.alvo - 0.05));
    const f = agora.t > antes.t ? (tr - antes.t) / (agora.t - antes.t) : 1;
    const q = f >= 0.5 ? agora : antes;
    const cem = (n: number) => Math.round(n * 100) / 100;
    const entre = (a: number, b: number) => cem(a + (b - a) * f);
    const posicoes: number[] = [];
    this.motor.todos.forEach((j, k) => {
      const [ax, ay] = [antes.posicoes[2 * k]!, antes.posicoes[2 * k + 1]!];
      const [bx, by] = [agora.posicoes[2 * k]!, agora.posicoes[2 * k + 1]!];
      if (j.expulso) posicoes.push(Number.NaN, Number.NaN);
      // Quem foi posto em outro lugar (saída de bola, cobrança) não passa pelo meio do caminho.
      else if (Math.hypot(bx - ax, by - ay) > 1.6) posicoes.push(cem(bx), cem(by));
      else posicoes.push(entre(ax, bx), entre(ay, by));
    });
    const bola = bolaNoInstante(antes, agora, this.motor.gestos, tr);
    return {
      t: this.tempo,
      tr,
      bola: [cem(bola[0]), cem(bola[1])],
      altura: cem(bola[2]),
      posicoes,
      dono: q.dono,
      ...(q.maos && q.dono !== null ? { maos: true } : {}),
      ...(agora.barreira ? { barreira: agora.barreira } : {}),
    };
  }

  // ---------------------------------------------------------------- o jogo andando

  /** Anda `segundos` do relógio (cada segundo do relógio é 1/9 de segundo de jogo na tela). */
  avancar(segundos: number): Evento[] {
    const antes = this.eventosRegistrados.length;
    // O relógio pedido acumula: o motor anda de 0,1 em 0,1 s (0,9 s do relógio) e fica sempre no
    // passo mais perto do pedido, sem adiantar.
    this.alvo += segundos / RELOGIO;
    while (this.motor.t + 0.05 < this.alvo && !this.motor.terminada) {
      const segundoAntes = this.tempo;
      this.quadroAntes = this.quadroAgora ?? this.motor.quadro();
      this.motor.avancar(0.1);
      this.quadroAgora = this.motor.quadro();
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
        ...(e.tipo === "falta" && novos[this.lidos + 1]?.tipo === "vantagem"
          ? { vantagem: true }
          : {}),
        ...(e.placar ? { placar: e.placar } : {}),
        ...(e.especialidade ? { especialidade: e.especialidade } : {}),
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
      // O técnico da CPU com perfil também lê as estatísticas a cada 15 minutos.
      if (c.cpu && this.opcoes[lado].tecnico && minuto >= 15 && minuto % 15 === 0)
        this.lerOJogo(lado);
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
   * O técnico da CPU, como no motor de lances: olha placar, minuto, diferença de força e número
   * de jogadores e decide uma postura de -2 (fechar a casinha) a +2 (todo mundo no ataque).
   * Muda estilo, marcação, formação e, se der, faz uma troca tática. Sem sorteio.
   */
  private tecnicoCpu(lado: LadoCampo, minuto: number): void {
    const c = this.comando[lado];
    const outroLado: LadoCampo = lado === "casa" ? "fora" : "casa";
    const [gc, gf] = this.motor.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const forca = (l: LadoCampo) => {
      const em = this.doTime(l).filter((j) => !j.expulso);
      return (
        (em.reduce((t, j) => t + j.dados.forca, 0) / Math.max(1, em.length)) *
        (this.opcoes[l].ajuste ?? 1)
      );
    };
    const diferenca = forca(lado) - forca(outroLado);
    const final = minuto >= 60;
    if (!final && Math.abs(saldo) < 2 && c.planoCpu === undefined) return;

    let postura = diferenca > 6 ? 1 : diferenca < -6 ? -1 : 0;
    let estilo: EstiloPronto | null = null;
    let motivo: string;
    let umAMenos = false;
    if (final) {
      if (saldo === 0) {
        postura = diferenca >= 3 && minuto >= 70 ? Math.max(postura, 1) : postura;
        motivo =
          postura > 0
            ? chave("vai para cima em busca da vitória")
            : chave("aceita o empate e se protege");
      } else if (saldo === -1) {
        // A pressão do time que corre atrás pesa muito no motor novo: só no fim (antes, desde os 65).
        postura = minuto >= 85 ? 2 : minuto >= 75 ? 1 : 0;
        motivo =
          postura === 2
            ? chave("vai para o tudo ou nada atrás do empate")
            : chave("adianta o time atrás do empate");
      } else if (saldo === -2) {
        postura = minuto >= 80 ? 1 : 2;
        motivo = chave("se lança ao ataque para tentar a virada");
      } else if (saldo <= -3) {
        postura = -1;
        estilo = "contra-ataque";
        motivo = chave("recua para não tomar uma goleada ainda maior");
      } else if (saldo === 1) {
        // Ganhando por um, segue no jeito dele e só fecha nos minutos finais. Recuar o time
        // inteiro cedo chamava o adversário, e o empate saía em 39% dos jogos (19/12/2026).
        postura = minuto >= 87 ? -1 : 0;
        estilo = minuto >= 87 ? "contra-ataque" : null;
        motivo = chave("fecha a defesa para segurar a vantagem");
      } else {
        postura = -1;
        estilo = "segurar";
        motivo = chave("cadencia o jogo com a vantagem garantida");
      }
    } else if (saldo <= -2) {
      postura = Math.max(postura, 1);
      motivo = chave("adianta o time para diminuir o placar");
    } else if (saldo >= 2) {
      postura = Math.min(postura, 0);
      estilo = "segurar";
      motivo = chave("toca a bola e administra o placar");
    } else motivo = chave("volta ao equilíbrio");
    const meus = this.emCampo(lado).filter(Boolean).length;
    if (meus < this.emCampo(outroLado).filter(Boolean).length && !(saldo < 0 && minuto >= 70)) {
      postura -= 1;
      umAMenos = true;
    }
    postura = Math.max(-2, Math.min(2, postura));
    const perfil = this.opcoes[lado].tecnico;
    estilo ??=
      postura >= 2
        ? "ataque-total"
        : postura >= 1
          ? "pressao-alta"
          : postura <= -1
            ? "contra-ataque"
            : (perfil?.estilo ?? "equilibrado");
    const amarelados = this.doTime(lado).filter((j) => !j.expulso && j.amarelos > 0).length;
    const marcacao = postura >= 2 && amarelados < 2 ? "pesada" : "leve";
    const plano = `${postura}|${estilo}|${marcacao}`;
    if (plano === c.planoCpu) return;
    c.planoCpu = plano;
    // De volta ao equilíbrio, o técnico com perfil volta à tática que montou para o jogo.
    const doJogo = postura === 0 && estilo === perfil?.estilo;
    this.mudarTatica(
      lado,
      comInstrucoes(doJogo ? c.planoA.tatica : taticaDoEstilo(estilo, c.tatica), {
        pressao: marcacao,
      }),
    );
    const mudouPostura = postura !== c.posturaCpu;
    c.posturaCpu = postura;
    let nomeFormacao = "";
    if (mudouPostura) {
      const formacao = postura === 0 ? null : FORMACAO_POR_POSTURA[postura];
      this.reorganizar(lado, formacao ? FORMACOES[formacao] : c.planoA.vagas);
      nomeFormacao = formacao ?? "original";
      // Troca tática: atacante no lugar de defensor para buscar o gol; o contrário para segurar.
      if (minuto >= 55 && postura >= 2) this.trocaTatica(lado, ["Z", "M"], ["A"]);
      if (minuto >= 70 && postura <= -1 && saldo > 0) this.trocaTatica(lado, ["A"], ["Z", "M"]);
    }
    const r = this.motor.relogio;
    this.eventosRegistrados.push({
      tipo: "mudanca-tatica",
      periodo: r.periodo,
      segundo: r.segundo,
      minuto: r.minuto,
      ...(r.acrescimo ? { acrescimo: r.acrescimo } : {}),
      time: lado,
      detalhe: motivo,
      tatica: {
        ...(umAMenos ? { umAMenos } : {}),
        ...(nomeFormacao ? { formacao: nomeFormacao } : {}),
        estilo,
      },
    });
  }

  /**
   * Leitura durante o jogo (técnico da CPU com perfil e flexível): sofrendo muitos cruzamentos,
   * fecha as pontas; levando muitos chutes, recua o bloco; com pouca posse e sem estar ganhando,
   * aperta a marcação. Uma mudança por vez, que fica na tática do jogo.
   */
  private lerOJogo(lado: LadoCampo): void {
    const perfil = this.opcoes[lado].tecnico;
    if (!perfil || perfil.flexibilidade < 0.35) return;
    const c = this.comando[lado];
    const outroLado: LadoCampo = lado === "casa" ? "fora" : "casa";
    const i = c.tatica.instrucoes;
    const e = this.motor.times[lado].est;
    const ea = this.motor.times[outroLado].est;
    const [gc, gf] = this.motor.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const posse = e.posse / Math.max(1, e.posse + ea.posse);
    let mudanca: Partial<Instrucoes> | null = null;
    let motivo = "";
    if (
      ea.cruzamentos >= 8 &&
      ea.cruzamentos > 1.5 * Math.max(1, e.cruzamentos) &&
      i.fechar !== "pontas"
    ) {
      mudanca = { fechar: "pontas" };
      motivo = chave("fecha as pontas para parar os cruzamentos");
    } else if (ea.chutes >= 2 * Math.max(3, e.chutes) && i.bloco !== -1) {
      mudanca = { bloco: -1 };
      motivo = chave("recua o bloco para segurar a pressão");
    } else if (posse < 0.38 && saldo <= 0 && i.pressao === "leve") {
      mudanca = { pressao: "pesada" };
      motivo = chave("aperta a marcação para recuperar a bola");
    }
    if (!mudanca) return;
    this.mudarTatica(lado, comInstrucoes(c.tatica, mudanca));
    c.planoA = { ...c.planoA, tatica: comInstrucoes(c.planoA.tatica, mudanca) };
    this.mudancaTatica(lado, motivo);
  }

  /**
   * Redistribui quem está em campo nas vagas de outra formação: o arranjo que soma mais, com cada
   * um de preferência no setor e na posição dele (a mesma conta da escalação automática).
   */
  private reorganizar(lado: LadoCampo, vagas: readonly Vaga[]): void {
    const time = this.doTime(lado);
    const goleiro = time.find((j) => j.goleiro && !j.expulso);
    const livres = time.filter((j) => j !== goleiro && !j.expulso);
    const linhas = vagas.map((v, i) => ({ v, i })).filter(({ i }) => i !== 0);
    const colunas = Math.max(livres.length, linhas.length);
    const tabela = linhas.map(({ v }) =>
      Array.from({ length: colunas }, (_, k) => {
        const j = livres[k];
        return j ? valorNaVaga(j.dados, v) : 0;
      }),
    );
    const c = this.comando[lado];
    c.papeisEscolhidos = vagas.map(() => null);
    if (goleiro) this.colocar(goleiro, vagas[0]!, null);
    atribuicaoOtima(tabela).forEach((k, linha) => {
      const j = livres[k];
      const vaga = linhas[linha];
      if (j && vaga) this.colocar(j, vaga.v, null);
    });
  }

  private trocaTatica(lado: LadoCampo, sai: readonly string[], entra: readonly string[]): void {
    if (this.trocasRestantes(lado) <= 0) return;
    const quemSai = this.doTime(lado)
      .filter((j) => !j.expulso && !j.goleiro && sai.includes(j.posicao))
      .sort(
        (a, b) => a.dados.forca * (a.corpo.energia ?? 1) - b.dados.forca * (b.corpo.energia ?? 1),
      )[0];
    const quemEntra = this.motor.times[lado].reservas
      .filter((r) => entra.includes(r.posicao))
      .sort((a, b) => b.forca - a.forca)[0];
    if (quemSai && quemEntra) this.motor.pedirTroca(lado, quemSai.id, quemEntra.id);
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
    this.motor.definirTatica(lado, t);
  }
  mudarInstrucoes(lado: LadoCampo, mudancas: Partial<Instrucoes>): void {
    this.mudarTatica(lado, comInstrucoes(this.comando[lado].tatica, mudancas));
  }
  /** Instruções individuais de quem está no time (por id). */
  individuais(lado: LadoCampo): Record<string, InstrucoesIndividuais> {
    const saida: Record<string, InstrucoesIndividuais> = {};
    for (const j of this.doTime(lado)) if (Object.keys(j.ind).length) saida[j.id] = j.ind;
    return saida;
  }
  /** Muda as instruções individuais de um jogador (limpas e com o limite de 3). */
  mudarIndividuais(lado: LadoCampo, id: string, ind: InstrucoesIndividuais): void {
    const j = this.doTime(lado).find((x) => x.id === id);
    if (j) this.motor.definirIndividuais(j, limparIndividuais(ind));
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
    this.motor.definirPapel(j, vaga, escolhido);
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
    const k = PROPORCIONAL;
    const e = this.motor.times[lado].est;
    const posses = this.motor.times.casa.est.posse + this.motor.times.fora.est.posse || 1;
    const posseCasa = Math.round((this.motor.times.casa.est.posse / posses) * 100);
    return {
      gols: e.gols,
      posse: lado === "casa" ? posseCasa : 100 - posseCasa,
      chutes: e.chutes,
      chutesNoGol: e.chutesNoGol,
      xg: Math.round(e.xg * 100) / 100,
      passes: Math.round(e.passes * k.passes),
      passesCertos: Math.round(e.passesCertos * k.passes),
      dribles: Math.round(e.driblesTentados * k.dribles),
      driblesCertos: Math.round(e.dribles * k.dribles),
      desarmes: Math.round(e.desarmes * k.desarmes),
      interceptacoes: e.interceptacoes,
      cruzamentos: Math.round(e.cruzamentos * k.cruzamentos),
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
        passes: Math.round(f.passes * PROPORCIONAL.passes),
        passesCertos: Math.round(f.passesCertos * PROPORCIONAL.passes),
        passesDecisivos: f.passesDecisivos,
        dribles: Math.round(f.dribles * PROPORCIONAL.dribles),
        desarmes: Math.round(f.desarmes * PROPORCIONAL.desarmes),
        interceptacoes: f.interceptacoes,
        faltas: f.faltas,
        faltasSofridas: f.faltasSofridas,
        defesas: f.defesas,
        golsSofridos: f.golsSofridos,
        amarelos: j.amarelos,
        vermelho: j.expulso,
        lesionado: j.lesionado,
        distancia: Math.round(f.distancia * PROPORCIONAL.distancia),
        condicaoFinal: Math.round((j.corpo.energia ?? 1) * 100),
        nota: 6,
      };
      e.nota = notaDoJogador(
        DADOS_FUNCAO[j.papel.funcao].familia,
        e,
        feitos,
        sofridos,
        PESOS_TEMPO_REAL,
      );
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

/** Salto da bola entre dois quadros (metros) que é bola reposta, não movimento. */
const BOLA_REPOSTA = 7;

/**
 * Onde a bola está no instante `t`, entre dois quadros: ela passa pelos pontos em que foi tocada (o
 * pé, a cabeça, a mão do goleiro), em vez de cortar caminho e mudar de rumo antes de chegar.
 */
export function bolaNoInstante(
  de: { t: number; bola: readonly [number, number, number] },
  para: { t: number; bola: readonly [number, number, number] },
  gestos: readonly GestoTR[],
  t: number,
): [number, number, number] {
  let a: { t: number; p: readonly [number, number, number] } = { t: de.t, p: de.bola };
  let b = { t: para.t, p: para.bola };
  const salto = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
  if (salto > BOLA_REPOSTA * Math.max(1, (b.t - a.t) * 9)) return [...para.bola];
  for (let k = gestos.length - 1; k >= 0; k--) {
    const g = gestos[k]!;
    if (g.toca === false || g.t <= a.t || g.t >= b.t) continue;
    if (g.t <= t) a = { t: g.t, p: [g.x, g.y, g.z] };
    else b = { t: g.t, p: [g.x, g.y, g.z] };
  }
  const f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 1;
  const entre = (i: 0 | 1 | 2) => a.p[i] + (b.p[i] - a.p[i]) * f;
  return [entre(0), entre(1), entre(2)];
}
