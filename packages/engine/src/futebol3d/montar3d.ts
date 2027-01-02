/** Do jogador da carreira ao jogador em campo: o dia dele, as notas, o papel e o corpo. */
import {
  alturaDoJogador,
  detalhesDosAtributos,
  type Detalhes,
  type PapelEmCampo,
} from "@newbras/data";
import type { Rng } from "../rng";
import { frieza, notaDeCobranca } from "../partida/cobrancas";
import { papelNaVaga } from "../partida/escalacao";
import type { Vaga } from "../partida/formacoes";
import { COMPORTAMENTO } from "../partida/funcoes";
import type { InstrucoesIndividuais } from "../partida/individuais";
import {
  CHANCE_DIA_ILUMINADO,
  EFEITO_DIA_ILUMINADO,
  especialidadesDoJogador,
  VANTAGEM_MANDO,
} from "../partida/motor";
import {
  CHANCE_HUMOR,
  EFEITO_HUMOR,
  type Humor,
  type JogadorPartida,
  type TimePartida,
} from "../partida/tipos";
import { comportamentoComIndividuais } from "../tempo-real/individuais";
import { personalidade } from "../tempo-real/personalidade";
import { maximaDe, notasDe } from "./atributos3d";
import { Corpo } from "./corpo";
import type { Jogador3, Lado } from "./jogo3d";
import { limita } from "./vetor";

/**
 * O dia do time: um pouco de sorte (±6%, escondido), jogar em casa e a moral. Multiplica as notas de
 * todos, sem puxar ninguém para a média.
 */
export function formaDoTime(dados: TimePartida, emCasa: boolean, rng: Rng | null): number {
  const dia = rng ? 1 + limita(rng.normal(0, 0.06), -0.12, 0.12) : 1;
  const moral = 1 + ((limita(dados.moral ?? 50, 0, 100) - 50) / 50) * 0.03;
  // Aqui cada ponto de atributo pesa mais do que na simulação: metade do mando já dá a mesma vantagem.
  return dia * (emCasa ? 1 + 0.5 * VANTAGEM_MANDO : 1) * moral * (dados.ajuste ?? 1);
}

function noDia(d: Detalhes, fator: number): Detalhes {
  const r: Record<string, number> = {};
  for (const [k, n] of Object.entries(d as Record<string, number>))
    r[k] = typeof n === "number" ? limita(n * fator, 1, 100) : n;
  return r as Detalhes;
}

export interface NovoJogador {
  i: number;
  time: Lado;
  vaga: Vaga;
  escolhido: PapelEmCampo | null;
  ind: InstrucoesIndividuais;
  forma: number;
  altura?: number | undefined;
  /** Minuto do relógio em que ele entra. */
  minuto: number;
}

