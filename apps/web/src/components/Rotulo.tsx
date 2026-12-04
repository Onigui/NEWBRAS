/**
 * O rótulo do jogador (pedido do dono, 03/12/2026): craque, estrela, lenda e gênio pela força
 * alcançada (86, 88, 90 e 92); promessa, joia, fenômeno e prodígio pelo potencial, só para os
 * jovens (86, 88, 90 e 92).
 */
import type { RotuloDoJogador } from "@newbras/data";
import { t } from "@newbras/textos";

const NOME: Record<RotuloDoJogador, string> = {
  craque: t("craque"),
  estrela: t("estrela"),
  lenda: t("lenda"),
  genio: t("gênio"),
  promessa: t("promessa"),
  joia: t("joia"),
  fenomeno: t("fenômeno"),
  prodigio: t("prodígio"),
};

const DICA: Record<RotuloDoJogador, string> = {
  craque: t("Chegou a 86 de força"),
  estrela: t("Chegou a 88 de força"),
  lenda: t("Chegou a 90 de força"),
  genio: t("Chegou a 92 de força"),
  promessa: t("Potencial de 86 ou mais: se jogar e evoluir, pode virar craque"),
  joia: t("Potencial de 88 ou mais: se jogar e evoluir, pode virar estrela"),
  fenomeno: t("Potencial de 90 ou mais: se jogar e evoluir, pode virar lenda"),
  prodigio: t("Potencial de 92 ou mais: se jogar e evoluir, pode virar gênio"),
};

const ESTILO: Record<RotuloDoJogador, string> = {
  craque: "border border-canarinho/60 text-canarinho",
  estrela: "bg-canarinho/25 text-canarinho",
  lenda: "bg-canarinho text-placar",
  genio:
    "bg-gradient-to-r from-canarinho to-amber-200 text-placar shadow-[0_0_6px_rgba(244,196,48,0.6)]",
  promessa: "border border-white/30 text-suave",
  joia: "border border-sky-300/60 text-sky-200",
  fenomeno: "bg-sky-300/25 text-sky-100",
  prodigio: "bg-gradient-to-r from-sky-300 to-indigo-200 text-placar",
};

export function Rotulo({ rotulo }: { rotulo: RotuloDoJogador | undefined }) {
  if (!rotulo) return null;
  return (
    <span
      className={`ml-1.5 rounded px-1 text-[10px] font-bold ${ESTILO[rotulo]}`}
      title={DICA[rotulo]}
    >
      {rotulo === "estrela" || rotulo === "lenda" || rotulo === "genio" ? "★ " : ""}
      {NOME[rotulo]}
    </span>
  );
}
