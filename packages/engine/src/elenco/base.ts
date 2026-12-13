/**
 * Categoria de base do clube do técnico (etapa 12c), no estilo do FC: olheiros com nível mandados
 * a um país, relatórios com faixa de potencial, garotos da peneira a cada temporada, promoção ao
 * profissional a partir dos 16 anos e dispensa de quem chega aos 20 sem subir.
 *
 * Cada jogador da base tem o potencial de verdade escondido; o técnico só vê a faixa do relatório
 * (mais estreita com olheiro melhor) e a força de hoje. Na base e depois de promovido, ele evolui
 * pela mesma curva do resto do mundo.
 *
 * 17j: estrutura da base em níveis de 1 a 5 (peneira maior e melhor, mais joias, evolução mais
 * rápida e mais vagas, com custo mensal), sub-17 e sub-20, faixa de potencial vista pelo técnico
 * da base, joias em foco (treino focado) e o relatório do mês.
 */
import {
  BASE_MAXIMA as BASE_DO_BANCO,
  rotuloPeloPotencial,
  type RotuloPeloPotencial,
  FORCA_TETO,
  type Jogador,
  type Posicao,
} from "@newbras/data";
import { marcar } from "@newbras/textos";
import type { Carreira, Mundo, Noticia } from "../carreira/carreira";
import { estadoDe } from "../carreira/carreira";
import { somarDias } from "../carreira/datas";
import { ENTROSAMENTO_DA_BASE } from "../carreira/treino";
import { fracaoDoPotencial, idadeEm } from "../evolucao";
import { gerarJogador, salarioBase } from "../gerador/jogador";
import { gerarNome } from "../gerador/nomes";
import { Rng } from "../rng";
import { completar, forcaNaIdade, type Geracao } from "./evolucao";
import { diaDasCompeticoesDaBase, type CompeticaoDaBase } from "./competicoesDaBase";
import { personalidadeDe } from "./personalidade";
import { extraDoTecnicoDaBase, nivelNaComissao } from "./comissao";
import {
  bateComOPerfil,
  faixaVista,
  familiaDoOlheiro,
  OBSERVACOES_MAXIMAS,
  perfilDoOlheiro,
  type ContextoDoOlheiro,
  type PerfilDaMissao,
} from "./olheiros";

/** Até tantos jogadores na base na estrutura padrão (nível 2); cada nível soma ou tira 3 vagas. */
export const BASE_MAXIMA = BASE_DO_BANCO;
/** Níveis da estrutura da base. */
export const NIVEL_MAXIMO_DA_BASE = 5;
/** Até tantas joias em foco (treino focado). */
export const FOCO_DA_BASE_MAXIMO = 3;
/** A obra de um nível da estrutura leva esses meses. */
export const MESES_DE_OBRA_NA_BASE = 4;
/** A base tem duas categorias: até 17 anos, sub-17; de 18 a 19, sub-20. */
export const IDADE_SUB_17 = 17;
/** Promoção ao profissional a partir dessa idade. */
export const IDADE_MINIMA_PROMOCAO = 16;
/** Quem chega a essa idade na base sem subir é dispensado. */
export const IDADE_DISPENSA = 20;
/** Até tantos olheiros contratados. */
export const OLHEIROS_MAXIMO = 3;
/** Missão de um olheiro: de 1 a 6 meses. */
export const MESES_DE_MISSAO = [1, 2, 3, 6] as const;
/** O relatório some depois desses dias sem resposta. */
const DIAS_DO_RELATORIO = 45;
/** Dias do período de testes (17n): uma nota por dia de treino com a base. */
export const DIAS_DE_TESTE = 7;
/** Garotos em teste ao mesmo tempo. */
export const TESTES_MAXIMO = 3;
/** No teste, o técnico vê o garoto de perto: o relatório ganha esses jogos observados. */
const JOGOS_DO_TESTE = 3;
/** Elenco profissional máximo (o mesmo do banco). */
const ELENCO_MAXIMO = 30;

export interface JogadorDaBase {
  /** O jogador como chegou (força e atributos da chegada). */
  j: Jogador;
  /** Até onde ele chega de verdade (o técnico não vê). */
  potencialReal: number;
  /** Quando entrou na base (ou foi promovido, para os promovidos). */
  entrada: string;
  origem: "banco" | "olheiro" | "peneira" | "renascido";
  /** Pontos de força ganhos (ou perdidos) além da curva: estrutura e treino focado (17j). */
  extra?: number;
}

export interface Olheiro {
  id: string;
  nome: string;
  /** De 1 a 5: quanto melhor, mais talento acha e mais estreita a faixa do relatório. */
  nivel: number;
  /** Salário por mês (pesa no caixa na Fase 14). */
  salario: number;
  missao?: {
    pais: string;
    ate: string;
    /** Missão por perfil (17n): só manda garotos que batem com ele. */
    perfil?: PerfilDaMissao;
    /** Acompanhar um garoto de um relatório anterior (17n): o id do relatório. */
    alvo?: string;
  };
  /** Garotos dos relatórios dele que vieram para a base (o técnico vai conhecendo o jeito dele). */
  feitos?: number;
}

export interface Relatorio {
  id: string;
  data: string;
  olheiro: string;
  pais: string;
  jogador: Jogador;
  potencialReal: number;
  /** Faixa de potencial do primeiro relatório (a de agora sai de `faixaVista`). */
  faixa: readonly [number, number];
  /** Jogos em que o olheiro viu o garoto (17n): o relatório cresce com eles. */
  observacoes?: number;
  /** A última vez que o olheiro viu o garoto (o relatório vale 45 dias a partir daí). */
  ultima?: string;
  /** Outros clubes de olho no garoto (17n): com eles, ele pode acertar com outro clube. */
  interessados?: number;
  /** Período de testes (17n): uma nota por dia de treino com a base. */
  teste?: { inicio: string; notas: number[] };
}

/** O garoto está no período de testes (ninguém leva enquanto isso). */
export const emTeste = (r: Pick<Relatorio, "teste">) =>
  !!r.teste && r.teste.notas.length < DIAS_DE_TESTE;

