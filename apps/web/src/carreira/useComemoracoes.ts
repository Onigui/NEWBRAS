/**
 * Quando mostrar as telas de comemoração: título novo do clube ou da seleção do técnico, acesso e
 * rebaixamento (pelas notícias), a troca entre o clube e a seleção (ao abrir o jogo do dia) e a
 * entrada dos jogos grandes. Tudo respeita a opção "Telas de comemoração".
 */
import { useState } from "react";
import {
  agendaCompleta,
  clubeOuSelecao,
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
}

export function useComemoracoes(c: Carreira, mundo: Mundo) {
  const [fila, setFila] = useState<Momento[]>([]);
  const [memoria, setMemoria] = useState<Memoria>(() => ({
    clube: c.clube,
    selecao: c.selecao?.pais,
    titulos: chaves(c),
    noticia: c.noticias[0],
    time: ultimoTime(c),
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
    setMemoria((m) => ({
      ...m,
      clube: c.clube,
      selecao: c.selecao?.pais,
      titulos,
      noticia: c.noticias[0],
    }));
    if (novos.length) setFila((f) => [...f, ...novos]);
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
