/**
 * Partida ao vivo: avança o motor no ritmo escolhido, guarda o instante anterior e o atual para
 * o mini-campo deslizar os jogadores, segura a tela nos lances importantes e para no intervalo.
 *
 * Partida por lances (decisão de 01/12/2026): a simulação continua inteira, só a exibição muda. Uma
 * cópia do motor roda 20 segundos de jogo à frente e avisa quando vem um lance; o tempo morto passa
 * rápido e o lance chega perto do tempo real. Os 3, 5 ou 10 minutos continuam sendo o total: o ritmo
 * do tempo morto se ajusta sozinho ao que sobra. "Jogo inteiro" é o ritmo antigo, por igual.
 *
 * Motor em tempo real (17p, padrão): a partida acontece de verdade em 10 minutos, então "lenta"
 * mostra tudo no tempo real (9 segundos do relógio por segundo), "normal" acelera 2 vezes e
 * "rápida" 3,3. Por lances, os lances passam no tempo real e o tempo morto acelera. A bola voa nos
 * quadros do motor (com a altura), sem o voo desenhado por cima que o motor por lances precisava.
 */
import { alturaDoLance } from "./camera25d";
import { preferencias } from "../opcoes/preferencias";
import { useEffect, useState } from "react";
import type {
  Evento,
  GestoTR,
  LadoCampo,
  LetraDoPlano,
  OpcoesPartida,
  Quadro,
  ResultadoPartida,
} from "@newbras/engine";
import { bolaNoInstante, LARGURA, Partida, PartidaTR } from "@newbras/engine";
import { t } from "@newbras/textos";
import { DURACAO_DAS_PLACAS, FATOR_DA_PLACA } from "./Placas";

export type Velocidade = "rapida" | "normal" | "lenta";
export type Exibicao = "principais" | "estendidos" | "inteiro";

export const NOME_EXIBICAO: Record<Exibicao, string> = {
  principais: t("Lances principais"),
  estendidos: t("Lances estendidos"),
  inteiro: t("Jogo inteiro"),
};
/** Duração real de referência dos 90 minutos e acréscimos, em segundos. */
export const DURACAO: Record<Velocidade, number> = { rapida: 180, normal: 300, lenta: 600 };
/** Ritmo durante um lance: segundos de jogo por segundo real (perto do tempo real). */
export const RITMO_LANCE: Record<Velocidade, number> = { rapida: 4.8, normal: 2.8, lenta: 1.6 };
/** Quantos segundos de jogo a previsão roda à frente. */
const PREVISAO = 70;
/**
 * No motor em tempo real a previsão vai mais longe: o lance que nasce de uma falta (ou pênalti, ou
 * escanteio) começa a ser mostrado na falta, e ela pode ter sido mais de 10 segundos antes. (O
 * trecho começava com o cobrador já na bola, e a falta parecia surgir do nada.)
 */
const PREVISAO_TEMPO_REAL = 170;
/** O lance é da bola parada se sai até isto depois dela (segundos do relógio, uns 13 de ação). */
const DA_BOLA_PARADA = 120;
/** Quanto a tela mostra antes da falta (segundos do relógio, uns 2 de ação). */
const ANTES_DA_FALTA = 18;
/** Segundos de jogo mostrados antes do lance (a jogada se armando) e depois dele. */
const ANTES: Record<Exibicao, number> = { principais: 10, estendidos: 7, inteiro: 0 };
const DEPOIS = 2;
/**
 * No motor em tempo real, o segundo do relógio dura um nono de segundo na tela: a jogada aparece uns
 * 5 segundos antes do lance e segue uns 2,5 depois (com a conta do motor antigo, o lance era um
 * relance de 1 segundo, e o goleiro agarrava e soltava a bola na mesma hora).
 */
const ANTES_TEMPO_REAL: Record<Exibicao, number> = { principais: 45, estendidos: 32, inteiro: 0 };
const DEPOIS_TEMPO_REAL = 23;
/**
 * Motor em tempo real: quantos segundos do relógio o motor anda à frente da tela (0,55 s de ação).
 * É o tempo de armar o chute, subir para a cabeçada e se preparar para a defesa antes da bola.
 */
const ADIANTE = 5;
/** Quanto do jogo costuma ser lance em cada exibição (o ponto de partida da conta do ritmo). */
const DENSIDADE: Record<Exibicao, number> = { principais: 0.045, estendidos: 0.12, inteiro: 0 };
const DENSIDADE_TEMPO_REAL: Record<Exibicao, number> = {
  principais: 0.13,
  estendidos: 0.35,
  inteiro: 0,
};
/** Tempo real das placas por segundo de jogo, para começar a conta (depois vale o medido). */
const PLACAS_POR_SEGUNDO = 0.007;
/** Ritmo do tempo morto: mínimo e máximo. */
const RITMO_MORTO = { min: 12, max: 220 } as const;
/** Desaceleração: perto do lance, o ritmo cai em rampa (segundos de jogo por segundo de distância). */
const RAMPA = 8;
/** Segundos de jogo do tempo normal com acréscimos, para a conta do tempo que falta. */
const JOGO_NORMAL = 5760;

/** O lance merece ser mostrado com calma nesta exibição? */
export function ehLance(ev: Evento, exibicao: Exibicao): boolean {
  if (exibicao === "inteiro") return false;
  const estendidos = exibicao === "estendidos";
  switch (ev.tipo) {
    case "gol":
    case "gol-contra":
    case "penalti":
    case "penalti-perdido":
    case "chute-trave":
    case "cartao-vermelho":
      return true;
    case "defesa":
      return estendidos || (ev.valor ?? 0) >= 0.12;
    case "chute-fora":
      return estendidos || (ev.valor ?? 0) >= 0.25;
    case "bloqueio":
    case "escanteio":
    case "cartao-amarelo":
    case "lesao":
      return estendidos;
    case "falta":
      return estendidos && ev.x !== undefined && (ev.x < 28 || ev.x > 77);
    default:
      return false;
  }
}

