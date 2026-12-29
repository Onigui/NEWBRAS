/** As opções de vídeo da partida em 3D: o nível geral e cada ajuste à parte. Valem na hora. */
import { t } from "@newbras/textos";
import { estiloCampo } from "../editor/ui";
import { ajustesDe, comAjuste, type Ajustes, type Nivel, type Video } from "../partida3d/video3d";
import { mudarPreferencias, usePreferencias } from "./preferencias";

type Opcao<T> = readonly [valor: T, nome: string];

const NIVEL: readonly Opcao<Nivel>[] = [
  ["auto", t("Automática")],
  ["baixa", t("Baixa")],
  ["media", t("Média")],
  ["alta", t("Alta")],
  ["ultra", t("Ultra")],
  ["minha", t("Personalizada")],
];
const TRES = [t("Desligado"), t("Simples"), t("Completo")] as const;
const AJUSTES: readonly {
  chave: keyof Ajustes;
  nome: string;
  opcoes: readonly Opcao<number>[];
}[] = [
  {
    chave: "resolucao",
    nome: t("Resolução"),
    opcoes: [50, 75, 100, 150, 200].map((n) => [n, `${n}%`]),
  },
  {
    chave: "sombras",
    nome: t("Sombras"),
    opcoes: [
      [0, t("Desligado")],
      [1, t("Baixas")],
      [2, t("Médias")],
      [3, t("Altas")],
    ],
  },
  { chave: "reflexos", nome: t("Reflexo na água"), opcoes: TRES.map((n, i) => [i, n]) },
  { chave: "grama", nome: t("Lâminas de grama"), opcoes: TRES.map((n, i) => [i, n]) },
  {
    chave: "torcida",
    nome: t("Torcida"),
    opcoes: [
      [0, t("Pouca")],
      [1, t("Média")],
      [2, t("Cheia")],
    ],
  },
  { chave: "efeitos", nome: t("Brilho e foco"), opcoes: TRES.map((n, i) => [i, n]) },
];
const LIMITE: readonly Opcao<Video["limite"]>[] = [
  [30, "30"],
  [60, "60"],
  [120, "120"],
  [144, "144"],
  [0, t("O do monitor")],
];

export function OpcoesDeVideo() {
  const { video } = usePreferencias();
  const por = (v: Video) => mudarPreferencias({ video: v });
  const vale = ajustesDe(video, 0);
  const escolha = <T extends string | number>(
    nome: string,
    valor: T,
    opcoes: readonly Opcao<T>[],
    mudar: (v: T) => void,
  ) => (
    <label key={nome} className="flex items-center justify-between gap-6 py-1 font-bold">
      {nome}
      <select
        className={`${estiloCampo} !w-40`}
        value={valor}
        onChange={(e) => mudar(opcoes.find(([v]) => String(v) === e.target.value)![0])}
      >
        {opcoes.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div>
      {escolha(t("Qualidade da imagem"), video.nivel, NIVEL, (nivel) =>
        por(nivel === "minha" ? comAjuste(video, {}) : { ...video, nivel }),
      )}
      <p className="pb-1 text-xs text-suave">
        {video.nivel === "auto"
          ? t("Começa na alta e baixa sozinha se o computador não der conta.")
          : t("Se a imagem engasgar, baixe a qualidade ou só a resolução e as sombras.")}
      </p>
      {video.nivel !== "auto" &&
        AJUSTES.map(({ chave, nome, opcoes }) =>
          escolha<number>(nome, vale[chave], opcoes, (v) =>
            por(comAjuste(video, { [chave]: v } as Partial<Ajustes>)),
          ),
        )}
      {escolha(t("Limite de quadros por segundo"), video.limite, LIMITE, (limite) =>
        por({ ...video, limite }),
      )}
      <label className="flex items-center justify-between gap-6 py-1.5 font-bold">
        {t("Mostrar os quadros por segundo")}
        <input
          type="checkbox"
          className="h-5 w-5 accent-canarinho"
          checked={video.mostrarFps}
          onChange={(e) => por({ ...video, mostrarFps: e.target.checked })}
        />
      </label>
    </div>
  );
}
