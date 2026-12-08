/**
 * Cena do sorteio (17k): os grupos ou os confrontos saindo um a um, como na transmissão, com o
 * time do técnico em destaque. Nos grupos, sai um time de cada grupo por vez (como os potes); no
 * mata-mata, um confronto por vez. O sorteio já foi feito pelo motor; a cena só mostra. Sempre com
 * "Pular" (Esc); com menos movimento, aparece tudo de uma vez.
 */
import { useEffect, useState } from "react";
import { clubeOuSelecao, type Mundo } from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { usePreferencias } from "../opcoes/preferencias";
import type { Sorteio } from "./useComemoracoes";

const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function CenaDoSorteio({
  sorteio,
  mundo,
  onFechar,
}: {
  sorteio: Sorteio;
  mundo: Mundo;
  onFechar: () => void;
}) {
  const parado = usePreferencias().menosMovimento;
  // A ordem em que os times aparecem: um de cada grupo por vez, ou um confronto por vez.
  const grupos = sorteio.grupos ?? [];
  const chaves = sorteio.chaves ?? [];
  const maior = Math.max(0, ...grupos.map((g) => g.length));
  const ordem: string[] = grupos.length
    ? Array.from({ length: maior }, (_, k) =>
        grupos.map((g) => g[k]).filter((x): x is string => !!x),
      ).flat()
    : chaves.map((_, i) => String(i));
  const [saidos, setSaidos] = useState(parado ? ordem.length : 0);
  const fim = saidos >= ordem.length;
  const ultimo = ordem[saidos - 1];
  const doDestaque = grupos.length
    ? ultimo === sorteio.destaque
    : chaves[Number(ultimo)]?.includes(sorteio.destaque);
  useEffect(() => {
    if (fim) return;
    // O time do técnico segura a tela um pouco mais.
    const espera = window.setTimeout(
      () => setSaidos((n) => n + 1),
      doDestaque ? 1400 : grupos.length ? 260 : 650,
    );
    return () => window.clearTimeout(espera);
  }, [saidos, fim, doDestaque, grupos.length]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Enter") return;
      if (fim) onFechar();
      else setSaidos(ordem.length);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fim, onFechar, ordem.length]);

  const visiveis = new Set(ordem.slice(0, saidos));
  const time = (id: string, aparece: boolean) => {
    const clube = clubeOuSelecao(mundo, id);
    const nome = clube?.nomeCurto ?? mundo.pais(id)?.nome ?? id;
    const meu = id === sorteio.destaque;
    return (
      <li
        key={id}
        className={`flex h-8 items-center gap-2 rounded px-2 text-sm ${
          !aparece
            ? "bg-white/5"
            : meu
              ? "sorteio-sai bg-canarinho font-bold text-placar"
              : "sorteio-sai bg-white/10"
        }`}
      >
        {aparece && (
          <>
            {clube && <Escudo clube={clube} tamanho={20} />}
            <span className="truncate">{nome}</span>
          </>
        )}
      </li>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Sorteio")}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-[#0e1620f5] p-4"
    >
      <div className="flex w-full max-w-5xl flex-col gap-4">
        <header className="text-center">
          <p className="text-sm text-suave">{t("Sorteio")}</p>
          <h2 className="font-placar text-4xl font-black text-canarinho">
            {sorteio.competicao}: {t(sorteio.fase)}
          </h2>
        </header>
        {grupos.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {grupos.map((g, i) => (
              <section key={i} className="rounded-md border border-placar-borda bg-placar p-2">
                <h3 className="mb-1 text-center font-placar text-lg font-bold">
                  {t("Grupo {letra}", { letra: LETRAS[i] ?? String(i + 1) })}
                </h3>
                <ol className="flex flex-col gap-1">{g.map((id) => time(id, visiveis.has(id)))}</ol>
              </section>
            ))}
          </div>
        ) : (
          <ol className="mx-auto grid w-full max-w-2xl gap-2">
            {chaves.map(([a, b], i) => {
              const aparece = visiveis.has(String(i));
              return (
                <li key={i} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <ul>{time(a, aparece)}</ul>
                  <span className="font-placar text-xl text-suave">x</span>
                  <ul>{time(b, aparece)}</ul>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex justify-center">
          {fim ? (
            <button
              type="button"
              autoFocus
              className="rounded-sm bg-canarinho px-6 py-2 font-placar text-2xl font-bold text-placar"
              onClick={onFechar}
            >
              {t("Continuar")}
            </button>
          ) : (
            <button
              type="button"
              className="rounded bg-white/10 px-4 py-1.5 font-bold hover:bg-white/20"
              onClick={() => setSaidos(ordem.length)}
            >
              {t("Pular (Esc)")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