/** Segundos de jogo por segundo real, já contando que os lances de perigo andam devagar. */
export const RITMO: Record<Velocidade, number> = { rapida: 50, normal: 28, lenta: 13.5 };
/**
 * Motor em tempo real: segundos do relógio por segundo real. Na lenta, o tempo real da ação (os 90
 * minutos em 10); a normal acelera 2 vezes e a rápida 3,3 (5 e 3 minutos).
 */
export const RITMO_TEMPO_REAL: Record<Velocidade, number> = { rapida: 30, normal: 18, lenta: 9 };
/** Motor em tempo real, por lances: o lance passa no tempo real da ação. */
const LANCE_TEMPO_REAL = 9;
/**
 * Motor em tempo real: quantos segundos de relógio o jogo ainda corre depois que a bola cruza a
 * linha (cerca de um segundo de verdade): ela chega ao fundo da rede e a comemoração começa. Só
 * depois a tela segura a placa do gol.
 */
const BOLA_NA_REDE = 9;
/** Quanto a placa de cartão, troca ou pênalti espera o lance morrer (segundos do relógio: 0,9 s). */
const ESPERA_DA_PLACA = 8;
export const NOME_VELOCIDADE: Record<Velocidade, string> = {
  rapida: t("Rápida (3 min)"),
  normal: t("Normal (5 min)"),
  lenta: t("Lenta (10 min)"),
};
/** Quanto tempo real a bola leva voando até o gol, a trave ou o goleiro (milissegundos). */
const VOO = 550;
/** Bola longe do pé de quem chuta (metros) no quadro anterior: houve passe ou cruzamento antes. */
const DISTANCIA_DO_PASSE_NO_VOO = 4;
/**
 * Especialidade que decide o lance: antes da bola sair, o jogador ganha um destaque rápido (ícone e
 * nome na cor do nível); só depois vem o voo e o resultado.
 */
export const ANUNCIO_DA_ESPECIALIDADE = 900;
/**
 * Preparo do chute na tela (ms): a bola espera no pé enquanto quem chuta arma a perna, para o
 * contato da animação bater com a saída da bola (antes o chute saía e a perna vinha depois).
 */
export const PREPARO_DO_CHUTE = 150;
/** Quanto o ritmo cai com a bola perto de um dos gols. */
const RITMO_PERIGO = 0.55;
/** Quanto tempo real a tela segura em cada lance (milissegundos). */
/**
 * Quanto o jogo fica parado depois de cada lance, em ms. Lance com placa (gol, cartão, pênalti,
 * troca, lesão, acréscimo) espera a placa sumir; os outros só seguram um instante para o lance
 * ser visto.
 */
const SEGURAR: Partial<Record<Evento["tipo"], number>> = {
  "penalti-perdido": 1500,
  "chute-trave": 1100,
  defesa: 700,
  "chute-fora": 450,
  bloqueio: 250,
  ...DURACAO_DAS_PLACAS,
};

/**
 * O quadro da tela: posições, bola, quem está com ela, se o goleiro a segura nas mãos e (no motor
 * em tempo real) a altura da bola.
 */
export type Instantaneo = Quadro & {
  dono: number | null;
  maos?: boolean;
  altura?: number;
  /** O instante da ação em segundos (motor em tempo real). */
  tr?: number;
  /** Quem está na barreira, com a falta armada. */
  barreira?: number[];
};

/** Um segundo do relógio que o motor já jogou e a tela ainda vai mostrar. */
interface PassoJogado {
  novos: Evento[];
  quadro: Instantaneo;
  placar: [number, number];
  periodo: number;
  terminada: boolean;
  /** Os times do técnico com o gatilho de um plano batido neste passo. */
  planos: { lado: LadoCampo; plano: LetraDoPlano }[];
}

/** A partida ao vivo: o motor em tempo real (padrão) ou o antigo, por lances. */
export type PartidaAoVivo = Partida | PartidaTR;

/** Quanto tempo (ms reais) o rastro da bola leva para sumir. */
export const DURACAO_DO_RASTRO = 280;
/** Salto da bola entre dois quadros (metros) que deixa de ser movimento e apaga o rastro. */
const SALTO_DO_RASTRO = 12;

/**
 * Estado mutável da partida ao vivo, fora do React: o laço de animação avança o motor aqui e o
 * componente só relê. Separado do hook para poder ser testado sem navegador.
 */
const LADOS: readonly LadoCampo[] = ["casa", "fora"];
const ehGol = (ev: Evento) => ev.tipo === "gol" || ev.tipo === "gol-contra";

/**
 * Para onde o goleiro se joga no pênalti (só visual): na defesa, no canto da bola; no gol e no
 * chute para fora, quase sempre no outro canto (às vezes no certo, sem chegar).
 */
export function mergulhoDoGoleiro(
  quadro: Instantaneo,
  chute: Evento,
  desfecho: Evento["tipo"],
): { goleiro: number; para: readonly [number, number] } {
  // O goleiro de quem defende: o primeiro do visitante vem depois de todos da casa.
  const goleiro = chute.time === "casa" ? quadro.posicoes.length / 4 : 0;
  const gx = quadro.posicoes[goleiro * 2] ?? 0;
  const gy = quadro.posicoes[goleiro * 2 + 1] ?? LARGURA / 2;
  const meio = LARGURA / 2;
  const alvo = chute.destino?.y ?? meio;
  const noCanto = (y: number) => Math.max(meio - 3.4, Math.min(meio + 3.4, y));
  let y: number;
  if (desfecho === "defesa") y = alvo;
  else if (desfecho === "gol" && Math.round(alvo * 10) % 3 === 0)
    y = gy + (alvo - gy) * 0.55; // Acertou o canto, mas não chegou.
  // No outro canto (chute no meio: ele pula para um lado e a bola passa onde ele estava).
  else y = Math.abs(alvo - meio) < 0.5 ? meio + 2.5 : 2 * meio - alvo;
  return { goleiro, para: [gx, noCanto(y)] };
}

