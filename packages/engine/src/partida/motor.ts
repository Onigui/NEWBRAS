/**
 * Motor de partida espacial (Fase 5). A partida anda de segundo em segundo: os 22 se movem
 * em volta das vagas da formação, seguindo a bola e a fase do jogo; quem tem a bola decide o
 * que fazer (passar, conduzir, driblar, cruzar, chutar) pelos atributos e pela posição; cada
 * ação vira uma disputa contra o adversário mais próximo. Tudo sorteado passa pelo Rng, então a
 * mesma semente dá sempre a mesma partida.
 *
 * O registro de eventos alimenta o modo clássico (linha de minutos) e os quadros alimentam o
 * mini-campo (Fase 7). A calibração fina e o mando ficam para a Fase 6.
 */
import { escalaDoFormato } from "./formatos";
import { chave } from "@newbras/textos";
import {
  DADOS_ESPECIALIDADE,
  DADOS_FUNCAO,
  detalhesDosAtributos,
  especialidadesDosDetalhes,
  type Especialidade,
  type Especialidades,
  familiaridade,
  type Detalhe,
  type Detalhes,
  type PapelEmCampo,
  type Posicao,
} from "@newbras/data";
import { clonarProfundo } from "./clonar";
import { lerAdversario, taticaDaCpu } from "./leitura";
import { limparIndividuais, type InstrucoesIndividuais } from "./individuais";
import { casarVagas } from "./previa";
import { gatilhoBate, normalizarPlanos, type LetraDoPlano, type Planos } from "./planos";
import {
  comInstrucoes,
  normalizarTatica,
  perfilDaTatica,
  taticaDoEstilo,
  type EstiloPronto,
  type Instrucoes,
  type PerfilTatico,
  type Tatica,
} from "./tatica";
import { Rng } from "../rng";
import { frieza, notaDeCobranca, type TipoDeCobranca } from "./cobrancas";
import {
  AREA_MEIA_LARGURA,
  AREA_X,
  COMPRIMENTO,
  LARGURA,
  MEIO_X,
  MEIO_Y,
  distancia,
  distanciaAoGol,
  distanciaAoSegmento,
  limitar,
  naArea,
  noQuadro,
  type Ponto,
} from "./campo";
import {
  atribuicaoOtima,
  notaNaVaga,
  papelNaVaga,
  vagasDaEscalacao,
  valorNaVaga,
} from "./escalacao";
import { COMPORTAMENTO, type Comportamento } from "./funcoes";
import { FORMACOES, type Formacao, type Vaga } from "./formacoes";
import {
  CHANCE_HUMOR,
  EFEITO_HUMOR,
  MAPA_COLUNAS,
  MAPA_LINHAS,
  type Cobradores,
  type Evento,
  type EstatisticasJogador,
  type EstatisticasTime,
  type Humor,
  type JogadorPartida,
  type LadoCampo,
  type OpcoesPartida,
  type PasseGravado,
  type Periodo,
  type Quadro,
  type ResultadoPartida,
  type TimePartida,
  type TipoEvento,
} from "./tipos";

/** Segundos regulamentares de cada período. */
const DURACAO: Readonly<Record<Periodo, number>> = { 1: 2700, 2: 2700, 3: 900, 4: 900, 5: 0 };
/** Minuto de relógio em que cada período começa. */
const MINUTO_INICIAL: Readonly<Record<Periodo, number>> = { 1: 0, 2: 45, 3: 90, 4: 105, 5: 120 };
/** Sub-atributos físicos: caem mais com o cansaço, como os atributos físicos. */
/** Especialidade: +4% no valor usado no lance por nível (bronze, prata, ouro). */
export const ESP_POR_NIVEL = 0.03;
/** Especialidade: +10% na chance de escolher a jogada dela, por nível. */
export const PUXADA_POR_NIVEL = 0.1;

/** Especialidades de quem vem sem elas: calculadas pelos sub-atributos (sem histerese). */
function especialidadesDoJogador(j: JogadorPartida): Especialidades {
  const d = detalhesDosAtributos(
    j.id,
    j.posicao,
    j.atributos,
    undefined,
    undefined,
    j.detalhes ?? {},
  );
  return especialidadesDosDetalhes(j.posicao, {
    ...d,
    frieza: d.frieza ?? j.frieza ?? frieza(j.id),
    cobrancaDeFalta: d.cobrancaDeFalta ?? notaDeCobranca(j, "faltas"),
    batidaDePenalti: d.batidaDePenalti ?? notaDeCobranca(j, "penaltis"),
  });
}

const FISICOS_D: ReadonlySet<Detalhe> = new Set([
  "aceleracao",
  "pique",
  "folego",
  "recuperacao",
  "forca",
  "impulsao",
  "agilidade",
  "equilibrio",
]);

/** Quanto cada posição acompanha a bola no sentido do comprimento. */
const ACOMPANHA: Readonly<Record<string, number>> = { G: 0.12, Z: 0.5, L: 0.55, M: 0.6, A: 0.5 };

interface Atleta {
  j: JogadorPartida;
  lado: LadoCampo;
  vaga: number;
  pos: Ponto;
  alvo: Ponto | null;
  condicao: number;
  emCampo: boolean;
  usado: boolean;
  amarelos: number;
  fator: number;
  entrouEm: number;
  saiuEm: number | null;
  est: EstatisticasJogador;
  /** Sub-atributos de base (do jogador, ou tirados dos atributos). */
  d: Detalhes;
  /** Sub-atributos efetivos guardados (como os atributos). */
  efetivosD: Partial<Record<Detalhe, number>>;
  /** Especialidades com o nível (1 bronze, 2 prata, 3 ouro). */
  esp: Especialidades;
  /** Embalo da corrida, de 0 (parado) a 1 (no pique): a aceleração decide quanto sobe por segundo. */
  embalo: number;
  velocidade: number;
  /** Resistência de base, que decide o quanto o jogador cansa. */
  resistencia: number;
  /** Adversário que ele está marcando. */
  marcado: Atleta | null;
  /** Forma do dia: humor e, raramente, o dia iluminado (escondido). */
  forma: number;
  /** Posição e função em campo (null no banco). */
  papel: PapelEmCampo | null;
  /** Instruções individuais do técnico (até 3). */
  ind: InstrucoesIndividuais;
  /** Como a função joga (posicionamento e preferências). */
  comp: Comportamento;
}

interface Time {
  lado: LadoCampo;
  dados: TimePartida;
  tatica: Tatica;
  /** Números do motor tirados da tática (refeitos a cada mudança). */
  perfil: PerfilTatico;
  atletas: Atleta[];
  vagas: (Atleta | null)[];
  formacao: readonly Vaga[];
  /** Vagas da forma sem a bola, casadas com as da formação (null = defende na própria). */
  semBola: { de: readonly Vaga[]; nome: string; vagas: readonly Vaga[] } | null;
  /** Posição e função pedidas pelo técnico em cada vaga (null = a melhor de quem estiver lá). */
  papeis: (PapelEmCampo | null)[];
  trocas: number;
  paradas: Set<number>;
  /**
   * Trocas pedidas com a bola rolando (regra 3: só com o jogo parado). Entram na próxima parada
   * (falta, lateral, escanteio, tiro de meta, gol, pênalti), sem cortar a jogada.
   */
  trocasPedidas: { sai: Atleta; entra: Atleta; reorganizar?: boolean }[];
  est: EstatisticasTime;
  /** Último plano da CPU (postura, estilo e marcação), para não mexer à toa. */
  planoCpu?: string;
  posturaCpu: number;
  /** Algo mudou (gol, expulsão): a CPU revê a estratégia no próximo minuto. */
  reavaliar: boolean;
  /** Contas por trás das estatísticas da tática (linha média e pressão). */
  somaDaLinha: number;
  /** Planos de jogo: o A guardado do início, o ativo, os gatilhos já usados e a sugestão. */
  planos: Planos | null;
  planoA: { tatica: Tatica; vagas: readonly Vaga[] };
  planoAtivo: LetraDoPlano;
  gatilhosUsados: Set<number>;
  planoSugerido: LetraDoPlano | null;
  /** Segundo da última falta tática (uma a cada 8 minutos, no máximo). */
  ultimaFaltaTatica: number;
  amostrasDaLinha: number;
  passesDoAdversarioNoCampoDele: number;
  acoesDefensivasNoAtaque: number;
  /** Mando de campo, moral e dia do time, juntos. */
  forma: number;
  /** Time que já goleia relaxa um pouco. */
  acomodacao: number;
  /** Grito da beira do campo valendo (17j): rendimento e faltas até o segundo `ate`. */
  grito?: { tipo: GritoDoTecnico; ate: number; fator: number; faltas: number };
  /** Segundo do último grito (um a cada 10 minutos de jogo). */
  ultimoGrito?: number;
  /**
   * O técnico decide na hora (partida ao vivo): o lesionado fica em campo, no sacrifício, até ele
   * escolher a troca. Fora disso (simulação, pular para o fim), o motor troca sozinho.
   */
  decideNaHora?: boolean;
}

/** Quanto rende quem joga machucado (atributos e passada). */
const NO_SACRIFICIO = 0.6;

/**
 * Gritos da beira do campo (17j, quarta parte; esperavam o vestiário da Fase 17): exigir mais,
 * elogiar, acalmar e cobrar concentração. Cada um vale 10 minutos de jogo, e o técnico grita no
 * máximo uma vez a cada 10 minutos.
 */
export type GritoDoTecnico = "exigir" | "elogiar" | "acalmar" | "concentracao";
/** Como o time recebeu o grito. */
export type ReacaoAoGrito = "bem" | "nada" | "mal";
const DURACAO_DO_GRITO = 600;

function estatisticasVazias(): EstatisticasTime {
  return {
    gols: 0,
    posse: 0,
    chutes: 0,
    chutesNoGol: 0,
    xg: 0,
    passes: 0,
    passesCertos: 0,
    dribles: 0,
    driblesCertos: 0,
    desarmes: 0,
    interceptacoes: 0,
    cruzamentos: 0,
    escanteios: 0,
    faltas: 0,
    impedimentos: 0,
    amarelos: 0,
    vermelhos: 0,
    defesas: 0,
    substituicoes: 0,
  };
}

const outro = (l: LadoCampo): LadoCampo => (l === "casa" ? "fora" : "casa");

const LADOS_CAMPO: readonly LadoCampo[] = ["casa", "fora"];

type TipoDeParada =
  "escanteio" | "falta-direta" | "falta-cruzada" | "falta" | "lateral" | "tiro-de-meta";

interface BolaParadaPendente {
  tipo: TipoDeParada;
  /** Time que cobra. */
  lado: LadoCampo;
  batedor: Atleta;
  ponto: Ponto;
  /** Lugar combinado de cada um (área, barreira, marcação), em coordenadas do campo. */
  lugares: Map<Atleta, Ponto>;
  /** Quem vai para a área para o cruzamento. */
  naArea: Atleta[];
  /** No escanteio curto, quem recebe perto da bandeirinha. */
  curto: Atleta | null;
}

/** Segundos de arrumação até a cobrança (a TV mostra todo mundo se ajeitando). */
const ESPERA_DA_PARADA: Readonly<Record<TipoDeParada, number>> = {
  escanteio: 10,
  "falta-direta": 12,
  "falta-cruzada": 10,
  falta: 4,
  lateral: 3,
  "tiro-de-meta": 6,
};
/** Lances em que a tela mostra a especialidade que pesou. */
const ESP_DECISIVOS: ReadonlySet<TipoEvento> = new Set([
  "gol",
  "defesa",
  "bloqueio",
  "chute-trave",
  "penalti-perdido",
]);
/** Quantos segundos depois da troca de posse vale a ordem de transição (recuperar ou perder). */
const SEGUNDOS_DE_TRANSICAO = 6;

/** Quanto o mando de campo rende (torcida, gramado, viagem do adversário). */
export const VANTAGEM_MANDO = 0.04;
/** Quem dominou só avança com a bola se o adversário mais perto estiver a mais que isso (m). */
const ESPACO_PARA_CONDUZIR = 7;
/** O raro dia em que tudo dá certo para um jogador (escondido, como no Brasfoot). */
export const CHANCE_DIA_ILUMINADO = 0.02;
export const EFEITO_DIA_ILUMINADO = 0.1;

/** Formação que a CPU usa em cada postura (0 = a formação escolhida antes do jogo). */
const FORMACAO_POR_POSTURA: Readonly<Record<number, Formacao>> = {
  2: "4-3-3",
  1: "4-4-2",
  [-1]: "4-5-1",
  [-2]: "4-5-1",
};

export class Partida {
  private readonly rng: Rng;
  private readonly times: Record<LadoCampo, Time>;
  private readonly opcoes: OpcoesPartida;
  private readonly maxTrocas: number;
  private readonly eventosRegistrados: Evento[] = [];
  private readonly quadros: Quadro[] = [];
  /** Mapas de calor (por jogador) e passes, com `gravarMapas` (16c). */
  private readonly calor: Record<string, number[]> = {};
  private readonly passesGravados: PasseGravado[] = [];

  /** Segundos de jogo desde o começo da partida. */
  private t = 0;
  private periodo: Periodo = 1;
  /** Segundos desde o início do período. */
  private s = 0;
  private acrescimo: number | null = null;
  private encerrada = false;
  private placarAtual: [number, number] = [0, 0];
  private placarPenaltis: [number, number] | undefined;

  private bola: Ponto = { x: MEIO_X, y: MEIO_Y };
  private dono: Atleta | null = null;
  private posse: LadoCampo = "casa";
  /** Segundo em que a posse mudou de time pela última vez. */
  private trocaDePosseEm = -99;
  private acaoEm = 0;
  /** Pênalti marcado esperando a cobrança (os jogadores se arrumam antes do chute). */
  private penaltiPendente: Atleta | null = null;
  /** Simulação sem ninguém olhando: gatilhos trocam o plano sem perguntar. */
  private semTecnicoNaTela = false;
  /**
   * Bola parada esperando a cobrança (fora o pênalti): enquanto ela não sai, cada um vai para o
   * lugar que a regra e a jogada pedem (barreira a 9,15 m, área cheia no escanteio, adversário
   * longe do lateral, fora da área no tiro de meta).
   */
  private parada: BolaParadaPendente | null = null;
  private conducao: Ponto | null = null;
  /** Quando as trocas pedidas entram (um segundo depois de a bola parar). */
  private trocaNaParadaEm: number | null = null;
  /** Segundo em que o dono pegou a bola (para o tempo de dominar antes de agir). */
  private recebeuEm = 0;
  /** Até quando o dono espera parado (reinícios: saída de bola, cobranças). */
  private semConduzirAte = 0;
  /**
   * O goleiro está com a bola nas mãos: só quando a pegou de um lance do adversário, dentro da
   * área dele. Recuo de um companheiro (regra 12) e tiro de meta são com os pés.
   */
  private maos = false;
  private ultimoPasse: { de: Atleta; t: number } | null = null;
  /**
   * Coletivo em campo reduzido (17m): metros de verdade por metro do quadro (1 no jogo oficial),
   * duração das metades, impedimento e quantos jogam de cada lado.
   */
  private readonly escala: number;
  private readonly duracao: Readonly<Record<Periodo, number>>;
  private readonly minutoInicial: Readonly<Record<Periodo, number>>;
  private readonly comImpedimento: boolean;
  private readonly porTime: number;
  private readonly subidaDoColetivo: number;
  private readonly chuteDoColetivo: number;
  private readonly alcanceDoChute: number;

  constructor(opcoes: OpcoesPartida) {
    this.opcoes = opcoes;
    this.rng = new Rng(`partida:${opcoes.semente}`);
    this.maxTrocas = opcoes.substituicoes ?? 5;
    const formato = opcoes.formato;
    this.escala = formato ? escalaDoFormato(formato) : 1;
    this.comImpedimento = formato?.impedimento ?? true;
    if (formato) {
      const m = formato.minutosPorTempo;
      this.duracao = { 1: m * 60, 2: m * 60, 3: 0, 4: 0, 5: 0 };
      this.minutoInicial = { 1: 0, 2: m, 3: 2 * m, 4: 2 * m, 5: 2 * m };
    } else {
      this.duracao = DURACAO;
      this.minutoInicial = MINUTO_INICIAL;
    }
    this.porTime = vagasDaEscalacao(opcoes.casa.escalacao).length;
    // Calibrado com 5 contra 5, 8 contra 8 e 11 contra 11 (ver docs/DECISOES.md, 17m).
    const pequeno = this.porTime <= 5;
    const medio = this.porTime <= 8;
    this.subidaDoColetivo = formato ? (pequeno ? 10.4 : medio ? 8 : 0) : 0;
    this.alcanceDoChute = formato ? 0.5 + 0.5 * this.escala : 1;
    this.chuteDoColetivo = formato ? (pequeno ? 1.92 : medio ? 1.6 : 1.15) : 1;
    this.times = {
      casa: this.montarTime("casa", opcoes.casa),
      fora: this.montarTime("fora", opcoes.fora),
    };
    // O técnico da CPU com perfil lê o adversário e monta a tática do jogo.
    for (const lado of LADOS_CAMPO) {
      const time = this.times[lado];
      const perfil = time.dados.tecnico;
      if (!time.dados.cpu || !perfil) continue;
      const tatica = taticaDaCpu(perfil, lerAdversario(time.dados, this.times[outro(lado)].dados));
      this.aplicarTatica(time, tatica);
      time.planoA = { ...time.planoA, tatica };
    }
    this.sortearForma();
    this.registrar("inicio", {});
    this.saidaDeBola("casa");
  }

  // ---------------------------------------------------------------- montagem

  private montarTime(lado: LadoCampo, dados: TimePartida): Time {
    const formacao = vagasDaEscalacao(dados.escalacao);
    const porId = new Map(dados.jogadores.map((j) => [j.id, j]));
    const atletas: Atleta[] = [];
    const vagas: (Atleta | null)[] = formacao.map(() => null);
    const criar = (j: JogadorPartida, vaga: number, titular: boolean): Atleta => ({
      j,
      lado,
      vaga,
      pos: { x: MEIO_X, y: MEIO_Y },
      alvo: null,
      condicao: j.condicao ?? 100,
      emCampo: titular,
      usado: titular,
      amarelos: 0,
      fator: 1,
      entrouEm: titular ? 0 : -1,
      saiuEm: null,
      d: detalhesDosAtributos(j.id, j.posicao, j.atributos, undefined, undefined, j.detalhes ?? {}),
      efetivosD: {},
      esp: j.especialidades ?? especialidadesDoJogador(j),
      embalo: 0.5,
      velocidade: 0,
      resistencia: j.atributos.resistencia ?? j.forca * 0.8,
      marcado: null,
      forma: 1,
      papel: null,
      ind: dados.individuais?.[j.id] ?? {},
      comp: COMPORTAMENTO.goleiro,
      est: {
        id: j.id,
        time: lado,
        titular,
        humor: j.humor ?? "normal",
        papel: null,
        minutos: 0,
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
        amarelos: 0,
        vermelho: false,
        lesionado: false,
        distancia: 0,
        condicaoFinal: j.condicao ?? 100,
        nota: 6,
      },
    });
    const papeis = formacao.map((_, i) => dados.escalacao.papeis?.[i] ?? null);
    dados.escalacao.titulares.forEach((id, vaga) => {
      const j = porId.get(id);
      if (!j || vaga >= formacao.length) return;
      const a = criar(j, vaga, true);
      this.definirPapel(a, formacao[vaga] as Vaga, papeis[vaga]);
      atletas.push(a);
      vagas[vaga] = a;
    });
    for (const id of dados.escalacao.reservas) {
      const j = porId.get(id);
      if (j && !atletas.some((a) => a.j.id === id)) atletas.push(criar(j, -1, false));
    }
    return {
      lado,
      dados,
      tatica: normalizarTatica(dados.tatica),
      semBola: null,
      perfil: perfilDaTatica(normalizarTatica(dados.tatica)),
      atletas,
      vagas,
      formacao,
      papeis,
      trocas: 0,
      paradas: new Set(),
      trocasPedidas: [],
      est: estatisticasVazias(),
      posturaCpu: 0,
      reavaliar: false,
      somaDaLinha: 0,
      planos: dados.planos ? normalizarPlanos(dados.planos) : null,
      planoA: { tatica: normalizarTatica(dados.tatica), vagas: formacao },
      planoAtivo: "A",
      gatilhosUsados: new Set(),
      planoSugerido: null,
      ultimaFaltaTatica: -999,
      amostrasDaLinha: 0,
      passesDoAdversarioNoCampoDele: 0,
      acoesDefensivasNoAtaque: 0,
      forma: 1,
      acomodacao: 1,
    };
  }

  /**
   * Forma do dia (Fase 6), sorteada à parte para não mexer no resto da partida:
   * humor de cada jogador (se a carreira não disser), o raro dia iluminado (escondido, 2%),
   * o dia do time (±6%, escondido), o mando de campo e a moral.
   */
  private sortearForma(): void {
    const rng = this.rng.fork("forma");
    const humores = Object.entries(CHANCE_HUMOR) as [Humor, number][];
    for (const lado of LADOS_CAMPO) {
      const time = this.times[lado];
      for (const a of time.atletas) {
        const humor = a.j.humor ?? rng.weighted(humores, ([, p]) => p)[0];
        a.est.humor = humor;
        const iluminado = rng.chance(CHANCE_DIA_ILUMINADO);
        a.forma = (1 + EFEITO_HUMOR[humor]) * (iluminado ? 1 + EFEITO_DIA_ILUMINADO : 1);
      }
      const diaDoTime = 1 + limitar(rng.normal(0, 0.06), -0.12, 0.12);
      const mando = lado === "casa" && !this.opcoes.neutro ? 1 + VANTAGEM_MANDO : 1;
      const moral = 1 + ((limitar(time.dados.moral ?? 50, 0, 100) - 50) / 50) * 0.03;
      time.forma = diaDoTime * mando * moral;
    }
  }

  /** Humor de cada jogador no jogo (para a escalação e o painel de notas). */
  humor(lado: LadoCampo): ReadonlyMap<string, Humor> {
    return new Map(this.times[lado].atletas.map((a) => [a.j.id, a.est.humor]));
  }

  // ---------------------------------------------------------------- consultas

