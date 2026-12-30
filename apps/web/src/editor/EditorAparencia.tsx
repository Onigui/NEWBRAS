/**
 * O editor de aparência: o jogador em 3D de um lado, as peças e as cores do outro. O que a pessoa não
 * mexe continua sendo a sugestão do jogo, e só o que ela escolheu vai para a ficha.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  alturaDoJogador,
  BARBAS,
  camisasDoClube,
  COMEMORACOES_DO_JOGO,
  corDeTexto,
  CORTES,
  CORTES_PRESOS,
  CORTES_SEM_LACO,
  ENFEITES,
  FAIXAS,
  LADOS_DA_PECA,
  LIMITES_DO_CORPO,
  LUVAS,
  MANGAS,
  TATUAGENS,
  type Aparencia,
  type Clube,
  type Jogador,
} from "@newbras/data";
import { comemoracaoDe } from "@newbras/engine/futebol3d";
import { t } from "@newbras/textos";
import { aparenciaSugerida, PELES, vestir } from "../partida3d/aparencia3d";
import { Provador, type Movimento, type Olhar } from "../partida3d/provador3d";
import { uniformeDeLinha, uniformeDoGoleiro } from "../partida3d/uniforme3d";
import { Botao, Dialogo } from "./ui";

const NOME_CORTE: Record<(typeof CORTES)[number], string> = {
  careca: t("Careca"),
  maquina: t("Máquina"),
  curto: t("Curto"),
  degrade: t("Degradê"),
  topete: t("Topete"),
  "para-tras": t("Para trás"),
  moicano: t("Moicano"),
  cacheado: t("Cacheado"),
  black: t("Black power"),
  trancas: t("Tranças"),
  dreads: t("Dreads"),
  ondulado: t("Ondulado"),
  comprido: t("Comprido"),
  coque: t("Coque"),
  rabo: t("Rabo de cavalo"),
};
const NOME_BARBA: Record<(typeof BARBAS)[number], string> = {
  sem: t("Sem barba"),
  curta: t("Curta"),
  cheia: t("Cheia"),
  longa: t("Longa"),
  bigode: t("Bigode"),
  cavanhaque: t("Cavanhaque"),
};
const NOME_MANGA: Record<(typeof MANGAS)[number], string> = {
  curta: t("Curta"),
  dobrada: t("Dobrada"),
  comprida: t("Comprida"),
  termica: t("Térmica por baixo"),
};
const NOME_LUVA: Record<(typeof LUVAS)[number], string> = {
  sem: t("Sem luva"),
  curta: t("Curta"),
  longa: t("Punho longo"),
};
const NOME_ENFEITE: Record<(typeof ENFEITES)[number], string> = {
  sem: t("Nada"),
  elastico: t("Elástico"),
  laco: t("Laço"),
};
const NOME_FAIXA: Record<(typeof FAIXAS)[number], string> = {
  fina: t("Fina"),
  larga: t("Larga"),
};
const NOME_LADO: Record<(typeof LADOS_DA_PECA)[number], string> = {
  sem: t("Sem"),
  esquerdo: t("Esquerdo"),
  direito: t("Direito"),
  "os-dois": t("Os dois"),
};
const NOME_TATUAGEM: Record<(typeof TATUAGENS)[number], string> = {
  sem: t("Sem"),
  faixas: t("Faixas"),
  tribal: t("Tribal"),
  geometrica: t("Geométrica"),
  ondas: t("Ondas"),
  estrelas: t("Estrelas"),
  folhas: t("Folhas"),
  fechada: t("Fechada"),
};
const NOME_COMEMORACAO: Record<(typeof COMEMORACOES_DO_JOGO)[number], string> = {
  bandeirinha: t("Corre para a bandeirinha"),
  aviao: t("Aviãozinho"),
  torcida: t("Vai para a torcida"),
  ceu: t("Aponta para o céu"),
  garcom: t("Agradece a quem deu o passe"),
  "de-bracos-abertos": t("De braços abertos"),
  coracao: t("Coração com as mãos"),
  silencio: t("Pede silêncio"),
  "bracos-cruzados": t("Braços cruzados"),
  "mao-no-peito": t("Mão no peito, dedo para o céu"),
};

const CABELOS = [
  "#1c1614",
  "#4a3222",
  "#7a5230",
  "#c79d55",
  "#e2cc7e",
  "#a4502a",
  "#9a9a9c",
  "#e9e6df",
  "#d8468c",
  "#3f7fd6",
  "#3fa05a",
  "#d8323c",
];
const PANOS = [
  "#f1efe8",
  "#1b1d22",
  "#d8323c",
  "#ec5a96",
  "#e8622c",
  "#f3d23b",
  "#4cae4f",
  "#58c7e8",
  "#2359b4",
  "#7a48b8",
  "#8a8d92",
  "#d9b98f",
];
const TINTAS = ["#1f2b33", "#1d3f6e", "#6e1f28", "#2c5a3a"];

type Aba = "cabelo" | "corpo" | "roupa" | "acessorios" | "tatuagens" | "comemoracao";
const ABAS: readonly (readonly [Aba, string, Olhar, Movimento])[] = [
  ["cabelo", t("Cabelo e barba"), "cabeca", "parado"],
  ["corpo", t("Corpo"), "corpo", "parado"],
  ["roupa", t("Roupa"), "corpo", "parado"],
  ["acessorios", t("Acessórios"), "corpo", "parado"],
  ["tatuagens", t("Tatuagens"), "bracos", "parado"],
  ["comemoracao", t("Comemoração"), "corpo", "comemorando"],
];
const NOME_OLHAR: Record<Olhar, string> = {
  corpo: t("Corpo"),
  cabeca: t("Cabeça"),
  bracos: t("Braços"),
  pernas: t("Pernas"),
};
const NOME_MOVIMENTO: Record<Movimento, string> = {
  parado: t("Parado"),
  correndo: t("Correndo"),
  comemorando: t("Comemorando"),
};

const ficha =
  "rounded-sm border px-2.5 py-1 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-canarinho";
const escolhida = "border-canarinho bg-canarinho text-placar";
const solta = "border-placar-borda bg-aba text-cal hover:border-canarinho";

function Escolha<T extends string>({
  titulo,
  opcoes,
  valor,
  nome,
  onMudar,
  dica,
}: {
  titulo: string;
  opcoes: readonly T[];
  valor: T;
  nome: Record<T, string>;
  onMudar: (v: T) => void;
  dica?: string | undefined;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-suave">{titulo}</legend>
      <div className="flex flex-wrap gap-1.5">
        {opcoes.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={o === valor}
            onClick={() => onMudar(o)}
            className={`${ficha} ${o === valor ? escolhida : solta}`}
          >
            {nome[o]}
          </button>
        ))}
      </div>
      {dica && <p className="mt-1.5 text-xs text-suave">{dica}</p>}
    </fieldset>
  );
}

function Cores({
  titulo,
  lista,
  valor,
  onMudar,
  sem,
}: {
  titulo: string;
  lista: readonly string[];
  /** A cor de agora, ou "sem" quando ele não usa a peça. */
  valor: string;
  onMudar: (cor: string) => void;
  /** O nome da opção de não usar. */
  sem?: string;
}) {
  const usa = valor !== "sem";
  const daLista = lista.includes(valor);
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-suave">{titulo}</legend>
      <div className="flex flex-wrap items-center gap-1.5">
        {sem && (
          <button
            type="button"
            aria-pressed={!usa}
            onClick={() => onMudar("sem")}
            className={`${ficha} ${usa ? solta : escolhida}`}
          >
            {sem}
          </button>
        )}
        {lista.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={c === valor}
            onClick={() => onMudar(c)}
            className={`size-7 rounded-sm border-2 ${c === valor ? "border-canarinho ring-2 ring-canarinho/50" : "border-black/40 hover:border-cal"}`}
            style={{ background: c }}
          />
        ))}
        <label
          className={`flex cursor-pointer items-center gap-1.5 rounded-sm border px-2 py-1 text-xs font-bold ${usa && !daLista ? "border-canarinho text-canarinho" : "border-placar-borda text-suave hover:text-cal"}`}
        >
          {t("Outra cor")}
          <input
            type="color"
            className="size-5 cursor-pointer border-0 bg-transparent p-0"
            value={usa ? valor : "#ffffff"}
            onChange={(e) => onMudar(e.target.value)}
          />
        </label>
      </div>
    </fieldset>
  );
}