export class ControleAoVivo {
  readonly partida: PartidaAoVivo;
  /** O motor é o novo, em tempo real (a bola voa nos quadros; não há voo desenhado). */
  readonly tempoReal: boolean;
  anterior: Instantaneo;
  atual: Instantaneo;
  fracao = 0;
  /** Os lances já mostrados (o do chute em voo só entra quando a bola chega). */
  eventos: Evento[];
  /** O placar da tela: o gol só conta quando a bola entra (o motor já marcou antes). */
  placar: [number, number];
  /** Lances do chute em voo, esperando a bola chegar para aparecer (narração, placar, som). */
  private pendentes: Evento[] = [];
  private placarPendente: [number, number] = [0, 0];
  private revelarEm = 0;
  /** O lance do último segundo do tempo está na tela: para no intervalo depois que ele acabar. */
  private intervaloDepois: number | null = null;
  destaque: Evento | null = null;
  aviso: string | null = null;
  /** Gatilho do plano esperando a resposta do técnico. */
  sugestao: { lado: LadoCampo; plano: LetraDoPlano } | null = null;
  resultado: ResultadoPartida | null = null;
  /** Mostrar a especialidade antes do lance (Opções). */
  mostrarEspecialidades = true;
  /** Chute em andamento na tela: a bola voa até o destino antes do destaque aparecer. */
  voo: {
    de: readonly [number, number];
    /** Onde a bola passa antes do chute (o cruzamento do escanteio até a cabeçada, por exemplo). */
    via?: readonly [number, number];
    para: readonly [number, number];
    inicio: number;
    /** Quanto o voo dura na tela (ms reais): um pouco mais quando tem a perna do cruzamento. */
    duracao: number;
    /** Pênalti: o goleiro (índice nas posições) se joga até este ponto enquanto a bola voa. */
    mergulho?: { goleiro: number; para: readonly [number, number] };
  } | null = null;
  /** Posições congeladas no instante do chute (a partida já seguiu, a tela ainda mostra o lance). */
  congelado: Instantaneo | null = null;
  /** Último instante do relógio da animação, para a tela saber onde o voo está. */
  agora = 0;
  /** Tempo morto passando rápido (a tela mostra que está acelerando). */
  acelerando = false;
  /** Segundos de jogo já passados (um por avanço do motor). */
  private passos = 0;
  /** Onde a bola esteve na tela nos últimos instantes (só visual: o rastro atrás dela). */
  private rastroDaBola: { x: number; y: number; t: number }[] = [];
  /** Segundos de jogo já mostrados. */
  get segundosJogados(): number {
    return this.passos;
  }
  /** Os passos que o motor já jogou e a tela ainda não mostrou. */
  private fila: PassoJogado[] = [];
  /** O que a tela já mostrou: o período e se o jogo acabou (o motor pode estar à frente). */
  private periodo: number;
  private acabou = false;
  /** Cópia do motor rodando `PREVISAO` segundos à frente. */
  private futuro: PartidaAoVivo | null = null;
  /** Trechos de lance, em passos: [início, fim]. */
  private janelas: [number, number][] = [];
  /** Faltas, pênaltis e escanteios que a previsão viu (passo do relógio de cada um). */
  private bolasParadas: number[] = [];
  private exibicaoDasJanelas: Exibicao | null = null;
  /** Medições para a conta do ritmo do tempo morto. */
  private passosDeLance = 0;
  private msReais = 0;
  private msDePlacas = 0;
  private seguraAte = 0;
  /** Motor em tempo real: placas (cartão, troca, pênalti) esperando o lance em andamento morrer. */
  private placa: { lances: Evento[]; em: number } | null = null;
  /**
   * Gol no motor em tempo real. Primeiro a bola termina de cruzar a linha na tela (`revelado`
   * falso: narração, placar e placa esperam); depois o jogo segue até ela morrer na rede (o passo
   * `ate`) e só então a tela segura até `fim`. Antes a tela parava no quadro de antes da linha, e
   * o "GOL!" aparecia com a bola no ar, na frente do gol.
   */
  private rede: {
    evento: Evento;
    revelado: boolean;
    ate: number;
    espera: number;
    fim: number;
    periodoAntes: number;
  } | null = null;
  private acumulado = 0;
  /** Times do humano: lesão e expulsão param o jogo para ele decidir. */
  private readonly humanos: ReadonlySet<LadoCampo>;
  private readonly nomes: ReadonlyMap<string, string>;

  constructor(opcoes: OpcoesPartida, tempoReal = preferencias().motorPartida !== "lances") {
    this.tempoReal = tempoReal;
    // Os mapas de calor e de passes ficam para a tela depois do jogo (16c); não mudam o jogo.
    this.partida = tempoReal
      ? new PartidaTR({ ...opcoes, gravarMapas: true })
      : new Partida({ ...opcoes, gravarMapas: true });
    this.humanos = new Set(LADOS.filter((l) => !opcoes[l].cpu));
    this.nomes = new Map(
      LADOS.flatMap((l) => opcoes[l].jogadores.map((j) => [j.id, j.nome] as const)),
    );
    for (const l of this.humanos) this.partida.decidirNaHora(l, true);
    this.atual = this.partida.instantaneo();
    this.anterior = this.atual;
    this.eventos = [...this.partida.eventos];
    this.placar = [this.partida.placar[0], this.partida.placar[1]];
    this.periodo = this.partida.relogio.periodo;
  }

  /** Os gestos do motor em tempo real, até um pouco à frente da tela (vazio no motor antigo). */
  get gestos(): readonly GestoTR[] {
    return this.partida instanceof PartidaTR ? this.partida.gestos : [];
  }

