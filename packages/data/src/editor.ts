/**
 * Edições do Editor de Equipes. Toda mudança vira um patch sobre o banco oficial:
 * o banco não muda, o patch guarda só o que o usuário alterou e pode ser exportado e compartilhado.
 */
import type { Banco, Momento, Patch } from "./schemas/banco";
import type { Clube } from "./schemas/clube";
import { Competicao } from "./schemas/competicao";
import type { Jogador } from "./schemas/jogador";
import type { Pais } from "./schemas/mundo";
import type { Selecao } from "./schemas/pessoas";

export const ID_PATCH_USUARIO = "usuario/minhas-edicoes";

/** Patch vazio que estende o banco informado. */
export function patchVazio(base: Pick<Banco, "meta">, hoje: string): Patch {
  return {
    formato: 1,
    meta: {
      id: ID_PATCH_USUARIO,
      nome: "Minhas edições",
      versao: "1.0.0",
      atualizadoEm: hoje,
      estende: base.meta.id,
    },
    remover: { clubes: [], jogadores: [], competicoes: [], tecnicos: [] },
    paises: [],
    estados: [],
    datasFifa: [],
    clubes: [],
    jogadores: [],
    competicoes: [],
    selecoes: [],
    tecnicos: [],
  };
}

function trocar<T extends { id: string }>(lista: readonly T[], item: T): T[] {
  const i = lista.findIndex((x) => x.id === item.id);
  if (i < 0) return [...lista, item];
  const nova = [...lista];
  nova[i] = item;
  return nova;
}

function semId(lista: readonly string[], id: string): string[] {
  return lista.filter((x) => x !== id);
}

/** Grava um clube novo ou editado. */
export function salvarClube(patch: Patch, clube: Clube): Patch {
  return {
    ...patch,
    clubes: trocar(patch.clubes, clube),
    remover: { ...patch.remover, clubes: semId(patch.remover.clubes, clube.id) },
  };
}

/** Grava um jogador novo ou editado. */
export function salvarJogador(patch: Patch, jogador: Jogador): Patch {
  return {
    ...patch,
    jogadores: trocar(patch.jogadores, jogador),
    remover: { ...patch.remover, jogadores: semId(patch.remover.jogadores, jogador.id) },
  };
}

/**
 * Deleta um clube. Se ele vem do banco oficial, o patch passa a removê-lo;
 * se foi criado no patch, some do patch. Os jogadores dele ficam livres (ver aplicarPatch).
 */
export function removerClube(patch: Patch, id: string, existeNaBase: boolean): Patch {
  const remover = existeNaBase
    ? [...semId(patch.remover.clubes, id), id]
    : semId(patch.remover.clubes, id);
  return {
    ...patch,
    clubes: patch.clubes
      .filter((c) => c.id !== id)
      .map((c) => (c.rivais.includes(id) ? { ...c, rivais: semId(c.rivais, id) } : c)),
    jogadores: patch.jogadores.map((j) => {
      if (j.clube !== id) return j;
      const { clube: _clube, contrato: _contrato, ...livre } = j;
      return livre;
    }),
    remover: { ...patch.remover, clubes: remover },
  };
}

/** Deleta um jogador. */
export function removerJogador(patch: Patch, id: string, existeNaBase: boolean): Patch {
  const remover = existeNaBase
    ? [...semId(patch.remover.jogadores, id), id]
    : semId(patch.remover.jogadores, id);
  return {
    ...patch,
    jogadores: patch.jogadores.filter((j) => j.id !== id),
    remover: { ...patch.remover, jogadores: remover },
  };
}

/**
 * Transfere o jogador para outro clube, ou o deixa livre (destino ausente).
 * O número de camisa sai se já estiver ocupado no destino; jogador livre fica sem contrato.
 */
