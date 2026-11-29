/** Janela por cima da tela (Opções e atalhos na carreira). Esc ou o botão fecham. */
import { useEffect, useRef, type ReactNode } from "react";
import { t } from "@newbras/textos";

export function Janela({
  titulo,
  onFechar,
  children,
}: {
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
}) {
  const fechar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    fechar.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-10"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="w-full max-w-3xl rounded-md border border-placar-borda bg-[#15212d] p-5 shadow-xl"
      >
        <div className="mb-4 flex items-center gap-3">
          <h1 className="font-placar text-3xl font-bold">{titulo}</h1>
          <button
            ref={fechar}
            type="button"
            onClick={onFechar}
            className="ml-auto rounded border border-placar-borda px-3 py-1 text-sm hover:border-canarinho hover:text-canarinho"
          >
            {t("Fechar (Esc)")}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