  get tempo(): number {
    return this.t;
  }
  get terminada(): boolean {
    return this.encerrada;
  }
  get placar(): readonly [number, number] {
    return this.placarAtual;
  }
  get eventos(): readonly Evento[] {
    return this.eventosRegistrados;
  }
  /** Período e minuto de relógio atuais, para a tela. */
  /**
   * Cópia da partida no estado de agora, para prever o que vem: avançando a cópia, saem os mesmos
   * lances que a original vai ter, enquanto ninguém mudar nada (troca, tática, formação). Os lances e
   * quadros já registrados não são copiados um a um (não mudam).
   */
  prever(): Partida {
    return clonarProfundo(
      this as Partida,
      new Set(["eventosRegistrados", "quadros", "passesGravados"]),
    );
  }

  get relogio(): { periodo: Periodo; minuto: number; acrescimo?: number } {
    return this.minutoDe(this.s);
  }

  /** Minutos de acréscimo dados no período atual (null antes de o tempo regulamentar acabar). */
  get acrescimoDado(): number | null {
    return this.acrescimo;
  }

  /** Quem está em campo agora, por vaga. */
  emCampo(lado: LadoCampo): readonly (string | null)[] {
    return this.times[lado].vagas.map((a) => a?.j.id ?? null);
  }

  // ---------------------------------------------------------------- comandos

  /** Avança a partida pelo número de segundos de jogo (ou até acabar) e devolve os eventos novos. */
  avancar(segundos: number): Evento[] {
    const antes = this.eventosRegistrados.length;
    for (let i = 0; i < segundos && !this.encerrada; i++) this.passo();
    return this.eventosRegistrados.slice(antes);
  }

  /** Joga até o fim. */
  simular(): ResultadoPartida {
    // Sem ninguém para responder, o gatilho que perguntaria troca o plano direto.
    this.semTecnicoNaTela = true;
    while (!this.encerrada) this.passo();
    return this.resultado();
  }

  /** Instruções individuais de quem está no time (por id). */
  individuais(lado: LadoCampo): Record<string, InstrucoesIndividuais> {
    const saida: Record<string, InstrucoesIndividuais> = {};
    for (const a of this.times[lado].atletas) if (Object.keys(a.ind).length) saida[a.j.id] = a.ind;
    return saida;
  }

  /** Muda as instruções individuais de um jogador (limpas e com o limite de 3). */
  mudarIndividuais(lado: LadoCampo, id: string, ind: InstrucoesIndividuais): void {
    const a = this.times[lado].atletas.find((x) => x.j.id === id);
    if (a) a.ind = limparIndividuais(ind);
  }

  /** Plano em uso. */
  planoAtivo(lado: LadoCampo): LetraDoPlano {
    return this.times[lado].planoAtivo;
  }

  /** Plano que um gatilho sugeriu e espera a resposta do técnico (null = nenhum). */
  planoSugerido(lado: LadoCampo): LetraDoPlano | null {
    return this.times[lado].planoSugerido;
  }

  /** O técnico não quis o plano sugerido: o jogo segue como estava. */
  recusarPlano(lado: LadoCampo): void {
    this.times[lado].planoSugerido = null;
  }

  /**
   * Troca para o plano A, B ou C: a tática e, se o plano tiver, a formação (quem está em cada
   * vaga continua lá). Devolve false se o plano não existe.
   */
  usarPlano(lado: LadoCampo, letra: LetraDoPlano, motivo?: string): boolean {
    const time = this.times[lado];
    const plano =
      letra === "A"
        ? { tatica: time.planoA.tatica, formacao: null }
        : (time.planos?.[letra] ?? null);
    if (!plano) return false;
    time.planoSugerido = null;
    time.planoAtivo = letra;
    this.aplicarTatica(time, normalizarTatica(plano.tatica));
    const vagas =
      letra === "A"
        ? time.planoA.vagas
        : plano.formacao
          ? FORMACOES[plano.formacao as Formacao]
          : undefined;
    if (vagas) this.mudarFormacao(lado, vagas);
    this.registrar("mudanca-tatica", {
      time: lado,
      detalhe:
        motivo ??
        (letra === "A"
          ? chave("volta ao plano A")
          : letra === "B"
            ? chave("passa para o plano B")
            : chave("passa para o plano C")),
      tatica: {
        ...(plano.formacao ? { formacao: plano.formacao } : {}),
        estilo: time.tatica.estilo,
      },
    });
    return true;
  }

  /**
   * Gatilhos dos planos (time do técnico): o primeiro que bater e ainda não foi usado sugere o
   * plano (ou troca direto, se o técnico pediu assim, ou se não há ninguém na tela).
   */
  private verGatilhos(time: Time, minuto: number): void {
    if (!time.planos || time.dados.cpu || time.planoSugerido) return;
    const saldo =
      this.placarAtual[time.lado === "casa" ? 0 : 1] -
      this.placarAtual[time.lado === "casa" ? 1 : 0];
    const umAMenos = this.emCampoDe(time.lado).length < this.emCampoDe(outro(time.lado)).length;
    time.planos.gatilhos.forEach((g, i) => {
      if (time.gatilhosUsados.has(i) || time.planoSugerido) return;
      if (!gatilhoBate(g, saldo, minuto, umAMenos)) return;
      time.gatilhosUsados.add(i);
      if (g.plano === time.planoAtivo) return;
      if (g.plano !== "A" && !time.planos?.[g.plano]) return;
      if (time.planos?.aoDisparar === "trocar" || this.semTecnicoNaTela)
        this.usarPlano(time.lado, g.plano);
      else time.planoSugerido = g.plano;
    });
  }

  /**
   * Substituição pedida pelo técnico. Com o jogo parado, entra na hora; com a bola rolando, fica
   * pedida e entra na próxima parada (regra 3), sem cortar a jogada. Conta parada e troca.
   */
  substituir(lado: LadoCampo, saiId: string, entraId: string): boolean {
    const time = this.times[lado];
    const pedida = (a: Atleta) => time.trocasPedidas.some((t) => t.sai === a || t.entra === a);
    const sai = time.atletas.find((a) => a.j.id === saiId && a.emCampo && !pedida(a));
    const entra = time.atletas.find((a) => a.j.id === entraId && !a.usado && !pedida(a));
    if (!sai || !entra || !this.podeTrocar(time)) return false;
    this.pedirTroca(time, sai, entra);
    return true;
  }

  /**
   * Um segundo depois de a bola parar, com o jogo ainda parado: entram as trocas pedidas. Se quem
   * saiu era o batedor ou estava num lugar da jogada ensaiada, quem entrou assume.
   */
  private trocasNaParada(): void {
    this.trocaNaParadaEm = null;
    const aindaParado = this.jogoParado || this.t < this.semConduzirAte;
    if (!aindaParado) return;
    const feitas = this.fazerTrocasPedidas();
    if (!feitas.size) return;
    const p = this.parada;
    if (p) {
      p.batedor = feitas.get(p.batedor) ?? p.batedor;
      for (const [sai, entra] of feitas) {
        const lugar = p.lugares.get(sai);
        if (lugar) {
          p.lugares.delete(sai);
          p.lugares.set(entra, lugar);
        }
        p.naArea = p.naArea.map((a) => (a === sai ? entra : a));
        if (p.curto === sai) p.curto = entra;
      }
    }
    const batedor = this.penaltiPendente && feitas.get(this.penaltiPendente);
    if (batedor) {
      batedor.pos = { ...this.bola };
      this.darBola(batedor, false);
      this.penaltiPendente = batedor;
    }
  }

  /** Trocas pedidas que ainda esperam a bola parar: [quem sai, quem entra]. */
  trocasEsperando(lado: LadoCampo): readonly (readonly [string, string])[] {
    return this.times[lado].trocasPedidas.map((t) => [t.sai.j.id, t.entra.j.id] as const);
  }

  /** O jogo está parado (antes do pontapé, cobrança armada, pênalti marcado)? */
  get jogoParado(): boolean {
    return this.s === 0 || this.parada !== null || this.penaltiPendente !== null;
  }

  /**
   * Troca agora se o jogo está parado; com a bola rolando, espera a próxima parada. Com
   * `reorganizar`, o time se rearruma na formação depois da troca (troca tática da CPU). Fica um
   * sinal, não uma função, para a cópia da previsão não mexer no jogo de verdade.
   */
  private pedirTroca(time: Time, sai: Atleta, entra: Atleta, reorganizar = false): void {
    if (this.jogoParado) {
      this.trocar(time, sai, entra);
      if (reorganizar) this.reorganizar(time, time.formacao);
      return;
    }
    time.trocasPedidas.push({ sai, entra, ...(reorganizar ? { reorganizar } : {}) });
  }

  /**
   * A bola parou: entram as trocas pedidas (de quem ainda pode trocar). Devolve quem entrou no
   * lugar de quem, para a cobrança passar ao que entrou se o batedor saiu.
   */
  private fazerTrocasPedidas(): Map<Atleta, Atleta> {
    const feitas = new Map<Atleta, Atleta>();
    for (const time of Object.values(this.times)) {
      const pedidas = time.trocasPedidas;
      if (!pedidas.length) continue;
      time.trocasPedidas = [];
      for (const { sai, entra, reorganizar } of pedidas) {
        if (!sai.emCampo || entra.usado || !this.podeTrocar(time)) continue;
        const comBola = this.dono === sai;
        this.trocar(time, sai, entra);
        if (comBola) this.darBola(entra, false);
        if (reorganizar) this.reorganizar(time, time.formacao);
        feitas.set(sai, entra);
      }
    }
    return feitas;
  }

  /**
   * Liga ou desliga a decisão na hora do técnico. Ligada, a lesão de um jogador do time não troca
   * ninguém sozinha. Ao desligar (pular para o fim), quem joga machucado é trocado como antes.
   */
  decidirNaHora(lado: LadoCampo, sim: boolean): void {
    const time = this.times[lado];
    time.decideNaHora = sim;
    if (sim) return;
    for (const a of [...this.emCampoDe(lado)]) if (a.est.lesionado) this.tirarLesionado(time, a);
  }

  /**
   * O técnico pulou para o fim: daqui em diante a CPU cuida do time dele como cuida dos outros
   * (troca cansados e lesionados, muda a postura pelo placar).
   */
  entregarParaCpu(lado: LadoCampo): void {
    const time = this.times[lado];
    if (time.dados.cpu) return;
    time.dados = { ...time.dados, cpu: true };
    time.reavaliar = true;
    this.decidirNaHora(lado, false);
  }

  /** Quem está em campo jogando machucado (esperando a decisão do técnico). */
  machucadosEmCampo(lado: LadoCampo): readonly string[] {
    return this.emCampoDe(lado)
      .filter((a) => a.est.lesionado)
      .map((a) => a.j.id);
  }

  /** Reservas que ainda podem entrar (fora quem já está pedido para entrar). */
  reservas(lado: LadoCampo): readonly string[] {
    const time = this.times[lado];
    return time.atletas
      .filter((a) => !a.usado && !time.trocasPedidas.some((t) => t.entra === a))
      .map((a) => a.j.id);
  }

  /** Trocas que o time ainda pode fazer (limite de trocas e de paradas), fora as já pedidas. */
  trocasRestantes(lado: LadoCampo): number {
    const time = this.times[lado];
    return this.podeTrocar(time)
      ? Math.max(0, this.maxTrocas - time.trocas - time.trocasPedidas.length)
      : 0;
  }

  /** Tática em uso. */
  tatica(lado: LadoCampo): Tatica {
    return this.times[lado].tatica;
  }

  /** Vagas em uso (formação atual do time). */
  vagas(lado: LadoCampo): readonly Vaga[] {
    return this.times[lado].formacao;
  }

  /** Condição física atual de quem está em campo, por vaga (0 a 100; null = vaga vazia). */
  condicoes(lado: LadoCampo): readonly (number | null)[] {
    return this.times[lado].vagas.map((a) => (a ? Math.round(a.condicao) : null));
  }

  /**
   * Muda a formação durante o jogo: quem está na vaga i passa para a nova vaga i (o técnico
   * redesenha o time sem trocar ninguém). Vale também para a formação personalizada.
   */
  mudarFormacao(
    lado: LadoCampo,
    vagas: readonly Vaga[],
    papeis?: readonly (PapelEmCampo | null)[],
  ): boolean {
    const time = this.times[lado];
    if (vagas.length !== time.formacao.length || vagas[0]?.posicao !== "G") return false;
    time.formacao = vagas;
    if (papeis) time.papeis = vagas.map((_, i) => papeis[i] ?? null);
    this.cacheEmCampo[lado] = null;
    for (const a of time.vagas) if (a) this.moverParaVaga(time, a, a.vaga);
    return true;
  }

  /** Posição e função de quem está em cada vaga agora (null = vaga vazia). */
  papeis(lado: LadoCampo): readonly (PapelEmCampo | null)[] {
    return this.times[lado].vagas.map((a) => a?.papel ?? null);
  }

  /** Posições e funções pedidas pelo técnico em cada vaga (null = automática). */
  papeisEscolhidos(lado: LadoCampo): readonly (PapelEmCampo | null)[] {
    return this.times[lado].papeis;
  }

  /** Troca dois jogadores em campo de vaga (sem gastar substituição). */
  trocarVagas(lado: LadoCampo, i: number, j: number): boolean {
    const time = this.times[lado];
    const n = time.formacao.length;
    if (i === j || i < 0 || j < 0 || i >= n || j >= n) return false;
    const a = time.vagas[i] ?? null;
    const b = time.vagas[j] ?? null;
    if (!a && !b) return false;
    time.vagas[i] = b;
    time.vagas[j] = a;
    this.cacheEmCampo[lado] = null;
    for (const [atleta, vaga] of [
      [b, i],
      [a, j],
    ] as const) {
      if (!atleta) continue;
      atleta.vaga = vaga;
      atleta.marcado = null;
      this.definirPapel(atleta, time.formacao[vaga] as Vaga, time.papeis[vaga]);
      this.renovar(atleta);
    }
    return true;
  }

  /** O técnico pede outra posição ou função na vaga (null volta para a automática). */
  mudarPapel(lado: LadoCampo, vaga: number, papel: PapelEmCampo | null): void {
    const time = this.times[lado];
    if (vaga < 0 || vaga >= time.formacao.length) return;
    time.papeis[vaga] = papel;
    const a = time.vagas[vaga];
    if (a) {
      this.definirPapel(a, time.formacao[vaga] as Vaga, papel);
      this.renovar(a);
    }
  }

  /** Posição atual dos 22 e da bola, com quem está com a bola (índice da vaga, casa primeiro). */
  instantaneo(): Quadro & { dono: number | null; maos?: boolean } {
    let dono: number | null = null;
    if (this.dono)
      dono = (this.dono.lado === "casa" ? 0 : this.times.casa.vagas.length) + this.dono.vaga;
    return { ...this.montarQuadro(), dono, ...(this.maos && this.dono ? { maos: true } : {}) };
  }

  /** Se o técnico já pode gritar de novo (um grito a cada 10 minutos de jogo). */
  podeGritar(lado: LadoCampo): boolean {
    const time = this.times[lado];
    return !this.encerrada && this.t - (time.ultimoGrito ?? -DURACAO_DO_GRITO) >= DURACAO_DO_GRITO;
  }

  /**
   * Grito da beira do campo (17j). O efeito depende do placar, do minuto e da moral do time, e vale
   * 10 minutos de jogo:
   *
   * - **Exigir mais:** perdendo ou empatando, o time rende 3% a mais (com moral abaixo de 40, sente a
   *   pressão e rende 1% a menos); ganhando por 1, 1,5%; ganhando por mais, nada.
   * - **Elogiar:** ganhando ou empatando, 2% a mais; perdendo, não convence; goleando (3 ou mais),
   *   o time relaxa ainda mais (1% a menos).
   * - **Acalmar:** 30% menos faltas (e cartões), com 0,5% a menos de intensidade.
   * - **Cobrar concentração:** 1% a mais; a partir dos 75 minutos, 2,5% (segurar o resultado).
   */
  gritar(lado: LadoCampo, tipo: GritoDoTecnico): ReacaoAoGrito | null {
    if (!this.podeGritar(lado)) return null;
    const time = this.times[lado];
    const [gc, gf] = this.placarAtual;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const minuto = this.minutoDe(this.s).minuto;
    const moral = time.dados.moral ?? 50;
    const faltas = tipo === "acalmar" ? 0.7 : 1;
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
    time.ultimoGrito = this.t;
    time.grito = { tipo, ate: this.t + DURACAO_DO_GRITO, fator, faltas };
    for (const a of time.atletas) this.renovar(a);
    return tipo === "acalmar" ? "bem" : fator > 1 ? "bem" : fator < 1 ? "mal" : "nada";
  }

  /** O grito valendo agora, se houver. */
  gritoAtivo(lado: LadoCampo): GritoDoTecnico | null {
    const g = this.times[lado].grito;
    return g && this.t < g.ate ? g.tipo : null;
  }

  /** Troca a tática inteira (um estilo pronto, por exemplo). */
  mudarTatica(lado: LadoCampo, tatica: Tatica): void {
    this.aplicarTatica(this.times[lado], normalizarTatica(tatica));
  }

  /** Muda algumas instruções; o estilo vira "personalizado" se não bater com um pronto. */
  mudarInstrucoes(lado: LadoCampo, mudancas: Partial<Instrucoes>): void {
    const time = this.times[lado];
    this.aplicarTatica(time, comInstrucoes(time.tatica, mudancas));
  }

  private aplicarTatica(time: Time, tatica: Tatica): void {
    time.tatica = tatica;
    time.perfil = perfilDaTatica(tatica);
  }

  // ---------------------------------------------------------------- relógio

  private minutoDe(s: number): { periodo: Periodo; minuto: number; acrescimo?: number } {
    const regulamentar = this.duracao[this.periodo];
    const base = this.minutoInicial[this.periodo];
    if (s < regulamentar) return { periodo: this.periodo, minuto: base + Math.floor(s / 60) + 1 };
    return {
      periodo: this.periodo,
      minuto: base + regulamentar / 60,
      acrescimo: Math.floor((s - regulamentar) / 60) + 1,
    };
  }

  private registrar(tipo: TipoEvento, dados: Partial<Evento>): Evento {
    const relogio = this.minutoDe(this.s);
    const evento: Evento = {
      tipo,
      periodo: relogio.periodo,
      segundo: this.s,
      minuto: relogio.minuto,
      ...(relogio.acrescimo ? { acrescimo: relogio.acrescimo } : {}),
      ...dados,
    };
    // Lance decidido por uma especialidade: na defesa e no bloqueio, a de quem defendeu; no gol
    // e na trave, a de quem chutou.
    if (ESP_DECISIVOS.has(tipo) && this.espDoLance.size) {
      const defende = tipo === "defesa" || tipo === "bloqueio" || tipo === "penalti-perdido";
      for (const id of defende ? [dados.outro, dados.jogador] : [dados.jogador]) {
        const esp = id ? this.espDoLance.get(id) : undefined;
        if (esp && id) {
          evento.especialidade = { jogador: id, ...esp };
          break;
        }
      }
    }
    this.eventosRegistrados.push(evento);
    return evento;
  }

  /** O time da casa ataca para a direita no 1º tempo e no 1º da prorrogação. */
  private paraDireita(lado: LadoCampo): boolean {
    const primeiro = this.periodo === 1 || this.periodo === 3;
    return lado === "casa" ? primeiro : !primeiro;
  }

  private passo(): void {
    this.espDoLance.clear();
    if (this.trocaNaParadaEm !== null && this.t >= this.trocaNaParadaEm) this.trocasNaParada();
    this.movimentar();
    if (this.t >= this.acaoEm) {
      this.emAcao = true;
      this.agir();
      this.emAcao = false;
    }
    this.times[this.posse].est.posse++;
    if (this.s % 60 === 59) this.aCadaMinuto();
    if (this.opcoes.gravarQuadros) this.gravarQuadro();
    if (this.opcoes.gravarMapas) this.gravarCalor();
    this.t++;
    this.s++;
    this.verificarFimDoPeriodo();
  }

  private verificarFimDoPeriodo(): void {
    const regulamentar = this.duracao[this.periodo];
    if (this.s === regulamentar && this.acrescimo === null) {
      this.acrescimo = this.calcularAcrescimo();
      // A placa do quarto árbitro: todo mundo fica sabendo quantos minutos foram dados.
      const placa = this.registrar("acrescimo", { valor: this.acrescimo });
      // A placa sobe no último minuto regulamentar (45' ou 90'), não no primeiro do acréscimo.
      delete placa.acrescimo;
    }
    if (this.acrescimo === null || this.s < regulamentar + this.acrescimo * 60) return;
    // Pênalti marcado é cobrado mesmo com o tempo esgotado.
    if (this.penaltiPendente) return;
    // Escanteio e falta perto da área já armados também saem antes do apito.
    if (this.parada && this.parada.lugares.size > 0) return;
    // Não apita no meio de um ataque perigoso: espera a bola sair da zona de ataque.
    if (this.dono && this.s < regulamentar + (this.acrescimo + 1) * 60) {
      const q = noQuadro(this.bola, this.paraDireita(this.dono.lado));
      if (q.x > 75) return;
    }
    this.encerrarPeriodo();
  }

  private calcularAcrescimo(): number {
    // No coletivo, o técnico apita na hora.
    if (this.opcoes.formato) return 0;
    const doPeriodo = this.eventosRegistrados.filter((e) => e.periodo === this.periodo);
    const peso = doPeriodo.reduce((soma, e) => {
      if (e.tipo === "gol" || e.tipo === "gol-contra" || e.tipo === "substituicao")
        return soma + 0.5;
      if (e.tipo === "lesao" || e.tipo === "cartao-vermelho") return soma + 1;
      if (e.tipo === "cartao-amarelo") return soma + 0.25;
      return soma;
    }, 0);
    const curto = this.periodo >= 3;
    return limitar(
      Math.round((curto ? 0 : 1) + peso + this.rng.float(0, 1)),
      curto ? 0 : 1,
      curto ? 3 : 7,
    );
  }

  private encerrarPeriodo(): void {
    // Jogo de volta: o empate que conta é o do placar agregado (ida + volta).
    const [ac, af] = this.opcoes.agregado ?? [0, 0];
    const empate = this.placarAtual[0] + ac === this.placarAtual[1] + af;
    const desempate = this.opcoes.desempate ?? "nenhum";
    if (this.periodo === 1 || this.periodo === 3) {
      this.registrar("intervalo", {});
      this.novoPeriodo((this.periodo + 1) as Periodo);
      this.registrar("reinicio", {});
      // Quem não deu a saída no começo dá agora.
      this.saidaDeBola("fora");
      return;
    }
    if (this.periodo === 2 && empate && desempate === "prorrogacao") {
      this.registrar("fim-tempo-normal", {});
      this.novoPeriodo(3);
      this.registrar("inicio-prorrogacao", {});
      this.saidaDeBola("casa");
      return;
    }
    if (empate && desempate !== "nenhum") this.disputaDePenaltis();
    this.encerrar();
  }