function Medida({
  titulo,
  menos,
  mais,
  limites,
  valor,
  onMudar,
}: {
  titulo: string;
  menos: string;
  mais: string;
  limites: readonly [number, number];
  valor: number;
  onMudar: (v: number) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-bold text-suave">{titulo}</span>
      <input
        type="range"
        min={limites[0]}
        max={limites[1]}
        value={valor}
        onChange={(e) => onMudar(Number(e.target.value))}
        className="w-full accent-canarinho"
      />
      <span className="flex justify-between text-xs text-suave">
        <span>{menos}</span>
        <span>{mais}</span>
      </span>
    </label>
  );
}

const sorteado = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
/** Uma aparência inteira ao acaso, sem exagero de acessórios. */
function sortear(): Aparencia {
  const as = (chance: number) => Math.random() < chance;
  const corte = sorteado(CORTES);
  return {
    pele: sorteado(PELES),
    corte,
    cabelo: sorteado(as(0.85) ? CABELOS.slice(0, 6) : CABELOS),
    barba: as(0.5) ? "sem" : sorteado(BARBAS),
    porte: 94 + Math.floor(Math.random() * 18),
    ombros: 98 + Math.floor(Math.random() * 12),
    barriga: as(0.12) ? 40 : 0,
    chuteira: sorteado(PANOS),
    sola: sorteado(PANOS),
    manga: as(0.7) ? "curta" : sorteado(MANGAS),
    meiaBaixa: as(0.12),
    luvas: as(0.08) ? "curta" : "sem",
    faixa: as(0.12) ? sorteado(PANOS) : "sem",
    enfeite: CORTES_PRESOS.includes(corte) ? sorteado(ENFEITES) : "sem",
    corDoEnfeite: sorteado(PANOS),
    munhequeira: as(0.12) ? sorteado(LADOS_DA_PECA) : "sem",
    bandagemPunho: as(0.1) ? sorteado(LADOS_DA_PECA) : "sem",
    bandagemJoelho: as(0.06) ? sorteado(LADOS_DA_PECA) : "sem",
    tatuagemAntebracoE: as(0.2) ? sorteado(TATUAGENS) : "sem",
    tatuagemAntebracoD: as(0.2) ? sorteado(TATUAGENS) : "sem",
    comemoracao: sorteado(COMEMORACOES_DO_JOGO),
  };
}

