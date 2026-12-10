/**
 * Campo de número que não briga com quem digita (correção de 10/12/2026): enquanto está em uso,
 * mostra exatamente o texto digitado e só avisa o valor quando ele é um número dentro dos limites;
 * ao sair do campo (ou com Enter), ajusta aos limites e volta a mostrar o valor guardado. Assim um
 * limite mínimo, uma conversão de moeda ou um arredondamento não trocam o que a pessoa digitou.
 */
import { useState } from "react";

export function CampoNumerico({
  valor,
  onMudar,
  min,
  max,
  className = "",
  rotulo,
  id,
}: {
  valor: number;
  onMudar: (n: number) => void;
  min?: number;
  max?: number;
  className?: string;
  rotulo?: string;
  id?: string;
}) {
  const [texto, setTexto] = useState<string | null>(null);
  const limitar = (n: number) =>
    Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, n));
  const confirmar = () => {
    if (texto === null) return;
    const n = Number(texto.replace(",", "."));
    if (texto.trim() !== "" && Number.isFinite(n) && limitar(n) !== valor) onMudar(limitar(n));
    setTexto(null);
  };
  return (
    <input
      type="text"
      inputMode="decimal"
      {...(id ? { id } : {})}
      className={className}
      aria-label={rotulo}
      value={texto ?? String(valor)}
      onFocus={(e) => {
        setTexto(String(valor));
        e.target.select();
      }}
      onChange={(e) => {
        const bruto = e.target.value.replace(/[^\d.,-]/g, "");
        setTexto(bruto);
        const n = Number(bruto.replace(",", "."));
        if (bruto.trim() !== "" && Number.isFinite(n) && n === limitar(n)) onMudar(n);
      }}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === "Enter") confirmar();
        if (e.key === "Escape") setTexto(null);
      }}
    />
  );
}
