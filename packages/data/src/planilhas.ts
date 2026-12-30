/**
 * Importação e exportação de clubes e jogadores em planilha (CSV).
 * É o caminho para atualizar elencos a cada janela sem digitar jogador por jogador no editor.
 */
import { aparenciaDoTexto, aparenciaEmTexto } from "./aparencia";
import {
  atributosDaPosicao,
  DATA_DO_BANCO,
  gerarAtributos,
  idadeNaData,
  type Atributo,
  type Atributos,
} from "./atributos";
import { escreverCsv, lerCsvComCabecalho, type Separador } from "./csv";
import {
  atributoDoDetalhe,
  atributosDosDetalhes,
  COLUNA_DA_NOTA,
  detalhesCravaveis,
  detalhesDasNotas,
  detalhesDosAtributos,
  type NotaDoCartao,
  TODOS_OS_DETALHES,
  type Detalhe,
  type Detalhes,
} from "./detalhes";
import {
  CARACTERISTICAS_GOLEIRO,
  CARACTERISTICAS_LINHA,
  NOME_CARACTERISTICA,
  NOME_POSICAO,
  POSICOES,
  type Caracteristica,
} from "./football";
import { Clube, type Clube as ClubeT } from "./schemas/clube";
import { Jogador, type Jogador as JogadorT } from "./schemas/jogador";
import { problemasDoZod, type Problema } from "./validacao";

export const COLUNAS_JOGADORES = [
  "id",
  "nome",
  "nome_completo",
  "nascimento",
  "nacionalidade",
  "segunda_nacionalidade",
  "posicao",
  "lado",
  "posicoes_campo",
  "forca",
  "potencial",
  "caracteristica_1",
  "caracteristica_2",
  "estrela",
  "clube",
  "contrato_fim",
  "salario",
  "multa_rescisoria",
  "numero",
  "forca_auge",
  "base",
  "velocidade",
  "resistencia",
  "forca_fisica",
  "finalizacao",
  "chute_longe",
  "cabeceio",
  "drible",
  "passe",
  "cruzamento",
  "armacao",
  "desarme",
  "marcacao",
  "reflexo",
  "colocacao",
  "saida",
  "penalti",
  "reposicao",
  "altura",
  "pe",
  "perna_ruim",
  "aparencia",
  ...TODOS_OS_DETALHES.map((d) => colunaDoDetalhe(d)),
  ...Object.values(COLUNA_DA_NOTA),
] as const;

/** Coluna de cada sub-atributo: "sub_" + o nome em snake_case (aceleracao → sub_aceleracao). */
export function colunaDoDetalhe(d: Detalhe): string {
  return `sub_${d.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`;
}

/** "direito", "destro", "right" → D; "esquerdo", "canhoto", "left" → E; "ambidestro" → A. */
function peDoTexto(valor: string): string | undefined {
  const v = normalizar(valor);
  if (!v) return undefined;
  if (["d", "direito", "destro", "right", "r"].includes(v)) return "D";
  if (["e", "esquerdo", "canhoto", "left", "l"].includes(v)) return "E";
  if (["a", "ambidestro", "ambos", "both"].includes(v)) return "A";
  return valor.toUpperCase();
}

/** Os sub-atributos da linha da planilha que valem para a posição. */
function detalhesDaLinha(
  l: Record<string, string>,
  posicao: (typeof POSICOES)[number] | undefined,
): Detalhes | undefined {
  if (!posicao) return undefined;
  const r: Detalhes = {};
  for (const d of detalhesCravaveis(posicao)) {
    const v = numero(l[colunaDoDetalhe(d)] ?? "");
    if (v !== undefined) r[d] = v;
  }
  return Object.keys(r).length ? r : undefined;
}

