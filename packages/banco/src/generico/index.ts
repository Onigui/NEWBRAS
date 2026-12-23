import type { Banco, Jogador } from "@newbras/data";
import { Rng } from "@newbras/engine";
import { clubesGenericos, normal } from "./clubes";
import { competicaoGenerica } from "./competicoes";
import { grupoDaPessoa, nomeInventado } from "./nomes";

/** Jogador criado pelo gerador: o id termina em número ("bra-guarani-12") ou traz "-gerado-". */
export function jogadorGerado(id: string): boolean {
  return /-\d+$/.test(id) || id.includes("-gerado-");
}

/**
 * Troca os nomes reais do banco por nomes genéricos (decisão do dono, 08 e 23/12/2026): clubes,
 * estádios, competições, jogadores, técnicos. Só os nomes mudam. Os ids, as notas e tudo o mais
 * ficam iguais, então um pacote do editor com os nomes reais devolve o banco de antes.
 * Países, seleções e cidades continuam reais.
 */
export function comNomesGenericos(banco: Banco): Banco {
  const grupoDoPais = new Map(banco.paises.map((p) => [p.codigo, p.grupoNomes]));
  const grupo = (pais: string) => grupoDaPessoa(pais, grupoDoPais.get(pais) ?? "en");

  // Nomes que nenhum jogador pode ter por acaso: o de um conhecido de verdade.
  const conhecidos = new Set<string>();
  const porClube = new Map<string, Set<string>>();
  for (const j of banco.jogadores) {
    if (jogadorGerado(j.id)) continue;
    if (j.nome.includes(" ") || j.forca >= 78 || (j.forcaAuge ?? 0) >= 78 || j.potencial >= 88)
      conhecidos.add(normal(j.nome));
    if (j.nomeCompleto) conhecidos.add(normal(j.nomeCompleto));
    if (j.clube) juntar(porClube, j.clube, normal(j.nome));
  }
  for (const t of banco.momento?.tecnicos ?? []) conhecidos.add(normal(t.nome));

  const usados = new Map<string, Set<string>>();
  for (const j of banco.jogadores)
    if (jogadorGerado(j.id) && j.clube && porClube.has(j.clube))
      juntar(usados, j.clube, normal(j.nome));

  const sortear = (semente: string, pais: string, clube?: string) => {
    const rng = new Rng(semente);
    const noClube = clube ? usados.get(clube) : undefined;
    const reaisNoClube = clube ? porClube.get(clube) : undefined;
    for (let i = 0; ; i++) {
      const n = nomeInventado(rng, grupo(pais));
      const chave = normal(n.nome);
      const repetido = noClube?.has(chave) || reaisNoClube?.has(chave);
      if (conhecidos.has(normal(n.nomeCompleto)) || conhecidos.has(chave) || (repetido && i < 200))
        continue;
      if (clube) juntar(usados, clube, chave);
      return n;
    }
  };

  const jogadores = banco.jogadores.map((j): Jogador => {
    // O gerado já tem nome inventado; só troca se calhou de ser o de um conhecido.
    if (jogadorGerado(j.id) && !(j.nome.includes(" ") && conhecidos.has(normal(j.nome)))) return j;
    return { ...j, ...sortear(`generico:${j.id}`, j.nacionalidade, j.clube) };
  });

  const paisDoClube = new Map(banco.clubes.map((c) => [c.id, c.pais]));
  const { momento } = banco;
  return {
    ...banco,
    datasFifa: banco.datasFifa.map((d) => ({
      ...d,
      nome: d.nome.replace("Data FIFA", "Data de seleções").replace("Copa do Mundo", "Mundial"),
    })),
    clubes: clubesGenericos(banco.clubes, grupoDoPais),
    jogadores,
    competicoes: banco.competicoes.map(competicaoGenerica),
    tecnicos: banco.tecnicos.map((t) => ({
      ...t,
      nome: sortear(`generico:${t.id}`, t.nacionalidade ?? "BRA").nomeCompleto,
    })),
    ...(momento
      ? {
          momento: {
            ...momento,
            tecnicos: momento.tecnicos.map((t) => {
              const { nomeCompleto } = sortear(
                `generico-tecnico:${t.clube ?? t.selecao}`,
                (t.clube && paisDoClube.get(t.clube)) ?? t.selecao ?? "BRA",
              );
              // Dois técnicos conhecidos não ficam com o mesmo nome.
              conhecidos.add(normal(nomeCompleto));
              return { ...t, nome: nomeCompleto };
            }),
          },
        }
      : {}),
  };
}

function juntar(mapa: Map<string, Set<string>>, chave: string, valor: string): void {
  const s = mapa.get(chave);
  if (s) s.add(valor);
  else mapa.set(chave, new Set([valor]));
}
