/**
 * Técnico da CPU que lê o adversário (17c). Cada técnico tem um estilo preferido e um grau de
 * flexibilidade: o retranqueiro muda pouco, o pragmático muda muito. Antes do jogo, ele olha os
 * titulares dos dois times e escolhe as respostas (linha recuada contra atacante rápido, bola nas
 * costas contra zaga lenta, pressão alta contra meio fraco no passe, marcar o craque). A mesma
 * leitura vira o relatório do adversário que o técnico humano vê antes do jogo.
 */
import { chave } from "@newbras/textos";
import type { JogadorPartida, TimePartida } from "./tipos";
import {
  alternarEspecial,
  comInstrucoes,
  normalizarTatica,
  taticaDoEstilo,
  temEspecial,
  type Estilo,
  type EstiloPronto,
  type Tatica,
} from "./tatica";

export interface PerfilDoTecnico {
  /** Estilo que ele usa quando nada pede outra coisa. */
  estilo: EstiloPronto;
  /** De 0 (não muda nada) a 1 (muda tudo o que a leitura pedir). */
  flexibilidade: number;
}

/** Fraqueza do adversário que a leitura encontrou (e a resposta da CPU para ela). */
export type Fraqueza =
  | "zaga-lenta"
  | "fraca-no-alto"
  | "meio-fraco-no-passe"
  | "depende-do-craque"
  | "lado-esquerdo-fraco"
  | "lado-direito-fraco";

/** Ameaça do adversário (o que a CPU tenta neutralizar). */
export type Ameaca = "ataque-rapido" | "forte-no-alto" | "meio-forte";

export interface LeituraDoAdversario {
  fraquezas: Fraqueza[];
  ameacas: Ameaca[];
  /** Diferença de força média dos titulares (positivo = quem lê é mais forte). */
  diferenca: number;
}

/** Textos das fraquezas e ameaças (chaves da tradução), para o relatório. */
export const TEXTO_DA_FRAQUEZA: Readonly<Record<Fraqueza, string>> = {
  "zaga-lenta": chave("Zaga lenta: a bola nas costas pode funcionar."),
  "fraca-no-alto": chave("Zaga fraca no alto: cruzamentos e bola parada."),
  "meio-fraco-no-passe": chave("Meio fraco no passe: a pressão alta pode roubar bolas."),
  "depende-do-craque": chave("Depende muito do craque: marcar o craque pode travar o time."),
  "lado-esquerdo-fraco": chave("Lado esquerdo da defesa mais fraco: ataque por ali."),
  "lado-direito-fraco": chave("Lado direito da defesa mais fraco: ataque por ali."),
};

export const TEXTO_DA_AMEACA: Readonly<Record<Ameaca, string>> = {
  "ataque-rapido": chave("Atacantes rápidos: cuidado com a linha adiantada."),
  "forte-no-alto": chave("Forte no alto: evite cruzamentos e escanteios."),
  "meio-forte": chave("Meio-campo forte no passe: feche o meio."),
};