/** Média das notas do teste (sem notas, indefinida). */
export function mediaDoTeste(r: Pick<Relatorio, "teste">): number | undefined {
  const n = r.teste?.notas ?? [];
  return n.length ? Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 10) / 10 : undefined;
}

/** Quanto o talento de verdade chama a atenção dos outros clubes (de 0,04 a 0,7). */
const atracao = (potencialReal: number) => Math.max(0.04, Math.min(0.7, (potencialReal - 68) / 30));

/** A nota de um dia de treino no teste: talento, força, profissionalismo e o acaso do dia. */
function notaDoTreino(c: Carreira, r: Relatorio, data: string, estrutura: number): number {
  const rng = new Rng(`${c.semente}:teste:${r.id}:${data}`);
  const jeito = personalidadeDe(r.jogador);
  const v =
    5.5 +
    (r.potencialReal - 72) / 5 +
    (r.jogador.forca - 60) / 20 +
    (jeito.profissionalismo - 10) / 12 +
    // Estrutura melhor, avaliação mais limpa.
    rng.normal(0, 1.3 - 0.15 * (estrutura - 1));
  return Math.max(1, Math.min(10, Math.round(v * 2) / 2));
}

/** O que o olheiro sabe para avaliar um garoto daquele país. */
export function contextoDoOlheiro(mundo: Mundo, o: Olheiro, pais: string): ContextoDoOlheiro {
  const perfil = perfilDoOlheiro(o);
  return {
    nivel: o.nivel,
    perfil,
    conheceARegiao: mundo.pais(pais)?.confederacao === perfil.regiao,
  };
}

export interface EstadoDaBase {
  jogadores: JogadorDaBase[];
  olheiros: Olheiro[];
  relatorios: Relatorio[];
  /** Jogadores da base do banco que já saíram da base (promovidos ou dispensados). */
  saidosDoBanco?: string[];
  /** Nível da estrutura, de 1 a 5 (sem ele, pela reputação do clube). */
  estrutura?: number;
  /** Obra para subir um nível, paga na hora. */
  obra?: { nivel: number; fim: string };
  /** As joias em foco escolhidas pelo técnico (sem `focoDoTecnico`, o técnico da base escolhe). */
  foco?: string[];
  focoDoTecnico?: boolean;
  /** Competições de base das últimas temporadas (17j). */
  competicoes?: CompeticaoDaBase[];
  /**
   * Garotos chamados para o profissional por um tempo (pedido do dono): treinam e jogam com o
   * time de cima, sem contrato, e voltam à base quando o técnico devolve.
   */
  chamados?: string[];
  /** Chamados cujo aviso de "os titulares voltaram" já saiu. */
  avisados?: string[];
  /** A base já recebeu os garotos do começo (pedido do dono): sem a marca, completa uma vez. */
  preenchida?: boolean;
}

// ----------------------------------------------------------------------------- Estrutura

/** Nível da estrutura da base: o guardado ou, na primeira vez, a reputação do clube. */
export function nivelDaBase(c: Carreira, mundo: Mundo): number {
  return (
    c.base?.estrutura ??
    Math.max(1, Math.min(NIVEL_MAXIMO_DA_BASE, mundo.clube(c.clube)?.reputacao ?? 2))
  );
}

/** Vagas na base: 12 no nível 1, 3 a mais por nível (24 no 5). */
export const vagasNaBase = (nivel: number) => 12 + 3 * (nivel - 1);

/** Custo mensal da estrutura (funcionários, campos, alojamento): 15 mil × nível² euros. */
export const custoMensalDaBase = (nivel: number) => 15000 * nivel * nivel;

/** Custo da obra para chegar ao nível: 400 mil × nível² euros. */
export const custoDaObraNaBase = (nivel: number) => 400000 * nivel * nivel;

/** Até tantos garotos chamados da base ao mesmo tempo. */
export const CHAMADOS_MAXIMO = 5;
/** Treinar e jogar com os profissionais acelera: pontos por dia de quem está chamado. */
const EXTRA_DO_CHAMADO = 0.002;
/** Abaixo disso numa posição, o técnico precisa de gente (G, Z, L, M, A). */
const MINIMO_NA_POSICAO: Record<Posicao, number> = { G: 2, Z: 3, L: 2, M: 4, A: 3 };

/** Pontos de força por dia além da curva: +0,0012 por nível acima de 3 (−0,0012 abaixo). */
const EXTRA_DA_ESTRUTURA = 0.0012;
/** Pontos por dia para as joias em foco (uns 1,5 por ano). */
const EXTRA_DO_FOCO = 0.004;
/** Abaixo disso a estrutura ruim não tira mais. */
const EXTRA_MINIMO = -3;

/** No começo, a base fica com tantas vagas livres para os achados dos olheiros. */
export const VAGAS_LIVRES_NO_COMECO = 3;
/** Proporção das posições nos garotos do começo (fecha um time de base). */
const PROPORCAO_DA_BASE: Record<Posicao, number> = { G: 2, Z: 4, L: 3, M: 5, A: 3 };
/** Lembra os garotos do começo já gerados (a base sem estado é recalculada a cada consulta). */
const INICIAIS = new Map<string, JogadorDaBase[]>();

/**
 * Completa a base com garotos do próprio país (pedido do dono): ninguém precisa esperar meses de
 * olheiro para ter uma base. São modestos (abaixo do que um olheiro médio acha), para a busca
 * continuar valendo: o técnico procura e espera os melhores. Deixa vagas livres para eles.
 */