/** Coluna da planilha de cada atributo (snake_case, como as outras colunas). */
export const COLUNA_DO_ATRIBUTO: Readonly<Record<Atributo, string>> = {
  velocidade: "velocidade",
  resistencia: "resistencia",
  forcaFisica: "forca_fisica",
  finalizacao: "finalizacao",
  chuteLonge: "chute_longe",
  cabeceio: "cabeceio",
  drible: "drible",
  passe: "passe",
  cruzamento: "cruzamento",
  armacao: "armacao",
  desarme: "desarme",
  marcacao: "marcacao",
  reflexo: "reflexo",
  colocacao: "colocacao",
  saida: "saida",
  penalti: "penalti",
  reposicao: "reposicao",
};

/**
 * Atributos da linha da planilha. Com todos os da posição, valem como estão; com só alguns,
 * os que faltam são gerados a partir da força e das características e os informados por cima.
 * Sem nenhum, fica indefinido e o jogo gera o perfil inteiro. Quando há atributos, a força sai deles.
 */
function atributosDaLinha(
  l: Record<string, string>,
  id: string | undefined,
  posicao: (typeof POSICOES)[number] | undefined,
  forca: number | undefined,
  caracteristicas: readonly string[],
  detalhes?: Detalhes,
): Atributos | undefined {
  if (!posicao) return undefined;
  const lista = atributosDaPosicao(posicao);
  const informados: Atributos = {};
  for (const a of lista) {
    const v = numero(l[COLUNA_DO_ATRIBUTO[a]] ?? "");
    if (v !== undefined) informados[a] = v;
  }
  // Sub-atributos informados mandam no atributo do grupo (a média deles).
  if (detalhes) Object.assign(informados, atributosDosDetalhes(posicao, detalhes));
  const quantos = Object.keys(informados).length;
  if (quantos === 0) return undefined;
  if (quantos === lista.length || forca === undefined) return informados;
  const validas = caracteristicas.filter((c): c is Atributo =>
    (lista as readonly string[]).includes(c),
  );
  return {
    ...gerarAtributos({
      semente: id ?? "planilha",
      posicao,
      forca,
      ...(validas.length ? { caracteristicas: validas } : {}),
    }),
    ...informados,
  };
}

export const COLUNAS_CLUBES = [
  "id",
  "nome",
  "nome_curto",
  "abreviacao",
  "pais",
  "estado",
  "cidade",
  "estadio",
  "capacidade",
  "cor_primaria",
  "cor_secundaria",
  "cor_terciaria",
  "reputacao",
  "nivel",
  "rivais",
  "filial_de",
  "tecnico",
  "fundacao",
] as const;

/** Tira acentos e caixa para comparar textos digitados à mão. */
function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

const POSICAO_POR_TEXTO = new Map<string, (typeof POSICOES)[number]>();
for (const p of POSICOES) {
  POSICAO_POR_TEXTO.set(normalizar(p), p);
  POSICAO_POR_TEXTO.set(normalizar(NOME_POSICAO[p]), p);
}
POSICAO_POR_TEXTO.set("gol", "G");
POSICAO_POR_TEXTO.set("ld", "L");
POSICAO_POR_TEXTO.set("le", "L");
POSICAO_POR_TEXTO.set("volante", "M");
POSICAO_POR_TEXTO.set("meio-campo", "M");

const CARACTERISTICA_POR_TEXTO = new Map<string, Caracteristica>();
for (const c of [...CARACTERISTICAS_GOLEIRO, ...CARACTERISTICAS_LINHA]) {
  CARACTERISTICA_POR_TEXTO.set(normalizar(c), c);
  CARACTERISTICA_POR_TEXTO.set(normalizar(NOME_CARACTERISTICA[c]), c);
}

