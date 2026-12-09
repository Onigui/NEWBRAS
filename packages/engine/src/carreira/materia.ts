/**
 * Matéria aberta (16c): o corpo da notícia, escrito a partir dos dados do jogo ou da transferência.
 * Só leitura, para a tela: não muda a carreira nem o resultado de nenhuma semente.
 *
 * - Jogo do técnico: a abertura pelo resultado (vitória, virada, goleada, empate, derrota), onde e
 *   por qual competição foi, quem marcou, os pênaltis e, se é o jogo mais recente, a tabela e o
 *   próximo compromisso.
 * - Transferência: quem é o jogador (idade, posição, força e potencial), de onde vem e para onde vai,
 *   o valor, e com quem vai disputar posição (chegada) ou o que fez pelo clube (saída).
 * - As outras notícias não têm corpo: a tela mostra as relacionadas.
 */
import { marcar, type TextoMarcado } from "@newbras/textos";
import type { Jogador } from "@newbras/data";
import { idadeEm } from "../evolucao";
import type { Transferencia } from "../mercado/comum";
import {
  agendaCompleta,
  estadoDe,
  proximoCompromisso,
  type Carreira,
  type Compromisso,
  type Mundo,
  type Noticia,
} from "./carreira";
import { situacaoNaLiga } from "./conversas";
import { dataCurta } from "./datas";
import { clubeOuSelecao } from "./selecaoDoTecnico";

export interface CorpoDaMateria {
  paragrafos: TextoMarcado[];
  /** O jogo de que a matéria fala, para a ficha (placar, escudos e gols). */
  jogo?: Compromisso;
  /** A transferência de que a matéria fala, para a ficha (de, para e valor). */
  transferencia?: Transferencia;
}

/** Minuto de um rótulo como "67'" ou "45+2'" (para ordenar e saber o tempo). */
const minutoDe = (rotulo: string) => {
  const [base, acrescimo] = rotulo.replace("'", "").split("+");
  return Number(base) + Number(acrescimo ?? 0) / 100;
};

/** O jogo do técnico de que a notícia de placar fala. */
function jogoDaNoticia(c: Carreira, mundo: Mundo, n: Noticia): Compromisso | undefined {
  const p = n.params ?? {};
  if (typeof p.gc !== "number" || typeof p.gf !== "number") return undefined;
  return agendaCompleta(c).find((x) => {
    if (x.data !== n.data || x.resultado?.placar[0] !== p.gc || x.resultado?.placar[1] !== p.gf)
      return false;
    // O placar tem de ser do time do técnico (e não de outro jogo com o mesmo resultado no dia).
    const nos = x.selecao ? clubeOuSelecao(mundo, x.selecao) : mundo.clube(c.clube);
    const nomes = [nos?.nomeCurto, nos?.nome, mundo.pais(x.selecao ?? "")?.nome];
    return nomes.includes(String(p.casa)) || nomes.includes(String(p.fora));
  });
}

