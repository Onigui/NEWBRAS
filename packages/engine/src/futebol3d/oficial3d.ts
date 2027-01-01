/**
 * A partida com corpo por fora: as perguntas e as ordens que a tela e a carreira fazem a um jogo
 * (relógio, lances, trocas, tática, formação, planos B e C, grito, notas e estatísticas), as mesmas do
 * motor que ela vai substituir. Por dentro, o `Jogo3D`.
 *
 * O técnico olha o jogo a cada minuto do relógio: é quando os gatilhos dos planos e o técnico da CPU
 * agem. A tela anda com o jogo direto (`jogo.umPasso`), e tudo aqui acompanha sozinho.
 */
import { DADOS_FUNCAO, type PapelEmCampo } from "@newbras/data";
import { chave } from "@newbras/textos";
import { atribuicaoOtima, valorNaVaga, vagasDaEscalacao } from "../partida/escalacao";
import { FORMACOES, type Formacao, type Vaga } from "../partida/formacoes";
import { limparIndividuais, type InstrucoesIndividuais } from "../partida/individuais";
import { lerAdversario, taticaDaCpu } from "../partida/leitura";
import type { GritoDoTecnico, ReacaoAoGrito } from "../partida/motor";
import { notaDoJogador, PESOS_COM_CORPO } from "../partida/notas";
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
  ResultadoPartida,
} from "../partida/tipos";
import { Controle } from "./controle3d";
import { Jogo3D, type Jogador3, type Lado } from "./jogo3d";
import { definirIndividuais, definirPapel } from "./montar3d";
import { NOME_DO_LADO } from "./sumula3d";

const LADOS: readonly LadoCampo[] = ["casa", "fora"];
/** O grito vale 10 minutos do relógio. */
const DURACAO_DO_GRITO = 10;
const indice = (lado: LadoCampo): Lado => (lado === "casa" ? 0 : 1);

/**
 * Os números de volume contam uma partida de 8 minutos de bola rolando; a tela mostra os de um jogo de
 * 90. Chutes, gols, faltas, escanteios e cartões já saem do tamanho certo e não mudam.
 */
export const VOLUME = {
  passes: 4,
  desarmes: 1.8,
  interceptacoes: 1,
  dribles: 2.5,
  cruzamentos: 3,
  distancia: 5.2,
} as const;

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
  grito: { tipo: GritoDoTecnico; ate: number } | null;
  ultimoGrito: number | null;
  /** Gols e expulsões que o técnico da CPU já viu. */
  gols: number;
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

export class Partida3D {
  readonly jogo: Jogo3D;
  private readonly opcoes: OpcoesPartida;
  private readonly comando: Record<LadoCampo, Comando>;
  /** Mudanças de tática, que não são lances da súmula: guardadas com o lance depois do qual vieram. */
  private readonly mudancas: { depoisDe: number; evento: Evento }[] = [];
  /** Sem técnico na tela (simulação): o gatilho troca o plano direto. */
  private semTecnicoNaTela = false;

