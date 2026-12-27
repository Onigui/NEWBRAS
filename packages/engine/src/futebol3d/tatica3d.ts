/**
 * A tática de cada time na partida com corpo: o que o técnico pediu (estilo, instruções, especiais,
 * bola parada, marcação individual) já traduzido para o que a cabeça dos jogadores consulta a cada
 * decisão. Comando é preferência, não proibição: muda o quanto cada escolha vale, e o jogador ainda
 * olha o campo.
 */
import { FORMACOES, type Formacao, type Vaga } from "../partida/formacoes";
import { casarVagas } from "../partida/previa";
import {
  normalizarTatica,
  perfilDaTatica,
  type EspecialComBola,
  type EspecialSemBola,
  type PerfilTatico,
  type Tatica,
} from "../partida/tatica";
import type { Jogador3, Jogo3D, Lado } from "./jogo3d";
import { limita, mistura, type V2 } from "./vetor";

/** Depois que a bola muda de dono, por quanto tempo valem o "ao recuperar" e o "ao perder" (s). */
const TRANSICAO = 4;
const CONTRAPRESSAO = 3.2;

export class Plano {
  tatica: Tatica;
  perfil: PerfilTatico;
  /** A partir de quando o time pode parar outro contra-ataque com falta. */
  podeFaltaTatica = 0;
  private semBola: { chave: string; vagas: Map<number, Vaga> } | null = null;

  constructor(
    private readonly jogo: Jogo3D,
    private readonly lado: Lado,
    tatica: unknown,
  ) {
    this.tatica = normalizarTatica(tatica);
    this.perfil = perfilDaTatica(this.tatica);
  }

  /** O técnico mudou a tática (no meio do jogo também). */
  mudar(tatica: Tatica) {
    this.tatica = normalizarTatica(tatica);
    this.perfil = perfilDaTatica(this.tatica);
    this.semBola = null;
  }

  tem(e: EspecialComBola | EspecialSemBola): boolean {
    return this.perfil.especial.has(e);
  }

  // ---------- transições

  /** Acabou de recuperar a bola: 1 contra-ataca, -1 segura, 0 segue normal. */
  get recuperou(): number {
    const g = this.jogo;
    return g.posse === this.lado && g.t - g.posseEm < TRANSICAO ? this.perfil.aoRecuperar : 0;
  }
  /** Acabou de perder a bola: 1 pressiona na hora, -1 recompõe. */
  get perdeu(): number {
    const g = this.jogo;
    return g.posse !== this.lado && g.t - g.posseEm < CONTRAPRESSAO ? this.perfil.aoPerder : 0;
  }

  /** O quanto a tática cansa: pressionar e jogar adiantado custam fôlego. */
  get esforco(): number {
    return this.perfil.desgaste * (this.tatica.formacaoSemBola ? 1.1 : 1);
  }

  // ---------- quem faz o quê

  /**
   * A vaga de cada um sem a bola: com formação própria para defender, cada um vai para a vaga mais
   * perto da dele no outro desenho.
   */
  vaga(j: Jogador3, defendendo: boolean): Vaga {
    const nome = this.tatica.formacaoSemBola;
    const destino = defendendo && nome ? FORMACOES[nome as Formacao] : undefined;
    if (!destino) return j.vaga;
    const time = this.jogo.doTime(this.lado);
    const chave = time.map((o) => `${o.i}:${o.vaga.x},${o.vaga.y}`).join(";");
    if (this.semBola?.chave !== chave) {
      const casadas = casarVagas(
        time.map((o) => o.vaga),
        destino,
      );
      this.semBola = {
        chave,
        vagas: new Map(time.flatMap((o, k) => (casadas[k] ? [[o.i, casadas[k]] as const] : []))),
      };
    }
    return this.semBola.vagas.get(j.i) ?? j.vaga;
  }

