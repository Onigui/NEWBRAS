/**
 * Campo para digitar dinheiro na moeda da tela: o jogo guarda em euros e converte na ida e na volta.
 */
import { deMoeda, moedaAtual, paraMoeda } from "../moeda";
import { usePreferencias } from "../opcoes/preferencias";

const SIMBOLO = { BRL: "R$", EUR: "€", USD: "US$", GBP: "£" } as const;

export function CampoDeDinheiro({
  valor,
  onMudar,
  className = "",
  min,
  max,
  rotulo,
}: {
  valor: number;
  onMudar: (euros: number) => void;
  className?: string;
  min?: number;
  max?: number;
  rotulo?: string;
}) {
  usePreferencias(); // redesenha quando a moeda muda nas Opções
  const moeda = moedaAtual();
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-xs text-suave">{SIMBOLO[moeda]}</span>
      <input
        type="number"
        className={className}
        aria-label={rotulo}
        value={Math.round(paraMoeda(valor, moeda))}
        {...(min !== undefined ? { min: Math.floor(paraMoeda(min, moeda)) } : {})}
        {...(max !== undefined ? { max: Math.ceil(paraMoeda(max, moeda)) } : {})}
        onChange={(e) => onMudar(Math.round(deMoeda(Number(e.target.value), moeda)))}
      />
    </span>
  );
}