  /** O motor joga mais um segundo do relógio e guarda o que a tela vai mostrar. */
  private jogar(): PassoJogado {
    const p = this.partida;
    const novos = p.avancar(1);
    const passo = this.passos + this.fila.length + 1;
    if (this.futuro && !this.futuro.terminada)
      this.marcar(
        this.futuro.avancar(1),
        passo + this.previsao,
        this.exibicaoDasJanelas ?? "inteiro",
      );
    return {
      novos,
      quadro: p.instantaneo(),
      placar: [p.placar[0], p.placar[1]],
      periodo: p.relogio.periodo,
      terminada: p.terminada,
      planos: [...this.humanos].flatMap((lado) => {
        const plano = p.planoSugerido(lado);
        return plano ? [{ lado, plano }] : [];
      }),
    };
  }

  /** Lesão ou expulsão no time do técnico: ele decide o que fazer. */
  private pedeDecisao(novos: readonly Evento[]): Evento | undefined {
    return novos.find(
      (ev) =>
        (ev.tipo === "lesao" || ev.tipo === "cartao-vermelho") &&
        ev.time !== undefined &&
        this.humanos.has(ev.time),
    );
  }

  /** O motor não passa daqui antes de o técnico responder (ou do intervalo, ou do fim). */
  private barreira(p: PassoJogado, periodoAntes: number): boolean {
    return (
      p.terminada ||
      p.planos.length > 0 ||
      p.periodo !== periodoAntes ||
      !!this.pedeDecisao(p.novos)
    );
  }

  /** O próximo segundo do relógio para a tela, com o motor sempre um pouco à frente. */
  private proximo(): PassoJogado {
    if (this.tempoReal)
      while (this.fila.length <= ADIANTE) {
        const ultimo = this.fila[this.fila.length - 1];
        const antes = this.fila[this.fila.length - 2]?.periodo ?? this.periodo;
        if (ultimo && this.barreira(ultimo, antes)) break;
        if (this.partida.terminada) break;
        this.fila.push(this.jogar());
      }
    return this.fila.shift() ?? this.jogar();
  }

  /**
   * Refaz a previsão a partir de agora (no começo, ao mudar a exibição e depois de qualquer mudança
   * do técnico, que muda o futuro). Os trechos que já começaram ficam.
   */
  prever(exibicao: Exibicao): void {
    this.exibicaoDasJanelas = exibicao;
    this.janelas = this.janelas.filter(([a]) => a <= this.passos + this.fila.length);
    if (exibicao === "inteiro" || this.partida.terminada) {
      this.futuro = null;
      return;
    }
    this.futuro = this.partida.prever();
    const daqui = this.passos + this.fila.length;
    this.bolasParadas = this.bolasParadas.filter((p) => p <= daqui);
    for (let k = 1; k <= this.previsao && !this.futuro.terminada; k++)
      this.marcar(this.futuro.avancar(1), daqui + k, exibicao);
  }

  private marcar(novos: readonly Evento[], passo: number, exibicao: Exibicao): void {
    const antes = (this.tempoReal ? ANTES_TEMPO_REAL : ANTES)[exibicao];
    const depois = this.tempoReal ? DEPOIS_TEMPO_REAL : DEPOIS;
    for (const ev of novos) {
      if (
        this.tempoReal &&
        ((ev.tipo === "falta" && !ev.vantagem) || ev.tipo === "penalti" || ev.tipo === "escanteio")
      )
        this.bolasParadas.push(passo);
      if (!ehLance(ev, exibicao)) continue;
      const parada = this.bolasParadas.findLast((p) => p <= passo) ?? -Infinity;
      const inicio =
        passo - parada <= DA_BOLA_PARADA
          ? Math.min(passo - antes, parada - ANTES_DA_FALTA)
          : passo - antes;
      this.janelas.push([inicio, passo + depois]);
    }
  }

  private get previsao(): number {
    return this.tempoReal ? PREVISAO_TEMPO_REAL : PREVISAO;
  }

  /** Ritmo de agora (segundos de jogo por segundo real) na exibição por lances. */
  private ritmoPorLances(velocidade: Velocidade, exibicao: Exibicao): number {
    const n = this.passos;
    const lance = this.tempoReal ? LANCE_TEMPO_REAL : RITMO_LANCE[velocidade];
    let dentro = false;
    let distancia = Infinity;
    for (const [a, b] of this.janelas) {
      if (n >= a && n <= b) dentro = true;
      else distancia = Math.min(distancia, a > n ? a - n : n - b);
    }
    if (dentro) {
      this.acelerando = false;
      return lance;
    }
    // Tempo morto: o ritmo que cabe no que sobra do tempo real. A prorrogação estica a conta.
    const prorrogacao = this.periodo >= 3;
    const total = JOGO_NORMAL + (prorrogacao ? 1920 : 0);
    const resta = Math.max(60, total - n);
    const densidade =
      (this.passosDeLance + (this.tempoReal ? DENSIDADE_TEMPO_REAL : DENSIDADE)[exibicao] * 900) /
      (n + 900);
    const placas = (this.msDePlacas / 1000 + PLACAS_POR_SEGUNDO * 900) / (n + 900);
    const deLance = densidade * resta;
    const sobra =
      (DURACAO[velocidade] * total) / JOGO_NORMAL -
      this.msReais / 1000 -
      placas * resta -
      deLance / lance;
    const morto = Math.min(
      RITMO_MORTO.max,
      Math.max(RITMO_MORTO.min, (resta - deLance) / Math.max(1, sobra)),
    );
    // Rampa: perto de um lance o ritmo cai aos poucos, e depois dele volta aos poucos.
    const ritmo = Math.min(morto, lance + RAMPA * distancia);
    this.acelerando = ritmo > lance * 3;
    return ritmo;
  }

  /** O período mudou (intervalo ou prorrogação): avisa e para. */
  private pararNoIntervalo(periodoAntes: number): boolean {
    const periodo = this.periodo;
    if (periodo === periodoAntes || this.acabou || periodo === 5) return false;
    this.aviso =
      periodoAntes === 2
        ? t("Fim do tempo normal: vai ter prorrogação. Faça suas mudanças e continue.")
        : t("Intervalo: faça suas mudanças e continue.");
    this.acumulado = 0;
    return true;
  }

