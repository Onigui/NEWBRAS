/** Opções pelo menu principal. Esc volta ao menu. */
import { useEffect } from "react";
import { t } from "@newbras/textos";
import { Opcoes } from "../opcoes/Opcoes";

export function TelaOpcoes({ onBack }: { onBack: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onBack]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-4xl flex-col gap-6 p-5 sm:p-10">
      <div className="flex items-center gap-4">
        <h1 className="font-placar text-5xl leading-none font-extrabold">{t("Opções")}</h1>
        <button
          type="button"
          onClick={onBack}
          className="ml-auto rounded-sm bg-canarinho px-4 py-2 font-placar text-xl font-bold text-placar hover:brightness-110"
        >
          {t("Voltar ao menu")}
        </button>
      </div>
      <Opcoes />
    </div>
  );
}