function numero(valor: string): number | undefined {
  if (valor === "") return undefined;
  const n = Number(valor.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : Number.NaN;
}

function texto(valor: string | undefined): string | undefined {
  return valor ? valor : undefined;
}

function simNao(valor: string): boolean {
  return ["sim", "s", "1", "true", "x", "estrela"].includes(normalizar(valor));
}

/** Converte "BR"/"2026-12-31"/"31/12/2026" para AAAA-MM-DD. */
function data(valor: string): string | undefined {
  if (!valor) return undefined;
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(valor);
  if (br) return `${br[3]}-${br[2]!.padStart(2, "0")}-${br[1]!.padStart(2, "0")}`;
  return valor;
}

export interface ResultadoPlanilha<T> {
  itens: T[];
  problemas: Problema[];
}

/** "PD CA" ou "pd;ca" → posições de campo (as que não existem ficam para a validação acusar). */
function posicoesDoTexto(t: string): string[] | undefined {
  const lista = t
    .split(/[\s;,/]+/)
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);
  return lista.length ? lista : undefined;
}

/**
 * Importa jogadores. Com `existentes`, uma linha cujo id já está no banco só muda as colunas
 * preenchidas (o resto vem do jogador de hoje): dá para mandar só id e atributos, por exemplo.
 * Sub-atributos informados recalculam o atributo do grupo, mesmo que o jogador já tivesse um.
 */
export function importarJogadoresCsv(
  conteudo: string,
  existentes?: ReadonlyMap<string, JogadorT>,
): ResultadoPlanilha<JogadorT> {
  const { linhas } = lerCsvComCabecalho(conteudo);
  const itens: JogadorT[] = [];
  const problemas: Problema[] = [];

  linhas.forEach((original, i) => {
    const onde = `linha ${i + 2}`;
    const l = completarComExistente(original, existentes?.get(original.id ?? ""));
    const posicao = POSICAO_POR_TEXTO.get(normalizar(l.posicao ?? ""));
    const caracteristicas = [l.caracteristica_1, l.caracteristica_2]
      .filter((c): c is string => !!c)
      .map((c) => CARACTERISTICA_POR_TEXTO.get(normalizar(c)) ?? c);
    const forca = numero(l.forca ?? "");
    const contratoFim = data(l.contrato_fim ?? "");
    const detalhes = comNotas(l, posicao, forca, caracteristicas, detalhesDaLinha(l, posicao));
    const bruto = {
      id: l.id,
      nome: l.nome,
      nomeCompleto: texto(l.nome_completo),
      nascimento: data(l.nascimento ?? ""),
      nacionalidade: l.nacionalidade?.toUpperCase(),
      segundaNacionalidade: texto(l.segunda_nacionalidade?.toUpperCase()),
      posicao: posicao ?? l.posicao,
      lado: (l.lado || (posicao === "L" ? "" : "C")).toUpperCase(),
      posicoesCampo: posicoesDoTexto(l.posicoes_campo ?? ""),
      forca,
      // Na atualização (força vinda do jogador de hoje), a força ainda vai ser recalculada pelos
      // atributos novos: um potencial menor que a força antiga não é erro da planilha.
      potencial: potencialDaLinha(numero(l.potencial ?? ""), forca, !original.forca),
      caracteristicas: caracteristicas.length ? caracteristicas : undefined,
      atributos: atributosDaLinha(l, l.id, posicao, forca, caracteristicas, detalhes),
      altura: numero(l.altura ?? ""),
      pe: peDoTexto(l.pe ?? ""),
      pernaRuim: numero(l.perna_ruim ?? ""),
      aparencia: aparenciaDoTexto(l.aparencia ?? ""),
      detalhes,
      estrela: simNao(l.estrela ?? ""),
      clube: texto(l.clube),
      contrato: contratoFim
        ? {
            fim: contratoFim,
            salario: numero(l.salario ?? "") ?? 0,
            multaRescisoria: numero(l.multa_rescisoria ?? ""),
          }
        : undefined,
      numero: numero(l.numero ?? ""),
      forcaAuge: numero(l.forca_auge ?? ""),
      base: simNao(l.base ?? ""),
    };
    const r = Jogador.safeParse(JSON.parse(JSON.stringify(bruto)));
    if (r.success) itens.push(r.data);
    else
      problemas.push(
        ...problemasDoZod(r.error, bruto).map((p) => ({ ...p, onde: `${onde} > ${p.onde}` })),
      );
  });

  return { itens, problemas };
}