  /**
   * O gol na tela, a cada passo do relógio: mostra o "GOL!" quando a bola cruzou a linha e, com ela
   * no fundo da rede (ou no fim do tempo), segura a tela até a placa sumir. Devolve se segurou.
   */
  private seguirGol(agora: number): boolean {
    const g = this.rede!;
    if (!g.revelado) {
      // O quadro da tela pode estar um décimo atrás do motor: espera a bola passar da linha nele.
      const x = this.atual.bola[0];
      if (x >= 0 && x <= 105 && this.passos < g.ate - BOLA_NA_REDE + 2) return false;
      g.revelado = true;
      g.fim = agora + g.espera;
      this.msDePlacas += g.espera;
      this.eventos = [...this.eventos, ...this.pendentes];
      this.pendentes = [];
      this.placar = this.placarPendente;
      this.destaque = g.evento;
    }
    const acabou = this.acabou || this.periodo !== g.periodoAntes;
    if (this.passos < g.ate && !acabou) return false;
    this.rede = null;
    this.seguraAte = Math.max(agora, g.fim);
    this.anterior = this.atual;
    this.acumulado = 0;
    if (!this.acabou && acabou) this.intervaloDepois = g.periodoAntes;
    return true;
  }

  /**
   * Avança pelo tempo real que passou (ms), no ritmo pedido. Devolve "pausa" quando a partida
   * para sozinha (intervalo ou fim) e "segue" no resto.
   */
  passo(
    agora: number,
    dt: number,
    velocidade: Velocidade,
    exibicao: Exibicao = "inteiro",
  ): "segue" | "pausa" {
    this.agora = agora;
    this.msReais += Math.min(250, dt);
    if (this.pendentes.length && agora >= this.revelarEm) {
      this.eventos = [...this.eventos, ...this.pendentes];
      this.pendentes = [];
      this.placar = this.placarPendente;
    }
    if (this.seguraAte > agora) return "segue";
    if (this.intervaloDepois !== null) {
      const periodoAntes = this.intervaloDepois;
      this.intervaloDepois = null;
      if (this.pararNoIntervalo(periodoAntes)) {
        this.voo = null;
        this.congelado = null;
        this.anterior = this.atual;
        return "pausa";
      }
    }
    if (this.exibicaoDasJanelas !== exibicao) this.prever(exibicao);
    this.destaque = this.rede?.revelado ? this.rede.evento : null;
    // Acabou o voo: a tela continua de onde a bola parou, sem repassar o que veio antes do chute.
    if (this.voo) this.anterior = { ...this.anterior, bola: this.voo.para, dono: null };
    this.voo = null;
    this.congelado = null;
    const bola = this.atual.bola[0];
    const perigo = bola < 25 || bola > 80;
    const ritmo = this.rede
      ? LANCE_TEMPO_REAL
      : exibicao === "inteiro"
        ? this.tempoReal
          ? RITMO_TEMPO_REAL[velocidade]
          : RITMO[velocidade] * (perigo ? RITMO_PERIGO : 1)
        : this.ritmoPorLances(velocidade, exibicao);
    if (exibicao === "inteiro") this.acelerando = false;
    this.acumulado += (Math.min(250, dt) / 1000) * ritmo;
    while (this.acumulado >= 1 && (!this.acabou || this.rede)) {
      if (this.rede && this.seguirGol(agora)) break;
      this.acumulado -= 1;
      this.anterior = this.atual;
      const periodoAntes = this.periodo;
      const jogado = this.proximo();
      const { novos } = jogado;
      this.passos++;
      this.periodo = jogado.periodo;
      this.acabou = jogado.terminada;
      if (this.janelas.some(([a, b]) => this.passos >= a && this.passos <= b)) this.passosDeLance++;
      this.atual = jogado.quadro;
      // Gatilho do plano no time do técnico: o jogo para e pergunta.
      const sugerido = jogado.planos[0];
      if (sugerido) {
        const { lado: l, plano } = sugerido;
        this.eventos = [...this.eventos, ...novos];
        this.sugestao = { lado: l, plano };
        this.aviso = t("O gatilho do plano {plano} bateu. Trocar para o plano {plano}?", { plano });
        this.acumulado = 0;
        return "pausa";
      }
      if (this.placa && !novos.some(ehGol) && !this.pedeDecisao(novos)) {
        // Outro lance enquanto a placa espera: entra na mesma fila.
        this.placa.lances.push(...novos.splice(0));
      }
      if (this.placa && (this.passos >= this.placa.em || this.periodo !== periodoAntes)) {
        this.mostrarPlaca(agora, velocidade);
        if (this.periodo !== periodoAntes && !this.acabou) this.intervaloDepois = periodoAntes;
        break;
      }
      if (novos.length) {
        if (this.placa) {
          // O gol (ou a decisão do técnico) saiu antes da placa: o que esperava entra na narração na frente dele.
          this.eventos = [...this.eventos, ...this.placa.lances];
          this.placa = null;
        }
        this.eventos = [...this.eventos, ...novos];
        // Lesão ou expulsão no time do técnico: o jogo para e ele decide o que fazer.
        const decisao = this.pedeDecisao(novos);
        if (decisao) {
          const nome = this.nomes.get(decisao.jogador ?? "") ?? "";
          this.destaque = decisao;
          this.aviso =
            decisao.tipo === "lesao"
              ? t(
                  "{jogador} se machucou e está em campo no sacrifício, rendendo bem menos. Substitua (em Substituições ou clicando na vaga dele) ou continue com ele.",
                  { jogador: nome },
                )
              : t(
                  "{jogador} foi expulso e o time está com um a menos. Reorganize a formação, mude as instruções ou faça uma troca, e continue.",
                  { jogador: nome },
                );
          this.acumulado = 0;
          return "pausa";
        }
        // Por lances, segura a tela no que é lance ou tem placa; o resto passa direto.
        // No motor em tempo real o jogo é contínuo: só as placas (gol, cartão, troca...) seguram.
        const segura = (ev: Evento) =>
          !!SEGURAR[ev.tipo] &&
          (this.tempoReal
            ? ev.tipo in DURACAO_DAS_PLACAS
            : exibicao === "inteiro" || ev.tipo in DURACAO_DAS_PLACAS || ehLance(ev, exibicao));
        const importante = novos.find(segura);
        if (this.tempoReal && importante && !ehGol(importante) && this.periodo === periodoAntes) {
          // O cartão da vantagem saía com o chute no ar e congelava a jogada: a placa espera o lance
          // morrer (menos de um segundo).
          // A falta que deu o cartão aparece na hora: quem sofreu cai no contato, não com a placa.
          const daPlaca = novos.findIndex(segura);
          this.eventos = this.eventos.slice(0, this.eventos.length - novos.length + daPlaca);
          this.placa = { lances: novos.slice(daPlaca), em: this.passos + ESPERA_DA_PLACA };
          if (!this.pendentes.length) this.placar = [...jogado.placar];
          continue;
        }
        if (this.tempoReal && importante && ehGol(importante)) {
          // O gol só aparece quando a bola terminar de cruzar a linha na tela (no próximo passo).
          this.eventos = this.eventos.slice(0, this.eventos.length - novos.length);
          this.pendentes = [...novos];
          this.placarPendente = [...jogado.placar];
          this.revelarEm = Infinity;
          this.rede = {
            evento: importante,
            revelado: false,
            ate: this.passos + BOLA_NA_REDE,
            espera:
              novos.reduce((soma, ev) => soma + (segura(ev) ? (SEGURAR[ev.tipo] ?? 0) : 0), 0) *
              FATOR_DA_PLACA[velocidade],
            fim: 0,
            periodoAntes,
          };
          this.acumulado = Math.min(1, this.acumulado);
          continue;
        }
        if (importante) {
          this.rede = null;
          this.destaque = importante;
          const chute = this.tempoReal
            ? undefined
            : novos.find((ev) => ev.destino && ev.x !== undefined && ev.y !== undefined);
          if (chute?.destino && chute.x !== undefined && chute.y !== undefined) {
            // Mostra o lance como ele foi: a bola sai do pé e só depois vem o "GOL!".
            this.congelado = this.anterior;
            // Com especialidade no lance, a bola espera o anúncio antes de sair.
            const anuncio =
              this.mostrarEspecialidades && importante.especialidade ? ANUNCIO_DA_ESPECIALIDADE : 0;
            // No mesmo segundo pode ter vindo o passe ou o cruzamento antes do chute (escanteio e
            // cabeçada): a bola primeiro vai de onde estava até o pé de quem chuta.
            // Quem chuta conduzindo a bola não conta: só quando ela estava com outro (ou solta).
            const [bx, by] = this.anterior.bola;
            const d = this.anterior.dono;
            const comQuem =
              d === null
                ? null
                : [this.anterior.posicoes[d * 2] ?? NaN, this.anterior.posicoes[d * 2 + 1] ?? NaN];
            const cruzou =
              !chute.penalti &&
              Math.hypot(chute.x - bx, chute.y - by) > DISTANCIA_DO_PASSE_NO_VOO &&
              (!comQuem || !(Math.hypot(chute.x - comQuem[0]!, chute.y - comQuem[1]!) <= 9));
            this.voo = {
              de: cruzou ? [bx, by] : [chute.x, chute.y],
              ...(cruzou ? { via: [chute.x, chute.y] as const } : {}),
              para: [chute.destino.x, chute.destino.y],
              inicio: agora + anuncio + PREPARO_DO_CHUTE,
              duracao: cruzou ? VOO * 1.6 : VOO,
              ...(chute.penalti && chute.time
                ? { mergulho: mergulhoDoGoleiro(this.anterior, chute, importante.tipo) }
                : {}),
            };
          }
          // O chute está voando: narração, placar e som esperam a bola chegar.
          if (this.voo) {
            this.eventos = this.eventos.slice(0, this.eventos.length - novos.length);
            this.pendentes = [...novos];
            this.placarPendente = [...jogado.placar];
            this.revelarEm = this.voo.inicio + this.voo.duracao;
          }
          const espera =
            (this.voo ? this.voo.duracao + Math.max(0, this.voo.inicio - agora) : 0) +
            // Vários lances no mesmo segundo (cartão e troca, por exemplo): as placas saem uma
            // depois da outra, e o jogo espera todas.
            novos.reduce((soma, ev) => soma + (segura(ev) ? (SEGURAR[ev.tipo] ?? 0) : 0), 0) *
              FATOR_DA_PLACA[velocidade];
          this.seguraAte = agora + espera;
          this.msDePlacas += espera;
          this.acumulado = 0;
          // O lance importante foi no último segundo do tempo: a tela mostra o lance inteiro e
          // só depois para no intervalo.
          if (this.periodo !== periodoAntes && !this.acabou) this.intervaloDepois = periodoAntes;
          break;
        }
      }
      if (!this.pendentes.length) this.placar = [...jogado.placar];
      if (this.rede && this.periodo !== periodoAntes) {
        // O tempo acabou com a bola na rede: a placa do gol termina antes do intervalo.
        this.rede.periodoAntes = periodoAntes;
        continue;
      }
      if (this.pararNoIntervalo(periodoAntes)) {
        this.anterior = this.atual;
        return "pausa";
      }
    }
    this.fracao = Math.min(1, this.acumulado);
    if (this.rede) return "segue";
    // O gol do apito final também espera a bola chegar antes do fim de jogo.
    if (this.acabou && this.seguraAte <= agora) {
      this.terminar();
      return "pausa";
    }
    return "segue";
  }