function comGarotosDoComeco(
  c: Carreira,
  mundo: Mundo,
  jogadores: JogadorDaBase[],
  data: string,
  estrutura: number,
): JogadorDaBase[] {
  const alvo = vagasNaBase(estrutura) - VAGAS_LIVRES_NO_COMECO;
  if (jogadores.length >= alvo) return jogadores;
  const chave = `${c.semente}:${c.clube}:${data}:${estrutura}:${jogadores.length}`;
  const pronto = INICIAIS.get(chave);
  if (pronto) return [...jogadores, ...pronto];
  const pais = mundo.clube(c.clube)?.pais ?? "BRA";
  const p = mundo.pais(pais);
  const forte = 4 - Math.min(3, p?.nivel ?? 3);
  const conta: Record<Posicao, number> = { G: 0, Z: 0, L: 0, M: 0, A: 0 };
  for (const b of jogadores) conta[b.j.posicao] += 1;
  const novos: JogadorDaBase[] = [];
  for (let i = 0; jogadores.length + novos.length < alvo; i++) {
    // A posição mais em falta pela proporção.
    const posicao = (["G", "Z", "L", "M", "A"] as const).reduce((a, b) =>
      conta[b] / PROPORCAO_DA_BASE[b] < conta[a] / PROPORCAO_DA_BASE[a] ? b : a,
    );
    const rng = new Rng(`${c.semente}:base-inicial:${c.clube}:${data}:${i}`);
    const j = completar(
      gerarJogador(rng, {
        id: `base-inicial-${c.clube}-${data}-${i}`.replace(/[^a-z0-9-]/gi, ""),
        nacionalidade: pais,
        grupoNomes: p?.grupoNomes ?? "pt-br",
        posicao,
        nivel: 44 + 2 * estrutura + 3 * forte + rng.int(-4, 4),
        hoje: data,
        idade: rng.int(15, 18),
      }),
    );
    novos.push({ j, potencialReal: j.potencial, entrada: data, origem: "banco" });
    conta[posicao] += 1;
  }
  if (INICIAIS.size > 50) INICIAIS.clear();
  INICIAIS.set(chave, novos);
  return [...jogadores, ...novos];
}

/** A base do clube: a guardada na carreira ou, na primeira vez, a do banco completada. */
export function baseDe(c: Carreira, mundo: Mundo): EstadoDaBase {
  if (c.base) return c.base;
  const doBanco = (mundo.base?.(c.clube) ?? []).map((j) => ({
    j,
    potencialReal: j.potencial,
    entrada: c.inicio,
    origem: "banco" as const,
  }));
  return {
    jogadores: comGarotosDoComeco(c, mundo, doBanco, c.inicio, nivelDaBase(c, mundo)),
    olheiros: [],
    relatorios: [],
    preenchida: true,
  };
}

const geracaoDe = (b: JogadorDaBase): Geracao => ({
  j: b.j,
  clube: b.j.clube ?? "",
  inicio: b.entrada,
  idadeInicio: idadeEm(b.j.nascimento, b.entrada),
  potencialReal: b.potencialReal,
  aposentadoria: 99,
  atraso: 0,
});

/** O jogador da base (ou promovido) na data: a força pela curva, desde a chegada. */
export function jogadorDaBaseNaData(b: JogadorDaBase, data: string): Jogador {
  const g = geracaoDe(b);
  const curva = data <= b.entrada ? b.j.forca : forcaNaIdade(g, idadeEm(b.j.nascimento, data));
  const forca = Math.max(
    1,
    Math.min(Math.max(curva, b.potencialReal), curva + Math.round(b.extra ?? 0)),
  );
  if (forca === b.j.forca) return b.j;
  const fator = forca / Math.max(1, b.j.forca);
  return {
    ...b.j,
    forca,
    potencial: Math.max(b.j.potencial, forca),
    atributos: Object.fromEntries(
      Object.entries(b.j.atributos ?? {}).map(([a, v]) => [
        a,
        Math.max(1, Math.min(100, Math.round((v as number) * fator))),
      ]),
    ) as Jogador["atributos"],
  };
}

/** Sub-17 (até 17 anos) ou sub-20 (18 e 19). */
export const categoriaDaBase = (idade: number): "sub-17" | "sub-20" =>
  idade <= IDADE_SUB_17 ? "sub-17" : "sub-20";

/**
 * A faixa de potencial que o técnico da base vê: como a de um olheiro do nível da estrutura
 * (5: erra por 1; 1: por até 7). A lenda renascida ele reconhece na hora.
 */
export function faixaNaBase(
  c: Carreira,
  mundo: Mundo,
  b: JogadorDaBase,
): readonly [number, number] {
  if (b.origem === "renascido") return [b.potencialReal, b.potencialReal];
  // Quem avalia é o técnico da base (17n): o nível dele estreita a faixa.
  const nivel = nivelNaComissao(c, mundo, "tecnicoDaBase");
  return faixaDoOlheiro(
    new Rng(`${c.semente}:faixa-base:${b.j.id}:${nivel}`),
    b.potencialReal,
    nivel,
  );
}

/**
 * O rótulo do garoto pelo potencial que o técnico da base vê (o meio da faixa): promessa a partir
 * de 86, joia de 88, fenômeno de 90, prodígio de 92. É o que se vê, não o de verdade: a promessa pode não vingar.
 */
export function rotuloNaBase(
  c: Carreira,
  mundo: Mundo,
  b: JogadorDaBase,
): RotuloPeloPotencial | undefined {
  const [a, z] = faixaNaBase(c, mundo, b);
  return rotuloPeloPotencial(Math.round((a + z) / 2));
}

/**
 * As joias em foco: as escolhidas pelo técnico ou, por padrão, as 3 de maior potencial visto
 * (o mais novo desempata).
 */
export function focoDaBase(c: Carreira, mundo: Mundo): string[] {
  const base = baseDe(c, mundo);
  const ids = new Set(base.jogadores.map((b) => b.j.id));
  if (base.focoDoTecnico) return (base.foco ?? []).filter((id) => ids.has(id));
  return [...base.jogadores]
    .map((b) => ({ b, f: faixaNaBase(c, mundo, b) }))
    .sort(
      (x, y) =>
        y.f[0] + y.f[1] - (x.f[0] + x.f[1]) || y.b.j.nascimento.localeCompare(x.b.j.nascimento),
    )
    .slice(0, FOCO_DA_BASE_MAXIMO)
    .map((x) => x.b.j.id);
}

