/**
 * Tática em camadas (17c): um estilo pronto preenche as instruções do time; mexendo em qualquer
 * uma, o estilo vira "personalizado". O motor não lê as instruções direto: lê o perfil numérico
 * que sai delas (`perfilDaTatica`), calculado uma vez a cada mudança.
 *
 * Toda instrução tem um ganho e um custo. Nenhuma combinação vence todas: a matriz de confrontos
 * (`scripts/equilibrio-taticas.ts` e o teste de equilíbrio) confere isso.
 */

/** Nível de uma instrução de três posições: -1, 0 (o normal) ou 1. */
export type Nivel = -1 | 0 | 1;

export type EstiloPronto =
  | "equilibrado"
  | "posse"
  | "contra-ataque"
  | "pressao-alta"
  | "pelas-pontas"
  | "ligacao-direta"
  | "retranca"
  | "ataque-total"
  | "segurar";

export type Estilo = EstiloPronto | "personalizado";
export type Pressao = "leve" | "pesada" | "muito-pesada";
export type AtacarPor = "meio" | "equilibrado" | "laterais";
export type LadoPreferido = "esquerdo" | "os-dois" | "direito";
export type Fechar = "meio" | "equilibrado" | "pontas";

export interface Instrucoes {
  /** Com a bola. Saída de bola: curta (-1), mista, direta (1). */
  saida: Nivel;
  /** Ritmo: lento (-1), normal, rápido (1). */
  ritmo: Nivel;
  /** Passe: curto (-1), misto, direto (1). */
  passe: Nivel;
  /** Largura: fechado (-1), normal, aberto (1). */
  largura: Nivel;
  atacarPor: AtacarPor;
  ladoPreferido: LadoPreferido;
  /** Último terço: trabalhar até a área (-1), equilibrado, chutar de fora (1). */
  ultimoTerco: Nivel;
  /** Transição. Ao recuperar a bola: segurar (-1), normal, contra-ataque (1). */
  aoRecuperar: Nivel;
  /** Ao perder a bola: recompor (-1), normal, pressionar na hora (1). */
  aoPerder: Nivel;
  /** Sem a bola. Onde começa a marcar: bloco baixo (-1), médio, pressão alta (1). */
  bloco: Nivel;
  /** Linha defensiva: recuada (-1), normal, adiantada (1). */
  linha: Nivel;
  /** Pressão na bola (a Marcação do Brasfoot). */
  pressao: Pressao;
  /** Bote: cuidadoso (-1), normal, duro (1). */
  bote: Nivel;
  fechar: Fechar;
}

export type BatidaDeEscanteio = "fechada" | "aberta" | "curta" | "primeiro-pau" | "segundo-pau";
export type MarcacaoNaBolaParada = "zona" | "mista" | "individual";

/** Bola parada (17c): não faz parte do estilo, fica igual quando o estilo muda. */
export interface BolaParada {
  /** Escanteio a favor: como bate e quantos vão para a área (3 a 6). */
  batida: BatidaDeEscanteio;
  naArea: 3 | 4 | 5 | 6;
  /** Escanteio contra: como marca e quantos ficam na frente para o contra-ataque (0 a 2). */
  marcacao: MarcacaoNaBolaParada;
  naFrente: 0 | 1 | 2;
  /** Falta pelo lado, perto da área: cruzar na área ou rolar curto. */
  faltaLateral: "cruzar" | "rolar";
}

export const BOLA_PARADA_PADRAO: BolaParada = {
  batida: "fechada",
  naArea: 4,
  marcacao: "mista",
  naFrente: 1,
  faltaLateral: "cruzar",
};

export type EspecialComBola =
  | "toque-curto"
  | "bola-nas-costas"
  | "pivo"
  | "laterais-por-dentro"
  | "ultrapassagem"
  | "inversao"
  | "cruzar-cedo";

export type EspecialSemBola =
  | "impedimento"
  | "marcar-o-craque"
  | "pressionar-goleiro"
  | "tres-na-frente"
  | "falta-tatica"
  | "dobra-nas-pontas";