  constructor(opcoes: OpcoesPartida, altura?: (id: string) => number) {
    this.opcoes = opcoes;
    this.jogo = new Jogo3D({
      semente: opcoes.semente,
      casa: opcoes.casa,
      fora: opcoes.fora,
      ...(altura ? { altura } : {}),
      ...(opcoes.neutro ? { neutro: true } : {}),
      ...(opcoes.piso ? { piso: opcoes.piso } : {}),
      ...(opcoes.diaNormal ? { diaNormal: true } : {}),
      ...(opcoes.desempate ? { desempate: opcoes.desempate } : {}),
      ...(opcoes.agregado ? { agregado: opcoes.agregado } : {}),
      ...(opcoes.substituicoes !== undefined ? { substituicoes: opcoes.substituicoes } : {}),
    });
    const comando = (lado: LadoCampo): Comando => {
      const dados = opcoes[lado];
      const tatica = normalizarTatica(dados.tatica);
      const vagas = vagasDaEscalacao(dados.escalacao);
      return {
        tatica,
        planoA: { tatica, vagas },
        planos: dados.planos ? normalizarPlanos(dados.planos) : null,
        planoAtivo: "A",
        planoSugerido: null,
        gatilhosUsados: new Set(),
        papeisEscolhidos: vagas.map((_, i) => dados.escalacao.papeis?.[i] ?? null),
        cpu: !!dados.cpu,
        grito: null,
        ultimoGrito: null,
        cpuOlhou: 0,
        gols: 0,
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
    this.jogo.aoMinuto = (minuto) => this.aCadaMinuto(minuto);
  }

  // ---------------------------------------------------------------- consultas

  /** Segundos do relógio desde o começo do jogo (sem parar nos acréscimos). */
  get tempo(): number {
    const { arbitro } = this.jogo;
    return Math.round((arbitro.minuto + arbitro.minutoDoAcrescimo) * 60);
  }
  get terminada(): boolean {
    return this.jogo.arbitro.acabou;
  }
  get placar(): readonly [number, number] {
    return this.jogo.placar;
  }
  /** Quantas cobranças entraram na disputa de pênaltis, se houve. */
  get penaltis(): readonly [number, number] | null {
    const d = this.jogo.arbitro.disputa;
    return d
      ? [d.cobrancas[0].filter(Boolean).length, d.cobrancas[1].filter(Boolean).length]
      : null;
  }
  /** Os lances do jogo, com as mudanças de tática no lugar delas. */
  get eventos(): readonly Evento[] {
    const { lances } = this.jogo.sumula;
    if (!this.mudancas.length) return lances;
    const saida: Evento[] = [];
    let k = 0;
    lances.forEach((e, i) => {
      for (; this.mudancas[k] && this.mudancas[k]!.depoisDe <= i; k++)
        saida.push(this.mudancas[k]!.evento);
      saida.push(e);
    });
    for (; k < this.mudancas.length; k++) saida.push(this.mudancas[k]!.evento);
    return saida;
  }
  get relogio(): { periodo: Periodo; minuto: number; acrescimo?: number } {
    const { arbitro } = this.jogo;
    const depois = arbitro.minutoDoAcrescimo;
    if (arbitro.periodo === 5) return { periodo: 5, minuto: 120 };
    return depois > 0
      ? {
          periodo: arbitro.periodo,
          minuto: Math.round(arbitro.minuto),
          acrescimo: Math.floor(depois) + 1,
        }
      : { periodo: arbitro.periodo, minuto: Math.floor(arbitro.minuto) + 1 };
  }
  /** Os minutos de acréscimo já mostrados neste tempo (null: ainda não). */
  get acrescimoDado(): number | null {
    const { arbitro } = this.jogo;
    if (!arbitro.acrescimo) return null;
    return this.jogo.eventos.findLast((e) => e.tipo === "acrescimo")?.valor ?? null;
  }
  get jogoParado(): boolean {
    return this.jogo.arbitro.fase !== "jogo";
  }
  get noIntervalo(): boolean {
    return this.jogo.arbitro.fase === "intervalo";
  }
  /** Quem está com a bola, ou para quem ela vai (null: ninguém). */
  get comABola(): Jogador3 | null {
    const g = this.jogo;
    const { arbitro } = g;
    // No gol, a tela mostra quem fez.
    if (arbitro.fase === "gol") return g.jogadores[arbitro.autorDoGol] ?? null;
    if (arbitro.fase === "parada") return g.jogadores[arbitro.parada?.cobrador ?? -1] ?? null;
    if (arbitro.fase !== "jogo") return null;
    return g.jogadores[g.naMao >= 0 ? g.naMao : g.ultimo] ?? null;
  }

  /**
   * Os jogadores do time na ordem das vagas: quem entrou fica no lugar de quem saiu, e o expulso
   * continua na vaga dele.
   */
  private doTime(lado: LadoCampo): Jogador3[] {
    const time = indice(lado);
    const vagas: Jogador3[] = [];
    const vaga = new Map<number, number>();
    const quemEntrou = new Map<number, number>();
    for (const e of this.jogo.eventos)
      if (e.tipo === "substituicao") quemEntrou.set(e.outro!, e.jogador);
    for (const j of this.jogo.jogadores) {
      if (j.time !== time) continue;
      const saiu = quemEntrou.get(j.i);
      const k = saiu === undefined ? vagas.length : vaga.get(saiu)!;
      vaga.set(j.i, k);
      vagas[k] = j;
    }
    return vagas;
  }

  /** Quem está em cada vaga (null = vaga vazia, por expulsão). */
  emCampo(lado: LadoCampo): readonly (string | null)[] {
    return this.doTime(lado).map((j) => (j.expulso ? null : j.id));
  }
  humor(lado: LadoCampo): ReadonlyMap<string, Humor> {
    return new Map(this.doTime(lado).map((j) => [j.id, j.humor]));
  }

  // ---------------------------------------------------------------- o jogo andando

  /** Anda `segundos` de jogo de verdade (não do relógio). */
  avancar(segundos: number): void {
    this.jogo.avancar(segundos);
  }
  /** Joga até o fim, com os dois times se virando sozinhos. */
  simular(): ResultadoPartida {
    this.simularSozinha();
    while (!this.terminada) this.avancar(10);
    return this.resultado();
  }
  /** Daqui em diante ninguém decide na hora: os planos entram e os cansados saem sozinhos. */
  simularSozinha(): void {
    this.semTecnicoNaTela = true;
    for (const { banco } of this.jogo.times) banco.sozinho = true;
    for (const lado of LADOS) {
      const sugerido = this.comando[lado].planoSugerido;
      if (sugerido) this.usarPlano(lado, sugerido);
    }
  }

  /** A cada minuto do relógio: o grito passa, os gatilhos dos planos e o técnico da CPU. */
  private aCadaMinuto(minuto: number): void {
    const { arbitro, placar } = this.jogo;
    if (arbitro.periodo === 5 || arbitro.acabou) return;
    const agitado = placar[0] + placar[1] + this.jogo.jogadores.filter((j) => j.expulso).length;
    for (const lado of LADOS) {
      const c = this.comando[lado];
      if (c.grito && minuto >= c.grito.ate) {
        c.grito = null;
        this.jogo.times[indice(lado)].grito = null;
      }
      this.verGatilhos(lado, minuto);
      // Gol e expulsão: o técnico da CPU relê o jogo no minuto seguinte.
      const mudou = agitado !== c.gols;
      c.gols = agitado;
      if (c.cpu && minuto >= 20 && (minuto % 5 === 0 || mudou || c.cpuOlhou < 0)) {
        c.cpuOlhou = minuto;
        this.tecnicoCpu(lado, minuto);
      }
      // O técnico da CPU com perfil também lê as estatísticas a cada 15 minutos.
      if (c.cpu && this.opcoes[lado].tecnico && minuto >= 15 && minuto % 15 === 0)
        this.lerOJogo(lado);
    }
  }

  /** A pessoa pega um dos times na mão: daqui em diante ela manda em quem está com a bola. */
  assumir(lado: LadoCampo): Controle {
    return (this.jogo.controle = new Controle(this.jogo, indice(lado)));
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
      plano.formacao ? { formacao: plano.formacao } : {},
    );
    return true;
  }

  private mudancaTatica(lado: LadoCampo, detalhe: string, tatica: Evento["tatica"] = {}): void {
    const { sumula, arbitro } = this.jogo;
    this.mudancas.push({
      depoisDe: sumula.lances.length,
      evento: {
        tipo: "mudanca-tatica",
        segundo: arbitro.segundo,
        ...this.relogio,
        time: lado,
        detalhe,
        tatica: { estilo: this.comando[lado].tatica.estilo, ...tatica },
      },
    });
  }

  private verGatilhos(lado: LadoCampo, minuto: number): void {
    const c = this.comando[lado];
    if (!c.planos || c.cpu || c.planoSugerido) return;
    const [gc, gf] = this.jogo.placar;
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
   * O técnico da CPU olha placar, minuto, diferença de força e número
   * de jogadores e decide uma postura de -2 (fechar a casinha) a +2 (todo mundo no ataque).
   * Muda estilo, marcação, formação e, se der, faz uma troca tática. Sem sorteio.
   */
  private tecnicoCpu(lado: LadoCampo, minuto: number): void {
    const c = this.comando[lado];
    const outroLado: LadoCampo = lado === "casa" ? "fora" : "casa";
    const [gc, gf] = this.jogo.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const forca = (l: LadoCampo) => {
      const em = this.doTime(l).filter((j) => j.ativo);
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
        // Tudo ou nada só no fim.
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
        // Ganhando por um, segue no jeito dele e só fecha nos minutos finais.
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
    const amarelados = this.doTime(lado).filter((j) => j.ativo && j.amarelos > 0).length;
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
    const mudouPostura = postura !== (c.posturaCpu ?? 0);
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
    this.mudancaTatica(lado, motivo, {
      ...(umAMenos ? { umAMenos } : {}),
      ...(nomeFormacao ? { formacao: nomeFormacao } : {}),
      estilo,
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
    const e = this.jogo.sumula.times[indice(lado)];
    const ea = this.jogo.sumula.times[indice(outroLado)];
    const chutes = (l: LadoCampo) =>
      this.jogo.jogadores.reduce(
        (s, j) => s + (j.time === indice(l) ? this.jogo.sumula.de(j).chutes : 0),
        0,
      );
    const [gc, gf] = this.jogo.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const posse = e.posse / Math.max(1, e.posse + ea.posse);
    let mudanca: Partial<Instrucoes> | null = null;
    let motivo = "";
    if (
      ea.cruzamentos >= 5 &&
      ea.cruzamentos > 1.5 * Math.max(1, e.cruzamentos) &&
      i.fechar !== "pontas"
    ) {
      mudanca = { fechar: "pontas" };
      motivo = chave("fecha as pontas para parar os cruzamentos");
    } else if (chutes(outroLado) >= 2 * Math.max(3, chutes(lado)) && i.bloco !== -1) {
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
    const goleiro = time.find((j) => j.goleiro && j.ativo);
    const livres = time.filter((j) => j !== goleiro && j.ativo);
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
      .filter((j) => j.ativo && !j.goleiro && sai.includes(j.dados.posicao))
      .sort((a, b) => a.forca * a.gas - b.forca * b.gas)[0];
    const quemEntra = this.banco(lado)
      .reservas.filter((r) => entra.includes(r.posicao))
      .sort((a, b) => b.forca - a.forca)[0];
    if (quemSai && quemEntra) this.substituir(lado, quemSai.id, quemEntra.id);
  }

  // ---------------------------------------------------------------- trocas

  private banco(lado: LadoCampo) {
    return this.jogo.times[indice(lado)].banco;
  }
  substituir(lado: LadoCampo, saiId: string, entraId: string): boolean {
    return this.banco(lado).pedir(saiId, entraId);
  }
  /** Desiste de uma troca que ainda não entrou. */
  desistirDaTroca(lado: LadoCampo, saiId: string): void {
    this.banco(lado).desistir(saiId);
  }
  trocasEsperando(lado: LadoCampo): readonly (readonly [string, string])[] {
    return this.banco(lado).pedidas.map((p) => [p.sai, p.entra] as const);
  }
  reservas(lado: LadoCampo): readonly string[] {
    const b = this.banco(lado);
    return b.reservas.filter((r) => !b.pedidas.some((p) => p.entra === r.id)).map((r) => r.id);
  }
  trocasRestantes(lado: LadoCampo): number {
    return this.banco(lado).restantes;
  }
  /** Em quantas paradas ele ainda pode trocar (o intervalo não conta). */
  paradasParaTrocar(lado: LadoCampo): number {
    return this.banco(lado).paradas;
  }
  machucadosEmCampo(lado: LadoCampo): readonly string[] {
    return this.doTime(lado)
      .filter((j) => j.ativo && j.lesionado)
      .map((j) => j.id);
  }
  /** Quem decide é a pessoa: o time dela não troca ninguém sozinho. */
  decidirNaHora(lado: LadoCampo, sim: boolean): void {
    if (!this.comando[lado].cpu) this.banco(lado).sozinho = !sim;
  }
  entregarParaCpu(lado: LadoCampo): void {
    const c = this.comando[lado];
    c.cpu = true;
    c.cpuOlhou = -1;
    this.banco(lado).sozinho = true;
  }

  // ---------------------------------------------------------------- tática e formação

  tatica(lado: LadoCampo): Tatica {
    return this.comando[lado].tatica;
  }
  mudarTatica(lado: LadoCampo, tatica: Tatica): void {
    const t = normalizarTatica(tatica);
    this.comando[lado].tatica = t;
    this.jogo.times[indice(lado)].plano.mudar(t);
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
    if (j) definirIndividuais(j, limparIndividuais(ind));
  }

  /** As vagas de agora, na ordem das vagas do time. */
  vagas(lado: LadoCampo): readonly Vaga[] {
    return this.doTime(lado).map((j) => j.vaga);
  }
  /** Condição física de quem está em campo (0 a 100; null = vaga vazia). */
  condicoes(lado: LadoCampo): readonly (number | null)[] {
    return this.doTime(lado).map((j) => (j.expulso ? null : Math.round(j.gas * 100)));
  }
  papeis(lado: LadoCampo): readonly (PapelEmCampo | null)[] {
    return this.doTime(lado).map((j) => (j.expulso ? null : j.papel));
  }
  papeisEscolhidos(lado: LadoCampo): readonly (PapelEmCampo | null)[] {
    return this.comando[lado].papeisEscolhidos;
  }

  /** Põe o jogador numa vaga (e a função que cabe nela). */
  private colocar(j: Jogador3, vaga: Vaga, escolhido: PapelEmCampo | null): void {
    definirPapel(j, vaga, escolhido);
    // O desenho sem a bola depende de quem está em cada vaga: refaz.
    const { plano } = this.jogo.times[j.time];
    plano.mudar(plano.tatica);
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

  private get minuto(): number {
    return this.jogo.arbitro.minuto;
  }

  podeGritar(lado: LadoCampo): boolean {
    const c = this.comando[lado];
    return (
      !this.terminada && this.minuto - (c.ultimoGrito ?? -DURACAO_DO_GRITO) >= DURACAO_DO_GRITO
    );
  }

  /** Grito da beira do campo, com os mesmos efeitos de sempre (vale 10 minutos). */
  gritar(lado: LadoCampo, tipo: GritoDoTecnico): ReacaoAoGrito | null {
    if (!this.podeGritar(lado)) return null;
    const [gc, gf] = this.jogo.placar;
    const saldo = lado === "casa" ? gc - gf : gf - gc;
    const { minuto } = this;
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
    c.ultimoGrito = minuto;
    c.grito = { tipo, ate: minuto + DURACAO_DO_GRITO };
    this.jogo.times[indice(lado)].grito = { fator, faltas: tipo === "acalmar" ? 0.7 : 1 };
    return tipo === "acalmar" ? "bem" : fator > 1 ? "bem" : fator < 1 ? "mal" : "nada";
  }

  gritoAtivo(lado: LadoCampo): GritoDoTecnico | null {
    const g = this.comando[lado].grito;
    return g && this.minuto < g.ate ? g.tipo : null;
  }

  // ---------------------------------------------------------------- números

  private estatisticasDoTime(lado: LadoCampo): EstatisticasTime {
    const { jogo } = this;
    const time = indice(lado);
    const t = jogo.sumula.times[time];
    const todos = jogo.sumula.times[0].posse + jogo.sumula.times[1].posse;
    const daCasa = todos ? Math.round((jogo.sumula.times[0].posse / todos) * 100) : 50;
    const soma = {
      chutes: 0,
      chutesNoGol: 0,
      passes: 0,
      passesCertos: 0,
      dribles: 0,
      desarmes: 0,
      interceptacoes: 0,
      faltas: 0,
      defesas: 0,
    };
    for (const j of jogo.jogadores)
      if (j.time === time) {
        const f = jogo.sumula.de(j);
        for (const k of Object.keys(soma) as (keyof typeof soma)[]) soma[k] += f[k];
      }
    return {
      gols: jogo.placar[time],
      posse: time ? 100 - daCasa : daCasa,
      chutes: soma.chutes,
      chutesNoGol: soma.chutesNoGol,
      xg: Math.round(t.xg * 100) / 100,
      passes: Math.round(soma.passes * VOLUME.passes),
      passesCertos: Math.round(soma.passesCertos * VOLUME.passes),
      dribles: Math.round(t.driblesTentados * VOLUME.dribles),
      driblesCertos: Math.round(soma.dribles * VOLUME.dribles),
      desarmes: Math.round(soma.desarmes * VOLUME.desarmes),
      interceptacoes: Math.round(soma.interceptacoes * VOLUME.interceptacoes),
      cruzamentos: Math.round(t.cruzamentos * VOLUME.cruzamentos),
      escanteios: t.escanteios,
      faltas: soma.faltas,
      impedimentos: t.impedimentos,
      amarelos: t.amarelos,
      vermelhos: t.vermelhos,
      defesas: soma.defesas,
      substituicoes: t.substituicoes,
      ...(t.linhaVezes ? { linhaMedia: Math.round((t.linhaSoma / t.linhaVezes) * 10) / 10 } : {}),
      recuperacoesNoAtaque: t.recuperacoesNoAtaque,
      // Só os passes que o adversário trocou no campo dele, por bola que perdeu lá.
      passesPorDesarme:
        jogo.sumula.passes.filter((p) => p.time !== lado && p.x1 < 52.5).length /
        Math.max(1, t.recuperacoesNoAtaque),
    };
  }

  private estatisticasDosJogadores(): EstatisticasJogador[] {
    const { jogo } = this;
    const minuto = jogo.arbitro.minuto;
    const titulares = new Set([
      ...this.opcoes.casa.escalacao.titulares,
      ...this.opcoes.fora.escalacao.titulares,
    ]);
    return jogo.jogadores.map((j) => {
      const f = jogo.sumula.de(j);
      const e: EstatisticasJogador = {
        id: j.id,
        time: NOME_DO_LADO[j.time],
        titular: titulares.has(j.id),
        humor: j.humor,
        papel: j.papel,
        minutos: Math.max(1, Math.round((j.saiu ?? minuto) - j.entrou)),
        gols: f.gols,
        golsContra: f.golsContra,
        assistencias: f.assistencias,
        chutes: f.chutes,
        chutesNoGol: f.chutesNoGol,
        passes: Math.round(f.passes * VOLUME.passes),
        passesCertos: Math.round(f.passesCertos * VOLUME.passes),
        passesDecisivos: f.passesDecisivos,
        dribles: Math.round(f.dribles * VOLUME.dribles),
        desarmes: Math.round(f.desarmes * VOLUME.desarmes),
        interceptacoes: Math.round(f.interceptacoes * VOLUME.interceptacoes),
        faltas: f.faltas,
        faltasSofridas: f.faltasSofridas,
        defesas: f.defesas,
        golsSofridos: f.golsSofridos,
        amarelos: j.amarelos,
        vermelho: j.expulso,
        lesionado: j.lesionado,
        distancia: Math.round(f.distancia * VOLUME.distancia),
        condicaoFinal: Math.round(j.gas * 100),
        nota: 6,
      };
      e.nota = notaDoJogador(
        DADOS_FUNCAO[j.papel.funcao].familia,
        e,
        jogo.placar[j.time],
        jogo.placar[j.time ? 0 : 1],
        PESOS_COM_CORPO,
      );
      return e;
    });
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
    const [c, f] = this.placar;
    const p = this.penaltis;
    const vencedor: LadoCampo | "empate" =
      c > f ? "casa" : f > c ? "fora" : p ? (p[0] > p[1] ? "casa" : "fora") : "empate";
    const { estatisticas, jogadores } = this.parcial();
    const { sumula } = this.jogo;
    return {
      placar: [c, f],
      ...(p ? { penaltis: p } : {}),
      vencedor,
      eventos: this.eventos,
      estatisticas,
      jogadores,
      vagas: {
        casa: this.opcoes.casa.escalacao.titulares,
        fora: this.opcoes.fora.escalacao.titulares,
      },
      ...(this.opcoes.gravarMapas
        ? { mapas: { calor: sumula.mapaDeCalor(), passes: sumula.passes } }
        : {}),
      duracao: this.tempo,
    };
  }
}
