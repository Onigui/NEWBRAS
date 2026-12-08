/**
 * Quando mostrar as telas de comemoração: título novo do clube ou da seleção do técnico, acesso e
 * rebaixamento (pelas notícias), a troca entre o clube e a seleção (ao abrir o jogo do dia) e a
 * entrada dos jogos grandes e, na 17k, os sorteios com o time do técnico. Tudo respeita a opção
 * "Telas de comemoração".
 */
import { useState } from "react";
import {
  agendaCompleta,
  clubeOuSelecao,
  foraPelaSelecao,
  jogoGrande,
  nomeCurtoDaCompeticao,
  type Carreira,
  type Compromisso,
  type Mundo,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { preferencias } from "../opcoes/preferencias";
import type { Momento } from "./Comemoracao";

const chaves = (c: Carreira) =>
  new Set(
    c.competicoes.historico
      .filter((h) => h.campeao === c.clube || (!!c.selecao && h.campeao === c.selecao.pais))
      .map((h) => `${h.competicao}:${h.temporada}`),
  );

/** O time do último jogo já disputado: o clube ou a seleção (o código do país). */
function ultimoTime(c: Carreira): string {
  const jogados = agendaCompleta(c)
    .filter((x) => x.resultado)
    .sort((a, b) => b.data.localeCompare(a.data));
  return jogados[0]?.selecao ?? "clube";
}

interface Memoria {
  clube: string;
  selecao: string | undefined;
  titulos: Set<string>;
  noticia: unknown;
  time: string;
  /** Sorteios já feitos: grupos montados e rodadas de mata-mata abertas, por fase (17k). */
  sorteios: Set<string>;
}

/**
 * Eventos com cena própria (17k): o sorteio com o time do técnico, a convocação dos jogadores do
 * clube e a janela de transferências (abertura e último dia).
 */
export type Cena =
  | ({ tipo: "sorteio" } & Sorteio)
  | { tipo: "convocacao"; convocados: [string, string][] }
  | { tipo: "janela-abre" | "janela-fecha"; pais: string; fim: string };

/** Um sorteio com o time do técnico (17k): grupos ou confrontos, na ordem em que saíram. */
export interface Sorteio {
  competicao: string;
  fase: string;
  grupos?: string[][];
  chaves?: [string, string][];
  /** O time do técnico (clube ou seleção). */
  destaque: string;
}

const CHAVEAMENTO_SORTEADO = new Set(["sorteio", "potes", "caminhos", "pais"]);

/** Os sorteios abertos na carreira: chave de cada um e, se tiver o time do técnico, os dados. */
export function sorteiosDa(c: Carreira, mundo: Mundo): Map<string, Sorteio | null> {
  const meus = new Set([c.clube, ...(c.selecao ? [c.selecao.pais] : [])]);
  const lista = new Map<string, Sorteio | null>();
  for (const e of Object.values(c.competicoes.competicoes)) {
    const comp = mundo.competicao(e.id);
    if (!comp) continue;
    e.fases.forEach((ef, f) => {
      const fase = comp.fases[f];
      if (!ef || !fase) return;
      const base = `${e.id}:${e.temporada}:${f}`;
      if (fase.tipo === "grupos" && ef.grupos && ef.grupos.length > 1) {
        const sorteado = fase.divisaoGrupos === "sorteio" || fase.divisaoGrupos === "potes";
        const meu = ef.grupos.flat().find((x) => meus.has(x));
        lista.set(
          base,
          sorteado && meu
            ? {
                competicao: nomeCurtoDaCompeticao(comp),
                fase: fase.nome,
                grupos: ef.grupos,
                destaque: meu,
              }
            : null,
        );
      }
      if (fase.tipo === "mata-mata" && ef.chaves)
        ef.chaves.forEach((rodada, r) => {
          const pares = rodada.filter((x) => x.b).map((x) => [x.a, x.b] as [string, string]);
          const meu = pares.flat().find((x) => meus.has(x));
          lista.set(
            `${base}:${r}`,
            CHAVEAMENTO_SORTEADO.has(fase.chaveamento) && meu && pares.length > 1
              ? {
                  competicao: nomeCurtoDaCompeticao(comp),
                  fase: fase.nome,
                  chaves: pares,
                  destaque: meu,
                }
              : null,
          );
        });
    });
  }
  return lista;
}

export function useComemoracoes(c: Carreira, mundo: Mundo) {
  const [fila, setFila] = useState<Momento[]>([]);
  const [cenas, setCenas] = useState<Cena[]>([]);
  const [memoria, setMemoria] = useState<Memoria>(() => ({
    clube: c.clube,
    selecao: c.selecao?.pais,
    titulos: chaves(c),
    noticia: c.noticias[0],
    time: ultimoTime(c),
    sorteios: new Set(sorteiosDa(c, mundo).keys()),
  }));
  const [carreiraVista, setCarreiraVista] = useState(c);

  // Compara com a carreira de antes (ajuste de estado durante a renderização, sem efeito).
  if (carreiraVista !== c) {
    setCarreiraVista(c);
    const novos: Momento[] = [];
    const titulos = chaves(c);
    const mesmoTime = memoria.clube === c.clube && memoria.selecao === c.selecao?.pais;
    if (mesmoTime && preferencias().comemoracoes) {
      for (const k of titulos) {
        if (memoria.titulos.has(k)) continue;
        const h = c.competicoes.historico.find((x) => `${x.competicao}:${x.temporada}` === k);
        const comp = h ? mundo.competicao(h.competicao) : undefined;
        if (!h || !comp) continue;
        novos.push({
          tipo: "titulo",
          clube: clubeOuSelecao(mundo, h.campeao ?? c.clube),
          competicao: nomeCurtoDaCompeticao(comp),
          temporada: h.temporada,
        });
      }
      const fim = c.noticias.indexOf(memoria.noticia as (typeof c.noticias)[number]);
      for (const n of c.noticias.slice(0, fim < 0 ? 10 : fim)) {
        const acesso = n.texto.startsWith("Acesso! O {clube}");
        if (!acesso && !n.texto.startsWith("Rebaixado: o {clube}")) continue;
        novos.push({
          tipo: acesso ? "acesso" : "rebaixamento",
          clube: mundo.clube(c.clube),
          destino: String(n.params?.destino ?? ""),
        });
      }
    }
    // Eventos com cena (17k): sorteios novos com o time do técnico, a convocação e a janela.
    const abertos = sorteiosDa(c, mundo);
    const novasCenas: Cena[] = [];
    if (preferencias().comemoracoes) {
      for (const [k, s] of abertos)
        if (s && !memoria.sorteios.has(k)) novasCenas.push({ tipo: "sorteio", ...s });
      const ate = c.noticias.indexOf(memoria.noticia as (typeof c.noticias)[number]);
      for (const n of c.noticias.slice(0, ate < 0 ? 10 : ate).reverse()) {
        if (n.texto.startsWith("Com a seleção: {jogadores}")) {
          const convocados = [...foraPelaSelecao(c, mundo, c.data)];
          if (convocados.length) novasCenas.push({ tipo: "convocacao", convocados });
        } else if (n.texto.startsWith("Abriu a janela de transferências"))
          novasCenas.push({
            tipo: "janela-abre",
            pais: String(n.params?.pais ?? ""),
            fim: String(n.params?.fim ?? ""),
          });
        else if (n.texto.startsWith("Último dia da janela de transferências"))
          novasCenas.push({ tipo: "janela-fecha", pais: String(n.params?.pais ?? ""), fim: "" });
      }
    }
    setMemoria((m) => ({
      ...m,
      clube: c.clube,
      selecao: c.selecao?.pais,
      titulos,
      noticia: c.noticias[0],
      sorteios: new Set([...m.sorteios, ...abertos.keys()]),
    }));
    if (novos.length) setFila((f) => [...f, ...novos]);
    if (novasCenas.length) setCenas((f) => [...f, ...novasCenas]);
  }

  /** Ao abrir o jogo do dia: a troca entre o clube e a seleção, se o time mudou. */
  const abrirJogoDoDia = (x: Compromisso) => {
    const time = x.selecao ?? "clube";
    if (time === memoria.time) return;
    setMemoria((m) => ({ ...m, time }));
    if (!preferencias().comemoracoes) return;
    const para = clubeOuSelecao(mundo, x.selecao ?? c.clube);
    setFila((f) => [
      ...f,
      {
        tipo: "troca",
        para,
        selecao: !!x.selecao,
        nome: x.selecao ? (mundo.pais(x.selecao)?.nome ?? x.selecao) : (para?.nomeCurto ?? c.clube),
      },
    ]);
  };

  /** A entrada do jogo grande, antes da bola rolar. Diz se ela vai aparecer. */
  const entrarNoJogo = (x: Compromisso): boolean => {
    if (!preferencias().comemoracoes) return false;
    const rotulo = rotuloDoJogo(c, mundo, x);
    if (!rotulo) return false;
    const comp = x.competicao ? mundo.competicao(x.competicao) : undefined;
    const nosso = clubeOuSelecao(mundo, x.selecao ?? c.clube);
    const deles = clubeOuSelecao(mundo, x.adversario);
    setFila((f) => [
      ...f,
      {
        tipo: "jogo-grande",
        rotulo,
        competicao: comp ? nomeCurtoDaCompeticao(comp) : "",
        casa: x.mando === "casa" ? nosso : deles,
        fora: x.mando === "casa" ? deles : nosso,
      },
    ]);
    return true;
  };

  return {
    momento: fila[0],
    fechar: () => setFila((f) => f.slice(1)),
    cena: fila.length ? undefined : cenas[0],
    fecharCena: () => setCenas((f) => f.slice(1)),
    abrirJogoDoDia,
    entrarNoJogo,
  };
}

/** Clássico, mata-mata, jogo grande ou jogo oficial da seleção; nada nos outros. */
function rotuloDoJogo(c: Carreira, mundo: Mundo, x: Compromisso): string | null {
  if (x.tipo !== "oficial") return null;
  if (x.selecao) return t("Seleção em campo");
  if (!jogoGrande(c, mundo, x)) return null;
  const nosso = mundo.clube(c.clube);
  const deles = mundo.clube(x.adversario);
  if (nosso && deles && (nosso.rivais.includes(deles.id) || deles.rivais.includes(nosso.id)))
    return t("Clássico");
  const jogo = x.competicao
    ? c.competicoes.competicoes[x.competicao]?.jogos[x.indice ?? -1]
    : undefined;
  if (jogo?.confronto !== undefined) return jogo.perna === 1 ? t("Jogo de ida") : t("Decisão");
  return t("Jogo grande");
}