  private novoPeriodo(p: Periodo): void {
    this.periodo = p;
    this.s = 0;
    this.acrescimo = null;
    // Descanso do intervalo: recupera um pouco do fôlego.
    for (const time of Object.values(this.times))
      // No intervalo, quem tem recuperação alta volta mais inteiro (de +2 a +6).
      for (const a of time.atletas)
        if (a.emCampo)
          a.condicao = Math.min(
            100,
            a.condicao +
              (2 + 4 * (this.recuperacaoDe(a) / 100)) * (1 + 0.04 * this.nivelEsp(a, "incansavel")),
          );
  }

  private encerrar(): void {
    this.registrar("fim", { placar: [...this.placarAtual] as [number, number] });
    this.encerrada = true;
    this.fecharEstatisticas();
  }

  // ---------------------------------------------------------------- atributos

  /**
   * Sub-atributo efetivo, com os mesmos multiplicadores do atributo (encaixe, condição, forma,
   * ajuste do time, lesão). Sem o sub-atributo (goleiro não tem os de linha), usa o atributo do
   * grupo ou 35% da força.
   */
  private sub(a: Atleta, nome: Detalhe): number {
    const guardado = a.efetivosD[nome];
    if (guardado !== undefined) return guardado;
    this.lidos?.add(nome);
    const base = a.d[nome] ?? a.j.forca * 0.35;
    const condicao = FISICOS_D.has(nome)
      ? 0.7 + 0.3 * (a.condicao / 100)
      : 0.9 + 0.1 * (a.condicao / 100);
    const time = this.times[a.lado];
    const ajuste =
      (time.dados.ajuste ?? 1) * time.forma * time.acomodacao * a.forma * (time.grito?.fator ?? 1);
    const machucado = a.est.lesionado ? NO_SACRIFICIO : 1;
    const valor = limitar(base * a.fator * condicao * ajuste * machucado, 1, 100);
    a.efetivosD[nome] = valor;
    return valor;
  }

  /** Frieza: a da carreira (ou cravada), senão o traço do jogador. */
  private friezaDe(a: Atleta): number {
    this.lidos?.add("frieza");
    return a.j.frieza ?? a.d.frieza ?? frieza(a.j.id);
  }

  /**
   * Sub-atributos lidos na partida (só quando pedido, para o teste que garante que todo
   * sub-atributo tem efeito).
   */
  private lidos: Set<Detalhe> | null = null;
  registrarLeituras(): Set<Detalhe> {
    this.lidos = new Set();
    return this.lidos;
  }

  /** A nota de cobrança com a condição, a forma e o ajuste do dia (como os atributos). */
  private cobranca(a: Atleta, tipo: TipoDeCobranca): number {
    // Nota cravada pela planilha ou pelo editor, quando houver.
    const cravada =
      tipo === "faltas"
        ? a.j.detalhes?.cobrancaDeFalta
        : tipo === "penaltis"
          ? a.j.detalhes?.batidaDePenalti
          : undefined;
    const base = cravada ?? notaDeCobranca(a.j, tipo);
    const condicao = 0.9 + 0.1 * (a.condicao / 100);
    const time = this.times[a.lado];
    const ajuste =
      (time.dados.ajuste ?? 1) * time.forma * time.acomodacao * a.forma * (time.grito?.fator ?? 1);
    const machucado = a.est.lesionado ? NO_SACRIFICIO : 1;
    return limitar(base * a.fator * condicao * ajuste * machucado, 1, 100);
  }

  /** Esquece os atributos guardados (a condição ou a vaga mudou). */
  private renovar(a: Atleta): void {
    a.efetivosD = {};
    a.velocidade = 0;
  }

  private velocidadeMaxima(a: Atleta): number {
    // Velocidade máxima pelo pique; a aceleração decide o arranque (embalo, em movimentar).
    if (!a.velocidade)
      a.velocidade =
        ((4.2 + 3.3 * (this.sub(a, "pique") / 100)) * (1 + 0.01 * this.nivelEsp(a, "velocista"))) /
        this.escala;
    return a.velocidade;
  }

  /** Fôlego de base (decide o quanto cansa correndo). */
  private folegoDe(a: Atleta): number {
    this.lidos?.add("folego");
    return a.d.folego ?? a.resistencia;
  }

  /** Recuperação de base (quanto volta no intervalo). */
  private recuperacaoDe(a: Atleta): number {
    this.lidos?.add("recuperacao");
    return a.d.recuperacao ?? 50;
  }

  /** Segundos perdidos para arrancar parado: quem tem aceleração alta sai na frente. */
  private arranque(a: Atleta): number {
    // Explosão: até 30% menos tempo para arrancar no ouro (poucos centésimos, sem turbo).
    return 0.4 * (1 - this.sub(a, "aceleracao") / 100) * (1 - 0.1 * this.nivelEsp(a, "explosao"));
  }

  // ---------------------------------------------------------------- especialidades

  /**
   * Nível da especialidade no lance (0 a 3): o do jogador menos o da melhor especialidade do
   * adversário direto que anula esta.
   */
  private nivelEsp(
    a: Atleta,
    e: Especialidade,
    contra?: Atleta | null,
    /** Guardar para a tela (só quando o valor entra no lance, não na escolha da jogada). */
    noLance = false,
  ): number {
    const n = a.esp[e] ?? 0;
    if (!n) return 0;
    this.lidosEsp?.add(e);
    let tira = 0;
    if (contra)
      for (const x of DADOS_ESPECIALIDADE[e].anuladaPor) tira = Math.max(tira, contra.esp[x] ?? 0);
    const nivel = Math.max(0, n - tira);
    // Guarda a especialidade mais forte de cada um no lance (só nas ações, não na corrida).
    if (noLance && this.emAcao && nivel > 0) {
      const atual = this.espDoLance.get(a.j.id);
      if (!atual || nivel >= atual.nivel) this.espDoLance.set(a.j.id, { nome: e, nivel });
    }
    return nivel;
  }

  /**
   * Multiplicador do valor usado no lance: +4% por nível (uns 3 pontos de atributo). Com várias
   * especialidades para o mesmo lance, vale só a mais forte.
   */
  private esp(
    a: Atleta,
    es: Especialidade | readonly Especialidade[],
    contra?: Atleta | null,
  ): number {
    let n = 0;
    for (const e of typeof es === "string" ? [es] : es)
      n = Math.max(n, this.nivelEsp(a, e, contra, true));
    return 1 + ESP_POR_NIVEL * n;
  }

  /** Puxada na decisão: a jogada da especialidade fica 10% mais provável por nível. */
  private puxa(a: Atleta, e: Especialidade): number {
    return 1 + PUXADA_POR_NIVEL * this.nivelEsp(a, e);
  }

  /** O adversário mais perto de um ponto (para saber quem responde a uma especialidade). */
  private maisPertoDe(lista: readonly Atleta[], p: Ponto, semGoleiro = true): Atleta | null {
    let melhor: Atleta | null = null;
    let menor = Infinity;
    for (const o of lista) {
      if (semGoleiro && o.vaga === 0) continue;
      const d = distancia(o.pos, p);
      if (d < menor) {
        menor = d;
        melhor = o;
      }
    }
    return melhor;
  }

  /** Especialidades que pesaram nas ações deste segundo, por id de jogador. */
  private espDoLance = new Map<string, { nome: Especialidade; nivel: number }>();
  private emAcao = false;

  /** Especialidades que fizeram efeito na partida (para o teste que garante que todas pesam). */
  private lidosEsp: Set<Especialidade> | null = null;
  registrarEspecialidades(): Set<Especialidade> {
    this.lidosEsp = new Set();
    return this.lidosEsp;
  }

  /** Jogo aéreo: impulsão, tempo de bola e força no corpo a corpo. */
  private aereo(a: Atleta): number {
    return (
      0.4 * this.sub(a, "impulsao") +
      0.35 * this.sub(a, "tempoDeBola") +
      0.25 * this.sub(a, "forca")
    );
  }

  private readonly cacheEmCampo: Record<LadoCampo, Atleta[] | null> = { casa: null, fora: null };

  /** Quem está em campo (lista guardada; muda só em trocas, expulsões e lesões). */
  private emCampoDe(lado: LadoCampo): Atleta[] {
    let lista = this.cacheEmCampo[lado];
    if (!lista) {
      lista = this.times[lado].vagas.filter((a): a is Atleta => a !== null);
      this.cacheEmCampo[lado] = lista;
    }
    return lista;
  }

  private goleiroDe(lado: LadoCampo): Atleta | null {
    return this.times[lado].vagas[0] ?? null;
  }

  // ---------------------------------------------------------------- movimento

  private movimentar(): void {
    // Quem pressiona: os mais próximos da bola no time sem a bola (busca linear, sem ordenar).
    const defensor = this.times[outro(this.posse)];
    const bolaNoQuadro = noQuadro(this.bola, !this.paraDireita(defensor.lado));
    // O goleiro só sai da linha quando o atacante está cara a cara, perto do gol (pedido do dono,
    // 14/12): antes ele pressionava como zagueiro em qualquer bola na área.
    const caraACara =
      naArea(bolaNoQuadro) &&
      Math.hypot(bolaNoQuadro.x - COMPRIMENTO, bolaNoQuadro.y - MEIO_Y) < 13;
    // Quantos vão na bola: a pressão escolhida; logo depois de perder a bola, a transição manda
    // (pressionar na hora ou recompor); o bloco alto aperta no campo do adversário e o bloco
    // baixo só sai para pressionar perto do próprio gol.
    const pd = defensor.perfil;
    const bolaDoDefensor = noQuadro(this.bola, this.paraDireita(defensor.lado)).x;
    let quantos = pd.naBola;
    if (this.emTransicao() && pd.aoPerder === 1) quantos = 3;
    else if (this.emTransicao() && pd.aoPerder === -1) quantos = 1;
    else if (pd.pressionaNoAlto && bolaDoDefensor > MEIO_X) quantos = Math.min(3, quantos + 1);
    else if (pd.esperaNoCampo && bolaDoDefensor > 65) quantos = 1;
    // Especiais sem a bola: dobra nas pontas (bola aberta no próprio campo) e pressão no goleiro.
    const bolaY = noQuadro(this.bola, this.paraDireita(defensor.lado)).y;
    if (pd.especial.has("dobra-nas-pontas") && bolaDoDefensor < 60 && Math.abs(bolaY - MEIO_Y) > 18)
      quantos = Math.min(3, quantos + 1);
    if (pd.especial.has("pressionar-goleiro") && this.dono?.vaga === 0)
      quantos = Math.max(quantos, 2);
    let p3: Atleta | null = null;
    let d3 = Infinity;
    let p1: Atleta | null = null;
    let p2: Atleta | null = null;
    let d1 = Infinity;
    let d2 = Infinity;
    for (const a of this.emCampoDe(defensor.lado)) {
      if (a.vaga === 0 && !caraACara) continue;
      // Pressionar mais (ou segurar a posição) muda quem vai na bola.
      const d =
        distancia(a.pos, this.bola) * (a.ind.pressao === 1 ? 0.7 : a.ind.pressao === -1 ? 1.6 : 1);
      if (d < d1) {
        p3 = p2;
        d3 = d2;
        p2 = p1;
        d2 = d1;
        p1 = a;
        d1 = d;
      } else if (d < d2) {
        p3 = p2;
        d3 = d2;
        p2 = a;
        d2 = d;
      } else if (d < d3) {
        p3 = a;
        d3 = d;
      }
    }
    if (quantos < 2) p2 = null;
    // O terceiro só vai se estiver perto: contrapressão de verdade, não o time inteiro correndo.
    if (quantos < 3 || d3 > 18) p3 = null;

    for (const lado of LADOS_CAMPO) {
      const time = this.times[lado];
      const direita = this.paraDireita(lado);
      const bx = direita ? this.bola.x : COMPRIMENTO - this.bola.x;
      const by = direita ? this.bola.y : LARGURA - this.bola.y;
      const atacando = this.posse === lado;
      const perfil = time.perfil;
      const transicao = this.emTransicao();
      let avancoBase = atacando ? perfil.avancoAtacando : perfil.avancoDefendendo;
      // Transição: quem acabou de recuperar e sai no contra-ataque sobe mais; quem acabou de
      // perder e recompõe volta mais; quem pressiona na hora não recua.
      if (transicao && atacando && perfil.aoRecuperar === 1) avancoBase += 3;
      if (transicao && !atacando && perfil.aoPerder === -1) avancoBase -= 4;
      if (transicao && !atacando && perfil.aoPerder === 1) avancoBase += 3;
      const kMarcacao = perfil.colado;
      // Correr mais (bloco alto, ritmo, pressão) cobra fôlego: o time cansa mais rápido.
      // Trocar de forma a cada posse também cansa.
      const desgaste = perfil.desgaste * (time.tatica.formacaoSemBola ? 1.1 : 1);
      const golX = direita ? 0 : COMPRIMENTO;
      const adversarios = atacando ? null : this.emCampoDe(outro(lado));
      // Linha de impedimento: o penúltimo adversário (contando o goleiro), no quadro de ataque.
      let linhaImpedimento = COMPRIMENTO;
      if (atacando && this.comImpedimento) {
        let primeiro = 0;
        let segundo = 0;
        for (const o of this.emCampoDe(outro(lado))) {
          const ox = direita ? o.pos.x : COMPRIMENTO - o.pos.x;
          if (ox > primeiro) {
            segundo = primeiro;
            primeiro = ox;
          } else if (ox > segundo) segundo = ox;
        }
        linhaImpedimento = Math.max(segundo, bx, MEIO_X);
      }

      for (const a of this.emCampoDe(lado)) {
        let tx: number;
        let ty: number;
        let correndo = false;
        if (a === this.dono) {
          if (this.conducao) {
            tx = this.conducao.x;
            ty = this.conducao.y;
            correndo = true;
          } else {
            // Dominou e está decidindo: segue com a bola no passo, para a frente e para longe de
            // quem chega (antes ficava parado esperando a marcação). Parado só nos reinícios, com
            // a bola nas mãos do goleiro e no tempo de dominar (o primeiro segundo).
            if (
              a.vaga === 0 ||
              this.maos ||
              this.parada ||
              this.penaltiPendente ||
              this.t < this.semConduzirAte ||
              this.t - this.recebeuEm < 1
            )
              continue;
            const alvo = this.carregando(a, direita);
            if (!alvo) continue;
            tx = alvo.x;
            ty = alvo.y;
          }
        } else if (
          a === p1 ||
          a === p2 ||
          a === p3 ||
          (!this.dono && distancia(a.pos, this.bola) < 15)
        ) {
          tx = this.bola.x;
          ty = this.bola.y;
          correndo = true;
        } else {
          // Vaga deslocada pela bola e pela fase, no quadro de ataque do time. Sem a bola, a forma
          // sem a bola (se o técnico escolheu uma).
          // A troca de forma leva tempo: nos 6 segundos depois de recuperar, o time ainda está na
          // forma de defesa (o contra-ataque sai mais lento); nos 4 depois de perder, ainda na de
          // ataque (fica exposto).
          const desde = this.t - this.trocaDePosseEm;
          const semBola = (atacando ? desde <= 6 : desde > 4) ? this.vagasSemBola(time) : null;
          const vaga = (semBola?.[a.vaga] ?? time.formacao[a.vaga]) as Vaga;
          const goleiro = vaga.posicao === "G";
          const comp = a.comp;
          let avanco = 0;
          if (!goleiro) {
            avanco = avancoBase;
            const aberto = Math.abs(vaga.y - MEIO_Y) > 15;
            if (atacando && perfil.setor === "laterais" && aberto) avanco += 4;
            if (atacando && perfil.setor === "meio" && !aberto) avanco += 3;
            // Lado preferido (no quadro de ataque, a esquerda fica no y alto).
            if (atacando && aberto && perfil.lado !== "os-dois") {
              const naEsquerda = vaga.y > MEIO_Y;
              if (naEsquerda === (perfil.lado === "esquerdo")) avanco += 2;
            }
            // Linha defensiva: zagueiros e laterais mais altos ou mais baixos que o resto.
            // O meio-campo acompanha em parte, para o time não abrir espaço entre as linhas.
            if (vaga.posicao === "Z" || vaga.posicao === "L") avanco += perfil.linha;
            else if (vaga.posicao === "M") avanco += perfil.linha * 0.6;
          }
          // A função mexe no posicionamento: o volante segura, o ala sobe, o meia-armador
          // espera o contra-ataque mais à frente.
          if (atacando) avanco += comp.avanco + (bx > 65 ? comp.avancoFinal : 0);
          // Coletivo (17m): com menos gente, todo mundo sobe junto para atacar.
          if (atacando && !goleiro && vaga.posicao !== "A") avanco += this.subidaDoColetivo;
          else avanco += comp.defesa;
          // Recua menos do que avança: a linha de defesa não se enterra na área com a bola no
          // meio-campo; só desce de vez quando a bola chega perto do gol.
          const recuo = bx < MEIO_X ? 0.85 : 1;
          let x = vaga.x + (bx - MEIO_X) * (ACOMPANHA[vaga.posicao] ?? 0.5) * recuo + avanco;
          let y = vaga.y + (by - MEIO_Y) * (goleiro ? 0.15 : 0.35);
          // Largura com a bola: os abertos abrem mais (ou fecham).
          if (atacando && !goleiro && Math.abs(vaga.y - MEIO_Y) > 8)
            y += Math.sign(vaga.y - MEIO_Y) * perfil.largura;
          // Sem a bola, o bloco desliza para o lado da bola; fechar o meio aperta, fechar as
          // pontas segura os abertos no lado deles.
          if (!atacando && !goleiro) {
            y += (by - y) * 0.12;
            y += (MEIO_Y - y) * (perfil.fecharMeio - 0.12);
          }
          // Instruções especiais com a bola: laterais por dentro, ultrapassagem e toque curto.
          if (atacando && !goleiro && vaga.posicao === "L") {
            if (perfil.especial.has("laterais-por-dentro")) {
              y += (MEIO_Y - y) * 0.45;
              x -= 2;
            } else if (
              perfil.especial.has("ultrapassagem") &&
              bx > 55 &&
              Math.sign(by - MEIO_Y) === Math.sign(vaga.y - MEIO_Y)
            )
              x += 8;
          }
          if (atacando && !goleiro && perfil.especial.has("toque-curto")) {
            x += (bx - x) * 0.1;
            y += (by - y) * 0.15;
          }
          // Instruções individuais: aberto ou por dentro, mais atrás ou pisando na área, voltar ou
          // ficar na frente.
          if (atacando && !goleiro) {
            if (a.ind.posicao === 1)
              y += (Math.sign(vaga.y - MEIO_Y) || (a.j.lado === "E" ? 1 : -1)) * 9;
            else if (a.ind.posicao === -1) y += (MEIO_Y - y) * 0.55;
            if (a.ind.avanco) x += a.ind.avanco * 5;
            if (a.ind.avanco === 1 && bx > 72) x = Math.max(x, Math.min(bx + 6, 91));
          }
          if (!atacando && !goleiro && a.ind.voltar === false) x = Math.max(x, 66);
          // Três na frente: os atacantes mais adiantados não voltam, esperando o contra-ataque.
          if (!atacando && perfil.especial.has("tres-na-frente") && vaga.posicao === "A")
            x = Math.max(x, 62 - (avancoBase - perfil.avancoDefendendo));
          // Atacando, o ponta abre e o ponta invertido (ou o meia por dentro) fecha para o meio.
          if (atacando && comp.largura && bx > 50) {
            const lado = vaga.y < MEIO_Y ? -1 : 1;
            y += lado * comp.largura;
          }
          const linhaMinima = vaga.posicao === "Z" || vaga.posicao === "L" ? (bx < 20 ? 5 : 8) : 3;
          x = goleiro ? limitar(x, 1, comp.avanco > 0 ? 28 : 20) : limitar(x, linhaMinima, 101);
          // Chegada de trás: com o ataque no terço final, quem tem a função de chegar passa da
          // bola e entra na área (é de onde saem os gols de meio-campista).
          if (atacando && comp.chegada && bx > 72) x = Math.max(x, Math.min(bx + 6, 91));
          // Atacando, ninguém espera a bola em impedimento: fica na linha do penúltimo defensor.
          // Quem joga no limite arrisca (e às vezes passa: impedimento); o falso 9 sai da área.
          if (atacando && !goleiro) {
            x = Math.min(x, linhaImpedimento + (comp.linha ? 1.2 : -0.5));
            if (comp.recua) x = Math.min(x, linhaImpedimento - comp.recua);
          }
          y = limitar(y, 2, LARGURA - 2);
          tx = direita ? x : COMPRIMENTO - x;
          ty = direita ? y : LARGURA - y;
          // Marcação: encosta no adversário mais perto da zona, entre ele e o gol.
          if (adversarios && !goleiro) {
            // Quem marcar é revisto a cada 3 segundos; a posição do marcado, a cada segundo.
            let perto = a.marcado;
            const craque = this.craqueMarcado(time, a);
            if (craque) perto = craque;
            else if (this.t % 3 === 0 || (perto && !perto.emCampo)) {
              perto = null;
              let menor = 14 * 14;
              for (const o of adversarios) {
                const dx = o.pos.x - tx;
                const dy = o.pos.y - ty;
                const d2o = dx * dx + dy * dy;
                if (d2o < menor) {
                  menor = d2o;
                  perto = o;
                }
              }
              a.marcado = perto;
            }
            if (perto) {
              const gx = golX - perto.pos.x;
              const gy = MEIO_Y - perto.pos.y;
              const dg = Math.sqrt(gx * gx + gy * gy) || 1;
              const mx = perto.pos.x + (gx / dg) * 1.5;
              const my = perto.pos.y + (gy / dg) * 1.5;
              // Perto do próprio gol, o bloco baixo e a linha recuada marcam encaixado: é o que
              // compensa entregar o campo.
              const encaixe =
                (bx < MEIO_X
                  ? (perfil.esperaNoCampo ? 0.1 : 0) +
                    (perfil.linha < 0 && (vaga.posicao === "Z" || vaga.posicao === "L") ? 0.15 : 0)
                  : 0) + (transicao && perfil.aoPerder === -1 ? 0.1 : 0);
              const k = craque ? 0.9 : Math.min(0.95, kMarcacao + encaixe);
              tx += (mx - tx) * k;
              ty += (my - ty) * k;
            }
          }
        }
        // Pênalti esperando a cobrança: a regra manda todo mundo para fora da área, atrás da marca
        // e a 9,15 m dela; o goleiro de quem defende fica na linha do gol.
        if (this.penaltiPendente && a !== this.penaltiPendente) {
          const alvo = this.lugarNoPenalti(a, { x: tx, y: ty });
          tx = alvo.x;
          ty = alvo.y;
        } else if (this.parada && a !== this.parada.batedor) {
          const alvo = this.lugarNaParada(a, { x: tx, y: ty });
          tx = alvo.x;
          ty = alvo.y;
        }
        const dx = tx - a.pos.x;
        const dy = ty - a.pos.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        // Fora do lance, ajusta a posição trotando e só quando está longe da vaga (no pênalti, vai
        // até o lugar certo).
        if (d < 0.05 || (!correndo && !this.penaltiPendente && !this.parada && d < 1.5)) {
          a.condicao = Math.min(100, a.condicao + 0.004);
          continue;
        }
        const maxima = this.velocidadeMaxima(a);
        const disparando = correndo || d > 12;
        // Embalo: quem estava parado arranca mais devagar; a aceleração decide em quantos
        // segundos chega ao pique.
        a.embalo = disparando
          ? Math.min(
              1,
              a.embalo +
                (0.15 + 0.25 * (this.sub(a, "aceleracao") / 100)) *
                  (1 + 0.027 * this.nivelEsp(a, "explosao")),
            )
          : Math.max(0.3, a.embalo - 0.3);
        const velocidade = disparando
          ? maxima * (0.75 + 0.25 * a.embalo)
          : Math.min(d, maxima * 0.3);
        const passo = Math.min(d, velocidade);
        a.pos.x += (dx / d) * passo;
        a.pos.y += (dy / d) * passo;
        a.est.distancia += passo * this.escala;
        // Cansaço: correr cansa mais quem tem pouca resistência.
        a.condicao = Math.max(
          0,
          a.condicao -
            passo *
              this.escala *
              0.0046 *
              desgaste *
              a.comp.desgaste *
              (1.55 - this.folegoDe(a) / 100) *
              (1 - 0.04 * this.nivelEsp(a, "incansavel")) -
            0.0006,
        );
      }
      // Altura da linha (zagueiros e laterais), a cada 5 segundos de bola rolando.
      if (this.t % 5 === 0) {
        let soma = 0;
        let n = 0;
        for (const a of this.emCampoDe(lado)) {
          const p = time.formacao[a.vaga]?.posicao;
          if (p !== "Z" && p !== "L") continue;
          soma += noQuadro(a.pos, direita).x;
          n++;
        }
        if (n) {
          time.somaDaLinha += soma / n;
          time.amostrasDaLinha++;
        }
      }
    }
    if (this.dono) {
      this.bola = { x: this.dono.pos.x, y: this.dono.pos.y };
      if (this.conducao && distancia(this.dono.pos, this.conducao) < 0.5) this.conducao = null;
    }
  }