export function transferirJogador(
  patch: Patch,
  jogador: Jogador,
  destino: string | undefined,
  numerosOcupados: ReadonlySet<number> = new Set(),
): Patch {
  const { clube: _clube, contrato, numero, ...resto } = jogador;
  const movido: Jogador = {
    ...resto,
    ...(destino ? { clube: destino } : {}),
    ...(destino && contrato ? { contrato } : {}),
    ...(destino && numero !== undefined && !numerosOcupados.has(numero) ? { numero } : {}),
  };
  return salvarJogador(patch, movido);
}

/** Junta clubes e jogadores vindos de planilha: mesmo id substitui, id novo acrescenta. */
export function importarNoPatch(
  patch: Patch,
  itens: { clubes?: readonly Clube[]; jogadores?: readonly Jogador[] },
): Patch {
  let p = patch;
  for (const c of itens.clubes ?? []) p = salvarClube(p, c);
  for (const j of itens.jogadores ?? []) p = salvarJogador(p, j);
  return p;
}

/** Grava um país novo ou editado. */
export function salvarPais(patch: Patch, pais: Pais): Patch {
  const i = patch.paises.findIndex((x) => x.codigo === pais.codigo);
  const paises = [...patch.paises];
  if (i < 0) paises.push(pais);
  else paises[i] = pais;
  return { ...patch, paises };
}

/** Grava a seleção de um país (reputação e ranking inicial). */
export function salvarSelecao(patch: Patch, selecao: Selecao): Patch {
  const i = patch.selecoes.findIndex((x) => x.pais === selecao.pais);
  const selecoes = [...patch.selecoes];
  if (i < 0) selecoes.push(selecao);
  else selecoes[i] = selecao;
  return { ...patch, selecoes };
}

/**
 * Grava a fotografia do momento real (técnicos de verdade, ranking da Fifa, temporadas): o patch
 * leva a fotografia inteira, já com a mudança.
 */
export function salvarMomento(patch: Patch, momento: Momento): Patch {
  return { ...patch, momento };
}

/** Aplica um patch de terceiros por cima das edições atuais (o que vem depois vale). */
export function juntarPatches(atual: Patch, novo: Patch): Patch {
  let p = importarNoPatch(atual, { clubes: novo.clubes, jogadores: novo.jogadores });
  for (const id of novo.remover.clubes) p = removerClube(p, id, true);
  for (const id of novo.remover.jogadores) p = removerJogador(p, id, true);
  for (const x of novo.paises) p = salvarPais(p, x);
  for (const x of novo.selecoes) p = salvarSelecao(p, x);
  for (const x of novo.competicoes) p = salvarCompeticao(p, x);
  const porChave = <T>(a: readonly T[], b: readonly T[], k: (x: T) => string): T[] => [
    ...a.filter((x) => !b.some((y) => k(y) === k(x))),
    ...b,
  ];
  return {
    ...p,
    estados: porChave(p.estados, novo.estados, (e) => `${e.pais}/${e.sigla}`),
    datasFifa: porChave(p.datasFifa, novo.datasFifa, (d) => d.nome),
    tecnicos: porChave(p.tecnicos, novo.tecnicos, (t) => t.id),
    remover: {
      ...p.remover,
      competicoes: [...new Set([...p.remover.competicoes, ...novo.remover.competicoes])],
      tecnicos: [...new Set([...p.remover.tecnicos, ...novo.remover.tecnicos])],
    },
    ...(novo.momento ? { momento: novo.momento } : {}),
  };
}

/** Quantas mudanças o patch guarda. */
export function totalDeEdicoes(patch: Patch): number {
  const r = patch.remover;
  return (
    patch.clubes.length +
    patch.jogadores.length +
    patch.paises.length +
    patch.estados.length +
    patch.datasFifa.length +
    patch.competicoes.length +
    patch.selecoes.length +
    patch.tecnicos.length +
    r.clubes.length +
    r.jogadores.length +
    r.competicoes.length +
    r.tecnicos.length +
    (patch.momento ? 1 : 0)
  );
}

/** Texto em id: "São Paulo FC" → "sao-paulo-fc". */
export function slugId(texto: string): string {
  return (
    texto
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "novo"
  );
}