/** Põe ou tira o garoto do foco; a partir daí quem escolhe é o técnico. */
export function mudarFocoDaBase(c: Carreira, mundo: Mundo, id: string): Carreira {
  const base = baseDe(c, mundo);
  const atual = focoDaBase(c, mundo);
  const foco = atual.includes(id)
    ? atual.filter((x) => x !== id)
    : atual.length < FOCO_DA_BASE_MAXIMO
      ? [...atual, id]
      : atual;
  return { ...c, base: { ...base, foco, focoDoTecnico: true } };
}

/** Devolve a escolha das joias ao técnico da base. */
export function focoAutomatico(c: Carreira, mundo: Mundo): Carreira {
  const base = baseDe(c, mundo);
  const { foco: _, focoDoTecnico: __, ...resto } = base;
  return { ...c, base: resto };
}

/** Desce um nível da estrutura na hora (sem devolução); cancela a obra em andamento. */
export function reduzirBase(c: Carreira, mundo: Mundo): Carreira {
  const nivel = nivelDaBase(c, mundo);
  if (nivel <= 1) return c;
  const { obra: _, ...base } = baseDe(c, mundo);
  return { ...c, base: { ...base, estrutura: nivel - 1 } };
}

// ------------------------------------------------------------------------------ Olheiros

/** Olheiros disponíveis no mês (os mesmos o mês todo; 3 opções, de níveis variados). */
export function olheirosDisponiveis(c: Carreira, mundo: Mundo): Olheiro[] {
  const mes = c.data.slice(0, 7);
  const rng = new Rng(`${c.semente}:olheiros:${mes}`);
  const grupo = mundo.pais(mundo.clube(c.clube)?.pais ?? "")?.grupoNomes ?? "pt-br";
  return [0, 1, 2].map((i) => {
    const nivel = Math.min(5, Math.max(1, Math.round(rng.normal(2.6, 1.1))));
    return {
      id: `olheiro-${mes}-${i}`,
      nome: gerarNome(rng, grupo).nome,
      nivel,
      salario: Math.round((2000 * nivel * nivel) / 100) * 100,
    };
  });
}

export function contratarOlheiro(c: Carreira, mundo: Mundo, id: string): Carreira {
  const base = baseDe(c, mundo);
  const o = olheirosDisponiveis(c, mundo).find((x) => x.id === id);
  if (!o || base.olheiros.length >= OLHEIROS_MAXIMO || base.olheiros.some((x) => x.id === id))
    return c;
  return { ...c, base: { ...base, olheiros: [...base.olheiros, o] } };
}

export function demitirOlheiro(c: Carreira, mundo: Mundo, id: string): Carreira {
  const base = baseDe(c, mundo);
  return { ...c, base: { ...base, olheiros: base.olheiros.filter((o) => o.id !== id) } };
}

/** Manda o olheiro a um país por alguns meses. */
export function enviarOlheiro(
  c: Carreira,
  mundo: Mundo,
  id: string,
  pais: string,
  meses: number,
  opcoes: { perfil?: PerfilDaMissao; alvo?: string } = {},
): Carreira {
  const base = baseDe(c, mundo);
  const alvo = opcoes.alvo ? base.relatorios.find((r) => r.id === opcoes.alvo) : undefined;
  const destino = alvo?.pais ?? pais;
  if (!mundo.pais(destino)) return c;
  const ate = somarDias(c.data, Math.round(meses * 30.4));
  const perfil =
    opcoes.perfil && Object.values(opcoes.perfil).some((v) => v !== undefined)
      ? opcoes.perfil
      : undefined;
  const missao = {
    pais: destino,
    ate,
    ...(perfil && !alvo ? { perfil } : {}),
    ...(alvo ? { alvo: alvo.id } : {}),
  };
  return {
    ...c,
    base: {
      ...base,
      olheiros: base.olheiros.map((o) => (o.id === id ? { ...o, missao } : o)),
    },
  };
}

/** Faixa de potencial: ± (9 − 2 × nível), com o de verdade sorteado dentro dela. */
export function faixaDoOlheiro(rng: Rng, potencial: number, nivel: number): [number, number] {
  const meia = Math.max(1, 9 - 2 * nivel);
  const desvio = rng.int(-meia, meia);
  const centro = potencial + desvio;
  return [
    Math.max(30, Math.min(potencial, centro - meia)),
    Math.min(FORCA_TETO, Math.max(potencial, centro + meia)),
  ];
}

/** Um garoto de 15 a 17 anos achado pelo olheiro no país (melhor olheiro, mais talento). */
function prospecto(
  c: Carreira,
  mundo: Mundo,
  o: Olheiro,
  pais: string,
  data: string,
  i: number,
): Relatorio {
  const p = mundo.pais(pais);
  const id = `base-${c.semente}-${o.id}-${data}-${i}`.replace(/[^a-z0-9-]/gi, "");
  const rng = new Rng(`${c.semente}:prospecto:${id}`);
  // Países de nível 1 (os grandes do futebol) têm mais talento.
  const forte = 4 - Math.min(3, p?.nivel ?? 3);
  const ctx = contextoDoOlheiro(mundo, o, pais);
  // Na região que conhece, ele acha garotos um pouco melhores.
  const nivel = 50 + 3 * o.nivel + 3 * forte + (ctx.conheceARegiao ? 2 : 0) + rng.int(-3, 3);
  const perfil = o.missao?.perfil;
  const posicao =
    perfil?.posicao ??
    rng.weighted<Posicao>(["G", "Z", "L", "M", "A"], (x) => {
      const peso = x === "G" ? 1 : x === "M" ? 3 : 2;
      // Ele procura mais na posição que conhece.
      return familiaDoOlheiro(x) === ctx.perfil.especialidade ? peso * 1.6 : peso;
    });
  const idadeMaxima = Math.max(15, Math.min(17, perfil?.idadeMaxima ?? 17));
  const entrada = gerarJogador(rng, {
    id,
    nacionalidade: pais,
    grupoNomes: p?.grupoNomes ?? "pt-br",
    posicao,
    nivel,
    hoje: data,
    idade: rng.int(15, idadeMaxima),
  });
  const j = completar(entrada);
  const potencialReal = j.potencial;
  const observacoes = 1 + (o.nivel >= 4 ? 1 : 0) + (ctx.conheceARegiao ? 1 : 0);
  const r = { id, jogador: j, potencialReal, observacoes };
  // Outros clubes de olho: quanto mais talento de verdade, mais gente vê.
  const interesse = new Rng(`${c.semente}:interesse:${id}`);
  const chance = atracao(potencialReal);
  const interessados = [0, 1, 2].filter(() => interesse.chance(chance)).length;
  return {
    id,
    data,
    olheiro: o.id,
    pais,
    jogador: { ...j, clube: c.clube, base: true },
    potencialReal,
    faixa: faixaVista(r, ctx),
    observacoes,
    ultima: data,
    ...(interessados ? { interessados } : {}),
  };
}