  // ---------------------------------------------------------------- reinícios

  private saidaDeBola(lado: LadoCampo): void {
    this.parada = null;
    this.trocaNaParadaEm = this.t + 1;
    this.semConduzirAte = this.t + 3;
    this.bola = { x: MEIO_X, y: MEIO_Y };
    for (const time of Object.values(this.times))
      for (const a of this.emCampoDe(time.lado)) {
        const ancora = this.ancoraDeSaida(a, time);
        a.pos = ancora;
      }
    const batedor =
      this.emCampoDe(lado)
        .filter((a) => a.vaga !== 0)
        .sort((a, b) => distancia(a.pos, this.bola) - distancia(b.pos, this.bola))[0] ?? null;
    this.posse = lado;
    this.darBola(batedor, false);
    if (batedor) batedor.pos = { ...this.bola };
    this.conducao = null;
    this.ultimoPasse = null;
    this.acaoEm = this.t + 2;
  }

  /**
   * Para onde vai quem dominou e está decidindo: uns 3 m à frente, puxando para longe do
   * adversário mais perto (sem sair do campo).
   */
  private carregando(dono: Atleta, direita: boolean): Ponto | null {
    // Com adversário por perto, segura a bola (protege) e não foge: quem decide a disputa é o
    // motor, na hora da ação. Com espaço, avança devagar para o campo livre.
    let dPerto = Infinity;
    for (const o of this.emCampoDe(outro(dono.lado)))
      dPerto = Math.min(dPerto, distancia(o.pos, dono.pos));
    if (dPerto < ESPACO_PARA_CONDUZIR / this.escala) return null;
    const q = noQuadro(dono.pos, direita);
    const alvo = {
      x: limitar(q.x + 3, 2, COMPRIMENTO - 2),
      y: limitar(q.y + (MEIO_Y - q.y) * 0.05, 2, LARGURA - 2),
    };
    return noQuadro(alvo, direita);
  }

  /** Posição na saída de bola: a vaga recuada para o próprio campo. */
  private ancoraDeSaida(a: Atleta, time: Time): Ponto {
    const vaga = time.formacao[a.vaga] as Vaga;
    const x = vaga.posicao === "G" ? vaga.x : Math.min(MEIO_X - 1, vaga.x * 0.85);
    return noQuadro({ x, y: vaga.y }, this.paraDireita(time.lado));
  }

  /**
   * Passa a bola para alguém. `jogada` diz se foi no jogo corrido (desarme, interceptação, bola
   * dividida) e não numa reposição: só aí a recuperação conta para as estatísticas.
   */
  private darBola(a: Atleta | null, jogada = true): void {
    if (jogada) this.parada = null;
    const doAdversario = !!a && a.lado !== this.posse;
    this.dono = a;
    this.conducao = null;
    this.recebeuEm = this.t;
    if (jogada) this.semConduzirAte = 0;
    this.maos =
      !!a &&
      jogada &&
      doAdversario &&
      a.vaga === 0 &&
      naArea(noQuadro(a.pos, !this.paraDireita(a.lado)));
    if (a) {
      if (a.lado !== this.posse) {
        this.trocaDePosseEm = this.t;
        if (jogada && noQuadro(a.pos, this.paraDireita(a.lado)).x > MEIO_X)
          this.times[a.lado].est.recuperacoesNoAtaque =
            (this.times[a.lado].est.recuperacoesNoAtaque ?? 0) + 1;
      }
      this.posse = a.lado;
      this.bola = { ...a.pos };
    }
  }

  /** Primeiros segundos depois de a posse mudar: vale a ordem de transição de cada time. */
  private emTransicao(): boolean {
    return this.t - this.trocaDePosseEm <= SEGUNDOS_DE_TRANSICAO;
  }

  /**
   * Bola para o adversário mais perto de um ponto (lateral, tiro livre, rebatida). Lateral e falta
   * esperam a cobrança com os adversários na distância da regra.
   */
  private bolaPara(
    lado: LadoCampo,
    ponto: Ponto,
    pausa = 3,
    tipo: "falta" | "lateral" | null = null,
  ): void {
    const alvo = {
      x: limitar(ponto.x, 0.5, COMPRIMENTO - 0.5),
      y: limitar(ponto.y, 0.5, LARGURA - 0.5),
    };
    const atleta =
      [...this.emCampoDe(lado)].sort(
        (a, b) => distancia(a.pos, alvo) - distancia(b.pos, alvo),
      )[0] ?? null;
    if (atleta) atleta.pos = { ...alvo };
    this.darBola(atleta, false);
    this.semConduzirAte = this.t + pausa + 1;
    this.bola = alvo;
    this.ultimoPasse = null;
    this.acaoEm = this.t + pausa;
    if (tipo && atleta) this.armarParada(tipo, lado, atleta, alvo, pausa);
  }

  private tiroDeMeta(lado: LadoCampo): void {
    const goleiro = this.goleiroDe(lado);
    const ponto = noQuadro({ x: 5.5, y: MEIO_Y }, this.paraDireita(lado));
    if (goleiro) {
      goleiro.pos = ponto;
      this.darBola(goleiro, false);
      this.semConduzirAte = this.t + 7;
      this.acaoEm = this.t + 6;
      this.ultimoPasse = null;
      this.armarParada("tiro-de-meta", lado, goleiro, ponto, ESPERA_DA_PARADA["tiro-de-meta"]);
    } else this.bolaPara(lado, ponto, 6);
  }

  /** Bola solta: fica com quem chegar primeiro. */
  private bolaSolta(ponto: Ponto): void {
    this.dono = null;
    this.conducao = null;
    this.bola = {
      x: limitar(ponto.x, 0.5, COMPRIMENTO - 0.5),
      y: limitar(ponto.y, 0.5, LARGURA - 0.5),
    };
    this.acaoEm = this.t + 1;
  }

  private disputarBolaSolta(): void {
    const todos = [...this.emCampoDe("casa"), ...this.emCampoDe("fora")];
    let melhor: Atleta | null = null;
    let melhorTempo = Infinity;
    for (const a of todos) {
      // Bola solta: chega antes quem é rápido de pernas e de cabeça (reação) e arranca bem.
      const tempo =
        distancia(a.pos, this.bola) / this.velocidadeMaxima(a) +
        this.arranque(a) * 0.4 +
        0.25 * (1 - this.sub(a, "reacao") / 100) +
        this.rng.float(0, 0.6);
      if (tempo < melhorTempo) {
        melhorTempo = tempo;
        melhor = a;
      }
    }
    if (!melhor) return;
    if (melhorTempo > 1.5) {
      this.acaoEm = this.t + 1;
      return;
    }
    melhor.pos = { ...this.bola };
    this.darBola(melhor);
    this.acaoEm = this.t + 1;
  }

  // ---------------------------------------------------------------- decisão

  private agir(): void {
    if (this.cobrarPenaltiPendente()) return;
    if (this.cobrarParada()) return;
    if (!this.dono) {
      this.disputarBolaSolta();
      return;
    }
    const dono = this.dono;
    const time = this.times[dono.lado];
    const direita = this.paraDireita(dono.lado);
    const q = noQuadro(dono.pos, direita);
    const d = distanciaAoGol(q);
    const adversarios = this.emCampoDe(outro(dono.lado));
    const pertos = adversarios.filter((a) => distancia(a.pos, dono.pos) < 4).length;
    const maisPerto = Math.min(...adversarios.map((a) => distancia(a.pos, dono.pos)), 99);
    const perfil = time.perfil;
    // Logo depois de recuperar: contra-ataque acelera, segurar toca a bola.
    const recuperou = this.emTransicao() ? perfil.aoRecuperar : 0;

    if (dono.vaga === 0) {
      this.passar(dono, q, pertos);
      return;
    }
    // Sob pressão, o marcador pode dar o bote antes da jogada.
    if (pertos > 0 && this.faltaTatica(dono, q, adversarios)) return;
    if (pertos > 0 && this.bote(dono, adversarios)) return;

    const fin = this.sub(dono, "finalizacao");
    const longe = 0.6 * this.sub(dono, "chuteLonge") + 0.4 * this.sub(dono, "forcaDoChute");
    const cru = 0.7 * this.sub(dono, "cruzamento") + 0.3 * this.sub(dono, "efeito");
    const dri =
      0.45 * this.sub(dono, "drible") +
      0.3 * this.sub(dono, "agilidade") +
      0.25 * this.sub(dono, "controle");
    const vel = 0.5 * this.sub(dono, "aceleracao") + 0.5 * this.sub(dono, "pique");
    const angulo = Math.abs(q.y - MEIO_Y);

    // Os pesos usam o atributo comparado com a força do próprio jogador: decide o estilo
    // (quem finaliza bem chuta mais), sem fazer times fortes chutarem mais só por serem fortes.
    const nivel = Math.max(40, dono.j.forca);
    let wChute = 0;
    // Calibração com times reais (pedido do dono): menos chutes de pouca chance (de longe, de
    // ângulo ruim, sob pressão), o que deixa os números perto do futebol de verdade.
    // No campo reduzido, o chute "de longe" do quadro está a poucos metros de verdade: a faixa de
    // quem arrisca se alonga um pouco (a chance de gol continua a do quadro, com o gol menor).
    const dc = d * this.alcanceDoChute;
    if (dc <= 11) wChute = 1.45 * (fin / nivel);
    else if (dc <= 18) wChute = 0.36 * (fin / nivel);
    else if (dc <= 25) wChute = 0.11 * (longe / nivel) ** 2;
    else if (dc <= 32) wChute = 0.03 * (longe / nivel) ** 3;
    if (angulo > 18 && d < 20) wChute *= 0.25;
    // Quem tem a especialidade do lance arrisca mais nele.
    // Último terço: chutar de fora ou trabalhar até a área.
    if (d > 18) wChute *= perfil.chuteDeFora;
    // Instrução individual de chute de fora: manda até sobre a especialidade.
    const chuteDeFora = dono.ind.chuteDeFora ?? 0;
    if (d > 18) wChute *= chuteDeFora === -1 ? 0.45 : this.puxa(dono, "bomba");
    if (d > 18 && chuteDeFora === 1) wChute *= 1.8;
    else if (d > 14) wChute *= this.puxa(dono, "chuteColocado");
    // Livre na entrada da área, arrisca; cercado lá dentro, prefere servir quem chega.
    if (d > 16 && d <= 28 && maisPerto > 4) wChute *= 1.9;
    // Coletivo (17m): gol perto e jogo corrido, todo mundo finaliza mais.
    wChute *= this.chuteDoColetivo;
    if (d <= 16 && pertos >= 2) wChute *= 0.5;
    else if (d <= 16 && pertos === 1) wChute *= 0.75;

    let wCruz = 0;
    if (q.x > (perfil.especial.has("cruzar-cedo") ? 66 : 78) && angulo > 14)
      wCruz = 1.5 * (cru / nivel) * perfil.cruzamento * this.puxa(dono, "cruzamentoPreciso");

    const wDrible =
      (pertos > 0 || maisPerto < 3 ? 0.3 * (dri / nivel) ** 2 : 0.04 * (dri / nivel)) *
      this.puxa(dono, "drible") *
      perfil.drible *
      (dono.ind.drible === 1 ? 1.6 : dono.ind.drible === -1 ? 0.45 : 1);
    let wConduz =
      (maisPerto > 6 ? 1.8 * (vel / nivel) : 0.25) * this.puxa(dono, "conducao") * perfil.conducao;
    if (recuperou === 1) wConduz *= 1.3;
    if (q.x > 88) wConduz *= 0.4;
    // Ritmo lento toca de lado e segura a bola; rápido arrisca mais a condução.
    let wPasse = 2.6 + (pertos > 0 ? 1 : 0) + (q.x < 35 ? 1 : 0) + perfil.passeExtra;
    if (recuperou === -1) wPasse += 1;

    const comp = dono.comp;
    const opcoes = [
      { acao: "chute" as const, peso: wChute * 0.85 * comp.chute },
      { acao: "cruzamento" as const, peso: wCruz * comp.cruza },
      { acao: "drible" as const, peso: wDrible * comp.drible },
      { acao: "conducao" as const, peso: wConduz * comp.conduz },
      { acao: "passe" as const, peso: wPasse * comp.passe },
    ];
    const escolha = this.rng.weighted(opcoes, (o) => o.peso).acao;
    if (escolha === "chute") this.chutar(dono, "pe", pertos);
    else if (escolha === "cruzamento") this.cruzar(dono, false);
    else if (escolha === "drible") this.driblar(dono, q);
    else if (escolha === "conducao") this.conduzir(dono, q);
    else this.passar(dono, q, pertos);
  }

  // ---------------------------------------------------------------- ações

  private passar(dono: Atleta, q: Ponto, pertos: number): void {
    const time = this.times[dono.lado];
    const direita = this.paraDireita(dono.lado);
    const adversarios = this.emCampoDe(outro(dono.lado));
    const goleiro = dono.vaga === 0;
    // Visão: quem enxerga o jogo procura passes mais longe e lê melhor as linhas; no goleiro,
    // a reposição decide até onde ele põe a bola.
    const visao = goleiro ? this.sub(dono, "reposicao") : this.sub(dono, "visao");
    const alcance = goleiro
      ? (45 + 30 * (visao / 100)) * (1 + 0.05 * this.nivelEsp(dono, "goleiroArmador"))
      : 45 * (0.9 + 0.2 * (visao / 100));
    const leitura = 1.15 - 0.3 * (visao / 100);
    const perfil = time.perfil;
    const recuperou = this.emTransicao() ? perfil.aoRecuperar : 0;
    // Saída de bola: no próprio terço, a saída escolhida decide entre o curto e o longo.
    const saindo = q.x < 30;
    const pivo = perfil.especial.has("pivo") ? this.pivoDo(time) : null;

    const opcoes: Array<{
      c: Atleta;
      rq: Ponto;
      dist: number;
      linha: number;
      livre: number;
      nota: number;
    }> = [];
    for (const c of this.emCampoDe(dono.lado)) {
      if (c === dono) continue;
      const dist = distancia(dono.pos, c.pos);
      if (dist < 3 || dist > alcance) continue;
      let livre = 10;
      let linha = 6;
      for (const o of adversarios) {
        const dl = distancia(o.pos, c.pos);
        if (dl < livre) livre = dl;
        const ds = distanciaAoSegmento(o.pos, dono.pos, c.pos);
        if (ds < linha) linha = ds;
      }
      const rq = noQuadro(c.pos, direita);
      const avanco = rq.x - q.x;
      let nota =
        (0.5 + livre / 10) *
        (0.4 + linha / 6) *
        // No terço final, avançar pesa menos: o jogo roda para quem chega de trás.
        Math.exp(
          avanco /
            (perfil.escalaDoAvanco *
              (q.x > 70 ? 1.8 : 1) *
              (dono.ind.passe === 1 ? 0.7 : dono.ind.passe === -1 ? 1.35 : 1)),
        );
      if (avanco > 15) nota *= perfil.profundidade ** 0.8 * (recuperou === 1 ? 1.3 : 1);
      if (dist > 30)
        nota *=
          0.6 *
          this.puxa(dono, "lancador") *
          perfil.lancamento *
          (dono.ind.passe === 1 ? 1.5 : dono.ind.passe === -1 ? 0.5 : 1);
      // Instruções especiais: toque curto, pivô e inversão de jogo.
      if (perfil.especial.has("toque-curto")) nota *= dist < 15 ? 1.3 : dist > 30 ? 0.7 : 1;
      if (perfil.especial.has("pivo") && c === pivo && dist > 18 && rq.x > 55) nota *= 1.6;
      if (perfil.especial.has("inversao") && Math.abs(rq.y - q.y) > 28) nota *= 1.5;
      if (saindo) nota *= dist > 30 ? perfil.saidaLonga : dist < 25 ? perfil.saidaCurta : 1;
      // Setor e lado preferidos: o passe para lá vale mais.
      const aberto = Math.abs(rq.y - MEIO_Y) > 15;
      if (perfil.setor === "laterais" && aberto) nota *= 1.2;
      if (perfil.setor === "meio" && !aberto && rq.x > 40) nota *= 1.2;
      if (perfil.lado !== "os-dois" && Math.abs(rq.y - MEIO_Y) > 8)
        if (rq.y > MEIO_Y === (perfil.lado === "esquerdo")) nota *= 1.25;
      // Trabalhar até a área: no terço final, o passe que entra na área vale mais.
      if (perfil.trabalhaAteArea && q.x > 70 && naArea(rq)) nota *= 1.2;
      if (goleiro && c.vaga !== 0 && rq.x < 30) nota *= 1.3;
      // Passe para trás na linha de fundo: quem chega de frente para o gol, na marca do pênalti.
      if (q.x > 85 && rq.x > 80 && rq.x < q.x && Math.abs(rq.y - MEIO_Y) < 14 && livre > 3)
        nota *= 2.5;
      // Companheiro livre dentro da área: a assistência vale mais do que forçar o chute.
      if (q.x > 75 && naArea(rq) && livre > 4) nota *= 1.8;
      // Quem decide pesa o risco: passe arriscado só compensa se avança muito.
      const risco =
        (linha < 1.5 ? 0.2 : linha < 3 ? 0.06 : 0) + (livre < 1.5 ? 0.22 : livre < 3.5 ? 0.08 : 0);
      nota *=
        (1 - risco) **
        (perfil.expoenteDoRisco *
          (recuperou === -1 ? 1.2 : 1) *
          (dono.ind.passe === -1 ? 1.6 : dono.ind.passe === 1 ? 0.55 : 1) *
          leitura);
      // Goleiro (pedido do dono, 15/12): não repõe para quem está marcado perto da área nem com
      // adversário no caminho. Antes ele tocava curto, o passe era cortado na área e saía gol.
      if (goleiro && (linha < 2.5 || (livre < 7 && rq.x < 40))) continue;
      opcoes.push({ c, rq, dist, linha, livre, nota });
    }
    const profundidade = goleiro
      ? null
      : this.passeEmProfundidade(
          dono,
          q,
          direita,
          adversarios,
          perfil.profundidade *
            (perfil.especial.has("bola-nas-costas") ? 1.6 : 1) *
            (recuperou === 1 ? 1.5 : recuperou === -1 ? 0.5 : 1) *
            (saindo ? perfil.saidaLonga ** 0.5 : 1),
        );
    if (!opcoes.length && !profundidade) {
      // O goleiro não sai conduzindo: sem ninguém livre, dá o chutão.
      if (goleiro) this.chutao(dono, q);
      else this.conduzir(dono, q);
      return;
    }
    if (profundidade) {
      const pesoNormal = opcoes.reduce((soma, o) => soma + o.nota ** 2, 0);
      if (this.rng.chance(profundidade.nota ** 2 / (pesoNormal + profundidade.nota ** 2))) {
        this.lancarEmProfundidade(dono, profundidade);
        return;
      }
    }
    if (!opcoes.length) {
      if (goleiro) this.chutao(dono, q);
      else this.conduzir(dono, q);
      return;
    }
    const escolha = this.rng.weighted(opcoes, (o) => o.nota ** 2);
    // Passe curto até 20 m, longo a partir de 35 m, mistura no meio; goleiro usa a reposição.
    // No campo reduzido, conta a distância de verdade (o passe de 30 m do quadro é curto ali).
    const real = escolha.dist * this.escala;
    const peso = limitar((real - 20) / 15, 0, 1);
    // Especialidade do passe: lançamento longo, toque sob pressão ou a reposição do goleiro.
    const marcadorDoAlvo = this.maisPertoDe(adversarios, escolha.c.pos);
    const passe =
      (goleiro
        ? this.sub(dono, "reposicao")
        : (1 - peso) * this.sub(dono, "passeCurto") + peso * this.sub(dono, "passeLongo")) *
      (goleiro
        ? this.esp(dono, "goleiroArmador", marcadorDoAlvo)
        : escolha.dist > 30
          ? this.esp(dono, "lancador", marcadorDoAlvo)
          : pertos > 0
            ? this.esp(dono, "tabela", this.maisPertoDe(adversarios, dono.pos))
            : 1);
    time.est.passes++;
    dono.est.passes++;
    this.passeNoCampo(dono);

    // Impedimento: passe para frente, além do penúltimo defensor, no campo de ataque.
    if (this.comImpedimento && escolha.rq.x > q.x && escolha.rq.x > MEIO_X) {
      const linhas = adversarios.map((o) => noQuadro(o.pos, direita).x).sort((a, b) => b - a);
      const penultimo = linhas[1] ?? COMPRIMENTO;
      // Linha de impedimento armada: a defesa sobe junto e pega mais gente.
      const armada = this.times[outro(dono.lado)].perfil.especial.has("impedimento");
      if (escolha.rq.x > penultimo + (armada ? 0.3 : 1) && this.rng.chance(armada ? 0.9 : 0.8)) {
        time.est.impedimentos++;
        this.registrar("impedimento", {
          time: dono.lado,
          jogador: escolha.c.j.id,
          ...this.xy(escolha.c.pos),
        });
        this.bolaPara(outro(dono.lado), escolha.c.pos, 4, "falta");
        return;
      }
    }

    let chance =
      0.99 -
      0.004 * Math.max(0, real - 15) -
      (escolha.linha < 1.5 ? 0.15 : escolha.linha < 3 ? 0.04 : 0) -
      (escolha.livre < 1.5 ? 0.15 : escolha.livre < 3.5 ? 0.04 : 0) -
      (pertos > 0 ? 0.03 : 0) +
      (passe - this.marcacaoPerto(escolha.c, adversarios)) / 300 +
      // Toque para trás ou de lado para quem está livre quase nunca se perde; o passe curto
      // da tática de posse é mais seguro, o direto arrisca mais.
      (escolha.rq.x <= q.x && escolha.livre >= 3.5 ? 0.015 : 0) +
      (escolha.dist < 20 ? time.perfil.segurancaDoCurto : 0) +
      time.perfil.precisao +
      (saindo ? time.perfil.segurancaNaSaida : 0) -
      // Pressão alta do adversário: sair jogando lá atrás fica mais difícil.
      (saindo && this.times[outro(dono.lado)].perfil.pressionaNoAlto ? 0.035 : 0) -
      // Pressão no goleiro: o passe curto dele fica arriscado.
      (goleiro &&
      escolha.dist < 30 &&
      this.times[outro(dono.lado)].perfil.especial.has("pressionar-goleiro")
        ? 0.05
        : 0);
    chance = limitar(chance, 0.3, 0.985);
    const duracao = Math.max(1, Math.round(real / 16));

    const certo = this.rng.chance(chance);
    this.gravarPasse(dono, escolha.c, escolha.c.pos, certo);
    if (certo) {
      time.est.passesCertos++;
      dono.est.passesCertos++;
      this.ultimoPasse = { de: dono, t: this.t };
      escolha.c.pos = { ...escolha.c.pos };
      // Domínio sob pressão: com marcador colado, quem domina mal pode perder a bola.
      const dominio =
        (0.7 * this.sub(escolha.c, "controle") + 0.3 * this.sub(escolha.c, "reacao")) *
        this.esp(escolha.c, "dominio", marcadorDoAlvo);
      if (
        escolha.livre < 1.8 &&
        this.rng.chance(limitar(0.12 * (1.4 - dominio / 100), 0.02, 0.15))
      ) {
        const ladrao = [...adversarios].sort(
          (a, b) => distancia(a.pos, escolha.c.pos) - distancia(b.pos, escolha.c.pos),
        )[0];
        if (ladrao) {
          this.times[ladrao.lado].est.desarmes++;
          this.acaoDefensiva(ladrao);
          ladrao.est.desarmes++;
          this.darBola(ladrao);
          this.ultimoPasse = null;
          this.acaoEm = this.t + duracao + 1;
          return;
        }
      }
      this.darBola(escolha.c);
      // Tempo de dominar e olhar o jogo antes da próxima ação (quem domina bem ganha um tempo).
      this.acaoEm = this.t + duracao + this.rng.int(3, 5) - (dominio >= 75 ? 1 : 0);
      return;
    }
    // Passe errado: interceptado por quem corta a linha, ou sai pela lateral.
    const cortador = [...adversarios].sort(
      (a, b) =>
        distanciaAoSegmento(a.pos, dono.pos, escolha.c.pos) -
        distanciaAoSegmento(b.pos, dono.pos, escolha.c.pos),
    )[0];
    if (
      cortador &&
      this.rng.chance(
        limitar(
          0.6 +
            0.3 *
              ((this.sub(cortador, "interceptacao") * this.esp(cortador, "interceptacao", dono)) /
                100),
          0.6,
          0.92,
        ),
      )
    ) {
      this.times[cortador.lado].est.interceptacoes++;
      this.acaoDefensiva(cortador);
      cortador.est.interceptacoes++;
      this.darBola(cortador);
      this.ultimoPasse = null;
      this.acaoEm = this.t + duracao;
      return;
    }
    const fora = { x: escolha.c.pos.x, y: escolha.c.pos.y < MEIO_Y ? 0.5 : LARGURA - 0.5 };
    this.bolaPara(outro(dono.lado), fora, 5, "lateral");
  }