/** Id livre a partir de um prefixo e de um nome: "bra" + "Novo Clube" → "bra-novo-clube" (ou -2, -3...). */
export function novoId(prefixo: string, nome: string, existe: (id: string) => boolean): string {
  const base = `${slugId(prefixo)}-${slugId(nome)}`;
  if (!existe(base)) return base;
  for (let k = 2; ; k++) if (!existe(`${base}-${k}`)) return `${base}-${k}`;
}

/** Grava uma competição editada no patch. */
export function salvarCompeticao(patch: Patch, competicao: Patch["competicoes"][number]): Patch {
  return { ...patch, competicoes: trocar(patch.competicoes, competicao) };
}

/**
 * Muda o clube de liga: sai das ligas em que está na lista fixa (entre as informadas) e entra na nova.
 * `ligas` são as competições do banco atual (já com o patch aplicado) onde o clube pode jogar.
 */
export function moverDeLiga(
  patch: Patch,
  ligas: readonly Patch["competicoes"][number][],
  clubeId: string,
  novaLiga: string | undefined,
): Patch {
  let p = patch;
  for (const liga of ligas) {
    const esta = liga.participantes.fixos.includes(clubeId);
    const deveEstar = liga.id === novaLiga;
    if (esta === deveEstar) continue;
    const fixos = deveEstar
      ? [...liga.participantes.fixos, clubeId]
      : liga.participantes.fixos.filter((f) => f !== clubeId);
    p = salvarCompeticao(p, { ...liga, participantes: { ...liga.participantes, fixos } });
  }
  return p;
}

/** Tira uma competição: do banco oficial, o patch passa a removê-la; criada no patch, some dele. */
export function removerCompeticao(patch: Patch, id: string, existeNaBase: boolean): Patch {
  return {
    ...patch,
    competicoes: patch.competicoes.filter((c) => c.id !== id),
    remover: {
      ...patch.remover,
      competicoes: existeNaBase
        ? [...semId(patch.remover.competicoes, id), id]
        : semId(patch.remover.competicoes, id),
    },
  };
}

/** Liga nova de pontos corridos (turno e returno), na divisão informada. */
export function novaLiga(o: {
  id: string;
  nome: string;
  pais: string;
  divisao: number;
  calendario: { inicio: string; fim: string };
}): Competicao {
  return Competicao.parse({
    id: o.id,
    nome: o.nome,
    tipo: "liga",
    categoria: "clubes",
    escopo: { tipo: "pais", pais: o.pais },
    divisao: o.divisao,
    calendario: o.calendario,
    participantes: { fixos: [], quantidade: 2 },
    fases: [
      { id: "pontos-corridos", nome: "Pontos corridos", tipo: "grupos", grupos: 1, turnos: 2 },
    ],
  });
}

/** Copa nova em mata-mata de ida e volta, com final em jogo único. */
export function novaCopa(o: {
  id: string;
  nome: string;
  pais: string;
  calendario: { inicio: string; fim: string };
}): Competicao {
  return Competicao.parse({
    id: o.id,
    nome: o.nome,
    tipo: "copa",
    categoria: "clubes",
    escopo: { tipo: "pais", pais: o.pais },
    calendario: o.calendario,
    participantes: { fixos: [], quantidade: 2 },
    fases: [
      { id: "mata-mata", nome: "Mata-mata", tipo: "mata-mata", jogos: 2, finalJogoUnico: true },
    ],
  });
}

/**
 * Vagas que uma competição dá em outras (quem pega os clubes dela pela tabela ou pelo título): as da
 * entrada (`fase` vazia) e as que entram direto numa fase (a fase de grupos da Libertadores).
 */