function corpoDoJogo(c: Carreira, mundo: Mundo, x: Compromisso): TextoMarcado[] {
  const r = x.resultado!;
  const nosLado = x.mando;
  const nosClube = x.selecao ? clubeOuSelecao(mundo, x.selecao) : mundo.clube(c.clube);
  const elesClube = clubeOuSelecao(mundo, x.adversario);
  const nos = nosClube?.nomeCurto ?? "";
  const eles = elesClube?.nomeCurto ?? x.adversario;
  const pro = nosLado === "casa" ? r.placar[0] : r.placar[1];
  const contra = nosLado === "casa" ? r.placar[1] : r.placar[0];
  const gols = [...r.gols].sort((a, b) => minutoDe(a.minuto) - minutoDe(b.minuto));
  // Quem marcou para quem: gol contra conta para o outro lado.
  const paraNos = gols.filter((g) => (g.time === nosLado) !== !!g.contra);
  const paraEles = gols.filter((g) => (g.time === nosLado) === !!g.contra);
  let a = 0;
  let b = 0;
  let saiuAtras = false;
  for (const g of gols) {
    if ((g.time === nosLado) !== !!g.contra) a++;
    else b++;
    if (a < b) saiuAtras = true;
  }
  const base = { nos, eles, pro, contra };
  const p: TextoMarcado[] = [];

  // A abertura, pelo resultado.
  if (pro > contra && pro - contra >= 3)
    p.push(marcar("{nos} goleou {eles} por {pro} a {contra}.", base));
  else if (pro > contra && saiuAtras)
    p.push(marcar("De virada, {nos} venceu {eles} por {pro} a {contra}.", base));
  else if (pro > contra) p.push(marcar("{nos} venceu {eles} por {pro} a {contra}.", base));
  else if (pro === contra && pro === 0)
    p.push(marcar("{nos} e {eles} ficaram no 0 a 0.", { nos, eles }));
  else if (pro === contra) p.push(marcar("{nos} e {eles} empataram por {pro} a {contra}.", base));
  else if (contra - pro >= 3)
    p.push(marcar("{nos} foi goleado por {eles}: {pro} a {contra}.", base));
  else p.push(marcar("{nos} perdeu para {eles} por {pro} a {contra}.", base));

  // Onde e por qual competição.
  const competicao = x.competicao ? mundo.competicao(x.competicao)?.nome : undefined;
  const casaClube = nosLado === "casa" ? nosClube : elesClube;
  const estadio = casaClube?.estadio?.nome;
  if (x.neutro && competicao) p.push(marcar("{competicao}. Jogo em campo neutro.", { competicao }));
  else if (competicao && estadio)
    p.push(marcar("{competicao}. Local: {estadio}.", { competicao, estadio }));
  else if (competicao) p.push(marcar("Competição: {competicao}.", { competicao }));
  else if (estadio) p.push(marcar("Amistoso. Local: {estadio}.", { estadio }));

  // Quem marcou.
  const nome = (id: string) => mundo.jogador(id)?.nome ?? id;
  const lista = (gs: typeof gols) =>
    gs
      .filter((g) => !g.contra)
      .map((g) => `${nome(g.jogador)} (${g.minuto})`)
      .join(", ");
  const contras = gols.filter((g) => g.contra);
  const porJogador = new Map<string, number>();
  for (const g of paraNos.filter((g) => !g.contra))
    porJogador.set(g.jogador, (porJogador.get(g.jogador) ?? 0) + 1);
  const artilheiro = [...porJogador].sort((x1, x2) => x2[1] - x1[1])[0];
  const decisivo = paraNos[paraNos.length - 1];
  if (artilheiro && artilheiro[1] >= 2)
    p.push(
      marcar("{jogador} foi o nome do jogo, com {n} gols.", {
        jogador: nome(artilheiro[0]),
        n: artilheiro[1],
      }),
    );
  else if (pro === contra + 1 && decisivo && !decisivo.contra)
    p.push(
      marcar("{jogador} fez o gol da vitória, aos {minuto}.", {
        jogador: nome(decisivo.jogador),
        minuto: decisivo.minuto,
      }),
    );
  const nossos = paraNos.filter((g) => !g.contra);
  const deles = paraEles.filter((g) => !g.contra);
  if (nossos.length === 1 && !(pro === contra + 1))
    p.push(marcar("Gol de {nos}: {lista}.", { nos, lista: lista(nossos) }));
  else if (nossos.length > 1)
    p.push(marcar("Gols de {nos}: {lista}.", { nos, lista: lista(nossos) }));
  if (deles.length === 1) p.push(marcar("Gol de {eles}: {lista}.", { eles, lista: lista(deles) }));
  else if (deles.length > 1)
    p.push(marcar("Gols de {eles}: {lista}.", { eles, lista: lista(deles) }));
  for (const g of contras)
    p.push(
      marcar("Teve ainda um gol contra de {jogador}, aos {minuto}.", {
        jogador: nome(g.jogador),
        minuto: g.minuto,
      }),
    );
  if (pro === 0 && contra > 0) p.push(marcar("O time não conseguiu marcar."));

  // Pênaltis.
  if (r.penaltis) {
    const [pc, pf] = r.penaltis;
    const nossos = nosLado === "casa" ? pc : pf;
    const deles = nosLado === "casa" ? pf : pc;
    p.push(
      nossos > deles
        ? marcar("Nos pênaltis, {nos} levou a melhor: {a} a {b}.", { nos, a: nossos, b: deles })
        : marcar("Nos pênaltis, deu {eles}: {a} a {b}.", { eles, a: deles, b: nossos }),
    );
  }

  // Se é o jogo mais recente: a tabela e o próximo compromisso.
  const ultimo = agendaCompleta(c)
    .filter((y) => y.resultado)
    .at(-1);
  if (ultimo?.id === x.id) {
    const liga = !x.selecao && x.competicao ? situacaoNaLiga(c, mundo, c.clube) : undefined;
    if (liga && liga.competicao === x.competicao)
      p.push(
        marcar("Com o resultado, {nos} está em {posicao}º, com {pontos} pontos em {jogos} jogos.", {
          nos,
          posicao: liga.posicao,
          pontos: liga.pontos,
          jogos: liga.jogos,
        }),
      );
    const prox = proximoCompromisso(c);
    const adv = prox ? clubeOuSelecao(mundo, prox.adversario) : undefined;
    if (prox && adv)
      p.push(
        marcar("O próximo jogo é contra {adversario}, em {data}.", {
          adversario: adv.nomeCurto,
          data: dataCurta(prox.data),
        }),
      );
  }
  return p;
}