  /**
   * Passe em profundidade: bola no espaço atrás da linha de defesa para quem chega correndo.
   * Só existe se houver espaço entre a linha e o goleiro: contra linha alta é a arma do
   * contra-ataque; contra time fechado lá atrás, quase não aparece.
   */
  private passeEmProfundidade(
    dono: Atleta,
    q: Ponto,
    direita: boolean,
    adversarios: readonly Atleta[],
    /** Quanto a tática puxa para o passe em profundidade (1 = normal). */
    vontade: number,
  ): { alvo: Ponto; nota: number; receptor: Atleta; distancia: number } | null {
    let primeiro = 0;
    let segundo = 0;
    for (const o of adversarios) {
      const ox = noQuadro(o.pos, direita).x;
      if (ox > primeiro) {
        segundo = primeiro;
        primeiro = ox;
      } else if (ox > segundo) segundo = ox;
    }
    const goleiro = this.goleiroDe(outro(dono.lado));
    const goleiroX = goleiro ? noQuadro(goleiro.pos, direita).x : COMPRIMENTO;
    const espaco = goleiroX - segundo;
    if (espaco < 12) return null;
    let melhor: { alvo: Ponto; nota: number; receptor: Atleta; distancia: number } | null = null;
    for (const c of this.emCampoDe(dono.lado)) {
      const familia = c.papel ? DADOS_FUNCAO[c.papel.funcao].familia : c.j.posicao;
      if (c === dono || c.vaga === 0 || familia === "Z" || familia === "G") continue;
      const rq = noQuadro(c.pos, direita);
      if (rq.x < q.x + 4 || rq.x < segundo - 6) continue;
      const alvoQ = {
        x: Math.min(goleiroX - 4, segundo + Math.min(16, espaco * 0.55)),
        y: rq.y + (MEIO_Y - rq.y) * 0.2,
      };
      const alvo = noQuadro(alvoQ, direita);
      const dist = distancia(dono.pos, alvo);
      if (dist > 50 || dist < 10) continue;
      const tempoReceptor = distancia(c.pos, alvo) / this.velocidadeMaxima(c) + this.arranque(c);
      let tempoDefesa = Infinity;
      for (const o of adversarios) {
        // Linha adiantada demora mais a virar e correr para trás; recuada já está lá.
        const t =
          distancia(o.pos, alvo) / this.velocidadeMaxima(o) +
          this.arranque(o) +
          this.times[o.lado].perfil.viradaDaLinha;
        if (t < tempoDefesa) tempoDefesa = t;
      }
      const vantagem = tempoDefesa - tempoReceptor;
      if (vantagem < -0.3) continue;
      let nota =
        1.2 *
        Math.exp((alvoQ.x - q.x) / 26) *
        (0.5 + Math.min(vantagem, 2) / 2.5) *
        dono.comp.profundidade *
        c.comp.alvoProfundidade *
        // Visão: o passe que ninguém vê.
        (0.8 + 0.4 * (this.sub(dono, "visao") / 100)) *
        this.puxa(dono, "enfiada");
      nota *= vontade;
      if (!melhor || nota > melhor.nota) melhor = { alvo, nota, receptor: c, distancia: dist };
    }
    return melhor;
  }

  /** Lança a bola no espaço: quem chegar primeiro (o atacante ou a defesa) fica com ela. */
  private lancarEmProfundidade(
    dono: Atleta,
    lance: { alvo: Ponto; receptor: Atleta; distancia: number },
  ): void {
    const time = this.times[dono.lado];
    time.est.passes++;
    dono.est.passes++;
    this.passeNoCampo(dono);
    const adversarios = this.emCampoDe(outro(dono.lado));
    const precisao = limitar(
      0.86 +
        ((0.7 * this.sub(dono, "passeLongo") + 0.3 * this.sub(dono, "visao")) *
          this.esp(dono, "enfiada", this.maisPertoDe(adversarios, lance.alvo)) -
          65) /
          220 -
        0.003 * Math.max(0, lance.distancia * this.escala - 25),
      0.5,
      0.97,
    );
    const direita = this.paraDireita(dono.lado);
    let alvo = lance.alvo;
    const certo = this.rng.chance(precisao);
    this.gravarPasse(dono, lance.receptor, lance.alvo, certo);
    if (!certo) {
      // Passou da conta: a bola corre para o goleiro ou para fora.
      const q = noQuadro(alvo, direita);
      alvo = noQuadro(
        { x: Math.min(COMPRIMENTO - 1, q.x + this.rng.float(8, 16)), y: q.y },
        direita,
      );
    } else {
      time.est.passesCertos++;
      dono.est.passesCertos++;
    }
    this.ultimoPasse = { de: dono, t: this.t };
    this.bolaSolta(alvo);
    this.acaoEm = this.t + Math.max(1, Math.round((lance.distancia * this.escala) / 18));
  }

  /**
   * Chutão do goleiro: a bola vai longe, para o meio-campo, e quem chegar primeiro fica com ela
   * (no alto, quem cabeceia melhor leva vantagem).
   */
  private chutao(goleiro: Atleta, q: Ponto): void {
    const direita = this.paraDireita(goleiro.lado);
    const time = this.times[goleiro.lado];
    const alcance = 45 + 20 * (this.sub(goleiro, "reposicao") / 100);
    const ponto = noQuadro(
      {
        x: Math.min(COMPRIMENTO - 25, q.x + this.rng.float(alcance - 10, alcance + 5)),
        y: this.rng.float(14, LARGURA - 14),
      },
      direita,
    );
    time.est.passes++;
    goleiro.est.passes++;
    this.passeNoCampo(goleiro);
    const nosso = this.maisPertoDe(this.emCampoDe(goleiro.lado), ponto);
    const deles = this.maisPertoDe(this.emCampoDe(outro(goleiro.lado)), ponto);
    const ganha =
      nosso &&
      (!deles ||
        this.rng.chance(
          limitar(
            0.5 +
              (this.aereo(nosso) - this.aereo(deles)) / 150 +
              (distancia(deles.pos, ponto) - distancia(nosso.pos, ponto)) / 40,
            0.2,
            0.8,
          ),
        ));
    const quem = ganha ? nosso : deles;
    this.gravarPasse(goleiro, quem ?? goleiro, ponto, !!ganha);
    this.ultimoPasse = null;
    const voo = Math.max(2, Math.round((distancia(goleiro.pos, ponto) * this.escala) / 22));
    if (quem) {
      if (ganha) {
        time.est.passesCertos++;
        goleiro.est.passesCertos++;
      }
      quem.pos = { ...ponto };
      this.darBola(quem);
      this.acaoEm = this.t + voo + 1;
      return;
    }
    this.bolaSolta(ponto);
    this.acaoEm = this.t + voo;
  }

  private conduzir(dono: Atleta, q: Ponto): void {
    const direita = this.paraDireita(dono.lado);
    const conducao =
      (0.4 * this.sub(dono, "aceleracao") +
        0.3 * this.sub(dono, "pique") +
        0.3 * this.sub(dono, "controle")) *
      this.esp(dono, "conducao", this.maisPertoDe(this.emCampoDe(outro(dono.lado)), dono.pos));
    const avanco = this.rng.float(5, 9) * (0.8 + conducao / 250);
    const [de, ate] = dono.comp.corta;
    const y = q.y + (MEIO_Y - q.y) * this.rng.float(de, ate) + this.rng.float(-3, 3);
    this.conducao = noQuadro(
      { x: Math.min(COMPRIMENTO - 3, q.x + avanco), y: limitar(y, 2, LARGURA - 2) },
      direita,
    );
    this.acaoEm = this.t + this.rng.int(2, 3);
  }

  private driblar(dono: Atleta, q: Ponto): void {
    const adversarios = this.emCampoDe(outro(dono.lado));
    const marcador = [...adversarios].sort(
      (a, b) => distancia(a.pos, dono.pos) - distancia(b.pos, dono.pos),
    )[0];
    const time = this.times[dono.lado];
    time.est.dribles++;
    dono.est.dribles++;
    if (!marcador) {
      this.conduzir(dono, q);
      return;
    }
    // Contra o goleiro: ele sai nos pés com as mãos (não divide como zagueiro).
    const contraOGoleiro = marcador.vaga === 0;
    // Goleiro longe: ninguém para driblar, o atacante segue com a bola.
    if (contraOGoleiro && distancia(marcador.pos, dono.pos) > 5) {
      this.conduzir(dono, q);
      return;
    }
    if (contraOGoleiro && this.goleiroNosPes(dono, marcador)) return;
    const chance = contraOGoleiro
      ? 1
      : limitar(
          0.52 +
            ((0.45 * this.sub(dono, "drible") +
              0.3 * this.sub(dono, "agilidade") +
              0.25 * this.sub(dono, "controle")) *
              this.esp(dono, ["drible", "explosao"], marcador) -
              (0.6 * this.sub(marcador, "desarme") + 0.4 * this.sub(marcador, "marcacao")) *
                this.esp(marcador, "marcacaoImplacavel", dono)) /
              130 +
            (this.sub(dono, "aceleracao") - this.sub(marcador, "aceleracao")) / 350,
          0.2,
          0.82,
        );
    if (this.rng.chance(chance)) {
      time.est.driblesCertos++;
      const direita = this.paraDireita(dono.lado);
      dono.pos = noQuadro({ x: Math.min(COMPRIMENTO - 2, q.x + 4), y: q.y }, direita);
      const mq = noQuadro(marcador.pos, direita);
      marcador.pos = noQuadro({ x: mq.x - 2, y: mq.y }, direita);
      this.bola = { ...dono.pos };
      this.acaoEm = this.t + 1;
      return;
    }
    const dureza =
      this.times[marcador.lado].perfil.boteFalta *
      (marcador.ind.bote === 1 ? 1.35 : marcador.ind.bote === -1 ? 0.72 : 1);
    // Na área, o defensor evita derrubar: falta ali é pênalti.
    const naAreaDrible = naArea(noQuadro(dono.pos, this.paraDireita(dono.lado)));
    const agressivo =
      (0.7 + 0.6 * (this.sub(marcador, "agressividade") / 100)) *
      (this.times[marcador.lado].grito?.faltas ?? 1);
    if (this.rng.chance(0.17 * dureza * agressivo * (naAreaDrible ? 0.15 : 1))) {
      this.falta(marcador, dono);
      return;
    }
    this.times[marcador.lado].est.desarmes++;
    this.acaoDefensiva(marcador);
    marcador.est.desarmes++;
    this.darBola(marcador);
    this.ultimoPasse = null;
    this.acaoEm = this.t + 1;
  }

  /**
   * O goleiro sai nos pés do atacante (pedido do dono, 14/12): ele se joga e agarra com as mãos.
   * Pesam a saída, o reflexo e o "goleiro de saída" contra o drible, o controle e a frieza de
   * quem tem a bola. Ganhando, fica com a bola nas mãos; perdendo, o atacante passa por ele (às
   * vezes derrubado: pênalti). Devolve se o goleiro ganhou.
   */
  private goleiroNosPes(dono: Atleta, goleiro: Atleta): boolean {
    const goleiroForca =
      (0.6 * this.sub(goleiro, "saida") + 0.4 * this.sub(goleiro, "reflexo")) *
      this.esp(goleiro, "goleiroDeSaida", dono);
    const atacante =
      (0.45 * this.sub(dono, "drible") +
        0.3 * this.sub(dono, "controle") +
        0.25 * this.sub(dono, "frieza")) *
      this.esp(dono, "drible", goleiro);
    const chance = limitar(0.52 + (goleiroForca - atacante) / 150, 0.25, 0.8);
    if (this.rng.chance(chance)) {
      goleiro.est.desarmes++;
      this.times[goleiro.lado].est.desarmes++;
      goleiro.pos = { ...dono.pos };
      this.darBola(goleiro);
      this.ultimoPasse = null;
      this.acaoEm = this.t + 2;
      return true;
    }
    // Chegou atrasado e levou o atacante: pênalti.
    if (this.rng.chance(0.06)) {
      this.falta(goleiro, dono);
      return true;
    }
    // Perdeu: o goleiro fica no chão, e o atacante passa por ele.
    const direita = this.paraDireita(dono.lado);
    const q = noQuadro(dono.pos, direita);
    goleiro.pos = noQuadro({ x: q.x - 1.5, y: q.y + (q.y < MEIO_Y ? 1.2 : -1.2) }, direita);
    return false;
  }

  /** Bote do marcador mais perto: desarma, comete falta ou erra (e a jogada segue). */
  private bote(dono: Atleta, adversarios: readonly Atleta[]): boolean {
    let marcador: Atleta | null = null;
    let menor = 4;
    for (const o of adversarios) {
      const d = distancia(o.pos, dono.pos);
      if (d < menor) {
        menor = d;
        marcador = o;
      }
    }
    if (!marcador) return false;
    // O goleiro não dá bote: quando vai na bola, sai nos pés e usa as mãos.
    if (marcador.vaga === 0) {
      if (!this.rng.chance(0.12)) return false;
      return this.goleiroNosPes(dono, marcador);
    }
    const dureza =
      this.times[marcador.lado].perfil.boteFrequencia *
      1.03 *
      (marcador.ind.bote === 1 ? 1.15 : marcador.ind.bote === -1 ? 0.8 : 1);
    // Agressividade: quem gosta da dividida dá mais botes e faz mais falta.
    const agressivo =
      (0.7 + 0.6 * (this.sub(marcador, "agressividade") / 100)) *
      (this.times[marcador.lado].grito?.faltas ?? 1);
    if (!this.rng.chance(0.1 * dureza * marcador.comp.bote * agressivo)) return false;
    // Carrinho: quem desliza melhor do que desarma em pé às vezes vai no chão (arrisca mais falta).
    const deCarrinho =
      this.sub(marcador, "carrinho") > this.sub(marcador, "desarme") && this.rng.chance(0.35);
    // Desarmador e Carrinho preciso: acertam mais e fazem menos falta.
    const espDesarme = deCarrinho
      ? this.esp(marcador, "carrinhoPreciso", dono)
      : this.esp(marcador, "desarmador", dono);
    const desarme =
      (deCarrinho ? this.sub(marcador, "carrinho") : this.sub(marcador, "desarme")) * espDesarme;
    // Dentro da área o defensor se cuida: falta ali é pênalti.
    const area = naArea(noQuadro(dono.pos, this.paraDireita(dono.lado)));
    if (
      this.rng.chance(
        (0.17 * dureza * agressivo * (deCarrinho ? 1.3 : 1) * (area ? 0.12 : 1)) /
          (1 + 2 * (espDesarme - 1)),
      )
    ) {
      this.falta(marcador, dono);
      return true;
    }
    // Quem protege a bola: controle, drible, força e equilíbrio no corpo a corpo.
    const protege =
      (0.6 * this.sub(dono, "controle") + 0.4 * this.sub(dono, "drible")) *
      this.esp(dono, "protegeABola", marcador);
    const corpo =
      (0.5 * this.sub(dono, "forca") + 0.5 * this.sub(dono, "equilibrio")) *
      this.esp(dono, ["protegeABola", "trombador"], marcador);
    const chance = limitar(
      0.45 +
        (desarme - protege) / 140 +
        (this.sub(marcador, "forca") * this.esp(marcador, "trombador", dono) - corpo) / 400,
      0.15,
      0.8,
    );
    if (!this.rng.chance(chance)) return false;
    this.times[marcador.lado].est.desarmes++;
    this.acaoDefensiva(marcador);
    marcador.est.desarmes++;
    this.darBola(marcador);
    this.ultimoPasse = null;
    this.acaoEm = this.t + 1;
    return true;
  }

  /**
   * Nível de quem marca um jogador: média de marcação e desarme do adversário mais perto.
   * Serve de régua para passe e chute serem relativos (70 quando ninguém está perto).
   */
  private marcacaoPerto(a: Atleta, adversarios: readonly Atleta[]): number {
    let perto: Atleta | null = null;
    let menor = 8;
    for (const o of adversarios) {
      if (o.vaga === 0) continue;
      const d = distancia(o.pos, a.pos);
      if (d < menor) {
        menor = d;
        perto = o;
      }
    }
    if (!perto) return 65;
    return (
      0.4 * this.sub(perto, "marcacao") +
      0.3 * this.sub(perto, "interceptacao") +
      0.3 * this.sub(perto, "desarme")
    );
  }