// ----------------------------------------------------------------------- Ações do técnico

/** Traz para a base o garoto do relatório. */
export function contratarProspecto(c: Carreira, mundo: Mundo, relatorio: string): Carreira {
  const base = baseDe(c, mundo);
  const r = base.relatorios.find((x) => x.id === relatorio);
  if (!r || base.jogadores.length >= vagasNaBase(nivelDaBase(c, mundo))) return c;
  return {
    ...c,
    base: {
      ...base,
      jogadores: [
        ...base.jogadores,
        { j: r.jogador, potencialReal: r.potencialReal, entrada: c.data, origem: "olheiro" },
      ],
      relatorios: base.relatorios.filter((x) => x.id !== relatorio),
      olheiros: base.olheiros.map((o) =>
        o.id === r.olheiro ? { ...o, feitos: (o.feitos ?? 0) + 1 } : o,
      ),
    },
  };
}

/** Chama o garoto do relatório para uma semana de testes com a base (17n). */
export function convidarParaTeste(c: Carreira, mundo: Mundo, relatorio: string): Carreira {
  const base = baseDe(c, mundo);
  const r = base.relatorios.find((x) => x.id === relatorio);
  if (!r || r.teste || base.relatorios.filter(emTeste).length >= TESTES_MAXIMO) return c;
  const noticia: Noticia = {
    data: c.data,
    tipo: "elenco",
    ...marcar("{jogador} chegou para uma semana de testes com a base.", {
      jogador: r.jogador.nome,
    }),
  };
  return {
    ...c,
    noticias: [noticia, ...c.noticias],
    base: {
      ...base,
      relatorios: base.relatorios.map((x) =>
        x.id === relatorio ? { ...x, teste: { inicio: c.data, notas: [] } } : x,
      ),
    },
  };
}

export function descartarRelatorio(c: Carreira, mundo: Mundo, relatorio: string): Carreira {
  const base = baseDe(c, mundo);
  return { ...c, base: { ...base, relatorios: base.relatorios.filter((x) => x.id !== relatorio) } };
}

/** Pode promover: tem a idade e há vaga no profissional. */
export function podePromover(c: Carreira, mundo: Mundo, id: string): boolean {
  const b = baseDe(c, mundo).jogadores.find((x) => x.j.id === id);
  return (
    !!b &&
    idadeEm(b.j.nascimento, c.data) >= IDADE_MINIMA_PROMOCAO &&
    mundo.elenco(c.clube).filter((j) => !chamadosDe(c).includes(j.id)).length < ELENCO_MAXIMO
  );
}

// ------------------------------------------------------------------- Chamados da base

/** Os garotos da base que estão com o profissional. */
export const chamadosDe = (c: Pick<Carreira, "base">): string[] => c.base?.chamados ?? [];

/**
 * Chama o garoto para o profissional por um tempo (pedido do dono): o técnico está sem gente numa
 * posição (lesões, suspensões, seleção) e sobe um ou dois da base sem contrato. Eles aparecem no
 * plantel e na escalação, treinam e jogam com o time de cima (e evoluem um pouco mais rápido) e
 * voltam à base quando o técnico devolve. Pode chamar mesmo com o elenco cheio (até 5).
 */
export function chamarDaBase(c: Carreira, mundo: Mundo, id: string): Carreira {
  const base = baseDe(c, mundo);
  const b = base.jogadores.find((x) => x.j.id === id);
  const chamados = base.chamados ?? [];
  if (!b || chamados.includes(id) || chamados.length >= CHAMADOS_MAXIMO) return c;
  const j = jogadorDaBaseNaData(b, c.data);
  return {
    ...c,
    base: { ...base, chamados: [...chamados, id] },
    // Chega sem entrosamento com o grupo de cima.
    jogadores: {
      ...c.jogadores,
      [id]: {
        ...estadoDe(c, id),
        entrosamento: c.jogadores?.[id]?.entrosamento ?? ENTROSAMENTO_DA_BASE,
      },
    },
    noticias: [
      {
        data: c.data,
        tipo: "elenco" as const,
        ...marcar("{jogador}, {idade} anos, é chamado da base para ajudar o time principal.", {
          jogador: j.nome,
          idade: idadeEm(j.nascimento, c.data),
        }),
      },
      ...c.noticias,
    ].slice(0, 200),
  };
}

/** Devolve o garoto chamado à base. */
export function devolverABase(c: Carreira, mundo: Mundo, id: string): Carreira {
  const base = baseDe(c, mundo);
  if (!(base.chamados ?? []).includes(id)) return c;
  return { ...c, base: semChamado(base, id) };
}

function semChamado(base: EstadoDaBase, id: string): EstadoDaBase {
  const { chamados, avisados, ...resto } = base;
  const ficam = (chamados ?? []).filter((x) => x !== id);
  const avisos = (avisados ?? []).filter((x) => x !== id);
  return {
    ...resto,
    ...(ficam.length ? { chamados: ficam } : {}),
    ...(avisos.length ? { avisados: avisos } : {}),
  };
}