/** Número de 0 a 1 tirado de um texto (sempre o mesmo para o mesmo texto). */
function sorteioDoTexto(texto: string, sal: number): number {
  let h = 2166136261 ^ sal;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const ESTILOS_DOS_TECNICOS: ReadonlyArray<readonly [EstiloPronto, number]> = [
  ["equilibrado", 25],
  ["contra-ataque", 15],
  ["posse", 12],
  ["pressao-alta", 12],
  ["pelas-pontas", 12],
  ["ligacao-direta", 10],
  ["retranca", 8],
  ["ataque-total", 6],
];

/**
 * Perfil do técnico de um clube enquanto o banco não tem os técnicos reais: sai do id do clube,
 * sempre o mesmo. Retranqueiros são os menos flexíveis.
 */
export function perfilDoTecnicoDoClube(clubeId: string): PerfilDoTecnico {
  const total = ESTILOS_DOS_TECNICOS.reduce((s, [, p]) => s + p, 0);
  let r = sorteioDoTexto(clubeId, 1) * total;
  let estilo: EstiloPronto = "equilibrado";
  for (const [e, p] of ESTILOS_DOS_TECNICOS) {
    if (r < p) {
      estilo = e;
      break;
    }
    r -= p;
  }
  const base = 0.2 + 0.75 * sorteioDoTexto(clubeId, 2);
  return {
    estilo,
    flexibilidade: Math.round((estilo === "retranca" ? base * 0.6 : base) * 100) / 100,
  };
}

const titulares = (t: TimePartida): JogadorPartida[] => {
  const porId = new Map(t.jogadores.map((j) => [j.id, j]));
  return t.escalacao.titulares.flatMap((id) => (id && porId.get(id) ? [porId.get(id)!] : []));
};

const media = (lista: readonly JogadorPartida[], atributo: string, padrao = 60): number => {
  const v = lista
    .map((j) => (j.atributos as Record<string, number | undefined>)[atributo])
    .filter((x): x is number => typeof x === "number");
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : padrao;
};

const maior = (lista: readonly JogadorPartida[], atributo: string): number =>
  Math.max(
    0,
    ...lista.map((j) => (j.atributos as Record<string, number | undefined>)[atributo] ?? 0),
  );

/** O que `meu` vê em `deles`: fraquezas para explorar e ameaças para neutralizar. */
export function lerAdversario(meu: TimePartida, deles: TimePartida): LeituraDoAdversario {
  const nos = titulares(meu);
  const eles = titulares(deles);
  const de = (l: readonly JogadorPartida[], p: JogadorPartida["posicao"]) =>
    l.filter((j) => j.posicao === p);
  const forca = (l: readonly JogadorPartida[]) =>
    l.length ? l.reduce((s, j) => s + j.forca, 0) / l.length : 60;
  const fraquezas: [Fraqueza, number][] = [];
  const ameacas: [Ameaca, number][] = [];

  const zagaDeles = [...de(eles, "Z"), ...de(eles, "L")];
  const ataqueNosso = de(nos, "A");
  const folgaVelocidade = media(ataqueNosso, "velocidade") - media(zagaDeles, "velocidade");
  if (folgaVelocidade >= 6) fraquezas.push(["zaga-lenta", folgaVelocidade]);
  const folgaAlto = maior(ataqueNosso, "cabeceio") - media(de(eles, "Z"), "cabeceio");
  if (folgaAlto >= 8) fraquezas.push(["fraca-no-alto", folgaAlto - 2]);
  const folgaPasse = media(de(nos, "M"), "passe") - media(de(eles, "M"), "passe");
  if (folgaPasse >= 6) fraquezas.push(["meio-fraco-no-passe", folgaPasse]);
  const craque = Math.max(0, ...eles.filter((j) => j.posicao !== "G").map((j) => j.forca));
  if (craque - forca(eles) >= 8) fraquezas.push(["depende-do-craque", craque - forca(eles)]);
  const laterais = de(eles, "L");
  const defesaDoLateral = (j: JogadorPartida) =>
    ((j.atributos.velocidade ?? 60) + (j.atributos.marcacao ?? 60)) / 2;
  const esquerdo = laterais.find((j) => j.lado === "E");
  const direito = laterais.find((j) => j.lado === "D");
  if (esquerdo && direito) {
    const d = defesaDoLateral(direito) - defesaDoLateral(esquerdo);
    if (d >= 8) fraquezas.push(["lado-esquerdo-fraco", d - 2]);
    if (d <= -8) fraquezas.push(["lado-direito-fraco", -d - 2]);
  }

  const zagaNossa = [...de(nos, "Z"), ...de(nos, "L")];
  const perigoVelocidade = media(de(eles, "A"), "velocidade") - media(zagaNossa, "velocidade");
  if (perigoVelocidade >= 6) ameacas.push(["ataque-rapido", perigoVelocidade]);
  const perigoAlto = maior(de(eles, "A"), "cabeceio") - media(de(nos, "Z"), "cabeceio");
  if (perigoAlto >= 8) ameacas.push(["forte-no-alto", perigoAlto - 2]);
  const perigoMeio = media(de(eles, "M"), "passe") - media(de(nos, "M"), "passe");
  if (perigoMeio >= 6) ameacas.push(["meio-forte", perigoMeio]);

  const ordem = <T>(l: [T, number][]) => l.sort((a, b) => b[1] - a[1]).map(([x]) => x);
  return {
    fraquezas: ordem(fraquezas),
    ameacas: ordem(ameacas),
    diferenca: Math.round((forca(nos) - forca(eles)) * 10) / 10,
  };
}

/**
 * Tática da CPU para o jogo: parte do estilo preferido e aplica as respostas da leitura, das mais
 * claras para as menos, até onde a flexibilidade do técnico deixa (de 0 a 4 mudanças).
 */
/** Estilo de base para o jogo: o preferido, ou contra-ataque se for bem mais fraco e flexível. */
export function estiloDoJogo(perfil: PerfilDoTecnico, leitura: LeituraDoAdversario): EstiloPronto {
  const e = perfil.estilo;
  if (
    leitura.diferenca <= -6 &&
    perfil.flexibilidade >= 0.5 &&
    (e === "ataque-total" || e === "pressao-alta" || e === "posse")
  )
    return "contra-ataque";
  return e;
}

export function taticaDaCpu(perfil: PerfilDoTecnico, leitura: LeituraDoAdversario): Tatica {
  let t = taticaDoEstilo(estiloDoJogo(perfil, leitura));
  const respostas: Array<(x: Tatica) => Tatica> = [];
  for (const a of leitura.ameacas) {
    if (a === "ataque-rapido") respostas.push((x) => comInstrucoes(x, { linha: -1 }));
    if (a === "forte-no-alto")
      respostas.push((x) =>
        comInstrucoes(
          { ...x, bolaParada: { ...x.bolaParada, marcacao: "individual" } },
          { fechar: "pontas" },
        ),
      );
    if (a === "meio-forte") respostas.push((x) => comInstrucoes(x, { fechar: "meio" }));
  }
  for (const f of leitura.fraquezas) {
    if (f === "zaga-lenta") respostas.push((x) => alternarEspecial(x, "bola-nas-costas"));
    if (f === "fraca-no-alto")
      respostas.push((x) =>
        alternarEspecial(comInstrucoes(x, { atacarPor: "laterais" }), "cruzar-cedo"),
      );
    if (f === "meio-fraco-no-passe") respostas.push((x) => comInstrucoes(x, { bloco: 1 }));
    if (f === "depende-do-craque") respostas.push((x) => alternarEspecial(x, "marcar-o-craque"));
    if (f === "lado-esquerdo-fraco")
      respostas.push((x) => comInstrucoes(x, { ladoPreferido: "direito" }));
    if (f === "lado-direito-fraco")
      respostas.push((x) => comInstrucoes(x, { ladoPreferido: "esquerdo" }));
  }
  const quantas = Math.round(perfil.flexibilidade * 4);
  for (const r of respostas.slice(0, quantas)) t = r(t);
  return normalizarTatica(t);
}

/** Relatório do adversário para o técnico humano: estilo provável e o que a leitura achou. */
export interface RelatorioDoAdversario {
  /** Estilo de base (um estilo pronto, quando se sabe) e se ele ajusta para o jogo. */
  estiloProvavel: Estilo;
  ajustado: boolean;
  /** Pontos fracos dele (chaves da tradução), no máximo 2. */
  pontosFracos: string[];
  /** Cuidados (chaves da tradução), no máximo 2. */
  cuidados: string[];
  /** Especiais que ele deve usar. */
  especiais: string[];
  /** Nível do analista que fez o relatório (17n): de 1 a 5, quanto maior, mais ele revela. */
  nivel: number;
  /** O jogador mais perigoso deles (analista de nível 4 ou mais). */
  craque?: { nome: string; posicao: JogadorPartida["posicao"]; forca: number };
  /** A formação provável deles (analista de nível 5). */
  formacao?: string;
}

export function relatorioDoAdversario(
  nosso: TimePartida,
  deles: TimePartida & { tecnico?: PerfilDoTecnico },
  /** Nível do analista de desempenho (17n); 3 é o relatório de antes. */
  nivel = 3,
): RelatorioDoAdversario {
  const nossaLeitura = lerAdversario(nosso, deles);
  const leituraDeles = lerAdversario(deles, nosso);
  const tatica = deles.tecnico
    ? taticaDaCpu(deles.tecnico, leituraDeles)
    : normalizarTatica(deles.tatica);
  const base = deles.tecnico ? estiloDoJogo(deles.tecnico, leituraDeles) : tatica.estilo;
  // O analista fraco vê menos: um ponto fraco, sem os especiais nem os ajustes.
  const titulares = new Set(deles.escalacao.titulares);
  const emCampo = deles.jogadores.filter((j) => titulares.has(j.id));
  const craque = [...(emCampo.length ? emCampo : deles.jogadores)].sort(
    (a, b) => b.forca - a.forca,
  )[0];
  return {
    estiloProvavel: base,
    ajustado: nivel >= 3 && tatica.estilo !== base,
    pontosFracos: nossaLeitura.fraquezas
      .slice(0, nivel >= 3 ? 2 : 1)
      .map((f) => TEXTO_DA_FRAQUEZA[f]),
    cuidados: nossaLeitura.ameacas.slice(0, nivel >= 2 ? 2 : 1).map((a) => TEXTO_DA_AMEACA[a]),
    especiais:
      nivel >= 2
        ? [...tatica.especiais.comBola, ...tatica.especiais.semBola].filter((e) =>
            temEspecial(tatica, e),
          )
        : [],
    nivel,
    ...(nivel >= 4 && craque
      ? { craque: { nome: craque.nome, posicao: craque.posicao, forca: craque.forca } }
      : {}),
    ...(nivel >= 5 ? { formacao: deles.escalacao.formacao } : {}),
  };
}