  /** Passe no próprio campo (60% de trás): conta para a pressão que o adversário faz. */
  private passeNoCampo(dono: Atleta): void {
    if (noQuadro(dono.pos, this.paraDireita(dono.lado)).x < 60)
      this.times[outro(dono.lado)].passesDoAdversarioNoCampoDele++;
  }

  /** Desarme, interceptação ou falta lá no campo do adversário (os 60% da frente). */
  private acaoDefensiva(a: Atleta): void {
    if (noQuadro(a.pos, this.paraDireita(a.lado)).x > 40)
      this.times[a.lado].acoesDefensivasNoAtaque++;
  }

  /** Linha média e pressão, no fim ou na parcial. */
  private estatisticasDaTatica(time: Time): Partial<EstatisticasTime> {
    return {
      linhaMedia: time.amostrasDaLinha
        ? Math.round((time.somaDaLinha / time.amostrasDaLinha) * 10) / 10
        : 0,
      recuperacoesNoAtaque: time.est.recuperacoesNoAtaque ?? 0,
      passesPorDesarme:
        Math.round(
          (time.passesDoAdversarioNoCampoDele / Math.max(1, time.acoesDefensivasNoAtaque)) * 10,
        ) / 10,
    };
  }

  private falta(infrator: Atleta, vitima: Atleta, tatica = false): void {
    const time = this.times[infrator.lado];
    time.est.faltas++;
    this.acaoDefensiva(infrator);
    infrator.est.faltas++;
    vitima.est.faltasSofridas++;
    this.registrar("falta", {
      time: infrator.lado,
      jogador: infrator.j.id,
      outro: vitima.j.id,
      ...this.xy(vitima.pos),
    });
    // Falta tática para parar o contra-ataque: o cartão vem mais fácil.
    const dureza = time.perfil.boteCartao * (tatica ? 1.5 : 1);
    if (this.rng.chance(0.003 * dureza)) this.expulsar(infrator, false);
    else if (
      this.rng.chance(
        0.19 *
          dureza *
          (infrator.amarelos ? 0.45 : 1) *
          (0.75 + 0.5 * (this.sub(infrator, "agressividade") / 100)),
      )
    ) {
      infrator.amarelos++;
      infrator.est.amarelos++;
      time.est.amarelos++;
      this.registrar("cartao-amarelo", { time: infrator.lado, jogador: infrator.j.id });
      if (infrator.amarelos >= 2) this.expulsar(infrator, true);
    }
    if (vitima.emCampo && this.rng.chance(0.008 * Math.sqrt(vitima.j.risco ?? 1)))
      this.lesionar(vitima, infrator);

    const direita = this.paraDireita(vitima.lado);
    const q = noQuadro(vitima.pos, direita);
    if (naArea(q)) {
      this.penalti(vitima.lado);
      return;
    }
    // Falta perto da área, de frente: cobrança direta com barreira.
    if (q.x > 77 && Math.abs(q.y - MEIO_Y) < 20 && this.rng.chance(0.35)) {
      const batedor = this.cobrador(vitima.lado, "faltas", (a) => this.cobranca(a, "faltas"));
      if (batedor) {
        batedor.pos = { ...vitima.pos };
        this.darBola(batedor, false);
        this.armarParada(
          "falta-direta",
          vitima.lado,
          batedor,
          vitima.pos,
          ESPERA_DA_PARADA["falta-direta"],
        );
        return;
      }
    }
    // Falta pelo lado, perto da área: cruzamento com a área cheia (ou rolar curto, se pedido).
    if (
      q.x > 72 &&
      Math.abs(q.y - MEIO_Y) >= 16 &&
      this.times[vitima.lado].tatica.bolaParada.faltaLateral === "cruzar" &&
      this.rng.chance(0.7)
    ) {
      const batedor = this.cobrador(vitima.lado, "escanteios", (a) =>
        this.cobranca(a, "escanteios"),
      );
      if (batedor) {
        batedor.pos = { ...vitima.pos };
        this.darBola(batedor, false);
        this.armarParada(
          "falta-cruzada",
          vitima.lado,
          batedor,
          vitima.pos,
          ESPERA_DA_PARADA["falta-cruzada"],
        );
        return;
      }
    }
    this.bolaPara(vitima.lado, vitima.pos, ESPERA_DA_PARADA.falta, "falta");
  }

  private melhor(lado: LadoCampo, valor: (a: Atleta) => number): Atleta | null {
    return (
      this.emCampoDe(lado)
        .filter((a) => a.vaga !== 0)
        .sort((a, b) => valor(b) - valor(a))[0] ?? null
    );
  }

  /** O cobrador escolhido pelo técnico que estiver em campo; sem nenhum, o melhor no fundamento. */
  private cobrador(
    lado: LadoCampo,
    tipo: keyof Cobradores,
    valor: (a: Atleta) => number,
  ): Atleta | null {
    const emCampo = this.emCampoDe(lado);
    for (const id of this.times[lado].dados.cobradores?.[tipo] ?? []) {
      const a = emCampo.find((x) => x.j.id === id);
      if (a) return a;
    }
    return this.melhor(lado, valor);
  }

  /**
   * Pênalti marcado: o batedor pega a bola na marca e a cobrança sai uns 30 segundos depois
   * (reclamação, arrumação na área), como na TV. Antes, o chute saía no mesmo segundo da marcação.
   */
  private penalti(lado: LadoCampo): void {
    this.registrar("penalti", { time: lado });
    this.trocaNaParadaEm = this.t + 1;
    const batedor = this.cobrador(lado, "penaltis", (a) => this.cobranca(a, "penaltis"));
    if (!batedor) return;
    batedor.pos = this.marcaDoPenalti(lado);
    this.darBola(batedor, false);
    this.penaltiPendente = batedor;
    this.acaoEm = this.t + 30;
  }

  /**
   * Onde o jogador espera a cobrança do pênalti (regra 14): o goleiro de quem defende na linha do
   * gol; os outros fora da área, atrás da linha da marca e a pelo menos 9,15 m dela (fora do arco).
   * O goleiro de quem cobra fica no lugar dele.
   */
  private lugarNoPenalti(a: Atleta, natural: Ponto): Ponto {
    const batedor = this.penaltiPendente;
    if (!batedor) return natural;
    const direita = this.paraDireita(batedor.lado);
    const defende = a.lado !== batedor.lado;
    if (a.vaga === 0)
      return defende ? noQuadro({ x: COMPRIMENTO - 0.5, y: MEIO_Y }, direita) : natural;
    // No quadro de quem cobra: a marca fica a 11 m da linha do gol, a área vai até 16,5 m.
    const q = noQuadro(natural, direita);
    const marca = { x: COMPRIMENTO - 11, y: MEIO_Y };
    const raio = 9.15 + 0.6;
    const x = Math.min(q.x, COMPRIMENTO - 16.5 - 1);
    let y = q.y;
    // Dentro do arco: abre para o lado em que o jogador já está (sem ficar indo e voltando),
    // mantendo a distância da linha, até sair dele.
    const dx = x - marca.x;
    if (Math.hypot(dx, y - marca.y) < raio) {
      const meia = Math.sqrt(Math.max(0, raio * raio - dx * dx));
      const agora = noQuadro(a.pos, direita);
      y = marca.y + (agora.y >= marca.y ? meia : -meia);
    }
    return noQuadro({ x, y: limitar(y, 2, LARGURA - 2) }, direita);
  }

  private marcaDoPenalti(lado: LadoCampo): Ponto {
    return noQuadro({ x: COMPRIMENTO - 11, y: MEIO_Y }, this.paraDireita(lado));
  }

  /** Cobra o pênalti que estava esperando (se o batedor ainda estiver em campo com a bola). */
  private cobrarPenaltiPendente(): boolean {
    const batedor = this.penaltiPendente;
    if (!batedor) return false;
    this.penaltiPendente = null;
    if (!batedor.emCampo) return false;
    batedor.pos = this.marcaDoPenalti(batedor.lado);
    this.bola = { ...batedor.pos };
    this.darBola(batedor, false);
    this.chutar(batedor, "penalti", 0);
    return true;
  }

  /**
   * Vagas da forma sem a bola, casadas com as da formação em uso (cada vaga de ataque vai para a
   * vaga de defesa mais perto, o goleiro com o goleiro). Refeitas quando a formação muda.
   */
  private vagasSemBola(time: Time): readonly Vaga[] | null {
    const nome = time.tatica.formacaoSemBola;
    const destino = nome ? FORMACOES[nome as Formacao] : undefined;
    if (!nome || !destino || destino.length !== time.formacao.length) {
      time.semBola = null;
      return null;
    }
    if (time.semBola && time.semBola.de === time.formacao && time.semBola.nome === nome)
      return time.semBola.vagas;
    const casadas = casarVagas(time.formacao, destino);
    time.semBola = { de: time.formacao, nome, vagas: casadas };
    return casadas;
  }

  /**
   * Marcar o craque: o melhor marcador do time cola no jogador mais forte do adversário. Devolve
   * o craque se `a` é quem marca.
   */
  private craqueMarcado(time: Time, a: Atleta): Atleta | null {
    if (a.vaga === 0) return null;
    // A marcação escolhida no pré-jogo (17o) manda; sem ela, o "marcar o craque" automático.
    const escolhida = time.dados.marcacaoIndividual;
    const meus = this.emCampoDe(time.lado);
    const deles = this.emCampoDe(outro(time.lado));
    if (escolhida) {
      const marcador = meus.find((o) => o.j.id === escolhida.marcador && o.vaga !== 0);
      const alvo = deles.find((o) => o.j.id === escolhida.alvo && o.vaga !== 0);
      if (marcador && alvo) return marcador === a ? alvo : null;
    }
    if (!time.perfil.especial.has("marcar-o-craque")) return null;
    let marcador: Atleta | null = null;
    for (const o of meus)
      if (
        o.vaga !== 0 &&
        (!marcador ||
          this.sub(o, "marcacao") + this.sub(o, "desarme") >
            this.sub(marcador, "marcacao") + this.sub(marcador, "desarme"))
      )
        marcador = o;
    if (marcador !== a) return null;
    let craque: Atleta | null = null;
    for (const o of deles) if (o.vaga !== 0 && (!craque || o.j.forca > craque.j.forca)) craque = o;
    return craque;
  }

  /** Pivô: o atacante que segura a bola de costas (alto e forte). */
  private pivoDo(time: Time): Atleta | null {
    let melhor: Atleta | null = null;
    let nota = -1;
    for (const a of this.emCampoDe(time.lado)) {
      const p = time.formacao[a.vaga]?.posicao;
      if (p !== "A") continue;
      const n = this.aereo(a) + this.sub(a, "forca");
      if (n > nota) {
        nota = n;
        melhor = a;
      }
    }
    return melhor;
  }

  /**
   * Falta tática: logo depois de o adversário recuperar a bola, no meio do campo, o mais perto
   * para o contra-ataque com uma falta (e o cartão vem mais fácil).
   */
  private faltaTatica(dono: Atleta, q: Ponto, adversarios: readonly Atleta[]): boolean {
    const defesa = this.times[outro(dono.lado)];
    if (!defesa.perfil.especial.has("falta-tatica") || !this.emTransicao()) return false;
    if (q.x < 25 || q.x > 75) return false;
    // Uma por contra-ataque de verdade: no máximo uma a cada 8 minutos, e quem já tem amarelo
    // não arrisca.
    if (this.t - defesa.ultimaFaltaTatica < 480) return false;
    const marcador = this.maisPertoDe(adversarios, dono.pos);
    if (!marcador || marcador.amarelos > 0 || distancia(marcador.pos, dono.pos) > 3) return false;
    if (!this.rng.chance(0.3)) return false;
    defesa.ultimaFaltaTatica = this.t;
    this.falta(marcador, dono, true);
    return true;
  }

  /**
   * Arma uma bola parada: o batedor fica na bola e, até a cobrança, cada um vai para o lugar dele.
   * Escanteio e falta cruzada enchem a área (quantos a bola parada do time pede) e a defesa marca
   * por zona, individual ou misto, com alguém na frente esperando o contra-ataque. Falta direta
   * tem barreira a 9,15 m, cobrindo o canto do lado da bola, e o goleiro no outro canto.
   */
  private armarParada(
    tipo: TipoDeParada,
    lado: LadoCampo,
    batedor: Atleta,
    ponto: Ponto,
    espera: number,
  ): void {
    // As trocas pedidas entram um segundo depois de a bola parar (passo), com ela já fora.
    this.trocaNaParadaEm = this.t + 1;
    const parada: BolaParadaPendente = {
      tipo,
      lado,
      batedor,
      ponto: { ...ponto },
      lugares: new Map(),
      naArea: [],
      curto: null,
    };
    this.parada = parada;
    this.acaoEm = this.t + espera;
    if (tipo !== "escanteio" && tipo !== "falta-cruzada" && tipo !== "falta-direta") return;
    const direita = this.paraDireita(lado);
    const defesa = outro(lado);
    const bp = this.times[lado].tatica.bolaParada;
    const bpDefesa = this.times[defesa].tatica.bolaParada;
    const P = noQuadro(ponto, direita);
    const lugar = (a: Atleta, x: number, y: number) =>
      parada.lugares.set(
        a,
        noQuadro({ x: limitar(x, 1, COMPRIMENTO - 0.5), y: limitar(y, 1, LARGURA - 1) }, direita),
      );
    const goleiro = this.goleiroDe(defesa);
    const defensores = this.emCampoDe(defesa).filter((a) => a.vaga !== 0);
    const atacantes = this.emCampoDe(lado)
      .filter((a) => a !== batedor && a.vaga !== 0)
      .sort((a, b) => this.aereo(b) - this.aereo(a));
    // Lado da bola (s = 1 se a bola está no y alto do quadro).
    const s = P.y >= MEIO_Y ? 1 : -1;

    if (tipo === "falta-direta") {
      const dx = COMPRIMENTO - P.x;
      const dy = MEIO_Y - P.y;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      // Perpendicular apontando para o canto do lado da bola.
      let px = -uy;
      let py = ux;
      if (py * s < 0) {
        px = -px;
        py = -py;
      }
      const tamanho = d < 20 ? 5 : d < 25 ? 4 : 3;
      const perto = [...defensores].sort(
        (a, b) => distancia(a.pos, ponto) - distancia(b.pos, ponto),
      );
      const barreira = perto.slice(0, tamanho);
      const cx = P.x + ux * 9.6 + px * 0.5;
      const cy = P.y + uy * 9.6 + py * 0.5;
      barreira.forEach((a, i) => {
        const off = (i - (tamanho - 1) / 2) * 1.0;
        lugar(a, cx + px * off, cy + py * off);
      });
      if (goleiro) lugar(goleiro, COMPRIMENTO - 0.6, MEIO_Y - s * 1.2);
      // Três na área esperando o rebote e um encostado na barreira, atrapalhando.
      const naArea = atacantes.slice(0, 3);
      naArea.forEach((a, i) => lugar(a, COMPRIMENTO - 9, MEIO_Y + (i - 1) * 6));
      const encostado = atacantes[3];
      if (encostado) {
        const fim = (tamanho - 1) / 2 + 1.2;
        lugar(encostado, cx + px * fim, cy + py * fim);
      }
      // O resto da defesa marca quem está na área.
      const livres = perto.slice(tamanho);
      naArea.forEach((alvo, i) => {
        const m = livres[i];
        const q = noQuadro(parada.lugares.get(alvo) as Ponto, direita);
        if (m) lugar(m, q.x + 1, q.y);
      });
      return;
    }

    // Escanteio e falta cruzada: área cheia.
    const quantos = tipo === "escanteio" ? bp.naArea : Math.min(bp.naArea, 4);
    parada.naArea = atacantes.slice(0, quantos);
    // Na falta cruzada, todo mundo um pouco mais longe do gol (na linha do impedimento).
    const recuo = tipo === "escanteio" ? 0 : 5;
    const pontos: ReadonlyArray<readonly [number, number]> = [
      [99, MEIO_Y + s * 3.5],
      [99, MEIO_Y - s * 3.5],
      [94, MEIO_Y],
      [97.5, MEIO_Y + s * 0.5],
      [95, MEIO_Y - s * 8],
      [95.5, MEIO_Y + s * 8],
    ];
    parada.naArea.forEach((a, i) => {
      const [x, y] = pontos[i] as readonly [number, number];
      lugar(a, x - recuo, y);
    });
    const rebote = atacantes[quantos];
    if (rebote) lugar(rebote, 84, MEIO_Y - s * 4);
    if (tipo === "escanteio" && bp.batida === "curta") {
      const curto = atacantes[quantos + 1] ?? rebote;
      if (curto) {
        parada.curto = curto;
        lugar(curto, COMPRIMENTO - 6, P.y < MEIO_Y ? 5 : LARGURA - 5);
      }
    }
    if (goleiro) lugar(goleiro, COMPRIMENTO - 0.6, MEIO_Y + s * 1);
    // Quem fica na frente: os mais adiantados, no meio-campo, esperando o contra-ataque.
    const frente = [...defensores]
      .sort((a, b) => noQuadro(a.pos, direita).x - noQuadro(b.pos, direita).x)
      .slice(0, bpDefesa.naFrente);
    frente.forEach((a, i) => lugar(a, 58, MEIO_Y + (i === 0 ? -8 : 8)));
    const resto = defensores
      .filter((a) => !frente.includes(a))
      .sort((a, b) => this.aereo(b) - this.aereo(a));
    const individuais =
      bpDefesa.marcacao === "individual"
        ? parada.naArea.length
        : bpDefesa.marcacao === "mista"
          ? Math.ceil(parada.naArea.length / 2)
          : 0;
    let usados = 0;
    // Individual: os melhores no alto colam nos melhores no alto, do lado do gol.
    for (let i = 0; i < individuais && usados < resto.length; i++) {
      const alvo = parada.naArea[i] as Atleta;
      const q = noQuadro(parada.lugares.get(alvo) as Ponto, direita);
      lugar(resto[usados++] as Atleta, q.x + 0.9, q.y + (q.y > MEIO_Y ? -0.4 : 0.4));
    }
    // Zona: os outros nos pontos fixos da pequena área e da marca do pênalti.
    const zona: ReadonlyArray<readonly [number, number]> = [
      [99.5, MEIO_Y + s * 5],
      [99.5, MEIO_Y],
      [104, MEIO_Y + s * 3.4],
      [99.5, MEIO_Y - s * 5],
      [93.5, MEIO_Y],
      [93.5, MEIO_Y - s * 7],
    ];
    for (let z = 0; usados < resto.length && z < zona.length; z++) {
      const [x, y] = zona[z] as readonly [number, number];
      lugar(resto[usados++] as Atleta, x - recuo * 0.6, y);
    }
    while (usados < resto.length) {
      lugar(resto[usados] as Atleta, 86, MEIO_Y + (usados % 2 ? 6 : -6));
      usados++;
    }
  }

  /**
   * Onde o jogador espera a cobrança: o lugar combinado, se tiver; o adversário respeita a
   * distância da regra (9,15 m na falta e no escanteio, 2 m no lateral) e fica fora da área no tiro
   * de meta.
   */
  private lugarNaParada(a: Atleta, natural: Ponto): Ponto {
    const p = this.parada;
    if (!p) return natural;
    let alvo = p.lugares.get(a) ?? natural;
    if (a.lado === p.lado) return alvo;
    const direita = this.paraDireita(p.lado);
    if (p.tipo === "tiro-de-meta") {
      const q = noQuadro(alvo, direita);
      if (q.x < AREA_X + 1 && Math.abs(q.y - MEIO_Y) <= AREA_MEIA_LARGURA + 1)
        alvo = noQuadro({ x: AREA_X + 1.5, y: q.y }, direita);
      return alvo;
    }
    // A barreira já está no lugar dela (a 9,6 m).
    if (p.lugares.has(a) && p.tipo === "falta-direta") return alvo;
    const raio = p.tipo === "lateral" ? 2.5 : 9.75;
    const d = distancia(alvo, p.ponto);
    if (d < raio) {
      let dx = alvo.x - p.ponto.x;
      let dy = alvo.y - p.ponto.y;
      if (Math.hypot(dx, dy) < 0.1) {
        dx = a.pos.x - p.ponto.x;
        dy = a.pos.y - p.ponto.y;
      }
      const n = Math.hypot(dx, dy) || 1;
      alvo = {
        x: limitar(p.ponto.x + (dx / n) * raio, 1, COMPRIMENTO - 1),
        y: limitar(p.ponto.y + (dy / n) * raio, 1, LARGURA - 1),
      };
    }
    return alvo;
  }

  /** Cobra a bola parada que estava esperando. Devolve true se a jogada já saiu. */
  private cobrarParada(): boolean {
    const p = this.parada;
    if (!p) return false;
    this.parada = null;
    // Lateral, falta comum e tiro de meta: quem tem a bola joga normalmente.
    if (p.tipo === "falta" || p.tipo === "lateral" || p.tipo === "tiro-de-meta") return false;
    const b = p.batedor;
    if (!b.emCampo || this.dono !== b) return false;
    b.pos = { ...p.ponto };
    this.bola = { ...p.ponto };
    if (p.tipo === "falta-direta") {
      this.chutar(b, "falta", 0);
      return true;
    }
    if (p.tipo === "escanteio" && p.curto?.emCampo) {
      // Escanteio curto: toca para o lado e o jogo segue dali.
      const time = this.times[b.lado];
      time.est.passes++;
      time.est.passesCertos++;
      b.est.passes++;
      b.est.passesCertos++;
      this.ultimoPasse = { de: b, t: this.t };
      this.darBola(p.curto);
      this.acaoEm = this.t + 1;
      return true;
    }
    this.cruzar(
      b,
      true,
      p.naArea.filter((a) => a.emCampo),
      p.tipo === "escanteio",
    );
    return true;
  }

