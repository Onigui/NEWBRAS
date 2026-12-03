import type { MomentoEntrada } from "@newbras/data";

/**
 * Fotografia do momento real (17e), para a carreira começar como o futebol está de verdade:
 * o melhor do mundo das últimas temporadas e as tabelas finais (os primeiros) e artilheiros das
 * temporadas que acabaram antes da carreira. São dados públicos e agregados (títulos, prêmios,
 * classificações); nada de notas por jogador de outros jogos.
 *
 * Fontes (consulta em 03/12/2026): France Football (Ballon d'Or 2025 e 2026, ranking completo),
 * sites oficiais das ligas e imprensa esportiva (tabelas finais de 2025/26 e do Brasileirão 2025).
 * Antes do lançamento, esta fotografia é atualizada com a temporada mais recente.
 *
 * Jogadores e clubes vão pelo id do banco; quem não existir no banco (um banco genérico, por
 * exemplo) é ignorado na montagem.
 */
export const MOMENTO: MomentoEntrada = {
  data: "2026-12-03",
  melhoresDoMundo: [
    {
      // Ballon d'Or 2026 (temporada de agosto de 2025 a julho de 2026), em Londres, 26/10/2026.
      ano: 2026,
      data: "2026-10-26",
      ranking: [
        "ger-bayern-harry-kane",
        "esp-real-madrid-kylian-mbappe",
        "esp-barcelona-lamine-yamal",
        "esp-barcelona-rodri",
        "usa-inter-miami-lionel-messi",
        "fra-psg-khvicha-kvaratskhelia",
        "fra-psg-ousmane-dembele",
        "eng-manchester-city-erling-haaland",
        "ger-bayern-michael-olise",
        "fra-psg-fabian-ruiz",
        "esp-real-madrid-jude-bellingham",
        "esp-barcelona-pau-cubarsi",
        "fra-psg-achraf-hakimi",
        // 14º Vitinha e 16º Ferran Torres ficam de fora se não estiverem no banco.
        "fra-psg-vitinha",
        "eng-arsenal-declan-rice",
        "fra-psg-ferran-torres",
        "esp-real-madrid-vinicius-junior",
        "esp-real-madrid-marc-cucurella",
        "fra-psg-joao-neves",
        "fra-psg-willian-pacho",
        "eng-arsenal-gabriel",
        "ita-inter-lautaro-martinez",
        "fra-psg-nuno-mendes",
        "ger-bayern-luis-diaz",
        "fra-psg-marquinhos",
        "ger-bayern-dayot-upamecano",
        "eng-manchester-united-bruno-fernandes",
        "ksa-al-qadsiah-julian-quinones",
        "ksa-al-nassr-sadio-mane",
        "eng-arsenal-william-saliba",
      ],
      // Troféu Kopa (melhor jovem) e técnico do ano (Luis de la Fuente, campeão do mundo com a Espanha).
      revelacao: "esp-barcelona-lamine-yamal",
      tecnico: { nome: "Luis de la Fuente" },
    },
    {
      // Ballon d'Or 2025, em Paris, 22/09/2025 (os 10 primeiros).
      ano: 2025,
      data: "2025-09-22",
      ranking: [
        "fra-psg-ousmane-dembele",
        "esp-barcelona-lamine-yamal",
        "fra-psg-vitinha",
        "tur-trabzonspor-mohamed-salah",
        "esp-barcelona-raphinha",
        "fra-psg-achraf-hakimi",
        "esp-real-madrid-kylian-mbappe",
        "eng-chelsea-cole-palmer",
        "eng-manchester-city-gianluigi-donnarumma",
        "fra-psg-nuno-mendes",
      ],
      revelacao: "esp-barcelona-lamine-yamal",
      tecnico: { nome: "Luis Enrique", clube: "fra-psg" },
    },
  ],
  temporadas: [
    {
      competicao: "eng-premier-league",
      temporada: "2025/26",
      data: "2026-05-24",
      tabela: ["eng-arsenal", "eng-manchester-city", "eng-manchester-united", "eng-aston-villa"],
      artilheiro: {
        jogador: "eng-manchester-city-erling-haaland",
        clube: "eng-manchester-city",
        gols: 27,
      },
    },
    {
      competicao: "esp-laliga",
      temporada: "2025/26",
      data: "2026-05-23",
      tabela: ["esp-barcelona", "esp-real-madrid"],
      artilheiro: { jogador: "esp-real-madrid-kylian-mbappe", clube: "esp-real-madrid", gols: 25 },
    },
    {
      competicao: "ita-serie-a",
      temporada: "2025/26",
      data: "2026-05-24",
      tabela: ["ita-inter", "ita-napoli", "ita-roma", "ita-como"],
      artilheiro: { jogador: "ita-inter-lautaro-martinez", clube: "ita-inter", gols: 17 },
    },
    {
      competicao: "ger-bundesliga",
      temporada: "2025/26",
      data: "2026-05-16",
      tabela: ["ger-bayern", "ger-dortmund", "ger-rb-leipzig", "ger-stuttgart"],
      artilheiro: { jogador: "ger-bayern-harry-kane", clube: "ger-bayern", gols: 36 },
    },
    {
      competicao: "fra-ligue-1",
      temporada: "2025/26",
      data: "2026-05-17",
      tabela: ["fra-psg", "fra-lens", "fra-lille", "fra-lyon"],
      artilheiro: { jogador: "fra-rennes-esteban-lepaul", clube: "fra-rennes", gols: 20 },
    },
    {
      competicao: "por-liga-portugal",
      temporada: "2025/26",
      data: "2026-05-16",
      tabela: ["por-porto", "por-sporting", "por-benfica", "por-braga"],
    },
    {
      competicao: "ned-eredivisie",
      temporada: "2025/26",
      data: "2026-05-17",
      tabela: ["ned-psv"],
    },
    {
      competicao: "bra-serie-a",
      temporada: "2025",
      data: "2025-12-07",
      tabela: ["bra-flamengo", "bra-palmeiras", "bra-cruzeiro", "bra-mirassol"],
      artilheiro: { jogador: "bra-cruzeiro-kaio-jorge", clube: "bra-cruzeiro", gols: 21 },
    },
  ],
};
