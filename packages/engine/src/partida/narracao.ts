/**
 * Textos dos eventos para o modo clássico (linha de minutos) e para o resumo do jogo.
 */
import type { Evento, LadoCampo } from "./tipos";
import { chave, t } from "@newbras/textos";
import { COMPRIMENTO, MEIO_Y } from "./campo";

/** Nomes dos estilos na narração da mudança tática (chaves da tradução). */
const NOME_ESTILO: Record<string, string> = {
  equilibrado: chave("equilibrado"),
  "contra-ataque": chave("contra-ataque"),
  "ataque-total": chave("ataque total"),
  segurar: chave("segurando o resultado"),
  posse: chave("posse de bola"),
  "pressao-alta": chave("pressão alta"),
  "pelas-pontas": chave("jogo pelas pontas"),
  "ligacao-direta": chave("ligação direta"),
  retranca: chave("retranca"),
  // Nomes de antes da 17c, para eventos guardados.
  ataque: chave("ataque total"),
  cadenciado: chave("cadenciado"),
};

export interface ContextoNarracao {
  nomes: ReadonlyMap<string, string>;
  times: Readonly<Record<LadoCampo, string>>;
  /** Os lances do jogo, em ordem (17o): com eles, a narração reconhece a virada. */
  eventos?: readonly Evento[];
}

/**
 * Qual das variações usar (17o): sai do próprio lance, sem o sorteio da partida. O mesmo lance
 * tem sempre o mesmo texto, e lances parecidos variam.
 */
