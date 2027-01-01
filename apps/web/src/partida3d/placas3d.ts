/** As placas que aparecem por cima do campo: o que aconteceu, em uma linha, e some sozinho. */
import { rotuloMinuto, type Evento, type LadoCampo } from "@newbras/engine";
import { t } from "@newbras/textos";

export type TipoDePlaca = "gol" | "amarelo" | "vermelho" | "troca" | "lesao" | "aviso";

export interface Placa {
  n: number;
  tipo: TipoDePlaca;
  lado: LadoCampo | null;
  titulo: string;
  texto?: string;
  /** Segundos na tela. */
  dura: number;
}

/** O juiz abriu os braços: houve a falta, mas o time continua com a bola. */
export function placaDaVantagem(lado: "casa" | "fora", nome: string): Omit<Placa, "n"> {
  return {
    tipo: "aviso",
    lado,
    titulo: t("Vantagem"),
    texto: t("Falta em {nome}, e o jogo segue", { nome }),
    dura: 2.2,
  };
}

/** A pessoa marcou um lance que saiu errado (página de teste). */
export function placaDaMarca(quantos: number): Omit<Placa, "n"> {
  return {
    tipo: "aviso",
    lado: null,
    titulo: t("Lance marcado"),
    texto: t("{n} na gravação", { n: quantos }),
    dura: 1.8,
  };
}

/** A placa do lance (null: o lance já se explica no campo). */
export function placaDoLance(
  e: Evento,
  nome: (id: string | undefined) => string,
  time: Record<LadoCampo, string>,
): Omit<Placa, "n"> | null {
  const lado = e.time ?? null;
  const jogador = nome(e.jogador);
  const outro = nome(e.outro);
  switch (e.tipo) {
    case "gol":
      return {
        tipo: "gol",
        lado,
        titulo: e.penalti
          ? t("Gol de pênalti")
          : e.gesto
            ? {
                bicicleta: t("Gol de bicicleta"),
                voleio: t("Gol de voleio"),
                peixinho: t("Gol de peixinho"),
              }[e.gesto]
            : t("Gol"),
        texto: outro
          ? t("{nome}, {minuto}. Passe de {outro}", {
              nome: jogador,
              minuto: rotuloMinuto(e),
              outro,
            })
          : t("{nome}, {minuto}", { nome: jogador, minuto: rotuloMinuto(e) }),
        dura: 6,
      };
    case "gol-contra":
      return {
        tipo: "gol",
        lado,
        titulo: t("Gol contra"),
        texto: t("{nome}, {minuto}", { nome: jogador, minuto: rotuloMinuto(e) }),
        dura: 6,
      };
    case "cartao-amarelo":
      return { tipo: "amarelo", lado, titulo: t("Cartão amarelo"), texto: jogador, dura: 4 };
    case "cartao-vermelho":
      return { tipo: "vermelho", lado, titulo: t("Expulso"), texto: jogador, dura: 5 };
    case "substituicao":
      return {
        tipo: "troca",
        lado,
        titulo: t("Entra {nome}", { nome: outro }),
        texto: t("Sai {nome}", { nome: jogador }),
        dura: 4.5,
      };
    case "lesao":
      return { tipo: "lesao", lado, titulo: t("Machucado"), texto: jogador, dura: 4 };
    case "penalti":
      return {
        tipo: "aviso",
        lado,
        titulo: t("Pênalti"),
        texto: lado ? t("Para o {time}", { time: time[lado] }) : "",
        dura: 4,
      };
    case "penalti-perdido":
      return { tipo: "aviso", lado, titulo: t("Perdeu o pênalti"), texto: jogador, dura: 4 };
    case "impedimento":
      return { tipo: "aviso", lado, titulo: t("Impedimento"), texto: jogador, dura: 3 };
    case "falta":
      // A vantagem foi avisada quando o juiz deixou seguir (`placaDaVantagem`).
      if (e.vantagem) return null;
      if (e.mao)
        return {
          tipo: "aviso",
          lado,
          titulo:
            e.mao === "gol-anulado"
              ? t("Gol anulado")
              : e.voltou
                ? t("Mão: a vantagem não veio")
                : t("Mão na bola"),
          texto:
            e.mao === "gol-anulado"
              ? t("A bola bateu no braço de {nome}", { nome: jogador })
              : jogador,
          dura: e.mao === "gol-anulado" ? 4.5 : 3,
        };
      return {
        tipo: "aviso",
        lado,
        titulo: e.voltou ? t("Falta: a vantagem não veio") : t("Falta"),
        texto: t("{nome} em {outro}", { nome: jogador, outro }),
        dura: 2.6,
      };
    case "acrescimo":
      return {
        tipo: "aviso",
        lado: null,
        titulo: t("Mais {n} de acréscimo", { n: e.valor ?? 0 }),
        dura: 4,
      };
    case "mudanca-tatica":
      return lado && e.detalhe
        ? { tipo: "aviso", lado, titulo: time[lado], texto: t(e.detalhe), dura: 4.5 }
        : null;
    case "disputa-penaltis":
      return {
        tipo: "aviso",
        lado,
        titulo: e.valor ? t("Converteu") : t("Perdeu o pênalti"),
        texto: jogador,
        dura: 2.4,
      };
    default:
      return null;
  }
}