export const ESPECIAIS_COM_BOLA: readonly EspecialComBola[] = [
  "toque-curto",
  "bola-nas-costas",
  "pivo",
  "laterais-por-dentro",
  "ultrapassagem",
  "inversao",
  "cruzar-cedo",
];
export const ESPECIAIS_SEM_BOLA: readonly EspecialSemBola[] = [
  "impedimento",
  "marcar-o-craque",
  "pressionar-goleiro",
  "tres-na-frente",
  "falta-tatica",
  "dobra-nas-pontas",
];
/** Como no PES: poucas e fortes. O limite obriga a escolher. */
export const MAXIMO_DE_ESPECIAIS = 2;

/** Instruções especiais (até 2 com a bola e 2 sem a bola). */
export interface Especiais {
  comBola: EspecialComBola[];
  semBola: EspecialSemBola[];
}

export interface Tatica {
  estilo: Estilo;
  instrucoes: Instrucoes;
  bolaParada: BolaParada;
  especiais: Especiais;
  /**
   * Formação para quando não tem a bola (ataca num 4-3-3 e defende num 4-5-1, por exemplo). Sem
   * ela, o time defende na própria formação.
   */
  formacaoSemBola: string | null;
}

/** Tática como era guardada antes da 17c (Brasfoot: estilo, marcação e concentração). */
export interface TaticaAntiga {
  estilo: "equilibrado" | "ataque" | "contra-ataque" | "cadenciado";
  marcacao: Pressao;
  concentracao: "equilibrada" | "meio" | "laterais";
}

export const INSTRUCOES_PADRAO: Instrucoes = {
  saida: 0,
  ritmo: 0,
  passe: 0,
  largura: 0,
  atacarPor: "equilibrado",
  ladoPreferido: "os-dois",
  ultimoTerco: 0,
  aoRecuperar: 0,
  aoPerder: 0,
  bloco: 0,
  linha: 0,
  pressao: "leve",
  bote: 0,
  fechar: "equilibrado",
};

/** O que cada estilo pronto muda em relação ao padrão. */
const MUDANCAS: Readonly<Record<EstiloPronto, Partial<Instrucoes>>> = {
  equilibrado: {},
  posse: { saida: -1, ritmo: -1, passe: -1, ultimoTerco: -1, aoPerder: 1 },
  "contra-ataque": { saida: 1, passe: 1, aoRecuperar: 1, aoPerder: -1, bloco: -1 },
  "pressao-alta": { ritmo: 1, aoPerder: 1, bloco: 1, linha: 1, pressao: "pesada" },
  "pelas-pontas": { largura: 1, atacarPor: "laterais" },
  "ligacao-direta": { saida: 1, passe: 1, aoRecuperar: 1 },
  retranca: {
    largura: -1,
    aoRecuperar: 1,
    aoPerder: -1,
    bloco: -1,
    linha: -1,
    fechar: "meio",
  },
  "ataque-total": { ritmo: 1, passe: 1, aoPerder: 1, bloco: 1, linha: 1 },
  segurar: { ritmo: -1, aoPerder: -1, bloco: -1, linha: -1 },
};

export const ESTILOS_PRONTOS = Object.keys(MUDANCAS) as EstiloPronto[];

export function instrucoesDoEstilo(estilo: EstiloPronto): Instrucoes {
  return { ...INSTRUCOES_PADRAO, ...MUDANCAS[estilo] };
}

/** Tática de um estilo pronto; a bola parada vem de `manter` (ou o padrão). */
export function taticaDoEstilo(estilo: EstiloPronto, manter?: Tatica): Tatica {
  return {
    estilo,
    instrucoes: instrucoesDoEstilo(estilo),
    bolaParada: { ...(manter?.bolaParada ?? BOLA_PARADA_PADRAO) },
    especiais: {
      comBola: [...(manter?.especiais.comBola ?? [])],
      semBola: [...(manter?.especiais.semBola ?? [])],
    },
    formacaoSemBola: manter?.formacaoSemBola ?? null,
  };
}