  /**
   * O que o mini-campo mostra agora: as posições congeladas do lance com a bola voando, ou o jogo
   * correndo normalmente. O destaque ("GOL!") só aparece quando a bola chega.
   */
  exibicao(): {
    anterior: Instantaneo;
    atual: Instantaneo;
    fracao: number;
    destaque: Evento | null;
    /** Especialidade do lance, enquanto o anúncio e o voo acontecem (com o progresso de 0 a 1). */
    especial: { evento: Evento; ponto: readonly [number, number]; progresso: number } | null;
    /** Altura da bola em metros (só para a partida em 2.5D: sai do tamanho do lance). */
    altura: number;
    /** Onde a bola está agora (motor em tempo real); sem isso, no meio dos dois quadros. */
    bola?: readonly [number, number];
    /** Os gestos do motor em tempo real, até um pouco à frente da tela. */
    gestos?: readonly GestoTR[];
    /**
     * Chute na tela (ms): quando a bola sai (do pé de quem cruza, se teve cruzamento), quando
     * sai o chute e quando chega, para a 2.5D casar os gestos com a bola.
     */
    lance: {
      saida: number;
      chute: number;
      chegada: number;
      /** Onde a bola estava, onde sai o chute (o pé ou a cabeça) e para onde vai. */
      de: readonly [number, number];
      onde: readonly [number, number];
      para: readonly [number, number];
    } | null;
  } {
    if (this.voo && this.congelado) {
      const f = Math.max(0, Math.min(1, (this.agora - this.voo.inicio) / this.voo.duracao));
      const desde = this.agora - (this.voo.inicio - ANUNCIO_DA_ESPECIALIDADE);
      const ev = this.destaque;
      const defende =
        ev?.tipo === "defesa" || ev?.tipo === "bloqueio" || ev?.tipo === "penalti-perdido";
      const especial =
        this.mostrarEspecialidades && ev?.especialidade && f < 1
          ? {
              evento: ev,
              ponto: defende ? this.voo.para : (this.voo.via ?? this.voo.de),
              progresso: Math.max(0, Math.min(1, desde / ANUNCIO_DA_ESPECIALIDADE)),
            }
          : null;
      // Com cruzamento, a primeira metade leva a bola até quem chuta e a segunda, ao destino.
      const { via } = this.voo;
      const [de, para, g] = via
        ? f < 0.5
          ? [this.voo.de, via, f * 2]
          : [via, this.voo.para, f * 2 - 1]
        : [this.voo.de, this.voo.para, f];
      const suave = 1 - (1 - g) * (1 - g);
      const bola: [number, number] = [
        de[0] + (para[0] - de[0]) * suave,
        de[1] + (para[1] - de[1]) * suave,
      ];
      // Pênalti: o goleiro sai junto com a bola para o canto que escolheu.
      const m = this.voo.mergulho;
      let posicoes = this.congelado.posicoes;
      if (m) {
        const gx = posicoes[m.goleiro * 2] ?? NaN;
        const gy = posicoes[m.goleiro * 2 + 1] ?? NaN;
        if (!Number.isNaN(gx) && !Number.isNaN(gy)) {
          const s = 1 - (1 - f) * (1 - f);
          const novas = [...posicoes];
          novas[m.goleiro * 2] = gx + (m.para[0] - gx) * s;
          novas[m.goleiro * 2 + 1] = gy + (m.para[1] - gy) * s;
          posicoes = novas;
        }
      }
      const quadro = { ...this.congelado, posicoes, bola, dono: null };
      const altura = alturaDoLance(
        Math.hypot(para[0] - de[0], para[1] - de[1]),
        g,
        via && f < 0.5 ? "cruzamento" : "chute",
      );
      return {
        anterior: quadro,
        atual: quadro,
        fracao: 1,
        destaque: f >= 1 ? this.destaque : null,
        especial,
        altura: m ? 0 : altura,
        lance: {
          saida: this.voo.inicio,
          chute: this.voo.inicio + (via ? this.voo.duracao / 2 : 0),
          chegada: this.voo.inicio + this.voo.duracao,
          de: this.voo.de,
          onde: via ?? this.voo.de,
          para: this.voo.para,
        },
      };
    }
    const [ax, ay] = this.anterior.bola;
    const [bx, by] = this.atual.bola;
    const salto = Math.hypot(bx - ax, by - ay);
    if (this.tempoReal) {
      // A bola vem do motor, com a altura, passando pelos pontos em que foi tocada.
      const a = this.anterior;
      const b = this.atual;
      const ta = a.tr ?? 0;
      const tb = b.tr ?? 0;
      const [x, y, z] = bolaNoInstante(
        { t: ta, bola: [a.bola[0], a.bola[1], a.altura ?? 0] },
        { t: tb, bola: [b.bola[0], b.bola[1], b.altura ?? 0] },
        this.gestos,
        ta + (tb - ta) * this.fracao,
      );
      return {
        anterior: a,
        atual: b,
        fracao: this.fracao,
        destaque: this.destaque,
        especial: null,
        altura: z,
        bola: [x, y],
        gestos: this.gestos,
        lance: null,
      };
    }
    return {
      anterior: this.anterior,
      atual: this.atual,
      fracao: this.fracao,
      destaque: this.destaque,
      especial: null,
      // Salto grande demais é bola reposta (saída depois do gol), não lance: fica no chão.
      altura: salto > 45 || Number.isNaN(salto) ? 0 : alturaDoLance(salto, this.fracao, "passe"),
      lance: null,
    };
  }

