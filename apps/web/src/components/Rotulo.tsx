/**
 * O rótulo do jogador (pedido do dono, 03/12/2026): craque, estrela e lenda pela força alcançada
 * (85, 88 e 91); promessa, joia e fenômeno pelo potencial, só para os jovens (85, 88 e 91).
 */
import type { RotuloDoJogador } from "@newbras/data";
import { t } from "@newbras/textos";

const NOME: Record<RotuloDoJogador, string> = {
  craque: t("craque"),
  estrela: t("estrela"),
  lenda: t("lenda"),
  promessa: t("promessa"),
  joia: t("joia"),
  fenomeno: t("fenômeno"),
};

const DICA: Record<RotuloDoJogador, string> = {
  craque: t("Chegou a 85 de força"),
  estrela: t("Chegou a 88 de força"),
  lenda: t("Chegou a 91 de força"),
  promessa: t("Potencial de 85 ou mais: se jogar e evoluir, pode virar craque"),
  joia: t("Potencial de 88 ou mais: se jogar e evoluir, pode virar estrela"),
  fenomeno: t("Potencial de 91 ou mais: se jogar e evoluir, pode virar lenda"),
};

const ESTILO: Record<RotuloDoJogador, string> = {
  craque: "border border-canarinho/60 text-canarinho",
  estrela: "bg-canarinho/25 text-canarinho",
  lenda: "bg-canarinho text-placar",
  promessa: "border border-white/30 text-suave",
  joia: "border border-sky-300/60 text-sky-200",
  fenomeno: "bg-sky-300/25 text-sky-100",
};

export function Rotulo({ rotulo }: { rotulo: RotuloDoJogador | undefined }) {
  if (!rotulo) return null;
  return (
    <span
      className={`ml-1.5 rounded px-1 text-[10px] font-bold ${ESTILO[rotulo]}`}
      title={DICA[rotulo]}
    >
      {rotulo === "estrela" || rotulo === "lenda" ? "★ " : ""}
      {NOME[rotulo]}
    </span>
  );
}