export const TATICA_PADRAO: Tatica = taticaDoEstilo("equilibrado");

const CHAVES = Object.keys(INSTRUCOES_PADRAO) as (keyof Instrucoes)[];

/** O estilo pronto que tem exatamente essas instruções, ou "personalizado". */
export function estiloDasInstrucoes(i: Instrucoes): Estilo {
  for (const e of ESTILOS_PRONTOS) {
    const pronto = instrucoesDoEstilo(e);
    if (CHAVES.every((k) => pronto[k] === i[k])) return e;
  }
  return "personalizado";
}

/** Muda instruções e acerta o nome do estilo (vira "personalizado" se não bater com um pronto). */
export function comInstrucoes(t: Tatica, mudancas: Partial<Instrucoes>): Tatica {
  const instrucoes = { ...t.instrucoes, ...mudancas };
  return { ...t, estilo: estiloDasInstrucoes(instrucoes), instrucoes };
}

/**
 * Liga ou desliga uma instrução especial. Com 2 já ligadas no mesmo grupo, ligar outra não faz
 * nada (a tela mostra o limite).
 */
export function alternarEspecial(t: Tatica, e: EspecialComBola | EspecialSemBola): Tatica {
  const grupo = (ESPECIAIS_COM_BOLA as string[]).includes(e) ? "comBola" : "semBola";
  const lista = t.especiais[grupo] as string[];
  const nova = lista.includes(e)
    ? lista.filter((x) => x !== e)
    : lista.length >= MAXIMO_DE_ESPECIAIS
      ? lista
      : [...lista, e];
  return { ...t, especiais: { ...t.especiais, [grupo]: nova } };
}

export function temEspecial(t: Tatica, e: EspecialComBola | EspecialSemBola): boolean {
  return (
    (t.especiais.comBola as string[]).includes(e) || (t.especiais.semBola as string[]).includes(e)
  );
}

/** Muda a bola parada; o estilo continua o mesmo. */
export function comBolaParada(t: Tatica, mudancas: Partial<BolaParada>): Tatica {
  return { ...t, bolaParada: { ...t.bolaParada, ...mudancas } };
}

const ESTILO_ANTIGO: Readonly<Record<TaticaAntiga["estilo"], EstiloPronto>> = {
  equilibrado: "equilibrado",
  ataque: "ataque-total",
  "contra-ataque": "contra-ataque",
  cadenciado: "segurar",
};

/**
 * Lê uma tática de qualquer formato (a de antes da 17c inclusive) e devolve a atual, sempre
 * completa. O que não se entende vira o padrão.
 */
export function normalizarTatica(bruta: unknown): Tatica {
  if (!bruta || typeof bruta !== "object") return taticaDoEstilo("equilibrado");
  const b = bruta as Partial<Tatica> & Partial<TaticaAntiga>;
  const bolaParada = { ...BOLA_PARADA_PADRAO, ...(b.bolaParada ?? {}) };
  const especiais: Especiais = {
    comBola: (b.especiais?.comBola ?? [])
      .filter((e) => (ESPECIAIS_COM_BOLA as string[]).includes(e))
      .slice(0, MAXIMO_DE_ESPECIAIS),
    semBola: (b.especiais?.semBola ?? [])
      .filter((e) => (ESPECIAIS_SEM_BOLA as string[]).includes(e))
      .slice(0, MAXIMO_DE_ESPECIAIS),
  };
  const formacaoSemBola = typeof b.formacaoSemBola === "string" ? b.formacaoSemBola : null;
  if (b.instrucoes && typeof b.instrucoes === "object") {
    const instrucoes = { ...INSTRUCOES_PADRAO, ...b.instrucoes };
    return {
      estilo: estiloDasInstrucoes(instrucoes),
      instrucoes,
      bolaParada,
      especiais,
      formacaoSemBola,
    };
  }
  const antigo = ESTILO_ANTIGO[b.estilo as TaticaAntiga["estilo"]];
  const pronto = (ESTILOS_PRONTOS as string[]).includes(b.estilo ?? "")
    ? (b.estilo as EstiloPronto)
    : (antigo ?? "equilibrado");
  const instrucoes: Instrucoes = { ...instrucoesDoEstilo(pronto) };
  if (b.marcacao === "pesada" || b.marcacao === "muito-pesada") instrucoes.pressao = b.marcacao;
  if (b.concentracao === "meio" || b.concentracao === "laterais")
    instrucoes.atacarPor = b.concentracao;
  return {
    estilo: estiloDasInstrucoes(instrucoes),
    instrucoes,
    bolaParada,
    especiais,
    formacaoSemBola,
  };
}