  /**
   * Guarda onde a bola está agora na tela, para o rastro. Um salto grande (saída de bola depois do
   * gol, troca de lado, tempo morto passando rápido) apaga o rastro, que só mostra movimento de
   * verdade. Não mexe em nada da partida.
   */
  registrarRastro(agora: number): void {
    const e = this.exibicao();
    const x = e.bola?.[0] ?? e.anterior.bola[0] + (e.atual.bola[0] - e.anterior.bola[0]) * e.fracao;
    const y = e.bola?.[1] ?? e.anterior.bola[1] + (e.atual.bola[1] - e.anterior.bola[1]) * e.fracao;
    if (Number.isNaN(x) || Number.isNaN(y)) return;
    const ultimo = this.rastroDaBola[this.rastroDaBola.length - 1];
    if (ultimo && Math.hypot(x - ultimo.x, y - ultimo.y) > SALTO_DO_RASTRO) this.rastroDaBola = [];
    this.rastroDaBola.push({ x, y, t: agora });
    this.rastroDaBola = this.rastroDaBola.filter((p) => agora - p.t <= DURACAO_DO_RASTRO);
  }

  /** O rastro da bola agora: posições do mais antigo ao mais novo e quanto cada uma já sumiu (0 a 1). */
  rastro(): { x: number; y: number; idade: number }[] {
    return this.rastroDaBola.map((p) => ({
      x: p.x,
      y: p.y,
      idade: Math.min(1, Math.max(0, (this.agora - p.t) / DURACAO_DO_RASTRO)),
    }));
  }

