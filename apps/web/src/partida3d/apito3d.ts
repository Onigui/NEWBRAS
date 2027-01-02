/**
 * O apito do juiz na partida com corpo: quando ele marca, quando a bola sai, no gol e quando ele autoriza a
 * cobrança. Lê o árbitro do motor a cada quadro e diz só o que acabou de acontecer.
 */
import type { Arbitro, Parada } from "@newbras/engine/futebol3d";

export type Apito = "saiu" | "marcou" | "penalti" | "autoriza" | "saida" | "gol";

export class OuvidoDoJuiz {
  private parada: Parada | null = null;
  private autorizou: number | null = null;
  private fase = "";

  /** O que o juiz apitou desde a última vez. */
  ouvir(a: Pick<Arbitro, "fase" | "parada">): Apito | null {
    const antes = { parada: this.parada, autorizou: this.autorizou, fase: this.fase };
    const p = a.parada;
    this.parada = p;
    this.autorizou = p?.apito ?? null;
    this.fase = a.fase;
    if (a.fase === "gol" && antes.fase !== "gol") return "gol";
    if (!p) return null;
    if (p !== antes.parada && p.apito === null) {
      if (p.tipo === "lateral" || p.tipo === "escanteio" || p.tipo === "meta") return "saiu";
      if (p.tipo === "penalti") return "penalti";
      if (p.tipo === "falta" || p.tipo === "indireto") return "marcou";
      // A saída de bola só tem o apito de quando ele manda começar.
      return null;
    }
    if (p.apito !== null && p.apito !== antes.autorizou)
      return p.tipo === "saida" ? "saida" : "autoriza";
    return null;
  }
}