/** Números que o motor usa, tirados das instruções. */
export interface PerfilTatico {
  /** Metros que o time sobe a partir das vagas com a bola e sem ela. */
  avancoAtacando: number;
  avancoDefendendo: number;
  /** Metros a mais (ou a menos) na linha de zagueiros e laterais. */
  linha: number;
  /** Metros que os abertos se afastam do meio com a bola (negativo fecha). */
  largura: number;
  /** Puxada para o meio dos marcadores sem a bola (0,12 é o normal). */
  fecharMeio: number;
  /** Quantos vão na bola sem a bola, fora da transição. */
  naBola: number;
  /** Quão colado fica o marcador (0 a 1). */
  colado: number;
  /** Bloco baixo: não sai para pressionar longe do próprio gol. */
  esperaNoCampo: boolean;
  /** Bloco alto: mais um na bola quando ela está no campo do adversário. */
  pressionaNoAlto: boolean;
  /** Frequência do bote, chance de falta e de cartão. */
  boteFrequencia: number;
  boteFalta: number;
  boteCartao: number;
  /** Multiplicador do cansaço de correr. */
  desgaste: number;
  /** Peso a mais no passe (toque de bola) e multiplicadores das outras ações. */
  passeExtra: number;
  conducao: number;
  drible: number;
  cruzamento: number;
  chuteDeFora: number;
  /** Quanto o passe para a frente vale (menor = mais vertical). */
  escalaDoAvanco: number;
  /** Peso do risco no passe (maior = mais seguro). */
  expoenteDoRisco: number;
  /** Chance a mais (ou a menos) de acertar o passe curto. */
  segurancaDoCurto: number;
  /** Chance a mais (ou a menos) de acertar qualquer passe: o ritmo rápido erra mais. */
  precisao: number;
  /** Chance a mais de acertar o passe no próprio terço (saída curta treinada). */
  segurancaNaSaida: number;
  /** Passe em profundidade e lançamento. */
  profundidade: number;
  lancamento: number;
  /** Saída de bola no próprio terço: passe curto e longo. */
  saidaCurta: number;
  saidaLonga: number;
  /** Atacar por um setor ou lado: peso a mais no passe para lá. */
  setor: AtacarPor;
  lado: LadoPreferido;
  /** Transições: o que fazer nos primeiros segundos depois de a posse mudar. */
  aoRecuperar: Nivel;
  aoPerder: Nivel;
  /** Último terço: trabalhar a bola até a área. */
  trabalhaAteArea: boolean;
  /** Largura (multiplicador) da faixa em que um defensor trava o chute. */
  ferrolho: number;
  /** Segundos a mais para a defesa chegar na bola nas costas (linha alta demora a virar). */
  viradaDaLinha: number;
  /** Instruções especiais ligadas. */
  especial: ReadonlySet<EspecialComBola | EspecialSemBola>;
}

const FATOR_PRESSAO: Readonly<Record<Pressao, number>> = {
  leve: 0.85,
  pesada: 1.15,
  "muito-pesada": 1.45,
};