/**
 * As 6 notas do cartão (colunas nota_vel... ou nota_ela... no goleiro): o perfil do jogador
 * (função, idade e altura) é montado e os sub-atributos de cada nota se deslocam até a nota bater.
 * Os sub-atributos informados em colunas próprias continuam valendo por cima.
 */
function comNotas(
  l: Record<string, string>,
  posicao: (typeof POSICOES)[number] | undefined,
  forca: number | undefined,
  caracteristicas: readonly string[],
  detalhes: Detalhes | undefined,
): Detalhes | undefined {
  if (!posicao) return detalhes;
  const notas: Partial<Record<NotaDoCartao, number>> = {};
  for (const [n, coluna] of Object.entries(COLUNA_DA_NOTA) as [NotaDoCartao, string][]) {
    const v = numero(l[coluna] ?? "");
    if (v !== undefined && !Number.isNaN(v)) notas[n] = v;
  }
  if (!Object.keys(notas).length) return detalhes;
  const nascimento = data(l.nascimento ?? "");
  const altura = numero(l.altura ?? "");
  const atributos =
    atributosDaLinha(l, l.id, posicao, forca, caracteristicas) ??
    gerarAtributos({ semente: l.id ?? "planilha", posicao, forca: forca ?? 60 });
  const base = detalhesDosAtributos(
    l.id ?? "planilha",
    posicao,
    atributos,
    nascimento ? idadeNaData(nascimento, DATA_DO_BANCO) : undefined,
    altura,
  );
  return { ...detalhesDasNotas(posicao, base, notas), ...detalhes };
}

function potencialDaLinha(
  potencial: number | undefined,
  forca: number | undefined,
  forcaDeHoje: boolean,
): number | undefined {
  if (potencial === undefined) return forca;
  return forcaDeHoje && forca !== undefined ? Math.max(potencial, forca) : potencial;
}

/**
 * A linha da planilha por cima do jogador que já existe: colunas vazias ficam com o valor de hoje.
 * Se a linha traz sub-atributos de um grupo, o atributo de hoje desse grupo sai, para a média dos
 * sub-atributos novos valer.
 */
function completarComExistente(
  l: Record<string, string>,
  existente: JogadorT | undefined,
): Record<string, string> {
  if (!existente) return l;
  const base = Object.fromEntries(
    COLUNAS_JOGADORES.map((c, k) => [c, linhaDoJogador(existente)[k] ?? ""]),
  );
  const posicao = POSICAO_POR_TEXTO.get(normalizar(l.posicao || existente.posicao));
  if (posicao)
    for (const d of detalhesCravaveis(posicao)) {
      if (!l[colunaDoDetalhe(d)]) continue;
      const a = atributoDoDetalhe(posicao, d);
      if (a) base[COLUNA_DO_ATRIBUTO[a]] = "";
    }
  const preenchidas = Object.fromEntries(Object.entries(l).filter(([, v]) => v !== ""));
  return { ...base, ...preenchidas };
}