  /** Joga o resto de uma vez. */
  pular(): void {
    // Sem ninguém decidindo, a CPU passa a cuidar do time do técnico até o fim (trocas por
    // cansaço e lesão, postura pelo placar), como faz com os outros times.
    for (const l of this.humanos) this.partida.entregarParaCpu(l);
    this.partida.simular();
    this.terminar();
  }

  /** Depois de uma troca ou mudança, a tela passa a mostrar o estado novo (e o futuro mudou). */
  atualizar(): void {
    // O motor está um pouco à frente: a tela chega lá passo a passo, sem pular o que ainda não viu.
    if (this.fila.length || this.rede) {
      if (this.exibicaoDasJanelas) this.prever(this.exibicaoDasJanelas);
      return;
    }
    this.atual = this.partida.instantaneo();
    this.anterior = this.atual;
    this.pendentes = [];
    this.rede = null;
    this.eventos = [...this.partida.eventos];
    this.placar = [this.partida.placar[0], this.partida.placar[1]];
    if (this.exibicaoDasJanelas) this.prever(this.exibicaoDasJanelas);
  }

  /** Resposta ao gatilho: usa o plano sugerido ou segue como está. */
  responderPlano(usar: boolean): void {
    const s = this.sugestao;
    if (!s) return;
    if (usar) this.partida.usarPlano(s.lado, s.plano);
    else this.partida.recusarPlano(s.lado);
    this.sugestao = null;
    this.atualizar();
  }

  continuar(): void {
    if (this.sugestao) this.responderPlano(false);
    this.aviso = null;
    if (this.exibicaoDasJanelas) this.prever(this.exibicaoDasJanelas);
  }

  /** As placas que esperavam o lance morrer aparecem, e o jogo segura até elas sumirem. */
  private mostrarPlaca(agora: number, velocidade: Velocidade): void {
    const { lances } = this.placa!;
    this.placa = null;
    this.eventos = [...this.eventos, ...lances];
    const comPlaca = lances.filter((ev) => !!SEGURAR[ev.tipo] && ev.tipo in DURACAO_DAS_PLACAS);
    this.destaque = comPlaca[0] ?? null;
    const espera =
      comPlaca.reduce((soma, ev) => soma + (SEGURAR[ev.tipo] ?? 0), 0) * FATOR_DA_PLACA[velocidade];
    this.seguraAte = agora + espera;
    this.msDePlacas += espera;
    this.acumulado = 0;
  }

  private terminar(): void {
    this.placa = null;
    this.fila = [];
    this.acabou = true;
    this.periodo = this.partida.relogio.periodo;
    this.resultado = this.partida.resultado();
    this.pendentes = [];
    this.rede = null;
    this.intervaloDepois = null;
    this.eventos = [...this.partida.eventos];
    this.placar = [this.partida.placar[0], this.partida.placar[1]];
    this.atual = this.partida.instantaneo();
    this.anterior = this.atual;
    this.fracao = 0;
    this.aviso = null;
    this.destaque = null;
    this.voo = null;
    this.congelado = null;
    this.futuro = null;
    this.acelerando = false;
  }
}

/**
 * `espera`: a partida fica parada enquanto for verdadeiro (a entrada do jogo grande está na tela) e
 * começa sozinha quando vira falso.
 */
export function usePartidaAoVivo(opcoes: OpcoesPartida, espera = false) {
  const [controle] = useState(() => new ControleAoVivo(opcoes));
  const [velocidade, setVelocidade] = useState<Velocidade>(() => preferencias().velocidadePartida);
  const [exibicao, setExibicao] = useState<Exibicao>(() => preferencias().exibicaoPartida);
  const [rodando, setRodando] = useState(!espera);
  const [esperava, setEsperava] = useState(espera);
  if (esperava && !espera) {
    // A entrada acabou: a bola rola (ajuste de estado durante a renderização, sem efeito).
    setEsperava(false);
    setRodando(true);
  }
  const [, setVersao] = useState(0);
  const reler = () => setVersao((v) => v + 1);

  useEffect(() => {
    if (!rodando) return;
    let quadro = 0;
    let ultimo = performance.now();
    const passo = (agora: number) => {
      const dt = agora - ultimo;
      ultimo = agora;
      controle.mostrarEspecialidades = preferencias().especialidadesNaPartida;
      const situacao = controle.passo(agora, dt, velocidade, exibicao);
      controle.registrarRastro(agora);
      setVersao((v) => v + 1);
      if (situacao === "pausa") setRodando(false);
      else quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [rodando, velocidade, exibicao, controle]);

  return {
    controle,
    partida: controle.partida,
    rodando,
    velocidade,
    setVelocidade,
    exibicao,
    setExibicao,
    pausar: () => setRodando(false),
    continuar: () => {
      if (controle.resultado) return;
      controle.continuar();
      setRodando(true);
    },
    pular: () => {
      controle.pular();
      setRodando(false);
      reler();
    },
    atualizar: () => {
      controle.atualizar();
      reler();
    },
  };
}