export function perfilDaTatica(t: Tatica): PerfilTatico {
  const i = t.instrucoes;
  const pressao = FATOR_PRESSAO[i.pressao];
  const fatorBote = i.bote === 1 ? 1.12 : i.bote === -1 ? 0.88 : 1;
  const faltaBote = i.bote === 1 ? 1.35 : i.bote === -1 ? 0.72 : 1;
  return {
    // Reforçados na 16c (os mapas mostraram que mal mexiam no time): bloco e linha mudam a
    // altura do time em uns 8 m de um extremo ao outro, e a largura abre ou fecha os abertos.
    avancoAtacando: 9 + 2.5 * i.bloco + 0.5 * i.ritmo,
    avancoDefendendo: -5 + 3 * i.bloco,
    linha: 4.5 * i.linha,
    largura: 7 * i.largura,
    fecharMeio: i.fechar === "meio" ? 0.17 : i.fechar === "pontas" ? 0.04 : 0.12,
    naBola: i.pressao === "leve" ? 1 : 2,
    colado: i.pressao === "leve" ? 0.55 : i.pressao === "pesada" ? 0.7 : 0.8,
    esperaNoCampo: i.bloco === -1,
    pressionaNoAlto: i.bloco === 1,
    boteFrequencia: pressao * fatorBote,
    boteFalta: pressao * faltaBote,
    boteCartao: (i.pressao === "leve" ? 0.8 : i.pressao === "pesada" ? 1.15 : 1.5) * faltaBote,
    desgaste:
      (1 +
        0.11 * i.bloco +
        0.06 * i.ritmo +
        0.04 * Math.max(0, i.aoPerder) +
        0.04 * i.linha +
        0.03 * Math.max(0, i.largura)) *
      (i.pressao === "leve" ? 1 : i.pressao === "pesada" ? 1.08 : 1.18),
    passeExtra: i.ritmo === -1 ? 0.4 : i.ritmo === 1 ? -0.3 : 0,
    conducao: i.ritmo === 1 ? 1.2 : i.ritmo === -1 ? 0.9 : 1,
    drible: i.ritmo === 1 ? 1.1 : 1,
    cruzamento:
      (i.atacarPor === "laterais" ? 1.4 : i.atacarPor === "meio" ? 0.85 : 1) *
      (1 + 0.2 * i.largura),
    chuteDeFora: i.ultimoTerco === 1 ? 1.8 : i.ultimoTerco === -1 ? 0.65 : 1,
    escalaDoAvanco: 26 - 6 * i.passe - (i.ritmo === 1 ? 3 : i.ritmo === -1 ? -1.5 : 0),
    expoenteDoRisco: 4 - 0.9 * i.passe,
    segurancaDoCurto: i.passe === -1 ? 0.035 : i.passe === 1 ? -0.01 : 0,
    precisao: i.ritmo === 1 ? -0.012 : i.ritmo === -1 ? 0.015 : 0,
    segurancaNaSaida: i.saida === -1 ? 0.025 : 0,
    profundidade: i.passe === 1 ? 1.3 : i.passe === -1 ? 0.6 : 1,
    lancamento: i.passe === 1 ? 1.7 : i.passe === -1 ? 0.45 : 1,
    saidaCurta: i.saida === -1 ? 1.2 : i.saida === 1 ? 0.7 : 1,
    saidaLonga: i.saida === -1 ? 0.65 : i.saida === 1 ? 1.6 : 1,
    setor: i.atacarPor,
    lado: i.ladoPreferido,
    aoRecuperar: i.aoRecuperar,
    aoPerder: i.aoPerder,
    trabalhaAteArea: i.ultimoTerco === -1,
    ferrolho:
      1 +
      (i.bloco === -1 ? 0.3 : 0) +
      (i.linha === -1 ? 0.2 : 0) +
      (i.fechar === "meio" ? 0.15 : 0),
    viradaDaLinha:
      (i.linha === 1 ? 0.3 : i.linha === -1 ? -0.15 : 0) +
      (t.especiais.semBola.includes("impedimento") ? 0.1 : 0),
    especial: new Set([...t.especiais.comBola, ...t.especiais.semBola]),
  };
}

/** O perfil só das instruções de equipe (o motor em tempo real guarda as instruções do time). */
export function perfilDasInstrucoes(instrucoes: Instrucoes): PerfilTatico {
  return perfilDaTatica({ ...TATICA_PADRAO, instrucoes });
}