  private cruzar(
    dono: Atleta,
    bolaParada: boolean,
    prontos: Atleta[] | null = null,
    escanteio = false,
  ): void {
    const time = this.times[dono.lado];
    const direita = this.paraDireita(dono.lado);
    time.est.cruzamentos++;
    let alvos = this.emCampoDe(dono.lado).filter(
      (a) => a !== dono && a.vaga !== 0 && naArea(noQuadro(a.pos, direita)),
    );
    if (bolaParada && prontos) alvos = prontos;
    else if (bolaParada) {
      // Na bola parada sobem os melhores no cabeceio.
      alvos = this.emCampoDe(dono.lado)
        .filter((a) => a !== dono && a.vaga !== 0)
        .sort((a, b) => this.aereo(b) - this.aereo(a))
        .slice(0, 4);
      alvos.forEach((a, i) => {
        a.pos = noQuadro(
          { x: COMPRIMENTO - this.rng.float(5, 12), y: MEIO_Y - 9 + i * 6 },
          direita,
        );
      });
    }
    const defesa = this.outroLado(dono.lado);
    const goleiro = this.goleiroDe(defesa);
    // Bola parada ensaiada: a batida, quantos foram para a área e como a defesa marca.
    let bonus = 0;
    let saida = 0;
    let preferePau: 0 | 1 | -1 = 0;
    if (bolaParada && prontos) {
      const bp = this.times[dono.lado].tatica.bolaParada;
      const bpDefesa = this.times[defesa].tatica.bolaParada;
      if (escanteio) {
        if (bp.batida === "fechada") {
          bonus += 0.02;
          saida += 0.03;
        } else if (bp.batida === "aberta") {
          bonus -= 0.01;
          saida -= 0.03;
        } else if (bp.batida === "primeiro-pau") {
          bonus -= 0.01;
          preferePau = 1;
        } else if (bp.batida === "segundo-pau") {
          bonus -= 0.02;
          saida -= 0.04;
          preferePau = -1;
        }
      }
      // Jogada ensaiada, com o batedor parado e a área cheia: rende mais que o cruzamento corrido.
      bonus += 0.04 + 0.015 * (prontos.length - 4) + 0.025 * bpDefesa.naFrente;
      if (prontos.length >= 5)
        bonus +=
          bpDefesa.marcacao === "zona" ? -0.03 : bpDefesa.marcacao === "individual" ? 0.03 : 0;
      else if (prontos.length <= 3 && bpDefesa.marcacao === "individual") bonus -= 0.03;
    }
    if (!alvos.length) {
      this.rebatida(defesa, dono.pos);
      return;
    }
    if (
      goleiro &&
      this.rng.chance(
        limitar(
          0.12 +
            saida +
            (this.sub(goleiro, "saida") * this.esp(goleiro, "goleiroDeSaida") - 60) / 300,
          0.03,
          0.32,
        ),
      )
    ) {
      this.darBola(goleiro);
      this.acaoEm = this.t + 5;
      this.ultimoPasse = null;
      return;
    }
    // Quem aparece na hora certa (posicionamento) e ganha no alto é o alvo mais procurado.
    const ladoDaBola = noQuadro(dono.pos, direita).y >= MEIO_Y ? 1 : -1;
    const alvo = this.rng.weighted(alvos, (a) => {
      let peso =
        this.aereo(a) ** 2 * a.comp.alvoArea * (0.7 + 0.6 * (this.sub(a, "posicionamento") / 100));
      // Batida no primeiro ou no segundo pau: quem está ali é o alvo.
      if (preferePau) {
        const q = noQuadro(a.pos, direita);
        if (q.x > 96 && Math.sign(q.y - MEIO_Y) === ladoDaBola * preferePau) peso *= 2.5;
      }
      return peso;
    });
    const zagueiros = this.emCampoDe(defesa).filter((a) => a.vaga !== 0);
    const marcador = zagueiros.sort(
      (a, b) => distancia(a.pos, alvo.pos) - distancia(b.pos, alvo.pos),
    )[0];
    const defesaAerea = marcador
      ? Math.max(this.aereo(marcador), this.sub(marcador, "marcacao") * 0.9) *
        this.esp(marcador, "donoDaArea", alvo)
      : 30;
    const chance = limitar(
      0.38 +
        (this.aereo(alvo) * this.esp(alvo, "cabeceador", marcador) - defesaAerea) / 135 +
        ((bolaParada
          ? this.cobranca(dono, "escanteios") * this.esp(dono, "batedorDeEscanteio", marcador)
          : (0.7 * this.sub(dono, "cruzamento") + 0.3 * this.sub(dono, "efeito")) *
            this.esp(dono, "cruzamentoPreciso", marcador)) -
          65) /
          250 +
        bonus,
      0.15,
      0.8,
    );
    if (this.rng.chance(chance)) {
      this.ultimoPasse = { de: dono, t: this.t };
      this.darBola(alvo);
      this.chutar(alvo, "cabeca", 1);
      return;
    }
    this.rebatida(defesa, alvo.pos);
  }

  private outroLado(l: LadoCampo): LadoCampo {
    return outro(l);
  }

  /** Defesa afasta a bola: às vezes para escanteio, às vezes para o meio. */
  private rebatida(defesa: LadoCampo, ponto: Ponto): void {
    if (this.rng.chance(0.42)) {
      this.escanteio(outro(defesa));
      return;
    }
    const direitaDefesa = this.paraDireita(defesa);
    const q = noQuadro(ponto, direitaDefesa);
    this.bolaSolta(
      noQuadro(
        { x: q.x + this.rng.float(15, 35), y: this.rng.float(8, LARGURA - 8) },
        direitaDefesa,
      ),
    );
  }

  private escanteio(lado: LadoCampo): void {
    const time = this.times[lado];
    time.est.escanteios++;
    const direita = this.paraDireita(lado);
    const canto = noQuadro(
      { x: COMPRIMENTO - 0.5, y: this.rng.chance(0.5) ? 0.5 : LARGURA - 0.5 },
      direita,
    );
    this.registrar("escanteio", { time: lado, ...this.xy(canto) });
    const batedor = this.cobrador(lado, "escanteios", (a) => this.cobranca(a, "escanteios"));
    if (!batedor) return;
    batedor.pos = canto;
    this.darBola(batedor, false);
    this.armarParada("escanteio", lado, batedor, canto, ESPERA_DA_PARADA.escanteio);
  }

  private chutar(dono: Atleta, tipo: "pe" | "cabeca" | "falta" | "penalti", pertos: number): void {
    const time = this.times[dono.lado];
    const defesa = outro(dono.lado);
    const direita = this.paraDireita(dono.lado);
    const q = noQuadro(dono.pos, direita);
    const d = distanciaAoGol(q);
    const angulo = Math.abs(q.y - MEIO_Y);
    const golCentro = noQuadro({ x: COMPRIMENTO, y: MEIO_Y }, direita);
    let nafrente = 0;
    // Bloco baixo e linha recuada fecham as linhas de chute (o ferrolho).
    const fechado = 1.6 * this.times[defesa].perfil.ferrolho;
    if (tipo === "pe" || tipo === "cabeca")
      for (const o of this.emCampoDe(defesa))
        if (o.vaga !== 0 && distanciaAoSegmento(o.pos, dono.pos, golCentro) < fechado) nafrente++;
    // Chute de primeira (logo depois do passe ou do cruzamento): o voleio pesa.
    const deprimeira =
      tipo === "pe" && this.ultimoPasse !== null && this.t - this.ultimoPasse.t <= 2;
    let habilidade =
      tipo === "cabeca"
        ? this.sub(dono, "precisaoDeCabeca")
        : tipo === "falta"
          ? this.cobranca(dono, "faltas")
          : tipo === "penalti"
            ? this.cobranca(dono, "penaltis")
            : d > 20
              ? 0.45 * this.sub(dono, "chuteLonge") +
                0.25 * this.sub(dono, "forcaDoChute") +
                0.3 * this.sub(dono, "finalizacao")
              : deprimeira
                ? 0.55 * this.sub(dono, "finalizacao") + 0.45 * this.sub(dono, "voleio")
                : this.sub(dono, "finalizacao");
    // Especialidade do chute (vale a mais forte das que cabem no lance). O marcador mais perto
    // responde (Bloqueio, Marcação implacável...); o goleiro responde na defesa, mais abaixo.
    const marcadorDoChute = this.maisPertoDe(this.emCampoDe(defesa), dono.pos);
    const goleiroAdversario = this.goleiroDe(defesa);
    const doChute: Especialidade[] = [];
    if (tipo === "pe") {
      if (d <= 16.5) doChute.push("matador");
      if (d > 14 && d <= 26) doChute.push("chuteColocado");
      if (d > 18) doChute.push("bomba");
      if (deprimeira) doChute.push("finalizacaoDePrimeira");
    }
    habilidade *=
      tipo === "cabeca"
        ? this.esp(dono, "cabeceador", marcadorDoChute)
        : tipo === "falta"
          ? this.esp(dono, "cobradorDeFalta", goleiroAdversario)
          : tipo === "penalti"
            ? this.esp(dono, "penaltiFrio", goleiroAdversario)
            : this.esp(dono, doChute, marcadorDoChute);
    // Cara a cara (perto do gol), a frieza conta: o nervoso erra mais, o frio decide.
    if ((tipo === "pe" || tipo === "cabeca") && d <= 12)
      habilidade *= 0.94 + 0.12 * ((this.friezaDe(dono) - 10) / 89);

    let xg: number;
    // Pênalti: perto de 77% de gols, 16% a 17% defendidos e o resto para fora ou na trave.
    if (tipo === "penalti") xg = 0.72 * (habilidade / 75) ** 0.4;
    else if (tipo === "falta") xg = 0.05 * (habilidade / Math.max(40, dono.j.forca)) ** 2;
    else {
      // Calibrado com a bola parada da 17c (tiro de meta com o adversário fora da área tira
      // alguns gols de roubada na saída de bola).
      xg = tipo === "cabeca" ? 0.53 * Math.exp(-d / 5.5) : 1.0 * Math.exp(-d / 7.2);
      xg *= limitar(1.15 - Math.max(0, angulo - 4) / 22, 0.25, 1.1);
      xg *= 1 - 0.18 * Math.min(2, pertos);
      // Gente na frente do chute (entre a bola e o gol) tira ângulo: o ferrolho funciona.
      xg *= 0.78 ** Math.min(3, nafrente);
      // Habilidade contra a marcação de quem está perto: craque contra zaga forte vale menos.
      const defesaPerto = this.marcacaoPerto(dono, this.emCampoDe(defesa));
      // Menos chutes, mais bem escolhidos: cada um converte um pouco mais (calibração com times reais).
      xg *= (habilidade / Math.max(40, defesaPerto)) ** 1.6 * (tipo === "cabeca" ? 1.08 : 1.29);
      // Quem já marcou passa a ser vigiado de perto: o terceiro gol do mesmo jogador é raro.
      xg *= 0.62 ** dono.est.gols;
    }
    xg = limitar(xg, 0.005, 0.95);
    time.est.chutes++;
    time.est.xg += xg;
    dono.est.chutes++;
    const assistente =
      this.ultimoPasse &&
      this.ultimoPasse.de.lado === dono.lado &&
      this.ultimoPasse.de !== dono &&
      this.t - this.ultimoPasse.t <= 12
        ? this.ultimoPasse.de
        : null;
    if (assistente && tipo !== "penalti" && tipo !== "falta") assistente.est.passesDecisivos++;
    const base = {
      time: dono.lado,
      jogador: dono.j.id,
      ...this.xy(dono.pos),
      valor: Math.round(xg * 1000) / 1000,
      ...(tipo === "penalti" ? { penalti: true } : {}),
    };

    // Para onde a bola vai em cada desfecho (o mini-campo anima o chute até lá antes do destaque).
    const destino = (tipoDestino: "gol" | "fora" | "trave" | "bloqueio" | "defesa") =>
      this.destinoDoChute(q, direita, tipoDestino);

    // Bloqueio: o marcador se joga na frente do chute (Matador e Bomba respondem).
    const bloqueia = marcadorDoChute
      ? 1 + 2 * (this.esp(marcadorDoChute, "bloqueio", dono) - 1)
      : 1;
    if (
      tipo === "pe" &&
      this.rng.chance((0.08 + 0.05 * pertos + 0.08 * Math.min(3, nafrente)) * bloqueia)
    ) {
      this.registrar("bloqueio", { ...base, destino: destino("bloqueio") });
      this.rebatida(defesa, dono.pos);
      return;
    }
    const noAlvo =
      tipo === "penalti"
        ? 0.93
        : tipo === "falta"
          ? 0.38
          : limitar(
              0.27 +
                xg * 1.1 +
                (habilidade - Math.max(40, dono.j.forca)) / 250 +
                // Chute colocado da entrada da área: o efeito leva a bola para o canto.
                (tipo === "pe" && d > 14 && d <= 26 ? (this.sub(dono, "efeito") - 65) / 600 : 0),
              0.15,
              0.9,
            );
    if (!this.rng.chance(noAlvo)) {
      if (this.rng.chance(0.06)) {
        this.registrar("chute-trave", { ...base, destino: destino("trave") });
        if (tipo === "penalti") this.registrar("penalti-perdido", base);
        this.bolaSolta(
          noQuadro({ x: COMPRIMENTO - this.rng.float(4, 12), y: this.rng.float(20, 48) }, direita),
        );
        return;
      }
      this.registrar("chute-fora", { ...base, destino: destino("fora") });
      if (tipo === "penalti") this.registrar("penalti-perdido", base);
      this.tiroDeMeta(defesa);
      return;
    }
    time.est.chutesNoGol++;
    dono.est.chutesNoGol++;
    const goleiro = this.goleiroDe(defesa);
    let chanceGol = limitar(xg / noAlvo, 0.03, 0.97);
    if (goleiro) {
      const g = (x: Detalhe) => this.sub(goleiro, x);
      // Reflexo de perto, elasticidade no chute de longe (o mergulho), colocação sempre.
      const nota =
        tipo === "penalti"
          ? 0.6 * g("penalti") + 0.25 * g("reflexo") + 0.15 * g("elasticidade")
          : tipo === "cabeca"
            ? 0.25 * g("reflexo") +
              0.15 * g("elasticidade") +
              0.3 * g("colocacao") +
              0.3 * g("saida")
            : d > 20
              ? 0.25 * g("reflexo") +
                0.3 * g("elasticidade") +
                0.35 * g("colocacao") +
                0.1 * g("saida")
              : 0.3 * g("reflexo") +
                0.2 * g("elasticidade") +
                0.35 * g("colocacao") +
                0.15 * g("saida");
      // Paredão na defesa difícil, Pegador de pênalti no pênalti (quem chuta pode anular).
      const espGoleiro = this.esp(
        goleiro,
        tipo === "penalti" ? "pegadorDePenalti" : "paredao",
        dono,
      );
      // Goleiro contra o nível de quem chuta, não contra uma régua fixa.
      chanceGol *= limitar(1 - (nota * espGoleiro - habilidade) / 140, 0.6, 1.35);
      // Chute forte de fora é mais difícil de segurar.
      if (tipo === "pe" && d > 14) chanceGol *= 1 + (this.sub(dono, "forcaDoChute") - 65) / 500;
    } else chanceGol = Math.max(chanceGol, 0.85);
    chanceGol = limitar(chanceGol, 0.02, 0.98);

    if (this.rng.chance(chanceGol)) {
      this.gol(
        dono,
        tipo !== "penalti" && tipo !== "falta" ? assistente : null,
        xg,
        destino("gol"),
        tipo === "penalti",
      );
      return;
    }
    if (goleiro) {
      this.times[defesa].est.defesas++;
      goleiro.est.defesas++;
    }
    this.registrar("defesa", {
      ...base,
      // No pênalti o goleiro se joga no canto: a defesa é onde a bola ia.
      ...(goleiro
        ? {
            outro: goleiro.j.id,
            destino: tipo === "penalti" ? destino("defesa") : this.xy(goleiro.pos),
          }
        : { destino: destino("gol") }),
    });
    if (tipo === "penalti") this.registrar("penalti-perdido", base);
    const r = this.rng.next();
    // Encaixe: goleiro de mãos seguras fica com a bola; o de mãos moles dá rebote na área.
    const segura = goleiro
      ? limitar(
          0.42 + (this.sub(goleiro, "encaixe") * this.esp(goleiro, "maosSeguras", dono) - 65) / 250,
          0.25,
          0.55,
        )
      : 0;
    if (r < 0.33) this.escanteio(dono.lado);
    else if (r < 0.33 + segura && goleiro) {
      this.darBola(goleiro);
      this.ultimoPasse = null;
      this.acaoEm = this.t + 4;
    } else
      this.bolaSolta(
        noQuadro({ x: COMPRIMENTO - this.rng.float(5, 12), y: this.rng.float(18, 50) }, direita),
      );
  }

  /**
   * Ponto do campo onde o chute termina: dentro do gol, numa trave, para fora ou na zaga.
   * Sem sorteio (não muda a partida): o lugar sai do segundo de jogo e da posição do chute.
   */
  private destinoDoChute(
    q: Ponto,
    direita: boolean,
    tipo: "gol" | "fora" | "trave" | "bloqueio" | "defesa",
  ): { x: number; y: number } {
    const u = ((this.t * 37 + Math.round(q.y * 10)) % 100) / 100;
    // Da marca do pênalti (bem no meio), o lado sai do sorteio visual, não do ângulo.
    const lado = q.y === MEIO_Y ? (u < 0.5 ? -1 : 1) : q.y >= MEIO_Y ? 1 : -1;
    let alvo: Ponto;
    if (tipo === "gol") alvo = { x: COMPRIMENTO + 1.2, y: MEIO_Y + (u * 2 - 1) * 3.2 };
    else if (tipo === "defesa") alvo = { x: COMPRIMENTO - 0.6, y: MEIO_Y + (u * 2 - 1) * 3 };
    else if (tipo === "trave") alvo = { x: COMPRIMENTO, y: MEIO_Y + lado * 3.66 };
    else if (tipo === "fora") alvo = { x: COMPRIMENTO + 1.5, y: MEIO_Y + lado * (4.5 + u * 6) };
    else {
      const d = distanciaAoGol(q) || 1;
      alvo = { x: q.x + ((COMPRIMENTO - q.x) / d) * 2, y: q.y + ((MEIO_Y - q.y) / d) * 2 };
    }
    return this.xy(noQuadro(alvo, direita));
  }

  private gol(
    autor: Atleta,
    assistente: Atleta | null,
    xg: number,
    destino?: { x: number; y: number },
    penalti = false,
  ): void {
    const lado = autor.lado;
    const indice = lado === "casa" ? 0 : 1;
    this.placarAtual[indice]++;
    this.times[lado].est.gols++;
    autor.est.gols++;
    if (assistente) assistente.est.assistencias++;
    for (const a of this.emCampoDe(outro(lado))) a.est.golsSofridos++;
    this.registrar("gol", {
      time: lado,
      jogador: autor.j.id,
      ...(assistente ? { outro: assistente.j.id } : {}),
      ...this.xy(autor.pos),
      valor: Math.round(xg * 1000) / 1000,
      ...(destino ? { destino } : {}),
      ...(penalti ? { penalti: true } : {}),
      placar: [...this.placarAtual] as [number, number],
    });
    this.times.casa.reavaliar = true;
    this.times.fora.reavaliar = true;
    this.saidaDeBola(outro(lado));
    this.acaoEm = this.t + 25;
  }

  // ---------------------------------------------------------------- cartões, lesões e trocas

  private expulsar(a: Atleta, segundoAmarelo: boolean): void {
    const time = this.times[a.lado];
    this.times.casa.reavaliar = true;
    this.times.fora.reavaliar = true;
    time.est.vermelhos++;
    a.est.vermelho = true;
    this.registrar("cartao-vermelho", {
      time: a.lado,
      jogador: a.j.id,
      ...(segundoAmarelo ? { valor: 2 } : {}),
    });
    this.tirarDeCampo(a);
    if (a.vaga === 0) this.cobrirGol(time);
  }

  private tirarDeCampo(a: Atleta): void {
    const time = this.times[a.lado];
    this.cacheEmCampo[a.lado] = null;
    a.emCampo = false;
    a.saiuEm = this.t;
    if (a.vaga >= 0) time.vagas[a.vaga] = null;
    if (this.dono === a) this.bolaSolta(a.pos);
  }

  /** Sem goleiro: entra o reserva (se der) no lugar de um atacante, ou um da linha vai para o gol. */
  private cobrirGol(time: Time): void {
    const reserva = time.atletas.find((a) => !a.usado && a.j.posicao === "G");
    const sacrificado = this.emCampoDe(time.lado)
      .filter((a) => a.vaga !== 0)
      .sort((a, b) => (time.formacao[b.vaga]?.x ?? 0) - (time.formacao[a.vaga]?.x ?? 0))[0];
    if (reserva && sacrificado && this.podeTrocar(time)) {
      this.trocar(time, sacrificado, reserva);
      this.moverParaVaga(time, reserva, 0);
      return;
    }
    const improvisado = [...this.emCampoDe(time.lado)].sort((a, b) => a.j.forca - b.j.forca)[0];
    if (improvisado) this.moverParaVaga(time, improvisado, 0);
  }

  private moverParaVaga(time: Time, a: Atleta, vaga: number): void {
    this.cacheEmCampo[time.lado] = null;
    if (a.vaga >= 0 && time.vagas[a.vaga] === a) time.vagas[a.vaga] = null;
    a.vaga = vaga;
    time.vagas[vaga] = a;
    this.definirPapel(a, time.formacao[vaga] as Vaga, time.papeis[vaga]);
    this.renovar(a);
  }

  /** Posição, função e encaixe de quem está numa vaga. */
  private definirPapel(a: Atleta, vaga: Vaga, escolhido: PapelEmCampo | null | undefined): void {
    const papel = papelNaVaga(a.j, vaga, escolhido);
    a.papel = papel;
    a.comp = COMPORTAMENTO[papel.funcao];
    a.fator = familiaridade(a.j, papel);
    a.est.papel = papel;
  }

  /** Machuca o atleta; com quem fez a falta, a lesão foi de pancada. */
  private lesionar(a: Atleta, infrator?: Atleta): void {
    if (a.est.lesionado) return;
    a.est.lesionado = true;
    this.registrar("lesao", {
      time: a.lado,
      jogador: a.j.id,
      ...(infrator ? { outro: infrator.j.id } : {}),
    });
    const time = this.times[a.lado];
    if (time.decideNaHora) {
      // Fica em campo, rendendo menos (atributos e passada), até o técnico decidir.
      this.renovar(a);
      return;
    }
    this.tirarLesionado(time, a);
  }

  /** Troca o lesionado pelo melhor do banco para a vaga ou, sem troca, o tira de campo. */
  private tirarLesionado(time: Time, a: Atleta): void {
    const reserva = this.reservaPara(time, a);
    if (reserva && this.podeTrocar(time)) this.trocar(time, a, reserva);
    else {
      const vaga = a.vaga;
      this.tirarDeCampo(a);
      if (vaga === 0) this.cobrirGol(time);
    }
  }