/**
 * Quantos da posição o técnico tem para usar hoje sem os chamados (sem lesionados): abaixo do
 * mínimo (2 goleiros, 3 zagueiros, 2 laterais, 4 meias, 3 atacantes), precisa de gente.
 */
export function faltaNaPosicao(c: Carreira, mundo: Mundo, posicao: Posicao, data: string) {
  const chamados = new Set(chamadosDe(c));
  const prontos = mundo
    .elenco(c.clube)
    .filter(
      (j) =>
        j.posicao === posicao &&
        !chamados.has(j.id) &&
        !(c.jogadores?.[j.id]?.lesao && c.jogadores[j.id]!.lesao!.ate > data),
    ).length;
  return Math.max(0, MINIMO_NA_POSICAO[posicao] - prontos);
}

/** Sobe o garoto ao profissional, com contrato de 3 anos. */
export function promover(c: Carreira, mundo: Mundo, id: string): Carreira {
  if (!podePromover(c, mundo, id)) return c;
  const base = baseDe(c, mundo);
  const b = base.jogadores.find((x) => x.j.id === id)!;
  const agora = jogadorDaBaseNaData(b, c.data);
  const promovido: JogadorDaBase = {
    j: { ...agora, base: false, clube: c.clube },
    potencialReal: Math.max(agora.forca, b.potencialReal),
    entrada: c.data,
    origem: b.origem,
  };
  return {
    ...c,
    base: {
      ...semChamado(base, id),
      jogadores: base.jogadores.filter((x) => x.j.id !== id),
      ...(b.origem === "banco" ? { saidosDoBanco: [...(base.saidosDoBanco ?? []), id] } : {}),
    },
    promovidos: [...(c.promovidos ?? []), promovido],
    // Quem sobe da base chega com pouco entrosamento com o grupo (se já foi chamado, mantém o dele).
    jogadores: {
      ...c.jogadores,
      [id]: {
        ...estadoDe(c, id),
        entrosamento: c.jogadores?.[id]?.entrosamento ?? ENTROSAMENTO_DA_BASE,
      },
    },
    contratos: {
      ...c.contratos,
      [id]: {
        fim: `${Number(c.data.slice(0, 4)) + 3}-${c.data.slice(5)}`,
        salario: salarioBase(agora.forca),
      },
    },
    noticias: [
      {
        data: c.data,
        tipo: "elenco" as const,
        ...marcar("{jogador}, {idade} anos, sobe da base para o time profissional.", {
          jogador: agora.nome,
          idade: idadeEm(agora.nascimento, c.data),
        }),
      },
      ...c.noticias,
    ].slice(0, 200),
  };
}

export function dispensarDaBase(c: Carreira, mundo: Mundo, id: string): Carreira {
  const base = baseDe(c, mundo);
  const b = base.jogadores.find((x) => x.j.id === id);
  if (!b) return c;
  return {
    ...c,
    base: {
      ...semChamado(base, id),
      jogadores: base.jogadores.filter((x) => x.j.id !== id),
      ...(b.origem === "banco" ? { saidosDoBanco: [...(base.saidosDoBanco ?? []), id] } : {}),
    },
  };
}

// --------------------------------------------------------------------------------- O dia

/**
 * Garotos da peneira de cada temporada, do país do clube: 2 a 4 (mais 1 no nível 4 e mais 2 no 5),
 * com qualidade pelo nível do clube e da estrutura (2 pontos por nível acima ou abaixo do 3). A
 * chance de vir uma joia (10 pontos acima) é de 8% por nível.
 */
function peneira(c: Carreira, mundo: Mundo, data: string): JogadorDaBase[] {
  const clube = mundo.clube(c.clube);
  const pais = mundo.pais(clube?.pais ?? "");
  const estrutura = nivelDaBase(c, mundo);
  const rng = new Rng(`${c.semente}:peneira:${data}`);
  const n = rng.int(2, 4) + Math.max(0, estrutura - 3);
  const joia = rng.chance(0.08 * estrutura) ? rng.int(0, n - 1) : -1;
  return Array.from({ length: n }, (_, i) => {
    const id = `peneira-${c.clube}-${data}-${i}`;
    const j = completar(
      gerarJogador(new Rng(`${c.semente}:${id}`), {
        id,
        nacionalidade: pais?.codigo ?? "BRA",
        grupoNomes: pais?.grupoNomes ?? "pt-br",
        posicao: rng.weighted<Posicao>(["G", "Z", "L", "M", "A"], (x) =>
          x === "G" ? 1 : x === "M" ? 3 : 2,
        ),
        nivel: Math.max(35, (clube?.nivel ?? 60) - 6 + 2 * (estrutura - 3) + (i === joia ? 10 : 0)),
        hoje: data,
        idade: rng.int(15, 16),
      }),
    );
    return {
      j: { ...j, clube: c.clube, base: true },
      potencialReal: j.potencial,
      entrada: data,
      origem: "peneira" as const,
    };
  });
}

/**
 * O dia da base: relatórios dos olheiros (um a cada 10 dias de missão), fim das missões, relatórios
 * velhos que somem, a peneira na virada da temporada e a dispensa de quem chegou aos 20.
 */
