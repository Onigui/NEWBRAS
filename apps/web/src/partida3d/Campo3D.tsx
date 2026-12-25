/** A partida em 3D dentro da tela ao vivo. Carregada só quando é usada (o three.js pesa). */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Clube } from "@newbras/data";
import type { Evento, GestoTR, JogadorPartida } from "@newbras/engine";
import { t } from "@newbras/textos";
import type { CorTime } from "../partida/MiniCampo";
import type { Instantaneo } from "../partida/usePartidaAoVivo";
import { alturaDe, aparenciaDe } from "./aparencia3d";
import { Cena3D, type QuemJoga } from "./cena3d";
import type { Uniforme } from "./jogador3d";

export interface PropsDoCampo3D {
  anterior: Instantaneo;
  atual: Instantaneo;
  fracao: number;
  bola?: readonly [number, number];
  altura: number;
  gestos: readonly GestoTR[];
  cores: { casa: CorTime; fora: CorTime };
  numeros: readonly (number | undefined)[];
  emCampo: readonly (string | null | undefined)[];
  jogadores: ReadonlyMap<string, JogadorPartida>;
  eventos: readonly Evento[];
  camera: "tv" | "alto";
  perigo: boolean;
  /** O lance com placa na tela. */
  destaque: Evento | null;
  /** O tempo morto está passando rápido por baixo do mini-campo: o 3D espera o próximo lance. */
  esperando?: boolean;
  /** Sem placa de vídeo que rode 3D: a tela volta para a 2.5D. */
  onSemSuporte: () => void;
}

const DO_GOLEIRO = ["#2c9a55", "#e0a52a", "#8d4fb8", "#e8622c", "#2aa6b8"] as const;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);
const longe = (a: string, b: string) => {
  const [p, q] = [rgb(a), rgb(b)];
  return Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!);
};
/** A cor de goleiro que menos se confunde com as outras em campo. */
const corLivre = (usadas: readonly string[]) =>
  [...DO_GOLEIRO].sort(
    (a, b) =>
      Math.min(...usadas.map((u) => longe(b, u))) - Math.min(...usadas.map((u) => longe(a, u))),
  )[0]!;
