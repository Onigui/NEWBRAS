import type { Competicao } from "@newbras/data";

/**
 * Nomes genéricos das competições. Os reais (Brasileirão, Libertadores, Champions League, Copa do
 * Mundo) são marcas; aqui eles dizem o que o torneio é e de onde.
 */

/** Gentílico no feminino, para "Liga Inglesa" e "Copa Inglesa". */
const GENTILICO: Readonly<Record<string, string>> = Object.fromEntries(
  (
    "ALB=Albanesa AND=Andorrana ARM=Armênia AUT=Austríaca AZE=Azeri BLR=Belarussa BEL=Belga BIH=Bósnia BUL=Búlgara " +
    "CRO=Croata CYP=Cipriota CZE=Tcheca DEN=Dinamarquesa ENG=Inglesa EST=Estoniana FRO=Faroesa FIN=Finlandesa FRA=Francesa " +
    "GEO=Georgiana GER=Alemã GIB=Gibraltarina GRE=Grega HUN=Húngara ISL=Islandesa ISR=Israelense ITA=Italiana KAZ=Cazaque " +
    "KVX=Kosovar LVA=Letã LTU=Lituana LUX=Luxemburguesa MLT=Maltesa MDA=Moldava MNE=Montenegrina NED=Holandesa MKD=Macedônia " +
    "NIR=Norte-Irlandesa NOR=Norueguesa POL=Polonesa POR=Portuguesa IRL=Irlandesa ROU=Romena RUS=Russa SMR=Samarinesa " +
    "SCO=Escocesa SRB=Sérvia SVK=Eslovaca SVN=Eslovena ESP=Espanhola SWE=Sueca SUI=Suíça TUR=Turca UKR=Ucraniana WAL=Galesa " +
    "ARG=Argentina BOL=Boliviana BRA=Brasileira CHI=Chilena COL=Colombiana ECU=Equatoriana PAR=Paraguaia PER=Peruana " +
    "URU=Uruguaia VEN=Venezuelana AIA=Anguilana ATG=Antiguana ARU=Arubana BAH=Bahamense BRB=Barbadiana BLZ=Belizenha " +
    "BER=Bermudense CAN=Canadense CAY=Caimanesa CRC=Costarriquenha CUB=Cubana CUW=Curaçauense DMA=Dominiquesa " +
    "DOM=Dominicana SLV=Salvadorenha GRN=Granadina GUA=Guatemalteca GUY=Guianense HAI=Haitiana HON=Hondurenha JAM=Jamaicana " +
    "MEX=Mexicana NCA=Nicaraguense PAN=Panamenha PUR=Porto-Riquenha LCA=Santa-Lucense SUR=Surinamesa TRI=Trinitária " +
    "USA=Americana AFG=Afegã AUS=Australiana BHR=Bareinita BAN=Bengalesa BHU=Butanesa BRU=Bruneana CAM=Cambojana " +
    "CHN=Chinesa TPE=Taiwanesa HKG=Honconguesa IND=Indiana IDN=Indonésia IRN=Iraniana IRQ=Iraquiana JPN=Japonesa " +
    "JOR=Jordaniana KOR=Sul-Coreana PRK=Norte-Coreana KUW=Kuwaitiana KGZ=Quirguiz LAO=Laosiana LBN=Libanesa MAC=Macaense " +
    "MAS=Malaia MDV=Maldiva MNG=Mongol MYA=Birmanesa NEP=Nepalesa OMA=Omanense PLE=Palestina PHI=Filipina QAT=Catariana " +
    "KSA=Saudita SGP=Singapurense SYR=Síria TJK=Tadjique THA=Tailandesa TLS=Timorense TKM=Turcomena UAE=Emiradense " +
    "UZB=Uzbeque VIE=Vietnamita YEM=Iemenita ALG=Argelina ANG=Angolana BEN=Beninense BOT=Botsuanesa BFA=Burquinense " +
    "BDI=Burundesa CMR=Camaronesa CPV=Cabo-Verdiana CTA=Centro-Africana CHA=Chadiana CGO=Congolesa CIV=Marfinense " +
    "DJI=Djibutiense EGY=Egípcia EQG=Equato-Guineense ERI=Eritreia SWZ=Essuatiniana ETH=Etíope GAB=Gabonesa GAM=Gambiana " +
    "GHA=Ganesa GUI=Guineana GNB=Bissau-Guineense KEN=Queniana LES=Lesotiana LBR=Liberiana LBY=Líbia MAD=Malgaxe MWI=Malauiana " +
    "MLI=Malinesa MTN=Mauritana MRI=Mauriciana MAR=Marroquina MOZ=Moçambicana NAM=Namibiana NIG=Nigerina NGA=Nigeriana " +
    "RWA=Ruandesa STP=Santomense SEN=Senegalesa SEY=Seichelense SLE=Serra-Leonesa SOM=Somali RSA=Sul-Africana SDN=Sudanesa " +
    "SSD=Sul-Sudanesa TAN=Tanzaniana TOG=Togolesa TUN=Tunisiana UGA=Ugandesa ZAM=Zambiana ZIM=Zimbabuana " +
    "ASA=Samoana-Americana FIJ=Fijiana NCL=Neocaledônia NZL=Neozelandesa PNG=Papuásia SAM=Samoana SOL=Salomônica TAH=Taitiana " +
    "TGA=Tonganesa VAN=Vanuatuense"
  )
    .split(" ")
    .map((x) => x.split("=") as [string, string]),
);