/** A transferência de que a notícia fala (mesmo dia e mesmo jogador). */
function transferenciaDaNoticia(c: Carreira, mundo: Mundo, n: Noticia): Transferencia | undefined {
  const nome = n.params?.jogador;
  if (typeof nome !== "string") return undefined;
  return (c.transferencias ?? []).find(
    (x) => x.data === n.data && mundo.jogador(x.jogador)?.nome === nome,
  );
}

const POSICAO: Record<Jogador["posicao"], (forca: number, potencial: number) => TextoMarcado> = {
  G: (forca, potencial) =>
    marcar("É goleiro, com força {forca} e potencial {potencial}.", { forca, potencial }),
  L: (forca, potencial) =>
    marcar("É lateral, com força {forca} e potencial {potencial}.", { forca, potencial }),
  Z: (forca, potencial) =>
    marcar("É zagueiro, com força {forca} e potencial {potencial}.", { forca, potencial }),
  M: (forca, potencial) =>
    marcar("É meio-campista, com força {forca} e potencial {potencial}.", { forca, potencial }),
  A: (forca, potencial) =>
    marcar("É atacante, com força {forca} e potencial {potencial}.", { forca, potencial }),
};

function corpoDaTransferencia(c: Carreira, mundo: Mundo, x: Transferencia): TextoMarcado[] {
  const j = mundo.jogador(x.jogador);
  if (!j) return [];
  const idade = idadeEm(j.nascimento, x.data);
  const de = x.de ? mundo.clube(x.de)?.nomeCurto : undefined;
  const para = x.para ? mundo.clube(x.para)?.nomeCurto : undefined;
  const base = { jogador: j.nome, idade, de: de ?? "", para: para ?? "" };
  const p: TextoMarcado[] = [];
  if (x.tipo === "emprestimo" && para)
    p.push(marcar("{jogador}, {idade} anos, vai jogar emprestado: destino, {para}.", base));
  else if (!de && para)
    p.push(marcar("{jogador}, {idade} anos, estava sem clube e acertou com {para}.", base));
  else if (de && !para)
    p.push(marcar("{jogador}, {idade} anos, deixa {de} e fica sem clube.", base));
  else if (x.para === c.clube)
    p.push(marcar("Reforço para {para}: {jogador}, {idade} anos, vem de {de}.", base));
  else if (x.de === c.clube)
    p.push(marcar("{jogador}, {idade} anos, deixa {de} e vai para {para}.", base));
  else p.push(marcar("{jogador}, {idade} anos, troca {de} por {para}.", base));
  if (x.valor > 0) p.push(marcar("O negócio foi fechado por {valor}.", { valor: x.valor }));
  p.push(POSICAO[j.posicao](j.forca, j.potencial));
  if (x.para === c.clube) {
    const concorrente = mundo
      .elenco(c.clube)
      .filter((o) => o.id !== j.id && o.posicao === j.posicao)
      .sort((o1, o2) => o2.forca - o1.forca)[0];
    if (concorrente)
      p.push(
        marcar("Chega para disputar posição com {rival}, de força {forca}.", {
          rival: concorrente.nome,
          forca: concorrente.forca,
        }),
      );
  } else if (x.de === c.clube) {
    const e = estadoDe(c, j.id);
    if (e.jogos > 0)
      p.push(
        marcar("Pelo clube, fez {jogos} jogos e {gols} gols.", { jogos: e.jogos, gols: e.gols }),
      );
  }
  return p;
}

/** O corpo da matéria de uma notícia (vazio quando não há dados para escrever mais). */
export function corpoDaMateria(c: Carreira, mundo: Mundo, n: Noticia): CorpoDaMateria {
  const jogo = jogoDaNoticia(c, mundo, n);
  if (jogo) return { paragrafos: corpoDoJogo(c, mundo, jogo), jogo };
  const transferencia = transferenciaDaNoticia(c, mundo, n);
  if (transferencia)
    return { paragrafos: corpoDaTransferencia(c, mundo, transferencia), transferencia };
  return { paragrafos: [] };
}