export default function EditorAparencia({
  jogador,
  clube,
  onUsar,
  onFechar,
}: {
  jogador: Jogador;
  clube: Clube | undefined;
  onUsar: (a: Aparencia | undefined) => void;
  onFechar: () => void;
}) {
  const [a, setA] = useState<Aparencia>(jogador.aparencia ?? {});
  const [aba, setAba] = useState<Aba>("cabelo");
  const [olhar, setOlhar] = useState<Olhar>("cabeca");
  const [movimento, setMovimento] = useState<Movimento>("parado");
  const [estado, setEstado] = useState<"abrindo" | "pronto" | "sem-3d">("abrindo");
  const tela = useRef<HTMLCanvasElement>(null);
  const provador = useRef<Provador | null>(null);

  const sugerida = useMemo(() => aparenciaSugerida(jogador, jogador.id), [jogador]);
  const v = useMemo(() => vestir(sugerida, a), [sugerida, a]);
  const goleiro = jogador.posicao === "G";
  const comemoracao = comemoracaoDe({ id: jogador.id, dados: { aparencia: a } }).id;
  const uniforme = useMemo(() => {
    if (goleiro) return uniformeDoGoleiro("#2c9a55");
    const c = clube && camisasDoClube(clube)[0];
    const fundo = c?.cor1 ?? "#c8262d";
    return uniformeDeLinha({
      fundo,
      texto: corDeTexto(fundo),
      ...(c ? { calcao: c.cor2, padrao: c.padrao } : {}),
    });
  }, [clube, goleiro]);
  const altura = alturaDoJogador(jogador).cm / 100;

  const mudar = (parcial: Aparencia) => setA((agora) => ({ ...agora, ...parcial }));

  useEffect(() => {
    const canvas = tela.current;
    if (!canvas) return;
    let vivo = true;
    let pedido = 0;
    let p: Provador;
    try {
      p = new Provador(canvas);
    } catch {
      queueMicrotask(() => setEstado("sem-3d"));
      return;
    }
    provador.current = p;
    const medir = () => p.tamanho(canvas.clientWidth, canvas.clientHeight);
    const olheiro = new ResizeObserver(medir);
    olheiro.observe(canvas);
    medir();
    let antes = performance.now();
    const rodar = (agora: number) => {
      p.quadro((agora - antes) / 1000);
      antes = agora;
      pedido = requestAnimationFrame(rodar);
    };
    void p
      .preparar()
      .then(() => vivo && setEstado("pronto"))
      .catch(() => vivo && setEstado("sem-3d"));
    pedido = requestAnimationFrame(rodar);
    return () => {
      vivo = false;
      cancelAnimationFrame(pedido);
      olheiro.disconnect();
      p.descartar();
      provador.current = null;
    };
  }, []);

  useEffect(() => {
    provador.current?.vestir({
      id: jogador.id,
      aparencia: v,
      uniforme,
      numero: jogador.numero ?? 10,
      goleiro,
      altura,
      comemoracao,
    });
  }, [v, uniforme, jogador.id, jogador.numero, goleiro, altura, comemoracao]);
  useEffect(() => {
    if (!provador.current) return;
    provador.current.olhar = olhar;
    provador.current.movimento = movimento;
  }, [olhar, movimento]);

  const abrir = (nova: (typeof ABAS)[number]) => {
    setAba(nova[0]);
    setOlhar(nova[2]);
    setMovimento(nova[3]);
  };
  const arrastar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!(e.buttons & 1) || !provador.current) return;
    provador.current.giro += e.movementX * 0.011;
  };
  const girar = (quanto: number) => {
    if (provador.current) provador.current.giro += quanto;
  };

  const preso = CORTES_PRESOS.includes(v.corte);
  const enfeites = ENFEITES.filter(
    (e) => e === "sem" || (e === "elastico" ? preso : !CORTES_SEM_LACO.includes(v.corte)),
  );
  const tatuagem = (
    [
      ["tatuagemBracoE", t("Braço esquerdo")],
      ["tatuagemAntebracoE", t("Antebraço esquerdo")],
      ["tatuagemBracoD", t("Braço direito")],
      ["tatuagemAntebracoD", t("Antebraço direito")],
    ] as const
  ).map(([k, nome]) => ({ k, nome, valor: v[k] ?? ("sem" as const) }));
  const coberta = v.manga === "comprida" || v.manga === "termica" || (goleiro && !v.manga);
  const noBraco = tatuagem.some(({ k, valor }) => k.includes("Braco") && valor !== "sem");
  const temBandagem = [v.bandagemPunho, v.bandagemAntebraco, v.bandagemJoelho, v.bandagemCoxa].some(
    (l) => l && l !== "sem",
  );

  return (
    <Dialogo
      titulo={t("Aparência de {nome}", { nome: jogador.nome || t("novo jogador") })}
      onFechar={onFechar}
      largura="max-w-5xl"
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
        <div className="self-start md:sticky md:top-4">
          <div className="relative overflow-hidden rounded-md border-2 border-placar-borda bg-gradient-to-b from-[#7fa3c4] via-[#d9c49b] to-[#4f7a3d]">
            <canvas
              ref={tela}
              tabIndex={0}
              aria-label={t("O jogador em 3D. Arraste, ou use as setas, para girar.")}
              className="block h-80 w-full cursor-grab touch-pan-y active:cursor-grabbing md:h-[27rem]"
              onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={arrastar}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") girar(-0.25);
                if (e.key === "ArrowRight") girar(0.25);
              }}
            />
            {estado !== "pronto" && (
              <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm font-bold text-placar">
                {estado === "abrindo"
                  ? t("Chamando o jogador…")
                  : t(
                      "Este aparelho não mostra o 3D. As escolhas valem do mesmo jeito e aparecem onde o 3D rodar.",
                    )}
              </p>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={t("Câmera")}>
            {(Object.keys(NOME_OLHAR) as Olhar[]).map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={o === olhar}
                onClick={() => setOlhar(o)}
                className={`${ficha} ${o === olhar ? escolhida : solta}`}
              >
                {NOME_OLHAR[o]}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={t("Movimento")}>
            {(Object.keys(NOME_MOVIMENTO) as Movimento[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === movimento}
                onClick={() => setMovimento(m)}
                className={`${ficha} ${m === movimento ? escolhida : solta}`}
              >
                {NOME_MOVIMENTO[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <div
            role="tablist"
            aria-label={t("O que editar")}
            className="mb-4 flex flex-wrap gap-x-4 gap-y-1 border-b border-placar-borda"
          >
            {ABAS.map((x) => (
              <button
                key={x[0]}
                type="button"
                role="tab"
                aria-selected={x[0] === aba}
                onClick={() => abrir(x)}
                className={`-mb-px border-b-2 px-0.5 pb-1.5 font-bold ${x[0] === aba ? "border-canarinho text-canarinho" : "border-transparent text-suave hover:text-cal"}`}
              >
                {x[1]}
              </button>
            ))}
          </div>

          <div role="tabpanel" className="flex flex-col gap-4 md:min-h-[22rem]">
            {aba === "cabelo" && (
              <>
                <Escolha
                  titulo={t("Corte")}
                  opcoes={CORTES}
                  valor={v.corte}
                  nome={NOME_CORTE}
                  onMudar={(corte) => mudar({ corte })}
                />
                {v.corte !== "careca" && (
                  <Cores
                    titulo={t("Cor do cabelo")}
                    lista={CABELOS}
                    valor={v.cabelo}
                    onMudar={(cabelo) => mudar({ cabelo })}
                  />
                )}
                {enfeites.length > 1 && (
                  <>
                    <Escolha
                      titulo={t("Para prender ou enfeitar")}
                      opcoes={enfeites}
                      valor={enfeites.includes(v.enfeite ?? "sem") ? (v.enfeite ?? "sem") : "sem"}
                      nome={NOME_ENFEITE}
                      onMudar={(enfeite) => mudar({ enfeite })}
                      dica={preso ? undefined : t("O elástico vai no coque e no rabo de cavalo.")}
                    />
                    {enfeites.includes(v.enfeite ?? "sem") && (v.enfeite ?? "sem") !== "sem" && (
                      <Cores
                        titulo={t("Cor do elástico e do laço")}
                        lista={PANOS}
                        valor={v.corDoEnfeite ?? "#d8323c"}
                        onMudar={(corDoEnfeite) => mudar({ corDoEnfeite })}
                      />
                    )}
                  </>
                )}
                <Escolha
                  titulo={t("Barba")}
                  opcoes={BARBAS}
                  valor={v.barba ?? "sem"}
                  nome={NOME_BARBA}
                  onMudar={(barba) => mudar({ barba })}
                />
                {v.barba && v.barba !== "sem" && (
                  <Cores
                    titulo={t("Cor da barba")}
                    lista={CABELOS}
                    valor={v.corDaBarba ?? v.cabelo}
                    onMudar={(corDaBarba) => mudar({ corDaBarba })}
                  />
                )}
              </>
            )}

            {aba === "corpo" && (
              <>
                <Cores
                  titulo={t("Pele")}
                  lista={PELES}
                  valor={v.pele}
                  onMudar={(pele) => mudar({ pele })}
                />
                <Medida
                  titulo={t("Porte")}
                  menos={t("Magro")}
                  mais={t("Forte")}
                  limites={LIMITES_DO_CORPO.porte}
                  valor={Math.round((v.peso ?? 1) * 100)}
                  onMudar={(porte) => mudar({ porte })}
                />
                <Medida
                  titulo={t("Ombros")}
                  menos={t("Estreitos")}
                  mais={t("Largos")}
                  limites={LIMITES_DO_CORPO.ombros}
                  valor={v.ombros ?? 100}
                  onMudar={(ombros) => mudar({ ombros })}
                />
                <Medida
                  titulo={t("Barriga")}
                  menos={t("Nenhuma")}
                  mais={t("Bastante")}
                  limites={LIMITES_DO_CORPO.barriga}
                  valor={v.barriga ?? 0}
                  onMudar={(barriga) => mudar({ barriga })}
                />
                <p className="text-xs text-suave">
                  {t(
                    "Só muda como ele aparece. A força e a velocidade vêm dos atributos, e a altura fica na ficha do jogador.",
                  )}
                </p>
              </>
            )}

            {aba === "roupa" && (
              <>
                <Escolha
                  titulo={t("Manga")}
                  opcoes={MANGAS}
                  valor={v.manga ?? (goleiro ? "comprida" : "curta")}
                  nome={NOME_MANGA}
                  onMudar={(manga) => mudar({ manga })}
                />
                <Escolha
                  titulo={t("Calça térmica")}
                  opcoes={["nao", "sim"] as const}
                  valor={v.termica ? "sim" : "nao"}
                  nome={{ nao: t("Sem"), sim: t("Com") }}
                  onMudar={(x) => mudar({ termica: x === "sim" })}
                />
                {(v.termica || v.manga === "termica") && (
                  <Cores
                    titulo={t("Cor da roupa térmica")}
                    lista={PANOS}
                    valor={v.corDaTermica ?? "#1b1d22"}
                    onMudar={(corDaTermica) => mudar({ corDaTermica })}
                  />
                )}
                <Escolha
                  titulo={t("Meia")}
                  opcoes={["alta", "baixa"] as const}
                  valor={v.meiaBaixa ? "baixa" : "alta"}
                  nome={{ alta: t("Até o joelho"), baixa: t("Arriada") }}
                  onMudar={(x) => mudar({ meiaBaixa: x === "baixa" })}
                />
                <Cores
                  titulo={t("Chuteira")}
                  lista={PANOS}
                  valor={v.chuteira}
                  onMudar={(chuteira) => mudar({ chuteira })}
                />
                <Cores
                  titulo={t("Sola da chuteira")}
                  lista={PANOS}
                  valor={v.sola ?? v.chuteira}
                  onMudar={(sola) => mudar({ sola })}
                />
                {!goleiro && (
                  <Escolha
                    titulo={t("Luvas")}
                    opcoes={LUVAS}
                    valor={v.luvas ?? "sem"}
                    nome={NOME_LUVA}
                    onMudar={(luvas) => mudar({ luvas })}
                  />
                )}
                {(goleiro || (v.luvas && v.luvas !== "sem")) && (
                  <Cores
                    titulo={t("Cor das luvas")}
                    lista={PANOS}
                    valor={v.corDaLuva ?? (goleiro ? "#e9ecee" : "#1b1d22")}
                    onMudar={(corDaLuva) => mudar({ corDaLuva })}
                  />
                )}
              </>
            )}

            {aba === "acessorios" && (
              <>
                <Cores
                  titulo={t("Faixa na cabeça")}
                  lista={PANOS}
                  valor={v.faixa ?? "sem"}
                  onMudar={(faixa) => mudar({ faixa })}
                  sem={t("Sem")}
                />
                {v.faixa && v.faixa !== "sem" && (
                  <Escolha
                    titulo={t("Largura da faixa")}
                    opcoes={FAIXAS}
                    valor={v.formaDaFaixa ?? "fina"}
                    nome={NOME_FAIXA}
                    onMudar={(formaDaFaixa) => mudar({ formaDaFaixa })}
                  />
                )}
                <Cores
                  titulo={t("Óculos de jogo")}
                  lista={PANOS}
                  valor={v.oculos ?? "sem"}
                  // Os dois ocupam o rosto: escolher um tira o outro.
                  onMudar={(oculos) =>
                    mudar(oculos === "sem" ? { oculos } : { oculos, mascara: "sem" })
                  }
                  sem={t("Sem")}
                />
                <Cores
                  titulo={t("Máscara de proteção")}
                  lista={PANOS}
                  valor={v.mascara ?? "sem"}
                  onMudar={(mascara) =>
                    mudar(mascara === "sem" ? { mascara } : { mascara, oculos: "sem" })
                  }
                  sem={t("Sem")}
                />
                {v.luvas === "longa" && !goleiro ? (
                  <p className="text-xs text-suave">
                    {t("A luva de punho longo cobre o punho: munhequeira e atadura não aparecem.")}
                  </p>
                ) : (
                  <>
                    <Escolha
                      titulo={t("Munhequeira")}
                      opcoes={LADOS_DA_PECA}
                      valor={v.munhequeira ?? "sem"}
                      nome={NOME_LADO}
                      onMudar={(munhequeira) => mudar({ munhequeira })}
                    />
                    {v.munhequeira && v.munhequeira !== "sem" && (
                      <Cores
                        titulo={t("Cor da munhequeira")}
                        lista={PANOS}
                        valor={v.corDaMunhequeira ?? "#f1efe8"}
                        onMudar={(corDaMunhequeira) => mudar({ corDaMunhequeira })}
                      />
                    )}
                    <Escolha
                      titulo={t("Atadura no punho")}
                      opcoes={LADOS_DA_PECA}
                      valor={v.bandagemPunho ?? "sem"}
                      nome={NOME_LADO}
                      onMudar={(bandagemPunho) => mudar({ bandagemPunho })}
                    />
                  </>
                )}
                <Escolha
                  titulo={t("Atadura no antebraço")}
                  opcoes={LADOS_DA_PECA}
                  valor={v.bandagemAntebraco ?? "sem"}
                  nome={NOME_LADO}
                  onMudar={(bandagemAntebraco) => mudar({ bandagemAntebraco })}
                />
                <Escolha
                  titulo={t("Atadura na coxa")}
                  opcoes={LADOS_DA_PECA}
                  valor={v.bandagemCoxa ?? "sem"}
                  nome={NOME_LADO}
                  onMudar={(bandagemCoxa) => mudar({ bandagemCoxa })}
                />
                <Escolha
                  titulo={t("Atadura no joelho")}
                  opcoes={LADOS_DA_PECA}
                  valor={v.bandagemJoelho ?? "sem"}
                  nome={NOME_LADO}
                  onMudar={(bandagemJoelho) => mudar({ bandagemJoelho })}
                />
                {temBandagem && (
                  <Cores
                    titulo={t("Cor das ataduras")}
                    lista={PANOS}
                    valor={v.corDaBandagem ?? "#f1efe8"}
                    onMudar={(corDaBandagem) => mudar({ corDaBandagem })}
                  />
                )}
              </>
            )}

            {aba === "tatuagens" && (
              <>
                {coberta && (
                  <p className="text-sm text-canarinho">
                    {t("A manga de agora cobre os braços. Para ver, use a curta ou a dobrada.")}{" "}
                    <button
                      type="button"
                      className="font-bold underline"
                      onClick={() => mudar({ manga: "dobrada" })}
                    >
                      {t("Dobrar a manga")}
                    </button>
                  </p>
                )}
                {tatuagem.map(({ k, nome, valor }) => (
                  <Escolha
                    key={k}
                    titulo={nome}
                    opcoes={TATUAGENS}
                    valor={valor}
                    nome={NOME_TATUAGEM}
                    onMudar={(x) => mudar({ [k]: x })}
                  />
                ))}
                {!coberta && noBraco && v.manga !== "dobrada" && (
                  <p className="text-xs text-suave">
                    {t("A do braço aparece mais com a manga dobrada.")}{" "}
                    <button
                      type="button"
                      className="font-bold text-canarinho underline"
                      onClick={() => mudar({ manga: "dobrada" })}
                    >
                      {t("Dobrar a manga")}
                    </button>
                  </p>
                )}
                {tatuagem.some((x) => x.valor !== "sem") && (
                  <Cores
                    titulo={t("Tinta")}
                    lista={TINTAS}
                    valor={v.corDaTatuagem ?? "#1f2b33"}
                    onMudar={(corDaTatuagem) => mudar({ corDaTatuagem })}
                  />
                )}
              </>
            )}

            {aba === "comemoracao" && (
              <Escolha
                titulo={t("Quando ele faz gol")}
                opcoes={COMEMORACOES_DO_JOGO}
                valor={comemoracao}
                nome={NOME_COMEMORACAO}
                onMudar={(c) => {
                  mudar({ comemoracao: c });
                  setMovimento("comemorando");
                }}
                dica={t(
                  "Aqui aparece só o gesto. Na partida ele também corre para o lugar da festa.",
                )}
              />
            )}
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-placar-borda pt-4">
            <Botao variante="discreto" className="mr-auto" onClick={() => setA({})}>
              {t("Voltar ao sugerido")}
            </Botao>
            <Botao onClick={() => setA(sortear())}>{t("Sortear")}</Botao>
            <Botao onClick={onFechar}>{t("Cancelar")}</Botao>
            <Botao
              variante="primario"
              onClick={() => onUsar(Object.keys(a).length ? a : undefined)}
            >
              {t("Usar esta aparência")}
            </Botao>
          </div>
        </div>
      </div>
    </Dialogo>
  );
}