/** Países sem gentílico curto. */
const POR_EXTENSO: Readonly<Record<string, string>> = {
  COD: "RD Congo",
  SKN: "São Cristóvão",
  VIN: "São Vicente",
  VGB: "Ilhas Virgens Brit.",
  VIR: "Ilhas Virgens Amer.",
  TCA: "Turks e Caicos",
  COK: "Ilhas Cook",
  LIE: "Liechtenstein",
};

const ESTADO: Readonly<Record<string, string>> = {
  ac: "do Acre",
  al: "de Alagoas",
  ap: "do Amapá",
  am: "do Amazonas",
  ba: "da Bahia",
  ce: "do Ceará",
  df: "do Distrito Federal",
  es: "do Espírito Santo",
  go: "de Goiás",
  ma: "do Maranhão",
  mt: "de Mato Grosso",
  ms: "de Mato Grosso do Sul",
  mg: "de Minas Gerais",
  pa: "do Pará",
  pb: "da Paraíba",
  pr: "do Paraná",
  pe: "de Pernambuco",
  pi: "do Piauí",
  rj: "do Rio de Janeiro",
  rn: "do Rio Grande do Norte",
  rs: "do Rio Grande do Sul",
  ro: "de Rondônia",
  rr: "de Roraima",
  sc: "de Santa Catarina",
  sp: "de São Paulo",
  se: "de Sergipe",
  to: "do Tocantins",
};