const escura = (h: string) =>
  `#${rgb(h)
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

function uniformes(cores: PropsDoCampo3D["cores"]): Record<"casa" | "fora", [Uniforme, Uniforme]> {
  const usadas = [cores.casa.fundo, cores.fora.fundo];
  const g1 = corLivre(usadas);
  const g2 = corLivre([...usadas, g1]);
  const linha = (c: CorTime): Uniforme => ({
    camisa: c.fundo,
    detalhe: c.calcao ?? c.texto,
    calcao: c.calcao ?? c.fundo,
    meias: c.fundo,
    numero: c.padrao && c.padrao !== "lisa" && c.calcao ? c.calcao : c.texto,
    estilo: ESTILO[c.padrao ?? "lisa"],
  });
  const goleiro = (g: string): Uniforme => ({
    camisa: g,
    detalhe: escura(g),
    calcao: escura(g),
    meias: g,
    numero: "#f4f0e8",
    estilo: "lisa",
  });
  return {
    casa: [linha(cores.casa), goleiro(g1)],
    fora: [linha(cores.fora), goleiro(g2)],
  };
}

export default function Campo3D(props: PropsDoCampo3D) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cena = useRef<Cena3D | null>(null);
  const atuais = useRef(props);
  const escalados = useRef("");
  const roupa = useRef(uniformes(props.cores));
  const etiqueta = useRef<HTMLDivElement>(null);
  const escuro = useRef<HTMLDivElement>(null);
  const falta = useRef({ x: 0, y: 0, ate: 0, n: props.eventos.length });
  const [pronta, setPronta] = useState(false);
  const { casa, fora } = props.cores;
  const chaveDasCores = [casa.fundo, casa.calcao, fora.fundo, fora.calcao].join();

  const desenhar = useRef(() => {
    const c = cena.current;
    if (!c?.pronta) return;
    const p = atuais.current;
    if (p.esperando && escalados.current) return;
    const agora = performance.now();
    // Quem está em campo mudou (troca, expulsão): refaz só esses corpos.
    const chave = p.emCampo.join();
    if (chave !== escalados.current) {
      escalados.current = chave;
      const porTime = p.emCampo.length / 2;
      c.escalar(
        p.emCampo.map((id, i): QuemJoga | null => {
          if (!id) return null;
          const j = p.jogadores.get(id);
          const goleiro = i % porTime === 0;
          return {
            id,
            numero: p.numeros[i] ?? (i % porTime) + 1,
            goleiro,
            altura: alturaDe(j, id),
            aparencia: aparenciaDe(j, id),
            uniforme: roupa.current[i < porTime ? "casa" : "fora"][goleiro ? 1 : 0],
          };
        }),
      );
      setPronta(true);
    }
    const d = p.destaque;
    let gol = null;
    if (d && (d.tipo === "gol" || d.tipo === "gol-contra")) {
      const autor = p.emCampo.findIndex((id) => id && id === d.jogador);
      const porTime = p.emCampo.length / 2;
      const daCasa = (d.tipo === "gol") === autor < porTime;
      gol = {
        autor,
        time: p.emCampo.flatMap((_, i) => (i < porTime === daCasa ? [i] : [])),
      };
    }
    c.desenhar(
      {
        anterior: p.anterior,
        atual: p.atual,
        fracao: p.fracao,
        bola: p.bola,
        altura: p.altura,
        gestos: p.gestos,
        perigo: p.perigo,
        camera: p.camera,
        gol,
      },
      agora,
    );
    if (escuro.current) escuro.current.style.opacity = c.corte.toFixed(2);
    // "Falta" em cima do lance, para ninguém se perguntar por que o jogo parou.
    const el = etiqueta.current;
    if (!el) return;
    const n = p.eventos.length;
    if (falta.current.n !== n) {
      const ev = p.eventos[n - 1];
      const nova = ev?.tipo === "falta" && ev.x !== undefined && ev.y !== undefined;
      if (nova) falta.current = { x: ev.x!, y: ev.y!, ate: agora + 1700, n };
      else falta.current.n = n;
      if (nova) el.textContent = ev.vantagem ? t("Vantagem") : t("Falta");
    }
    const f = falta.current;
    const onde = agora < f.ate ? c.naTela(f.x, f.y, 2.5) : null;
    el.style.opacity = onde ? "1" : "0";
    if (onde) {
      el.style.left = `${onde[0] * 100}%`;
      el.style.top = `${onde[1] * 100}%`;
    }
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    roupa.current = uniformes(atuais.current.cores);
    escalados.current = "";
    let c: Cena3D;
    try {
      const cor = (k: CorTime): [string, string] => [k.fundo, k.calcao ?? k.texto];
      const celular = matchMedia("(pointer: coarse)").matches;
      const { casa: a, fora: b } = atuais.current.cores;
      c = new Cena3D(el, { casa: cor(a), fora: cor(b) }, { leve: celular });
    } catch {
      atuais.current.onSemSuporte();
      return;
    }
    cena.current = c;
    const medir = () => {
      const r = el.parentElement!.getBoundingClientRect();
      c.tamanho(r.width, r.height);
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el.parentElement!);
    // O jogo pode estar pausado: o estádio continua vivo.
    let quadro = 0;
    const passo = () => {
      desenhar.current();
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(quadro);
      obs.disconnect();
      cena.current = null;
      c.descartar();
    };
  }, [chaveDasCores]);

  useLayoutEffect(() => {
    atuais.current = props;
  });

  return (
    <div className="relative h-full w-full overflow-hidden rounded-md bg-[#20242c]">
      <canvas ref={canvas} key={chaveDasCores} className="block h-full w-full" />
      <div ref={escuro} className="pointer-events-none absolute inset-0 bg-[#14181f] opacity-0" />
      <div
        ref={etiqueta}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded bg-placar px-2 py-0.5 text-xs font-bold text-canarinho opacity-0 transition-opacity"
      />
      {!pronta && (
        <p className="absolute inset-0 flex items-center justify-center text-sm font-bold text-giz">
          {t("Preparando os jogadores...")}
        </p>
      )}
    </div>
  );
}
