/**
 * Campo para digitar dinheiro na moeda da tela: o jogo guarda em euros e converte na ida e na volta.
 *
 * Correção de 10/12/2026: o campo redesenhava a cada tecla com o valor que voltava da conversão
 * (reais → euros arredondados → reais), e o número digitado virava outro ("3" aparecia "6"). Agora,
 * enquanto o campo está em uso, ele mostra exatamente o que foi digitado; a conversão só arruma o
 * texto quando o campo perde o foco. E o valor digitado continua aparecendo como foi digitado
 * enquanto o guardado for o que ele virou em euros (sem o "3.500.002" da volta da conversão).
 */
import { useState } from "react";
import { deMoeda, moedaAtual, paraMoeda } from "../moeda";
import { usePreferencias } from "../opcoes/preferencias";
import { CampoNumerico } from "./CampoNumerico";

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
  const [digitado, setDigitado] = useState<{
    euros: number;
    naMoeda: number;
    moeda: string;
  } | null>(null);
  const mostrado =
    digitado && digitado.euros === valor && digitado.moeda === moeda
      ? digitado.naMoeda
      : Math.round(paraMoeda(valor, moeda));
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-xs text-suave">{SIMBOLO[moeda]}</span>
      <CampoNumerico
        className={className}
        {...(rotulo ? { rotulo } : {})}
        valor={mostrado}
        {...(min !== undefined ? { min: Math.floor(paraMoeda(min, moeda)) } : {})}
        {...(max !== undefined ? { max: Math.ceil(paraMoeda(max, moeda)) } : {})}
        onMudar={(n) => {
          const euros = Math.round(deMoeda(n, moeda));
          setDigitado({ euros, naMoeda: n, moeda });
          onMudar(euros);
        }}
      />
    </span>
  );
}