export function diaDaBase(
  c: Carreira,
  mundo: Mundo,
  data: string,
  virouTemporada: boolean,
): { base: EstadoDaBase | undefined; noticias: Noticia[] } {
  let base = baseDe(c, mundo);
  // Carreira de antes da base preenchida: completa uma vez, com garotos chegando hoje.
  if (!base.preenchida)
    base = {
      ...base,
      jogadores: comGarotosDoComeco(c, mundo, base.jogadores, data, nivelDaBase(c, mundo)),
      preenchida: true,
    };
  const noticias: Noticia[] = [];
  const estruturaHoje = nivelDaBase({ ...c, base }, mundo);
  const relatorios: Relatorio[] = [];
  for (const r of base.relatorios) {
    // O período de testes: uma nota por dia; no fim, o técnico conhece melhor o garoto.
    if (emTeste(r)) {
      const notas = [...r.teste!.notas, notaDoTreino(c, r, data, estruturaHoje)];
      const fim = notas.length >= DIAS_DE_TESTE;
      const novo: Relatorio = {
        ...r,
        teste: { ...r.teste!, notas },
        ...(fim
          ? {
              observacoes: Math.min(OBSERVACOES_MAXIMAS, (r.observacoes ?? 1) + JOGOS_DO_TESTE),
              ultima: data,
            }
          : {}),
      };
      if (fim)
        noticias.push({
          data,
          tipo: "elenco",
          ...marcar(
            "Fim do teste de {jogador}: média {media} nos treinos. Aprove ou dispense na aba Base.",
            { jogador: r.jogador.nome, media: mediaDoTeste(novo) ?? 0 },
          ),
        });
      relatorios.push(novo);
      continue;
    }
    if (somarDias(r.ultima ?? r.data, DIAS_DO_RELATORIO) <= data) continue;
    // A cada 10 dias, os outros clubes: chega mais um de olho, ou um deles leva o garoto.
    if (Number(data.slice(8, 10)) % 10 === 0) {
      const rng = new Rng(`${c.semente}:interesse:${r.id}:${data}`);
      const n = r.interessados ?? 0;
      if (n && rng.chance(0.06 * n)) {
        noticias.push({
          data,
          tipo: "elenco",
          ...marcar("Demorou demais: {jogador} ({pais}) acertou com outro clube.", {
            jogador: r.jogador.nome,
            pais: mundo.pais(r.pais)?.nome ?? r.pais,
          }),
        });
        continue;
      }
      if (n < 3 && rng.chance(0.12 * atracao(r.potencialReal))) {
        const estimado = (r.faixa[0] + r.faixa[1]) / 2;
        if (estimado >= 75 && n + 1 >= 2)
          noticias.push({
            data,
            tipo: "elenco",
            ...marcar("Mais um clube de olho em {jogador}: agora são {n}. Decida logo.", {
              jogador: r.jogador.nome,
              n: n + 1,
            }),
          });
        relatorios.push({ ...r, interessados: n + 1 });
        continue;
      }
    }
    relatorios.push(r);
  }
  const olheiros = base.olheiros.map((o) => {
    if (!o.missao) return o;
    if (o.missao.ate <= data) {
      noticias.push({
        data,
        tipo: "elenco",
        ...marcar("O olheiro {olheiro} voltou de {pais}.", {
          olheiro: o.nome,
          pais: mundo.pais(o.missao.pais)?.nome ?? o.missao.pais,
        }),
      });
      const { missao: _, ...resto } = o;
      return resto;
    }
    const dia = Number(data.slice(8, 10));
    if (dia % 10 === 0) {
      const missao = o.missao;
      // Acompanhar um garoto: mais dois jogos vistos, sem procurar outros.
      const alvo = missao.alvo ? relatorios.findIndex((r) => r.id === missao.alvo) : -1;
      if (alvo >= 0) {
        const r = relatorios[alvo]!;
        const observacoes = Math.min(OBSERVACOES_MAXIMAS, (r.observacoes ?? 1) + 2);
        relatorios[alvo] = { ...r, observacoes, ultima: data };
        noticias.push({
          data,
          tipo: "elenco",
          ...marcar("O olheiro {olheiro} viu {jogador} de novo: {n} jogos observados.", {
            olheiro: o.nome,
            jogador: r.jogador.nome,
            n: observacoes,
          }),
        });
        return o;
      }
      // Na viagem, ele continua vendo os garotos que já mandou daquele país.
      for (let k = 0; k < relatorios.length; k++) {
        const r = relatorios[k]!;
        if (r.olheiro === o.id && r.pais === missao.pais)
          relatorios[k] = {
            ...r,
            observacoes: Math.min(OBSERVACOES_MAXIMAS, (r.observacoes ?? 1) + 1),
            ultima: data,
          };
      }
      const rng = new Rng(`${c.semente}:missao:${o.id}:${data}`);
      // Olheiro melhor manda mais nomes; às vezes a viagem não rende.
      const tentativas = rng.chance(0.25) ? 0 : 1 + (o.nivel >= 4 && rng.chance(0.5) ? 1 : 0);
      let n = 0;
      for (let i = 0; i < tentativas; i++) {
        const novo = prospecto(c, mundo, o, missao.pais, data, i);
        const idade = idadeEm(novo.jogador.nascimento, data);
        if (!bateComOPerfil(missao.perfil, novo.jogador.posicao, idade, novo.faixa)) continue;
        relatorios.push(novo);
        n++;
        // O olheiro liga quando acha algo especial.
        if ((novo.faixa[0] + novo.faixa[1]) / 2 >= 84)
          noticias.push({
            data,
            tipo: "elenco",
            ...marcar(
              'O olheiro {olheiro} ligou: "Chefe, vi um garoto diferente em {pais}. {jogador}, {idade} anos. Vale a pena olhar."',
              {
                olheiro: o.nome,
                pais: mundo.pais(missao.pais)?.nome ?? missao.pais,
                jogador: novo.jogador.nome,
                idade,
              },
            ),
          });
      }
      if (n)
        noticias.push({
          data,
          tipo: "elenco",
          ...marcar("O olheiro {olheiro} mandou {n} relatório(s) de {pais}. Veja na aba Base.", {
            olheiro: o.nome,
            n,
            pais: mundo.pais(o.missao.pais)?.nome ?? o.missao.pais,
          }),
        });
    }
    return o;
  });
  // A obra da estrutura termina.
  let estrutura = nivelDaBase({ ...c, base }, mundo);
  let obra = base.obra;
  if (obra && obra.fim <= data) {
    estrutura = obra.nivel;
    obra = undefined;
    noticias.push({
      data,
      tipo: "elenco",
      ...marcar("A obra da base terminou: a estrutura chegou ao nível {nivel}.", {
        nivel: estrutura,
      }),
    });
  }
  // Evolução além da curva: a estrutura e o treino das joias em foco.
  const foco = new Set(focoDaBase({ ...c, base }, mundo));
  const doTecnico = extraDoTecnicoDaBase(nivelNaComissao(c, mundo, "tecnicoDaBase"));
  let jogadores = base.jogadores.map((b) => {
    const ritmo =
      EXTRA_DA_ESTRUTURA * (estrutura - 3) +
      doTecnico +
      (foco.has(b.j.id) ? EXTRA_DO_FOCO : 0) +
      ((base.chamados ?? []).includes(b.j.id) ? EXTRA_DO_CHAMADO : 0);
    if (!ritmo) return b;
    const curva = jogadorDaBaseNaData({ ...b, extra: 0 }, data).forca;
    const extra = Math.max(
      EXTRA_MINIMO,
      Math.min(Math.max(0, b.potencialReal - curva), (b.extra ?? 0) + ritmo),
    );
    return extra === b.extra ? b : { ...b, extra };
  });
  // O relatório do técnico da base, no primeiro dia do mês.
  if (data.endsWith("-01") && jogadores.length) {
    const nomes = (ids: string[]) =>
      ids
        .map((id) => jogadores.find((b) => b.j.id === id)?.j.nome)
        .filter(Boolean)
        .join(", ");
    const elenco = mundo.elenco(c.clube);
    const media = elenco.length ? elenco.reduce((s, j) => s + j.forca, 0) / elenco.length : 99;
    const prontos = jogadores.filter(
      (b) =>
        idadeEm(b.j.nascimento, data) >= IDADE_MINIMA_PROMOCAO &&
        jogadorDaBaseNaData(b, data).forca >= media - 3,
    );
    if (foco.size)
      noticias.push({
        data,
        tipo: "elenco",
        ...(prontos.length
          ? marcar(
              "Relatório do técnico da base: joias em foco, {foco}. Prontos para subir: {prontos}.",
              { foco: nomes([...foco]), prontos: nomes(prontos.map((b) => b.j.id)) },
            )
          : marcar("Relatório do técnico da base: joias em foco, {foco}.", {
              foco: nomes([...foco]),
            })),
      });
  }
  // Quem chegou aos 20 sem subir é dispensado.
  const velhos = jogadores.filter((b) => idadeEm(b.j.nascimento, data) >= IDADE_DISPENSA);
  if (velhos.length) {
    jogadores = jogadores.filter((b) => !velhos.includes(b));
    noticias.push({
      data,
      tipo: "elenco",
      ...marcar("Dispensados da base por idade: {jogadores}.", {
        jogadores: velhos.map((b) => b.j.nome).join(", "),
      }),
    });
  }
  // Chamados: quem saiu da base sai da lista; quando a posição já tem gente de novo, o aviso.
  const chamados = (base.chamados ?? []).filter((id) => jogadores.some((b) => b.j.id === id));
  let avisados = (base.avisados ?? []).filter((id) => chamados.includes(id));
  for (const id of chamados) {
    const b = jogadores.find((x) => x.j.id === id)!;
    const falta = faltaNaPosicao({ ...c, base: { ...base, chamados } }, mundo, b.j.posicao, data);
    if (falta > 0) avisados = avisados.filter((x) => x !== id);
    else if (!avisados.includes(id)) {
      avisados = [...avisados, id];
      noticias.push({
        data,
        tipo: "elenco",
        ...marcar("Os titulares voltaram: {jogador}, chamado da base, já pode voltar para lá.", {
          jogador: b.j.nome,
        }),
      });
    }
  }
  // A peneira da temporada nova.
  if (virouTemporada) {
    const vagas = vagasNaBase(estrutura) - jogadores.length;
    const novos = peneira(c, mundo, data).slice(0, Math.max(0, vagas));
    if (novos.length) {
      jogadores = [...jogadores, ...novos];
      noticias.push({
        data,
        tipo: "elenco",
        ...marcar("Peneira da temporada: {jogadores} chegam à base.", {
          jogadores: novos.map((b) => `${b.j.nome} (${b.j.posicao})`).join(", "),
        }),
      });
    }
  }
  const { obra: _obra, chamados: _c, avisados: _a, ...semObra } = base;
  base = {
    ...semObra,
    ...(obra ? { obra } : {}),
    ...(chamados.length ? { chamados } : {}),
    ...(avisados.length ? { avisados } : {}),
    estrutura,
    jogadores,
    olheiros,
    relatorios,
    ...(velhos.some((b) => b.origem === "banco")
      ? {
          saidosDoBanco: [
            ...(base.saidosDoBanco ?? []),
            ...velhos.filter((b) => b.origem === "banco").map((b) => b.j.id),
          ],
        }
      : {}),
  };
  // As competições de base (17j).
  const jogos = diaDasCompeticoesDaBase(c, mundo, base, data);
  return { base: jogos.base, noticias: [...noticias, ...jogos.noticias] };
}