export function criarJogador(j: JogadorPartida, o: NovoJogador, rng: Rng | null): Jogador3 {
  const goleiro = o.vaga.posicao === "G";
  const humores = Object.entries(CHANCE_HUMOR) as [Humor, number][];
  const humor = j.humor ?? (rng ? rng.weighted(humores, ([, p]) => p)[0] : "normal");
  const iluminado = !!rng?.chance(CHANCE_DIA_ILUMINADO);
  const fator = o.forma * (1 + EFEITO_HUMOR[humor]) * (iluminado ? 1 + EFEITO_DIA_ILUMINADO : 1);
  const cru = detalhesDosAtributos(
    j.id,
    j.posicao,
    j.atributos,
    undefined,
    undefined,
    j.detalhes ?? {},
  );
  const d = noDia(
    {
      ...cru,
      frieza: cru.frieza ?? j.frieza ?? frieza(j.id),
      cobrancaDeFalta: cru.cobrancaDeFalta ?? notaDeCobranca(j, "faltas"),
      batidaDePenalti: cru.batidaDePenalti ?? notaDeCobranca(j, "penaltis"),
    },
    fator,
  );
  const esp = j.especialidades ?? especialidadesDoJogador(j);
  const base = notasDe(d, goleiro, esp);
  // O jeito de jogar é dele, não do dia.
  const n = (k: string) => (cru as Record<string, number>)[k] ?? 50;
  const papel = papelNaVaga(j, o.vaga, o.escolhido);
  const corpo = new Corpo({
    maxima: maximaDe(base.velocidade),
    agil: base.agilidade,
    arranque: base.arranque,
    altura: o.altura ?? alturaDoJogador(j).cm / 100,
  });
  corpo.estilo = jeitoDeCorrer(j.id);
  return {
    i: o.i,
    id: j.id,
    nome: j.nome,
    dados: j,
    time: o.time,
    goleiro,
    vaga: o.vaga,
    papel,
    comp: comportamentoComIndividuais(COMPORTAMENTO[papel.funcao], o.ind),
    p: personalidade(j.id, {
      drible: n("drible"),
      agilidade: n("agilidade"),
      finalizacao: n("finalizacao"),
      chuteLonge: n("chuteLonge"),
      visao: n("visao"),
      passeLongo: n("passeLongo"),
      marcacao: n("marcacao"),
      folego: n("folego"),
      pique: n("pique"),
      posicionamento: n("posicionamento"),
      reacao: n("reacao"),
    }),
    ind: o.ind,
    forca: j.forca,
    palpites: new Map(),
    palpiteAte: 0,
    pensaLugar: 0,
    chegou: false,
    chegouEm: 0,
    notas: { ...base },
    base,
    esp,
    gas: limita((j.condicao ?? 100) / 100, 0.3, 1),
    arranco: 1,
    enganadoAte: 0,
    driblouEm: -9,
    gingouEm: -9,
    engana: { x: 0, y: 0 },
    destaque: 0,
    efeito: { bola: -1, gesto: null, em: 0, ponto: { x: 0, y: 0 }, de: { x: 0, y: 0 } },
    corpo,
    intencao: null,
    ordem: null,
    pensaCarrinho: 0,
    bateJa: false,
    levaEm: -9,
    adiantouEm: -9,
    armaEm: -9,
    habilidade: null,
    paradoEm: -9,
    piqueEm: -99,
    decideEm: 0,
    ideiaEm: 0,
    prontoEm: 0,
    sobe: false,
    escora: false,
    escoraEm: -9,
    bracoEm: -9,
    marca: -1,
    destino: { x: 0, y: 0 },
    infiltra: 0,
    caidoAte: 0,
    faltouEm: -9,
    calca: null,
    trombouEm: -9,
    humor,
    amarelos: 0,
    expulso: false,
    lesionado: false,
    sentiu: false,
    entrou: o.minuto,
    saiu: null,
    ativo: true,
    fora: false,
  };
}

/** De -1 a 1, sempre o mesmo para o mesmo jogador. */
function jeitoDeCorrer(id: string): number {
  let h = 17;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return (2 * h) / 9973 - 1;
}

/** Põe o jogador numa vaga, com a função que cabe nela e o que o técnico pediu só para ele. */
export function definirPapel(j: Jogador3, vaga: Vaga, escolhido: PapelEmCampo | null) {
  j.vaga = vaga;
  j.papel = papelNaVaga(j.dados, vaga, escolhido);
  j.comp = comportamentoComIndividuais(COMPORTAMENTO[j.papel.funcao], j.ind);
  j.goleiro = vaga.posicao === "G";
}

export function definirIndividuais(j: Jogador3, ind: InstrucoesIndividuais) {
  j.ind = ind;
  j.comp = comportamentoComIndividuais(COMPORTAMENTO[j.papel.funcao], ind);
}

/** Quem está bem acima do resto do time (0 a 1,5): o craque é procurado e chama o jogo. */
export function verDestaques(time: readonly Jogador3[]) {
  const linha = time.filter((j) => !j.goleiro);
  const media = linha.reduce((s, j) => s + j.forca, 0) / Math.max(1, linha.length);
  for (const j of time) j.destaque = j.goleiro ? 0 : limita((j.forca - media - 3) / 8, 0, 1.5);
}