function variacao(e: Evento, n: number): number {
  const s = `${e.tipo}|${e.periodo}|${e.segundo}|${e.jogador ?? ""}|${e.outro ?? ""}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) % n;
}

const escolher = (e: Evento, opcoes: readonly (() => string)[]): string =>
  (opcoes[variacao(e, opcoes.length)] as () => string)();

/** Distância do chute até o gol mais perto (metros). */
function distanciaDoChute(e: Evento): number | undefined {
  if (e.x === undefined || e.y === undefined) return undefined;
  const dx = Math.min(e.x, COMPRIMENTO - e.x);
  return Math.sqrt(dx * dx + (e.y - MEIO_Y) ** 2);
}

/** O gol vira o jogo: quem marcou passa à frente depois de ter estado atrás. */
function ehVirada(e: Evento, eventos: readonly Evento[] | undefined): boolean {
  if (!eventos || !e.placar || !e.time) return false;
  const [a, b] = e.time === "casa" ? e.placar : [e.placar[1], e.placar[0]];
  if (a !== b + 1) return false;
  for (const x of eventos) {
    if (x === e) break;
    if (!x.placar || (x.tipo !== "gol" && x.tipo !== "gol-contra")) continue;
    const [p, q] = e.time === "casa" ? x.placar : [x.placar[1], x.placar[0]];
    if (p < q) return true;
  }
  return false;
}

/** O texto do gol pelo contexto (17o): virada, empate no fim, gol no fim, golaço, cabeçada. */
function textoDoGol(e: Evento, c: ContextoNarracao, quem: string, time: string, placar: string) {
  const nome = (id?: string) => (id ? (c.nomes.get(id) ?? id) : "");
  const passe = e.outro ? nome(e.outro) : "";
  const p = { time, quem, placar, passe };
  if (e.penalti)
    return escolher(e, [
      () => t("GOL do {time}! {quem}, de pênalti.{placar}", p),
      () => t("GOL do {time}! {quem} bate o pênalti com categoria.{placar}", p),
      () => t("GOL do {time}! {quem} desloca o goleiro na cobrança.{placar}", p),
      () => t("GOL do {time}! {quem} não desperdiça o pênalti.{placar}", p),
    ]);
  const [nos, eles] = e.placar
    ? e.time === "casa"
      ? e.placar
      : [e.placar[1], e.placar[0]]
    : [0, 0];
  const fim = e.periodo === 2 && (e.minuto >= 88 || !!e.acrescimo);
  if (ehVirada(e, c.eventos))
    return escolher(e, [
      () => t("VIROU! GOL do {time}! {quem} coloca o time na frente.{placar}", p),
      () => t("GOL DA VIRADA! {quem} faz o {time} passar à frente.{placar}", p),
      () => t("Que reação! {quem} vira o jogo para o {time}.{placar}", p),
      () => t("GOL do {time}! {quem} completa a virada.{placar}", p),
    ]);
  if (fim && nos === eles)
    return escolher(e, [
      () => t("No finzinho! {quem} empata para o {time}!{placar}", p),
      () => t("GOL do {time} no apagar das luzes! {quem} deixa tudo igual.{placar}", p),
      () => t("Drama no fim: {quem} empata o jogo para o {time}!{placar}", p),
      () => t("Ainda dava tempo! {quem} arranca o empate para o {time}.{placar}", p),
    ]);
  if (fim)
    return escolher(e, [
      () => t("GOL do {time} no fim! {quem} balança a rede.{placar}", p),
      () => t("Nos minutos finais, {quem} marca para o {time}!{placar}", p),
      () => t("GOL do {time}! {quem} decide na reta final.{placar}", p),
      () => t("Já no fim, {quem} faz o gol do {time}.{placar}", p),
    ]);
  const distancia = distanciaDoChute(e);
  if (distancia !== undefined && distancia > 22)
    return escolher(e, [
      () => t("GOLAÇO do {time}! {quem} solta a bomba de fora da área.{placar}", p),
      () => t("Que pancada! {quem} acerta de longe e marca para o {time}.{placar}", p),
      () => t("GOLAÇO! {quem} manda no ângulo, de fora da área.{placar}", p),
      () => t("De muito longe! {quem} surpreende o goleiro e faz para o {time}.{placar}", p),
    ]);
  if (e.especialidade?.nome === "cabeceador")
    return escolher(e, [
      () => t("GOL do {time}! {quem} sobe mais que todo mundo e cabeceia para a rede.{placar}", p),
      () => t("De cabeça! {quem} marca para o {time}.{placar}", p),
      () => t("GOL do {time}! Testada firme de {quem}.{placar}", p),
      () => t("{quem} aparece no alto e faz de cabeça para o {time}.{placar}", p),
    ]);
  if (passe)
    return escolher(e, [
      () => t("GOL do {time}! {quem}, com passe de {passe}.{placar}", p),
      () => t("GOL do {time}! {passe} serve e {quem} manda para a rede.{placar}", p),
      () => t("GOL do {time}! Bela tabela: {passe} acha {quem}, que não perdoa.{placar}", p),
      () => t("GOL do {time}! {quem} completa o passe de {passe}.{placar}", p),
      () => t("GOL do {time}! Assistência de {passe} e {quem} finaliza.{placar}", p),
      () => t("GOL do {time}! {passe} enxerga {quem} livre, e é gol.{placar}", p),
    ]);
  return escolher(e, [
    () => t("GOL do {time}! {quem}.{placar}", p),
    () => t("GOL do {time}! {quem} toca na saída do goleiro.{placar}", p),
    () => t("GOL do {time}! {quem} bate cruzado e marca.{placar}", p),
    () => t("GOL do {time}! {quem} aproveita a sobra e balança a rede.{placar}", p),
    () => t("GOL do {time}! {quem} se livra da marcação e finaliza.{placar}", p),
    () => t("GOL do {time}! {quem} não perdoa.{placar}", p),
  ]);
}

/** Minuto como aparece na tela: 23', 45+2', 90+4', 105+1'. */
export function rotuloMinuto(e: Pick<Evento, "minuto" | "acrescimo" | "periodo">): string {
  if (e.periodo === 5) return t("Pên.");
  return e.acrescimo ? `${e.minuto}+${e.acrescimo}'` : `${e.minuto}'`;
}

export function textoDoEvento(e: Evento, c: ContextoNarracao): string {
  const nome = (id?: string) => (id ? (c.nomes.get(id) ?? id) : "");
  const time = e.time ? c.times[e.time] : "";
  const quem = nome(e.jogador);
  const placar = e.placar ? ` ${e.placar[0]} x ${e.placar[1]}` : "";
  switch (e.tipo) {
    case "inicio":
      return t("Começa o jogo.");
    case "intervalo":
      return e.periodo === 3 ? t("Fim do 1º tempo da prorrogação.") : t("Fim do 1º tempo.");
    case "reinicio":
      return e.periodo === 4 ? t("Começa o 2º tempo da prorrogação.") : t("Começa o 2º tempo.");
    case "fim-tempo-normal":
      return t("Fim do tempo normal. Vai ter prorrogação.");
    case "inicio-prorrogacao":
      return t("Começa a prorrogação.");
    case "fim":
      return t("Fim de jogo.{placar}", { placar });
    case "gol":
      return textoDoGol(e, c, quem, time, placar);
    case "gol-contra":
      return escolher(e, [
        () => t("Gol contra de {quem}.{placar}", { quem, placar }),
        () => t("Que azar! {quem} desvia contra o próprio gol.{placar}", { quem, placar }),
        () => t("Gol contra: {quem} tenta cortar e manda para as redes.{placar}", { quem, placar }),
        () => t("Infelicidade de {quem}, que marca contra.{placar}", { quem, placar }),
      ]);
    case "chute-fora": {
      const p = { quem, time };
      const longe = (distanciaDoChute(e) ?? 0) > 22;
      return longe
        ? escolher(e, [
            () => t("{quem} ({time}) arrisca de longe, por cima do gol.", p),
            () => t("Bomba de {quem} ({time}) de fora da área... longe do alvo.", p),
            () => t("{quem} ({time}) tenta de fora e a bola sai pela linha de fundo.", p),
            () => t("Chute de longe de {quem} ({time}), sem direção.", p),
          ])
        : escolher(e, [
            () => t("{quem} ({time}) chuta para fora.", p),
            () => t("{quem} ({time}) finaliza e a bola passa raspando a trave.", p),
            () => t("Para fora! {quem} ({time}) não acerta o alvo.", p),
            () => t("{quem} ({time}) bate mal e manda pela linha de fundo.", p),
            () => t("Por pouco! {quem} ({time}) chuta rente à trave.", p),
            () => t("{quem} ({time}) pega mal na bola, que sai pela lateral do gol.", p),
          ]);
    }
    case "chute-trave": {
      const p = { quem, time };
      return escolher(e, [
        () => t("Na trave! {quem} ({time}) quase marca.", p),
        () => t("Uuuh! {quem} ({time}) carimba a trave.", p),
        () => t("Na trave! O chute de {quem} ({time}) explode no poste.", p),
        () => t("Que azar! {quem} ({time}) acerta o travessão.", p),
      ]);
    }
    case "defesa": {
      const p = { quem, time, outro: e.outro ? nome(e.outro) : t("o goleiro") };
      if (e.penalti)
        return escolher(e, [
          () => t("{outro} defende o pênalti de {quem} ({time})!", p),
          () => t("Pegou! {outro} adivinha o canto e para o pênalti de {quem} ({time})!", p),
          () => t("{outro} voa e salva o pênalti cobrado por {quem} ({time})!", p),
          () => t("Que defesa! {outro} segura o pênalti de {quem} ({time})!", p),
        ]);
      return escolher(e, [
        () => t("{quem} ({time}) chuta e {outro} defende.", p),
        () => t("{outro} faz boa defesa no chute de {quem} ({time}).", p),
        () => t("{quem} ({time}) finaliza, mas {outro} está atento.", p),
        () => t("Defesaça de {outro}, que tira o gol de {quem} ({time})!", p),
        () => t("{outro} espalma a finalização de {quem} ({time}).", p),
        () => t("{quem} ({time}) bate firme e {outro} encaixa.", p),
      ]);
    }
    case "bloqueio": {
      const p = { quem, time };
      return escolher(e, [
        () => t("Chute de {quem} ({time}) travado pela defesa.", p),
        () => t("{quem} ({time}) bate e a zaga se joga na frente.", p),
        () => t("Bloqueado! A finalização de {quem} ({time}) explode na marcação.", p),
        () => t("{quem} ({time}) tenta, mas o chute para no zagueiro.", p),
      ]);
    }
    case "falta": {
      const p = { quem, time, nome: nome(e.outro) };
      if (e.mao === "gol-anulado")
        return t("Gol anulado! A bola bateu no braço de {quem} ({time}) antes do chute.", p);
      if (e.mao)
        return escolher(e, [
          () => t("Mão na bola de {quem} ({time}). O juiz marca.", p),
          () => t("A bola bate no braço aberto de {quem} ({time}). É falta.", p),
        ]);
      return escolher(e, [
        () => t("Falta de {quem} ({time}) em {nome}.", p),
        () => t("{quem} ({time}) chega atrasado e derruba {nome}.", p),
        () => t("{nome} é derrubado por {quem} ({time}). Falta.", p),
        () => t("O juiz marca falta de {quem} ({time}) sobre {nome}.", p),
      ]);
    }
    case "cartao-amarelo": {
      const p = { quem, time };
      return escolher(e, [
        () => t("Cartão amarelo para {quem} ({time}).", p),
        () => t("{quem} ({time}) leva o amarelo.", p),
        () => t("Amarelo! O juiz adverte {quem} ({time}).", p),
        () => t("{quem} ({time}) exagera e recebe o cartão amarelo.", p),
      ]);
    }
    case "cartao-vermelho": {
      const p = { quem, time };
      return e.valor === 2
        ? escolher(e, [
            () => t("Segundo amarelo: {quem} ({time}) é expulso.", p),
            () => t("{quem} ({time}) leva o segundo amarelo e vai mais cedo para o chuveiro.", p),
            () => t("Expulso! Segundo amarelo para {quem} ({time}).", p),
          ])
        : escolher(e, [
            () => t("Cartão vermelho direto para {quem} ({time}).", p),
            () => t("Vermelho direto! {quem} ({time}) está fora do jogo.", p),
            () => t("Entrada dura, e {quem} ({time}) é expulso na hora.", p),
          ]);
    }
    case "escanteio":
      return escolher(e, [
        () => t("Escanteio para o {time}.", { time }),
        () => t("A bola desvia e sai: escanteio para o {time}.", { time }),
        () => t("Mais um escanteio para o {time}.", { time }),
        () => t("O {time} vai cobrar o escanteio.", { time }),
      ]);
    case "impedimento": {
      const p = { quem, time };
      return escolher(e, [
        () => t("Impedimento de {quem} ({time}).", p),
        () => t("Bandeira levantada: {quem} ({time}) estava impedido.", p),
        () => t("{quem} ({time}) sai cedo demais e o lance para no impedimento.", p),
        () => t("Impedido! {quem} ({time}) estava à frente da linha.", p),
      ]);
    }
    case "penalti":
      return escolher(e, [
        () => t("Pênalti para o {time}!", { time }),
        () => t("O juiz aponta a marca: pênalti para o {time}!", { time }),
        () => t("Derrubado na área! Pênalti para o {time}!", { time }),
        () => t("É pênalti! Chance de ouro para o {time}.", { time }),
      ]);
    case "penalti-perdido":
      return escolher(e, [
        () => t("{quem} perde o pênalti.", { quem }),
        () => t("Para fora! {quem} desperdiça o pênalti.", { quem }),
        () => t("{quem} bate mal e joga fora a cobrança.", { quem }),
        () => t("Que chance perdida! {quem} erra o pênalti.", { quem }),
      ]);
    case "lesao": {
      const p = { quem, time };
      return escolher(e, [
        () => t("{quem} ({time}) se machuca.", p),
        () => t("{quem} ({time}) sente e pede atendimento.", p),
        () => t("Preocupação: {quem} ({time}) fica caído no gramado.", p),
        () => t("{quem} ({time}) leva a mão à coxa e para o lance.", p),
      ]);
    }
    case "substituicao":
      return t("Substituição no {time}: sai {quem}, entra {nome}.", {
        time,
        quem,
        nome: nome(e.outro),
      });
    case "acrescimo":
      return e.valor
        ? e.valor === 1
          ? t("Placa no alto: mais 1 minuto de acréscimo.")
          : t("Placa no alto: mais {minutos} minutos de acréscimo.", { minutos: e.valor })
        : t("Sem acréscimo: o juiz vai apitar.");
    case "mudanca-tatica": {
      const motivo = e.detalhe ? t(e.detalhe) : t("muda a tática");
      const tat = e.tatica;
      if (!tat) return t("{time} {motivo}.", { time, motivo });
      const partes = [
        tat.formacao === "original" ? t("formação original") : (tat.formacao ?? ""),
        tat.estilo ? t(NOME_ESTILO[tat.estilo] ?? tat.estilo) : "",
      ].filter(Boolean);
      return tat.umAMenos
        ? t("{time} {motivo} com um a menos ({tatica}).", {
            time,
            motivo,
            tatica: partes.join(", "),
          })
        : t("{time} {motivo} ({tatica}).", { time, motivo, tatica: partes.join(", ") });
    }
    case "disputa-penaltis":
      return e.valor
        ? t("{quem} ({time}) converte.{placar}", { quem, time, placar })
        : t("{quem} ({time}) perde.{placar}", { quem, time, placar });
  }
}