/** [nome, nome curto] */
const PRONTOS: Readonly<Record<string, readonly [string, string]>> = {
  "bra-serie-a": ["Liga Brasileira Série A", "Série A"],
  "bra-serie-b": ["Liga Brasileira Série B", "Série B"],
  "bra-serie-c": ["Liga Brasileira Série C", "Série C"],
  "bra-serie-d": ["Liga Brasileira Série D", "Série D"],
  "bra-copa-do-brasil": ["Copa Brasileira", "Copa Brasileira"],
  "bra-supercopa": ["Supercopa Brasileira", "Supercopa Brasileira"],
  "bra-copa-do-nordeste": ["Copa Regional do Nordeste", "Regional do Nordeste"],
  "bra-copa-verde": ["Copa Regional Norte e Centro-Oeste", "Regional Norte-CO"],
  "eng-league-cup": ["Copa da Liga Inglesa", "Copa da Liga Inglesa"],
  "nzl-northern-league": ["Liga Neozelandesa Norte", "Liga NZ Norte"],
  "nzl-central-league": ["Liga Neozelandesa Centro", "Liga NZ Centro"],
  "nzl-southern-league": ["Liga Neozelandesa Sul", "Liga NZ Sul"],
  "conmebol-libertadores": ["Taça Sul-América Ouro", "Sul-América Ouro"],
  "conmebol-sul-americana": ["Taça Sul-América Prata", "Sul-América Prata"],
  "conmebol-recopa": ["Supertaça Sul-América", "Supertaça Sul-América"],
  "uefa-champions-league": ["Taça Europa Ouro", "Europa Ouro"],
  "uefa-europa-league": ["Taça Europa Prata", "Europa Prata"],
  "uefa-conference-league": ["Taça Europa Bronze", "Europa Bronze"],
  "uefa-supercopa": ["Supertaça Europa", "Supertaça Europa"],
  "concacaf-champions-cup": ["Taça América do Norte", "Taça América do Norte"],
  "concacaf-leagues-cup": ["Copa das Ligas da América do Norte", "Copa das Ligas"],
  "concacaf-copa-centro-americana": ["Taça América Central", "Taça América Central"],
  "concacaf-copa-do-caribe": ["Taça Caribe", "Taça Caribe"],
  "afc-champions-league": ["Taça Ásia Ouro", "Ásia Ouro"],
  "afc-champions-league-two": ["Taça Ásia Prata", "Ásia Prata"],
  "caf-champions-league": ["Taça África Ouro", "África Ouro"],
  "caf-confederation-cup": ["Taça África Prata", "África Prata"],
  "caf-supercopa": ["Supertaça África", "Supertaça África"],
  "ofc-champions-league": ["Taça Oceania", "Taça Oceania"],
  "fifa-intercontinental": ["Taça Intercontinental", "Intercontinental"],
  "fifa-mundial-de-clubes": ["Torneio Mundial de Clubes", "Mundial de Clubes"],
  "uefa-nations-league-a": ["Liga Europeia de Seleções A", "Liga de Seleções A"],
  "uefa-nations-league-b": ["Liga Europeia de Seleções B", "Liga de Seleções B"],
  "uefa-nations-league-c": ["Liga Europeia de Seleções C", "Liga de Seleções C"],
  "uefa-nations-league-d": ["Liga Europeia de Seleções D", "Liga de Seleções D"],
  "concacaf-nations-league-a": ["Liga Norte-Americana de Seleções A", "Liga Norte-Am. A"],
  "concacaf-nations-league-b": ["Liga Norte-Americana de Seleções B", "Liga Norte-Am. B"],
  "uefa-eliminatorias-euro": ["Eliminatórias do Europeu de Seleções", "Elim. do Europeu"],
  "uefa-euro": ["Europeu de Seleções", "Europeu"],
  "uefa-eliminatorias-copa": ["Eliminatórias do Mundial (Europa)", "Elim. Europa"],
  "uefa-eliminatorias-copa-liga-2": [
    "Eliminatórias do Mundial (Europa, Liga 2)",
    "Elim. Europa, Liga 2",
  ],
  "conmebol-eliminatorias-copa": [
    "Eliminatórias do Mundial (América do Sul)",
    "Elim. América do Sul",
  ],
  "concacaf-eliminatorias-copa": [
    "Eliminatórias do Mundial (América do Norte)",
    "Elim. América do Norte",
  ],
  "afc-eliminatorias-copa": ["Eliminatórias do Mundial (Ásia)", "Elim. Ásia"],
  "caf-eliminatorias-copa": ["Eliminatórias do Mundial (África)", "Elim. África"],
  "ofc-eliminatorias-copa": ["Eliminatórias do Mundial (Oceania)", "Elim. Oceania"],
  "fifa-repescagem-copa": ["Repescagem do Mundial", "Repescagem"],
  "fifa-copa-do-mundo": ["Mundial de Seleções", "Mundial"],
  "caf-eliminatorias-copa-africana": ["Eliminatórias do Africano de Seleções", "Elim. do Africano"],
  "caf-copa-africana": ["Africano de Seleções", "Africano"],
  "afc-copa-da-asia": ["Asiático de Seleções", "Asiático"],
  "concacaf-copa-ouro": ["Norte-Americano de Seleções", "Norte-Americano"],
  "conmebol-copa-america": ["Torneio das Américas de Seleções", "Torneio das Américas"],
};

/** Fases com nome de marca. */
const FASES: Readonly<Record<string, string>> = {
  "MLS Cup Playoffs": "Playoffs do título",
  "Copa África-Ásia-Pacífico, playoff": "África, Ásia e Oceania, playoff",
  "Copa África-Ásia-Pacífico": "África, Ásia e Oceania",
  "Dérbi das Américas": "Duelo das Américas",
  "Copa Challenger e final": "Semifinal e final",
  "Wild card": "Repescagem",
};

export function competicaoGenerica<T extends Competicao>(c: T): T {
  const fases = c.fases.map((f) => (FASES[f.nome] ? { ...f, nome: FASES[f.nome]! } : f));
  const [nome, nomeCurto] = nomes(c);
  return { ...c, nome, nomeCurto, fases };
}

function nomes(c: Competicao): readonly [string, string] {
  const pronto = PRONTOS[c.id];
  if (pronto) return pronto;
  const estado = /^bra-estadual-(..)$/.exec(c.id)?.[1];
  if (estado) return [`Estadual ${ESTADO[estado]}`, `Estadual ${estado.toUpperCase()}`];
  const pais = c.escopo.tipo === "pais" ? c.escopo.pais : undefined;
  if (!pais) throw new Error(`Competição sem nome genérico: ${c.id}`);
  const gentilico = GENTILICO[pais];
  const de = (tipo: string) =>
    gentilico ? `${tipo} ${gentilico}` : `${tipo} (${POR_EXTENSO[pais]})`;
  let nome: string;
  if (c.tipo === "supercopa") nome = de("Supercopa");
  else if (c.tipo === "copa") nome = de("Copa");
  else nome = (c.divisao ?? 1) === 1 ? de("Liga") : de(`${c.divisao}ª Divisão`);
  return [nome, nome.length <= 24 ? nome : nome.slice(0, 23).trimEnd() + "."];
}