export function vagasQueDa(
  competicoes: readonly Competicao[],
  id: string,
): {
  competicao: Competicao;
  fase?: string;
  indice: number;
  vaga: Competicao["participantes"]["vagas"][number];
}[] {
  return competicoes.flatMap((competicao) => [
    ...competicao.participantes.vagas.flatMap((vaga, indice) =>
      vaga.de === id ? [{ competicao, indice, vaga }] : [],
    ),
    ...competicao.fases.flatMap((f) =>
      f.entramAqui.flatMap((vaga, indice) =>
        vaga.de === id ? [{ competicao, fase: f.id, indice, vaga }] : [],
      ),
    ),
  ]);
}

/** O que um patch muda num banco, por tipo: quantos entram, mudam e saem, com alguns nomes. */
export interface ResumoDoPatch {
  tipo: "clubes" | "jogadores" | "competicoes" | "paises" | "selecoes" | "tecnicos";
  novos: number;
  alterados: number;
  removidos: number;
  exemplos: string[];
}

/** Resumo para a tela de importação do pacote: o que vai mudar antes de aplicar. */
export function resumoDoPatch(
  banco: Banco,
  patch: Patch,
): { tipos: ResumoDoPatch[]; momento: boolean; imagens: number } {
  const contar = <T>(
    tipo: ResumoDoPatch["tipo"],
    atuais: readonly T[],
    novos: readonly T[],
    chave: (x: T) => string,
    nome: (x: T) => string,
    remover: readonly string[] = [],
  ): ResumoDoPatch => {
    const porChave = new Map(atuais.map((x) => [chave(x), x]));
    let n = 0;
    let a = 0;
    const exemplos: string[] = [];
    for (const x of novos) {
      const antes = porChave.get(chave(x));
      if (!antes) n++;
      else if (JSON.stringify(antes) !== JSON.stringify(x)) a++;
      else continue;
      if (exemplos.length < 4) exemplos.push(nome(x));
    }
    const removidos = remover.filter((id) => porChave.has(id)).length;
    return { tipo, novos: n, alterados: a, removidos, exemplos };
  };
  const tipos = [
    contar(
      "clubes",
      banco.clubes,
      patch.clubes,
      (c) => c.id,
      (c) => c.nome,
      patch.remover.clubes,
    ),
    contar(
      "jogadores",
      banco.jogadores,
      patch.jogadores,
      (j) => j.id,
      (j) => j.nome,
      patch.remover.jogadores,
    ),
    contar(
      "competicoes",
      banco.competicoes,
      patch.competicoes,
      (c) => c.id,
      (c) => c.nome,
      patch.remover.competicoes,
    ),
    contar(
      "paises",
      banco.paises,
      patch.paises,
      (p) => p.codigo,
      (p) => p.nome,
    ),
    contar(
      "selecoes",
      banco.selecoes,
      patch.selecoes,
      (s) => s.pais,
      (s) => s.pais,
    ),
    contar(
      "tecnicos",
      banco.tecnicos,
      patch.tecnicos,
      (t) => t.id,
      (t) => t.nome,
      patch.remover.tecnicos,
    ),
  ].filter((r) => r.novos + r.alterados + r.removidos > 0);
  const imagens =
    patch.clubes.filter((c) => c.escudo?.imagem).length +
    patch.clubes.reduce((s, c) => s + (c.camisas ?? []).filter((x) => x.imagem).length, 0);
  const momento =
    !!patch.momento && JSON.stringify(patch.momento) !== JSON.stringify(banco.momento);
  return { tipos, momento, imagens };
}

/** O pacote para compartilhar: as edições com nome, versão e descrição de quem fez. */
export function comoPacote(
  patch: Patch,
  o: { nome: string; autor: string; descricao?: string; hoje: string },
): Patch {
  const autor = slugId(o.autor || "comunidade");
  const nome = slugId(o.nome || "pacote");
  return {
    ...patch,
    meta: {
      ...patch.meta,
      id: `${autor}/${nome}`,
      nome: o.nome.trim() || "Pacote",
      atualizadoEm: o.hoje,
      ...(o.descricao?.trim() ? { descricao: o.descricao.trim().slice(0, 500) } : {}),
    },
  };
}
