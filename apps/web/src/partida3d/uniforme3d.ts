/** As cores do clube viram o uniforme da partida em 3D. */
import type { Clube } from "@newbras/data";
import type { CorTime } from "../partida/MiniCampo";
import type { Uniforme } from "./jogador3d";

const escura = (h: string) =>
  `#${[1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) || 0)
    .map((v) =>
      Math.round(v * 0.62)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

type Padrao = NonNullable<Clube["camisas"]>[number]["padrao"];
const ESTILO: Record<Padrao, Uniforme["estilo"]> = {
  lisa: "lisa",
  "listras-verticais": "listras",
  "listras-horizontais": "argolas",
  "faixa-diagonal": "diagonal",
  metades: "metades",
  "gola-contraste": "lisa",
};

export const uniformeDeLinha = (c: CorTime): Uniforme => ({
  camisa: c.fundo,
  detalhe: c.calcao ?? c.texto,
  calcao: c.calcao ?? c.fundo,
  meias: c.fundo,
  numero: c.padrao && c.padrao !== "lisa" && c.calcao ? c.calcao : c.texto,
  estilo: ESTILO[c.padrao ?? "lisa"],
});
export const uniformeDoGoleiro = (g: string): Uniforme => ({
  camisa: g,
  detalhe: escura(g),
  calcao: escura(g),
  meias: g,
  numero: "#f4f0e8",
  estilo: "lisa",
});