  private podeTrocar(time: Time): boolean {
    if (time.trocas + time.trocasPedidas.length >= this.maxTrocas) return false;
    const intervalo = this.s === 0;
    return intervalo || time.paradas.has(this.t) || time.paradas.size < 3;
  }

  private trocar(time: Time, sai: Atleta, entra: Atleta): void {
    const vaga = sai.vaga;
    this.tirarDeCampo(sai);
    entra.usado = true;
    entra.emCampo = true;
    entra.entrouEm = this.t;
    entra.pos = { ...sai.pos };
    this.moverParaVaga(time, entra, vaga);
    time.trocas++;
    time.est.substituicoes++;
    if (this.s !== 0) time.paradas.add(this.t);
    this.registrar("substituicao", { time: time.lado, jogador: sai.j.id, outro: entra.j.id });
  }

  private reservaPara(time: Time, sai: Atleta): Atleta | null {
    const vaga = time.formacao[sai.vaga];
    if (!vaga) return null;
    const banco = time.atletas.filter(
      (a) => !a.usado && (vaga.posicao === "G" || a.j.posicao !== "G"),
    );
    const escolhido = time.papeis[sai.vaga];
    return (
      banco.sort(
        (a, b) => notaNaVaga(b.j, vaga, escolhido) - notaNaVaga(a.j, vaga, escolhido),
      )[0] ?? null
    );
  }

  private aCadaMinuto(): void {
    for (const time of Object.values(this.times))
      for (const a of this.emCampoDe(time.lado)) this.renovar(a);
    // Lesões raras, mais prováveis em quem está esgotado e em quem tem mais risco.
    for (const time of Object.values(this.times))
      for (const a of this.emCampoDe(time.lado))
        if (this.rng.chance(0.00008 * (1 + (100 - a.condicao) / 40) * (a.j.risco ?? 1)))
          this.lesionar(a);

    const minuto = this.minutoDe(this.s).minuto;
    // Quem goleia relaxa: com 3 gols de vantagem, o time rende um pouco menos.
    for (const lado of LADOS_CAMPO) {
      const saldo =
        this.placarAtual[lado === "casa" ? 0 : 1] - this.placarAtual[lado === "casa" ? 1 : 0];
      this.times[lado].acomodacao = saldo >= 3 ? 0.96 : 1;
      // O grito da beira do campo passou.
      const time = this.times[lado];
      if (time.grito && this.t >= time.grito.ate) {
        delete time.grito;
        for (const a of time.atletas) this.renovar(a);
      }
    }
    for (const time of Object.values(this.times)) this.verGatilhos(time, minuto);
    // O técnico da CPU lê o jogo: a cada 5 minutos e logo depois de gol ou expulsão.
    for (const time of Object.values(this.times))
      if (time.dados.cpu && minuto >= 20 && (minuto % 5 === 0 || time.reavaliar)) {
        time.reavaliar = false;
        this.tecnicoCpu(time, minuto);
      }

    // O técnico da CPU com perfil também lê as estatísticas a cada 15 minutos.
    for (const time of Object.values(this.times))
      if (time.dados.cpu && time.dados.tecnico && minuto >= 15 && minuto % 15 === 0)
        this.lerOJogo(time);

    // A CPU troca os mais cansados no 2º tempo e na prorrogação.
    if (this.periodo < 2) return;
    if (minuto < 58 || minuto % 6 !== 0) return;
    for (const time of Object.values(this.times)) {
      if (!time.dados.cpu) continue;
      const cansados = this.emCampoDe(time.lado)
        .filter((a) => a.condicao < (minuto >= 75 ? 70 : 62))
        .sort((a, b) => a.condicao - b.condicao)
        .slice(0, 2);
      for (const sai of cansados) {
        const entra = this.reservaPara(time, sai);
        if (entra && this.podeTrocar(time) && !time.trocasPedidas.some((t) => t.sai === sai))
          this.pedirTroca(time, sai, entra);
      }
    }
  }

  // ---------------------------------------------------------------- técnico da CPU

  /**
   * O técnico da CPU olha placar, minuto, diferença de força e número de jogadores e decide uma
   * postura de -2 (fechar a casinha) a +2 (todo mundo no ataque): perdendo no fim, vai para cima;
   * ganhando, cadencia e fecha a defesa; levando goleada, recua para não piorar. Muda estilo,
   * marcação, formação e, se der, faz uma troca tática. Sem sorteio: a mesma leitura sempre.
   */
  private tecnicoCpu(time: Time, minuto: number): void {
    const adv = this.times[outro(time.lado)];
    const meus = this.placarAtual[time.lado === "casa" ? 0 : 1];
    const deles = this.placarAtual[time.lado === "casa" ? 1 : 0];
    const saldo = meus - deles;
    const forca = (t: Time) =>
      (this.emCampoDe(t.lado).reduce((s, a) => s + a.j.forca, 0) / this.porTime) *
      (t.dados.ajuste ?? 1);
    const diferenca = forca(time) - forca(adv);
    const final = minuto >= 60;
    // Antes dos 60 minutos, só mexe se o placar já estiver aberto por 2 ou mais.
    if (!final && Math.abs(saldo) < 2 && time.planoCpu === undefined) return;

    let postura = diferenca > 6 ? 1 : diferenca < -6 ? -1 : 0;
    let estilo: EstiloPronto | null = null;
    // Motivos em português: são as chaves da tradução (a narração traduz ao mostrar).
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
        postura = minuto >= 82 ? 2 : minuto >= 65 ? 1 : 0;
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
        postura = minuto >= 85 ? -1 : 0;
        estilo = minuto >= 80 ? "segurar" : "equilibrado";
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
    const meusEmCampo = this.emCampoDe(time.lado).length;
    if (meusEmCampo < this.emCampoDe(adv.lado).length && !(saldo < 0 && minuto >= 70)) {
      postura -= 1;
      umAMenos = true;
    }
    postura = limitar(postura, -2, 2);
    estilo ??=
      postura >= 2
        ? "ataque-total"
        : postura >= 1
          ? "pressao-alta"
          : postura <= -1
            ? "contra-ataque"
            : (time.dados.tecnico?.estilo ?? "equilibrado");
    const amarelados = this.emCampoDe(time.lado).filter((a) => a.amarelos > 0).length;
    const marcacao = postura >= 2 && amarelados < 2 ? "pesada" : "leve";
    const plano = `${postura}|${estilo}|${marcacao}`;
    if (plano === time.planoCpu) return;
    time.planoCpu = plano;
    // De volta ao equilíbrio, o técnico com perfil volta à tática que montou para o jogo.
    const doJogo = postura === 0 && estilo === time.dados.tecnico?.estilo;
    this.aplicarTatica(
      time,
      comInstrucoes(doJogo ? time.planoA.tatica : taticaDoEstilo(estilo, time.tatica), {
        pressao: marcacao,
      }),
    );

    const mudouPostura = postura !== time.posturaCpu;
    time.posturaCpu = postura;
    let nomeFormacao = "";
    if (mudouPostura) {
      const formacao = postura === 0 ? null : FORMACAO_POR_POSTURA[postura];
      this.reorganizar(
        time,
        formacao ? FORMACOES[formacao] : vagasDaEscalacao(time.dados.escalacao),
      );
      nomeFormacao = formacao ?? "original";
      // Troca tática: atacante no lugar de defensor para buscar o gol; o contrário para segurar.
      if (minuto >= 55 && postura >= 2) this.trocaTatica(time, ["Z", "M"], ["A"]);
      if (minuto >= 70 && postura <= -1 && saldo > 0) this.trocaTatica(time, ["A"], ["Z", "M"]);
    }
    this.registrar("mudanca-tatica", {
      time: time.lado,
      detalhe: motivo,
      tatica: {
        ...(umAMenos ? { umAMenos } : {}),
        ...(nomeFormacao ? { formacao: nomeFormacao } : {}),
        estilo,
      },
    });
  }

  /**
   * Leitura durante o jogo: uma mudança por vez, se o técnico for flexível. Sofrendo muitos
   * cruzamentos, fecha as pontas; levando muitos chutes, recua o bloco; com pouca posse e sem estar
   * ganhando, aperta a marcação. A mudança fica na tática do jogo (vale também quando o placar
   * fizer o técnico voltar ao equilíbrio).
   */
  private lerOJogo(time: Time): void {
    const perfil = time.dados.tecnico;
    if (!perfil || perfil.flexibilidade < 0.35) return;
    const adv = this.times[outro(time.lado)];
    const i = time.tatica.instrucoes;
    const e = time.est;
    const ea = adv.est;
    const saldo =
      this.placarAtual[time.lado === "casa" ? 0 : 1] -
      this.placarAtual[time.lado === "casa" ? 1 : 0];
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
    this.aplicarTatica(time, comInstrucoes(time.tatica, mudanca));
    time.planoA = { ...time.planoA, tatica: comInstrucoes(time.planoA.tatica, mudanca) };
    this.registrar("mudanca-tatica", { time: time.lado, detalhe: motivo });
  }

  /**
   * Redistribui quem está em campo nas vagas de outra formação: o arranjo que soma mais, com cada
   * um de preferência no setor e na posição dele (a mesma conta da escalação automática).
   */
  private reorganizar(time: Time, vagas: readonly Vaga[]): void {
    const goleiro = time.vagas[0] ?? null;
    const livres = this.emCampoDe(time.lado).filter((a) => a !== goleiro);
    const novas: (Atleta | null)[] = vagas.map(() => null);
    novas[0] = goleiro;
    // Com um a menos, sobram vagas: as menos valiosas ficam vazias.
    const linhas = vagas.map((v, i) => ({ v, i })).filter(({ i }) => i !== 0);
    const colunas = Math.max(livres.length, linhas.length);
    const tabela = linhas.map(({ v }) =>
      Array.from({ length: colunas }, (_, k) => {
        const a = livres[k];
        return a ? valorNaVaga(a.j, v) : 0;
      }),
    );
    atribuicaoOtima(tabela).forEach((k, linha) => {
      const a = livres[k];
      const vaga = linhas[linha];
      if (a && vaga) novas[vaga.i] = a;
    });
    time.formacao = vagas;
    time.papeis = vagas.map(() => null);
    time.vagas = novas;
    this.cacheEmCampo[time.lado] = null;
    novas.forEach((a, i) => {
      if (!a) return;
      a.vaga = i;
      this.definirPapel(a, vagas[i] as Vaga, null);
      a.marcado = null;
      this.renovar(a);
    });
  }

  private trocaTatica(time: Time, sai: readonly Posicao[], entra: readonly Posicao[]): void {
    if (!this.podeTrocar(time)) return;
    const quemSai = this.emCampoDe(time.lado)
      .filter((a) => a.vaga !== 0 && sai.includes(a.j.posicao))
      .sort((a, b) => a.j.forca * a.condicao - b.j.forca * b.condicao)[0];
    const quemEntra = time.atletas
      .filter((a) => !a.usado && entra.includes(a.j.posicao))
      .sort((a, b) => b.j.forca - a.j.forca)[0];
    if (!quemSai || !quemEntra) return;
    if (time.trocasPedidas.some((t) => t.sai === quemSai || t.entra === quemEntra)) return;
    this.pedirTroca(time, quemSai, quemEntra, true);
  }

  // ---------------------------------------------------------------- pênaltis

  private disputaDePenaltis(): void {
    this.periodo = 5;
    this.s = 0;
    const placar: [number, number] = [0, 0];
    // A fila da disputa: os cobradores de pênalti do técnico, na ordem, e depois os melhores.
    const fila = (lado: LadoCampo) => {
      const emCampo = this.emCampoDe(lado);
      const escolhidos = (this.times[lado].dados.cobradores?.penaltis ?? [])
        .map((id) => emCampo.find((a) => a.j.id === id))
        .filter((a): a is Atleta => !!a);
      const resto = emCampo
        .filter((a) => !escolhidos.includes(a))
        .sort((a, b) => this.cobranca(b, "penaltis") - this.cobranca(a, "penaltis"));
      return [...escolhidos, ...resto];
    };
    const filas = { casa: fila("casa"), fora: fila("fora") };
    const cobrar = (lado: LadoCampo, n: number) => {
      const batedores = filas[lado];
      const batedor = batedores[n % Math.max(1, batedores.length)];
      const goleiro = this.goleiroDe(outro(lado));
      if (!batedor) return;
      const chance = limitar(
        0.75 +
          (this.cobranca(batedor, "penaltis") * this.esp(batedor, "penaltiFrio", goleiro) - 70) /
            300 -
          (goleiro
            ? ((0.7 * this.sub(goleiro, "penalti") + 0.3 * this.sub(goleiro, "reflexo")) *
                this.esp(goleiro, "pegadorDePenalti", batedor) -
                70) /
              300
            : -0.2),
        0.55,
        0.93,
      );
      const convertido = this.rng.chance(chance);
      if (convertido) placar[lado === "casa" ? 0 : 1]++;
      this.registrar("disputa-penaltis", {
        time: lado,
        jogador: batedor.j.id,
        valor: convertido ? 1 : 0,
        placar: [...placar] as [number, number],
      });
    };
    for (let n = 0; n < 5; n++) {
      cobrar("casa", n);
      if (placar[0] > placar[1] + (5 - n) || placar[1] > placar[0] + (5 - n - 1)) break;
      cobrar("fora", n);
      if (placar[0] > placar[1] + (5 - n - 1) || placar[1] > placar[0] + (5 - n - 1)) break;
    }
    for (let n = 5; placar[0] === placar[1] && n < 60; n++) {
      cobrar("casa", n);
      cobrar("fora", n);
    }
    this.placarPenaltis = placar;
  }

  // ---------------------------------------------------------------- saída

  private xy(p: Ponto): { x: number; y: number } {
    return { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
  }

  private montarQuadro(): Quadro {
    const posicoes: number[] = [];
    for (const lado of ["casa", "fora"] as const)
      for (const a of this.times[lado].vagas) {
        if (a) posicoes.push(Math.round(a.pos.x * 10) / 10, Math.round(a.pos.y * 10) / 10);
        else posicoes.push(Number.NaN, Number.NaN);
      }
    return {
      t: this.t,
      bola: [Math.round(this.bola.x * 10) / 10, Math.round(this.bola.y * 10) / 10],
      posicoes,
    };
  }

  private gravarQuadro(): void {
    this.quadros.push(this.montarQuadro());
  }

  /** Um segundo no mapa de calor de cada um em campo (no quadro de quem ataca para a direita). */
  private gravarCalor(): void {
    for (const lado of LADOS_CAMPO) {
      const direita = this.paraDireita(lado);
      for (const a of this.emCampoDe(lado)) {
        const q = noQuadro(a.pos, direita);
        const col = Math.min(
          MAPA_COLUNAS - 1,
          Math.max(0, Math.floor((q.x / COMPRIMENTO) * MAPA_COLUNAS)),
        );
        const lin = Math.min(
          MAPA_LINHAS - 1,
          Math.max(0, Math.floor((q.y / LARGURA) * MAPA_LINHAS)),
        );
        const mapa = (this.calor[a.j.id] ??= new Array<number>(MAPA_COLUNAS * MAPA_LINHAS).fill(0));
        mapa[lin * MAPA_COLUNAS + col]!++;
      }
    }
  }

  /** Guarda um passe (com `gravarMapas`), no quadro de quem passa. */
  private gravarPasse(dono: Atleta, para: Atleta, alvo: Ponto, certo: boolean): void {
    if (!this.opcoes.gravarMapas) return;
    const direita = this.paraDireita(dono.lado);
    const a = noQuadro(dono.pos, direita);
    const b = noQuadro(alvo, direita);
    this.passesGravados.push({
      t: this.t,
      time: dono.lado,
      de: dono.j.id,
      para: para.j.id,
      x1: Math.round(a.x * 10) / 10,
      y1: Math.round(a.y * 10) / 10,
      x2: Math.round(b.x * 10) / 10,
      y2: Math.round(b.y * 10) / 10,
      certo,
    });
  }

  /**
   * Estatísticas e notas até o momento, sem mexer na partida: é o que a tela mostra durante o jogo
   * para o técnico ver quem está rendendo. A nota parcial considera o placar de agora.
   */
  parcial(): {
    estatisticas: Record<LadoCampo, EstatisticasTime>;
    jogadores: EstatisticasJogador[];
  } {
    if (this.encerrada) {
      const r = this.resultado();
      return {
        estatisticas: { casa: { ...r.estatisticas.casa }, fora: { ...r.estatisticas.fora } },
        jogadores: [...r.jogadores],
      };
    }
    const total = this.times.casa.est.posse + this.times.fora.est.posse || 1;
    const posseCasa = Math.round((this.times.casa.est.posse / total) * 100);
    const estatisticas = {
      casa: {
        ...this.times.casa.est,
        ...this.estatisticasDaTatica(this.times.casa),
        posse: posseCasa,
        xg: Math.round(this.times.casa.est.xg * 100) / 100,
      },
      fora: {
        ...this.times.fora.est,
        ...this.estatisticasDaTatica(this.times.fora),
        posse: 100 - posseCasa,
        xg: Math.round(this.times.fora.est.xg * 100) / 100,
      },
    };
    const jogadores: EstatisticasJogador[] = [];
    for (const time of Object.values(this.times)) {
      const sofridos = this.placarAtual[time.lado === "casa" ? 1 : 0];
      const feitos = this.placarAtual[time.lado === "casa" ? 0 : 1];
      for (const a of time.atletas) {
        if (!a.usado) continue;
        const saiu = a.saiuEm ?? this.t;
        const e: EstatisticasJogador = {
          ...a.est,
          minutos: Math.max(0, Math.round((saiu - Math.max(0, a.entrouEm)) / 60)),
          condicaoFinal: Math.round(a.condicao),
          distancia: Math.round(a.est.distancia),
        };
        e.nota = this.nota(a, feitos, sofridos, e);
        jogadores.push(e);
      }
    }
    return { estatisticas, jogadores };
  }

  private fecharEstatisticas(): void {
    const total = this.times.casa.est.posse + this.times.fora.est.posse || 1;
    const posseCasa = Math.round((this.times.casa.est.posse / total) * 100);
    this.times.casa.est.posse = posseCasa;
    this.times.fora.est.posse = 100 - posseCasa;
    for (const time of Object.values(this.times)) {
      time.est.xg = Math.round(time.est.xg * 100) / 100;
      Object.assign(time.est, this.estatisticasDaTatica(time));
      const sofridos = this.placarAtual[time.lado === "casa" ? 1 : 0];
      const feitos = this.placarAtual[time.lado === "casa" ? 0 : 1];
      for (const a of time.atletas) {
        if (!a.usado) continue;
        const saiu = a.saiuEm ?? this.t;
        a.est.minutos = Math.max(1, Math.round((saiu - Math.max(0, a.entrouEm)) / 60));
        a.est.condicaoFinal = Math.round(a.condicao);
        a.est.distancia = Math.round(a.est.distancia);
        a.est.nota = this.nota(a, feitos, sofridos);
      }
    }
  }

  /** Nota de 0,5 a 10: parte de 6 e soma o que o jogador fez. */
  private nota(
    a: Atleta,
    feitos: number,
    sofridos: number,
    e: EstatisticasJogador = a.est,
  ): number {
    const posicao = a.papel ? DADOS_FUNCAO[a.papel.funcao].familia : a.j.posicao;
    let n = 6;
    n += 1.15 * e.gols + 0.7 * e.assistencias + 0.2 * e.chutesNoGol + 0.2 * e.passesDecisivos;
    // Chute para fora e passe errado descontam; passe certo soma pouco (volume não é nota).
    n -= 0.06 * (e.chutes - e.chutesNoGol);
    n += 0.006 * e.passesCertos - 0.05 * (e.passes - e.passesCertos);
    n += 0.1 * e.desarmes + 0.025 * e.interceptacoes - 0.1 * e.faltas;
    // Quem quase não participou do jogo não sai bem avaliado.
    const participacao = e.passes + e.desarmes + e.interceptacoes + e.chutes + e.dribles;
    if (posicao !== "G" && e.minutos >= 60 && participacao < 20) n -= 0.4;
    n -= 0.5 * e.amarelos + (e.vermelho ? 2 : 0) + e.golsContra;
    if (posicao === "G") {
      n += 0.35 * e.defesas - 0.45 * e.golsSofridos;
      if (e.golsSofridos === 0 && e.minutos >= 60) n += 0.6;
    } else if (posicao === "Z" || posicao === "L") {
      n -= 0.2 * e.golsSofridos;
      if (e.golsSofridos === 0 && e.minutos >= 60) n += 0.4;
    }
    n += feitos > sofridos ? 0.3 : feitos < sofridos ? -0.3 : 0;
    // Nota alta é rara: acima de 7, ela se aproxima de 10 sem chegar (um hat-trick com jogo bom
    // fica perto de 9,5; o 10 é raríssimo), como nas notas do futebol de verdade.
    if (n > 7) n = 7 + 3 * (1 - Math.exp(-(n - 7) / 2.5));
    if (e.minutos < 20) n = 6 + (n - 6) * (e.minutos / 20);
    return limitar(Math.round(n * 2) / 2, 0.5, 10);
  }

  resultado(): ResultadoPartida {
    const [c, f] = this.placarAtual;
    const p = this.placarPenaltis;
    const vencedor: LadoCampo | "empate" =
      c > f ? "casa" : f > c ? "fora" : p ? (p[0] > p[1] ? "casa" : "fora") : "empate";
    const jogadores = [...this.times.casa.atletas, ...this.times.fora.atletas]
      .filter((a) => a.usado)
      .map((a) => a.est);
    return {
      placar: [c, f],
      ...(p ? { penaltis: p } : {}),
      vencedor,
      eventos: this.eventosRegistrados,
      estatisticas: { casa: this.times.casa.est, fora: this.times.fora.est },
      jogadores,
      vagas: {
        casa: this.opcoes.casa.escalacao.titulares,
        fora: this.opcoes.fora.escalacao.titulares,
      },
      ...(this.opcoes.gravarQuadros ? { quadros: this.quadros } : {}),
      ...(this.opcoes.gravarMapas
        ? { mapas: { calor: this.calor, passes: this.passesGravados } }
        : {}),
      duracao: this.t,
    };
  }
}

/** Simula a partida inteira de uma vez (jogos da CPU e testes). */
export function simularPartida(opcoes: OpcoesPartida): ResultadoPartida {
  return new Partida(opcoes).simular();
}