/** As células de um jogador, na ordem de COLUNAS_JOGADORES. */
function linhaDoJogador(j: JogadorT): string[] {
  const porColuna: Record<string, string> = {
    id: j.id,
    nome: j.nome,
    nome_completo: j.nomeCompleto ?? "",
    nascimento: j.nascimento,
    nacionalidade: j.nacionalidade,
    segunda_nacionalidade: j.segundaNacionalidade ?? "",
    posicao: j.posicao,
    lado: j.lado,
    posicoes_campo: j.posicoesCampo?.join(" ") ?? "",
    forca: String(j.forca),
    potencial: String(j.potencial),
    caracteristica_1: j.caracteristicas[0] ?? "",
    caracteristica_2: j.caracteristicas[1] ?? "",
    estrela: j.estrela ? "sim" : "nao",
    clube: j.clube ?? "",
    contrato_fim: j.contrato?.fim ?? "",
    salario: j.contrato ? String(j.contrato.salario) : "",
    multa_rescisoria:
      j.contrato?.multaRescisoria !== undefined ? String(j.contrato.multaRescisoria) : "",
    numero: j.numero ? String(j.numero) : "",
    forca_auge: j.forcaAuge !== undefined ? String(j.forcaAuge) : "",
    base: j.base ? "sim" : "nao",
    altura: j.altura !== undefined ? String(j.altura) : "",
    pe: j.pe ?? "",
    perna_ruim: j.pernaRuim !== undefined ? String(j.pernaRuim) : "",
    aparencia: aparenciaEmTexto(j.aparencia),
  };
  for (const a of Object.keys(COLUNA_DO_ATRIBUTO) as Atributo[]) {
    const v = j.atributos[a];
    porColuna[COLUNA_DO_ATRIBUTO[a]] = v !== undefined ? String(v) : "";
  }
  for (const d of TODOS_OS_DETALHES) {
    const v = j.detalhes?.[d];
    porColuna[colunaDoDetalhe(d)] = v !== undefined ? String(v) : "";
  }
  return COLUNAS_JOGADORES.map((c) => porColuna[c] ?? "");
}

export function exportarJogadoresCsv(
  jogadores: readonly JogadorT[],
  separador: Separador = ",",
): string {
  return escreverCsv([[...COLUNAS_JOGADORES], ...jogadores.map(linhaDoJogador)], separador);
}

export function importarClubesCsv(conteudo: string): ResultadoPlanilha<ClubeT> {
  const { linhas } = lerCsvComCabecalho(conteudo);
  const itens: ClubeT[] = [];
  const problemas: Problema[] = [];

  linhas.forEach((l, i) => {
    const bruto = {
      id: l.id,
      nome: l.nome,
      nomeCurto: l.nome_curto || l.nome,
      abreviacao: l.abreviacao?.toUpperCase(),
      pais: l.pais?.toUpperCase(),
      estado: texto(l.estado?.toUpperCase()),
      cidade: l.cidade,
      estadio: { nome: l.estadio, capacidade: numero(l.capacidade ?? "") },
      cores: {
        primaria: l.cor_primaria,
        secundaria: l.cor_secundaria,
        terciaria: texto(l.cor_terciaria),
      },
      reputacao: numero(l.reputacao ?? ""),
      nivel: numero(l.nivel ?? ""),
      rivais: (l.rivais ?? "")
        .split("|")
        .map((r) => r.trim())
        .filter(Boolean),
      filialDe: texto(l.filial_de),
      tecnico: texto(l.tecnico),
      fundacao: numero(l.fundacao ?? ""),
    };
    const r = Clube.safeParse(JSON.parse(JSON.stringify(bruto)));
    if (r.success) itens.push(r.data);
    else
      problemas.push(
        ...problemasDoZod(r.error, bruto).map((p) => ({
          ...p,
          onde: `linha ${i + 2} > ${p.onde}`,
        })),
      );
  });

  return { itens, problemas };
}

export function exportarClubesCsv(clubes: readonly ClubeT[], separador: Separador = ","): string {
  const linhas = clubes.map((c) => [
    c.id,
    c.nome,
    c.nomeCurto,
    c.abreviacao,
    c.pais,
    c.estado ?? "",
    c.cidade,
    c.estadio.nome,
    String(c.estadio.capacidade),
    c.cores.primaria,
    c.cores.secundaria,
    c.cores.terciaria ?? "",
    String(c.reputacao),
    String(c.nivel),
    c.rivais.join("|"),
    c.filialDe ?? "",
    c.tecnico ?? "",
    c.fundacao ? String(c.fundacao) : "",
  ]);
  return escreverCsv([[...COLUNAS_CLUBES], ...linhas], separador);
}