  /** O mais recuado e o mais adiantado da linha no desenho: o bloco vai de um ao outro. */
  faixa(defendendo: boolean): { min: number; max: number } {
    let min = 99;
    let max = 0;
    for (const j of this.jogo.doTime(this.lado)) {
      if (j.goleiro) continue;
      const { x } = this.vaga(j, defendendo);
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
    return { min, max };
  }

  /** O fôlego médio do time (0 a 1). */
  get gas(): number {
    const time = this.jogo.doTime(this.lado).filter((j) => !j.goleiro);
    return time.reduce((a, j) => a + j.gas, 0) / Math.max(1, time.length);
  }

  /** O pivô: o atacante que segura a bola de costas (forte e bom no alto). */
  get pivo(): Jogador3 | null {
    if (!this.tem("pivo")) return null;
    const na = this.jogo.doTime(this.lado).filter((j) => j.vaga.posicao === "A");
    const nota = (j: Jogador3) => j.notas.cabeca + j.notas.impulsao + j.notas.forca;
    return na.length ? na.reduce((a, b) => (nota(b) > nota(a) ? b : a)) : null;
  }

  /** Fica na frente esperando o contra-ataque: pela ordem dele ou por "três na frente". */
  ficaNaFrente(j: Jogador3): boolean {
    if (j.goleiro) return false;
    if (j.ind.voltar === false) return true;
    if (!this.tem("tres-na-frente")) return false;
    const frente = this.jogo
      .doTime(this.lado)
      .filter((o) => !o.goleiro)
      .sort((a, b) => b.vaga.x - a.vaga.x)
      .slice(0, 3);
    return frente.includes(j);
  }

  /** A marcação individual: a do técnico; ou, com "marcar o craque", o melhor marcador no melhor deles. */
  marcacaoIndividual(): { marcador: number; alvo: number } | null {
    const g = this.jogo;
    const nossos = g.doTime(this.lado).filter((j) => !j.goleiro);
    const deles = g.jogadores.filter((j) => j.time !== this.lado && !j.goleiro && j.ativo);
    const pedida = g.times[this.lado].dados.marcacaoIndividual;
    if (pedida) {
      const marcador = nossos.find((j) => j.id === pedida.marcador);
      const alvo = deles.find((j) => j.id === pedida.alvo);
      if (marcador && alvo) return { marcador: marcador.i, alvo: alvo.i };
    }
    if (!this.tem("marcar-o-craque") || !nossos.length || !deles.length) return null;
    const marca = (j: Jogador3) => j.notas.marcacao + j.notas.desarme;
    return {
      marcador: nossos.reduce((a, b) => (marca(b) > marca(a) ? b : a)).i,
      alvo: deles.reduce((a, b) => (b.forca > a.forca ? b : a)).i,
    };
  }

  /** Quantos saem na bola do adversário (a bola no quadro do time que defende: o próprio gol em -52,5). */
  quantosNaBola(bola: V2, goleiroDeles: boolean): number {
    const { pressao } = this.tatica.instrucoes;
    const { perfil } = this;
    const base = pressao === "leve" ? 1 : pressao === "pesada" ? 2 : 3;
    if (this.perdeu === -1) return 1;
    let n = base;
    if (this.perdeu === 1) n++;
    else if (perfil.pressionaNoAlto && bola.x > 0) n++;
    else if (perfil.esperaNoCampo && bola.x > 8) n = 1;
    if (this.dobra(bola)) n++;
    if (goleiroDeles && this.tem("pressionar-goleiro")) n = Math.max(n, 2);
    return Math.min(3, n);
  }

  /** Até onde (x no quadro do time) alguém sai para apertar quem está com a bola. */
  ateOndeAperta(): number {
    const { bloco, pressao } = this.tatica.instrucoes;
    if (this.perdeu === 1 || this.tem("pressionar-goleiro")) return 60;
    if (bloco === 1) return 60;
    // Sem ordem de pressionar, o time espera do meio para trás: quem sai jogando tem tempo.
    const base = bloco === -1 ? 4 : 20;
    return base + (pressao === "leve" ? 0 : pressao === "pesada" ? 9 : 18);
  }

  /** A que distância quem aperta cerca o dono da bola (m), conforme o lugar e a pressão pedida. */
  cerco(bola: V2): number {
    const { pressao } = this.tatica.instrucoes;
    const base = pressao === "leve" ? 3.6 : pressao === "pesada" ? 2.7 : 1.6;
    // Perto do próprio gol, chega junto.
    return base * limita((bola.x + 34) / 22, 0.35, 1);
  }

  /** Dobra nas pontas: a bola aberta no nosso campo é a armadilha combinada. */
  dobra(bola: V2): boolean {
    return this.tem("dobra-nas-pontas") && bola.x < 22 && Math.abs(bola.y) > 14;
  }

  // ---------- quanto vale cada passe para este time

  /**
   * O que a tática soma ao valor de um passe de `p` para `ponto` (no quadro do time, na escala de
   * `Cabeca.valor`: 0,02 já é bastante).
   */
  pesoDoPasse(p: V2, ponto: V2, d: number, para: Jogador3, pivo: Jogador3 | null, espaco: boolean) {
    const f = this.perfil;
    let x = 0;
    if (d > 28) x += (f.lancamento - 1) * 0.016;
    else if (d < 16) x -= (f.lancamento - 1) * 0.004;
    // Saída de bola no próprio terço: curta ou direta.
    if (p.x < -17)
      x += d > 28 ? (f.saidaLonga - 1) * 0.026 : d < 25 ? (f.saidaCurta - 1) * 0.02 : 0;
    const largo = Math.abs(ponto.y) > 15;
    if (f.setor === "laterais" && largo && ponto.x > -20) x += 0.018;
    if (f.setor === "meio" && !largo && ponto.x > -12) x += 0.016;
    // (O lado esquerdo do time é o y positivo, como nas vagas.)
    if (f.lado !== "os-dois" && Math.abs(ponto.y) > 8 && ponto.y > 0 === (f.lado === "esquerdo"))
      x += 0.009;
    // Trabalhar até a área: perto dela, o passe que entra vale mais que o chute de fora.
    if (f.trabalhaAteArea && p.x > 15 && ponto.x > 36 && Math.abs(ponto.y) < 20) x += 0.02;
    if (this.tem("toque-curto")) x += d < 15 ? 0.007 : d > 28 ? -0.012 : 0;
    if (pivo === para && ponto.x > -5) x += d > 18 ? 0.028 : 0.014;
    if (this.tem("inversao") && Math.abs(ponto.y - p.y) > 26) x += 0.024;
    if (this.tem("bola-nas-costas") && espaco) x += 0.016;
    return x;
  }

  /** Quanto o risco pesa na decisão: o passe direto e o contra-ataque aceitam perder mais bolas. */
  risco(j: Jogador3): number {
    const r = this.recuperou;
    return (
      (this.perfil.expoenteDoRisco / 4) *
      (r === 1 ? 0.75 : r === -1 ? 1.35 : 1) *
      (1.35 - 0.7 * j.p.arrisca) *
      (j.ind.passe === 1 ? 0.7 : j.ind.passe === -1 ? 1.35 : 1)
    );
  }

  /**
   * Quanto vale ir para a frente: mais no passe direto, no ritmo rápido e no contra-ataque. Quem
   * gosta de ter a bola roda no meio; perto do próprio gol todo mundo quer sair dali, e perto do
   * outro todo mundo quer entrar.
   */
  verticalidade(p: V2): number {
    const r = this.recuperou;
    const v =
      1.25 *
      (26 / this.perfil.escalaDoAvanco) *
      (r === 1 ? 1.4 : r === -1 ? 0.8 : 1) *
      (1 + 0.8 * this.demora);
    return mistura(Math.max(v, 1.3), v, this.noMeio(p));
  }

  /** Quanto vale a posse segura (o ritmo lento e quem segura a bola giram mais). */
  toqueSeguro(p: V2): number {
    const v =
      (1 + 0.8 * this.perfil.passeExtra) *
      (this.recuperou === -1 ? 1.4 : 1) *
      (1 - 0.6 * this.demora);
    return mistura(Math.min(v, 1), v, this.noMeio(p));
  }

  /**
   * O tamanho do erro do passe: quem treina o toque curto e a saída por baixo erra menos ali; o
   * ritmo rápido erra um pouco mais em tudo.
   */
  capricho(p: V2, d: number): number {
    const f = this.perfil;
    const seguro =
      f.precisao + (d < 20 ? f.segurancaDoCurto : 0) + (p.x < -17 ? f.segurancaNaSaida : 0);
    return limita(1 - 6 * seguro, 0.55, 1.25);
  }

  /** Quanto tempo ele gosta de ter com a bola antes de soltar (s), se ninguém aperta. */
  pausa(j: Jogador3): number {
    const { ritmo } = this.tatica.instrucoes;
    return (
      (2.2 - 0.4 * j.notas.visao) *
      (1 - 0.3 * ritmo) *
      (this.tem("toque-curto") ? 0.8 : 1) *
      (this.recuperou === 1 ? 0.5 : 1)
    );
  }

  /** Rodar a bola tem hora: depois de um tempo sem achar espaço (0 a 1), o time acelera. */
  private get demora(): number {
    const { ritmo } = this.tatica.instrucoes;
    const paciencia = ritmo === -1 ? 9 : ritmo === 1 ? 4 : 6;
    return limita((this.jogo.t - this.jogo.posseEm - paciencia) / 10, 0, 1);
  }

  /** 1 onde dá para rodar a bola sem pressa; 0 perto de um dos gols. */
  private noMeio(p: V2): number {
    return limita((p.x + 34) / 12, 0, 1) * limita((26 - p.x) / 16, 0, 1);
  }

  /** O chute de fora da área, conforme o último terço e a ordem individual. */
  chuteDeFora(j: Jogador3, d: number): number {
    if (d < 17) return 1;
    const ind = j.ind.chuteDeFora === 1 ? 1.8 : j.ind.chuteDeFora === -1 ? 0.45 : 1;
    return 1 + (this.perfil.chuteDeFora * ind - 1) * limita((d - 17) / 4, 0, 1);
  }

  /** O quanto ele procura o bote: instrução do time, função e ordem individual. */
  bote(j: Jogador3): number {
    return 1.2 * this.perfil.boteFrequencia ** 1.8 * Math.min(1.5, j.comp.bote);
  }
}