/**
 * Lenda renascida que caiu na base do clube do técnico (sorte grande): entra na base na data, com a
 * idade e a força do renascimento e o potencial do auge. Entra mesmo com a base cheia.
 */
export function receberRenascido(
  c: Carreira,
  mundo: Mundo,
  j: Jogador,
  data: string,
): EstadoDaBase {
  const base = baseDe(c, mundo);
  if (base.jogadores.some((b) => b.j.id === j.id)) return base;
  const pico = Math.max(j.potencial, j.forcaAuge ?? 0);
  const forca = Math.max(
    30,
    Math.round(pico * fracaoDoPotencial(idadeEm(j.nascimento, data), j.posicao)),
  );
  const fator = forca / Math.max(1, j.forca);
  const chegada: Jogador = {
    ...j,
    forca,
    potencial: pico,
    base: true,
    clube: c.clube,
    atributos: Object.fromEntries(
      Object.entries(j.atributos ?? {}).map(([a, v]) => [
        a,
        Math.max(1, Math.min(100, Math.round((v as number) * fator))),
      ]),
    ) as Jogador["atributos"],
  };
  return {
    ...base,
    jogadores: [
      ...base.jogadores,
      { j: chegada, potencialReal: pico, entrada: data, origem: "renascido" },
    ],
  };
}
