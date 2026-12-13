/**
 * Marcação individual no campo (pedido do dono): os dois times frente a frente, o nosso atacando
 * para a direita e o adversário como o analista acha que ele vai jogar. Clicar num jogador deles
 * mostra quem é (posição e lado) e as opções: apertar a marcação com o nosso jogador que joga mais
 * perto dele, ou escolher quem marca. A marcação escolhida aparece como uma linha entre os dois.
 */
import { useMemo, useState } from "react";
import { FORMACOES, type Formacao, type OpcoesPartida, type Vaga } from "@newbras/engine";
import { t } from "@newbras/textos";
import { FichaDoJogador, MarcacoesCampo } from "../components/Pitch";
import { BLOCO } from "../components/Painel";
import { Botao } from "../editor/ui";

type TimeDaPartida = OpcoesPartida["casa"];
type JogadorDaPartida = TimeDaPartida["jogadores"][number];

interface NoCampo {
  j: JogadorDaPartida;
  vaga: Vaga;
  /** Onde fica no desenho (cada time na sua metade). */
  x: number;
  y: number;
  /** Onde joga de verdade, no campo todo (para achar quem fica mais perto). */
  rx: number;
  ry: number;
}

const vagasDe = (time: TimeDaPartida): readonly Vaga[] =>
  time.escalacao.vagas ??
  FORMACOES[
    (time.escalacao.formacao === "personalizada" ? "4-4-2" : time.escalacao.formacao) as Formacao
  ];

/** O lugar de cada titular. `nosso`: atacando para a direita; o deles, espelhado. */
function noCampo(time: TimeDaPartida, nosso: boolean): NoCampo[] {
  const vagas = vagasDe(time);
  const porId = new Map(time.jogadores.map((j) => [j.id, j]));
  const out: NoCampo[] = [];
  time.escalacao.titulares.forEach((id, i) => {
    const j = porId.get(id);
    const vaga = vagas[i];
    if (!j || !vaga) return;
    // No desenho, cada time na sua metade (como nas escalações da TV).
    const meio = 4 + vaga.x * 0.52;
    out.push({
      j,
      vaga,
      x: nosso ? meio : 105 - meio,
      y: nosso ? vaga.y : 68 - vaga.y,
      rx: nosso ? vaga.x : 105 - vaga.x,
      ry: nosso ? vaga.y : 68 - vaga.y,
    });
  });
  return out;
}

/** O nome da vaga com o lado: "Lateral direito", "Ponta esquerda", "Centroavante"... */
function nomeDaVaga(v: Vaga): string {
  switch (v.posicao) {
    case "G":
      return t("Goleiro");
    case "Z":
      return v.lado === "D"
        ? t("Zagueiro pela direita")
        : v.lado === "E"
          ? t("Zagueiro pela esquerda")
          : t("Zagueiro central");
    case "L":
      return v.lado === "E" ? t("Lateral esquerdo") : t("Lateral direito");
    case "M":
      return v.lado === "D"
        ? t("Meia pela direita")
        : v.lado === "E"
          ? t("Meia pela esquerda")
          : t("Meia central");
    case "A":
      return v.lado === "D"
        ? t("Ponta direita")
        : v.lado === "E"
          ? t("Ponta esquerda")
          : t("Centroavante");
  }
}

/** Texto e borda que aparecem sobre a cor da ficha (escuro na camisa clara, claro na escura). */
function tintaSobre(cor: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(cor.trim());
  if (!m) return "#ffffff";
  const n = parseInt(m[1]!, 16);
  const luz = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luz > 0.6 ? "#0c1620" : "#ffffff";
}

const curto = (nome: string) => {
  const s = nome.split(" ").at(-1) ?? nome;
  return s.length > 11 ? `${s.slice(0, 10)}…` : s;
};

export function MarcacaoNoCampo({
  opcoes,
  marcacao,
  onMarcar,
  corNossa,
  corDeles,
}: {
  opcoes: OpcoesPartida;
  marcacao: { alvo: string; marcador: string } | undefined;
  onMarcar: (escolha: { alvo: string; marcador: string } | null) => void;
  corNossa: string;
  corDeles: string;
}) {
  const nossoTime = opcoes.casa.cpu ? opcoes.fora : opcoes.casa;
  const delesTime = opcoes.casa.cpu ? opcoes.casa : opcoes.fora;
  const nossos = useMemo(() => noCampo(nossoTime, true), [nossoTime]);
  const deles = useMemo(() => noCampo(delesTime, false), [delesTime]);
  const [aberto, setAberto] = useState<string | null>(marcacao?.alvo ?? null);
  const alvo = deles.find((x) => x.j.id === aberto) ?? null;
  // Do mais perto para o mais longe de onde ele joga (sem o goleiro).
  const pertos = alvo
    ? nossos
        .filter((x) => x.vaga.posicao !== "G")
        .map((x) => ({ ...x, d: Math.hypot(x.rx - alvo.rx, x.ry - alvo.ry) }))
        .sort((a, b) => a.d - b.d)
    : [];
  const marcador = marcacao ? nossos.find((x) => x.j.id === marcacao.marcador) : undefined;
  const marcado = marcacao ? deles.find((x) => x.j.id === marcacao.alvo) : undefined;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-2">
        <svg
          viewBox="-6 -6 117 80"
          className="w-full rounded-xl"
          role="group"
          aria-label={t("Os dois times no campo")}
        >
          <MarcacoesCampo />
          {marcador && marcado && (
            <line
              x1={marcador.x}
              y1={marcador.y}
              x2={marcado.x}
              y2={marcado.y}
              stroke="#f4c430"
              strokeWidth={0.6}
              strokeDasharray="1.6 1"
            />
          )}
          {nossos.map((x) => (
            <g key={x.j.id} transform={`translate(${x.x} ${x.y})`} opacity={0.92}>
              <FichaDoJogador
                r={2.9}
                cor={corNossa}
                borda={tintaSobre(corNossa)}
                texto={tintaSobre(corNossa)}
                rotulo={x.j.forca}
                tamanhoDoRotulo={2}
                realce={x.j.id === marcacao?.marcador}
              />
              <text
                y={5.6}
                textAnchor="middle"
                fontSize={2.1}
                fontWeight={700}
                fill="#ffffff"
                stroke="#0c1620"
                strokeWidth={0.45}
                paintOrder="stroke"
              >
                {curto(x.j.nome)}
              </text>
            </g>
          ))}
          {deles.map((x) => {
            const ativo = x.j.id === aberto;
            return (
              <g
                key={x.j.id}
                transform={`translate(${x.x} ${x.y})`}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${x.j.nome}, ${nomeDaVaga(x.vaga)}`}
                onClick={() => setAberto(ativo ? null : x.j.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setAberto(ativo ? null : x.j.id);
                }}
              >
                {ativo && <circle r={4.4} fill="none" stroke="#f4c430" strokeWidth={0.6} />}
                <FichaDoJogador
                  r={2.9}
                  cor={corDeles}
                  borda={tintaSobre(corDeles)}
                  texto={tintaSobre(corDeles)}
                  rotulo={x.j.forca}
                  tamanhoDoRotulo={2}
                  realce={x.j.id === marcacao?.alvo}
                />
                <text
                  y={5.6}
                  textAnchor="middle"
                  fontSize={2.1}
                  fontWeight={700}
                  fill={ativo ? "#f4c430" : "#ffffff"}
                  stroke="#0c1620"
                  strokeWidth={0.45}
                  paintOrder="stroke"
                >
                  {curto(x.j.nome)}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="text-xs text-suave">
          {t(
            "O seu time ataca para a direita; o adversário está como o analista acha que ele vai jogar. Clique num jogador deles para marcá-lo de perto.",
          )}
        </p>
      </div>

      <div className={`flex flex-col gap-3 p-4 ${BLOCO}`}>
        <h3 className="font-placar text-2xl font-bold">{t("Marcação individual")}</h3>
        {marcacao && marcador && marcado && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-canarinho/40 bg-canarinho/10 p-3 text-sm">
            <span className="min-w-0 flex-1">
              {t("{marcador} vai marcar {alvo} ({vaga}) o jogo todo.", {
                marcador: marcador.j.nome,
                alvo: marcado.j.nome,
                vaga: nomeDaVaga(marcado.vaga).toLowerCase(),
              })}
            </span>
            <Botao className="px-2.5 py-1 text-xs" onClick={() => onMarcar(null)}>
              {t("Tirar")}
            </Botao>
          </div>
        )}
        {alvo ? (
          <>
            <div>
              <p className="text-lg font-bold">{alvo.j.nome}</p>
              <p className="text-sm text-suave">
                {nomeDaVaga(alvo.vaga)} · {t("força {forca}", { forca: alvo.j.forca })}
              </p>
            </div>
            {pertos[0] && (
              <Botao
                variante="primario"
                onClick={() => onMarcar({ alvo: alvo.j.id, marcador: pertos[0]!.j.id })}
              >
                {t("Apertar a marcação (com {nome}, o mais perto)", {
                  nome: curto(pertos[0].j.nome),
                })}
              </Botao>
            )}
            <p className="text-xs text-suave">{t("Ou escolha quem marca:")}</p>
            <ul className="flex flex-col gap-1">
              {pertos.slice(0, 6).map((x) => (
                <li key={x.j.id}>
                  <button
                    type="button"
                    onClick={() => onMarcar({ alvo: alvo.j.id, marcador: x.j.id })}
                    className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm ${
                      marcacao?.marcador === x.j.id && marcacao.alvo === alvo.j.id
                        ? "border-canarinho/70 bg-canarinho/10"
                        : "border-white/5 bg-topo/60 hover:border-white/20"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate font-bold">{x.j.nome}</span>
                    <span className="text-xs text-suave">{nomeDaVaga(x.vaga)}</span>
                    <span className="w-16 text-right text-xs">
                      {t("marcação {n}", { n: x.j.atributos.marcacao ?? 50 })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-suave">
              {t(
                "Sem a bola, o marcador fica colado nele, entre ele e o gol; a posição do marcador fica mais descoberta.",
              )}
            </p>
          </>
        ) : (
          <p className="text-sm text-suave">
            {t("Clique num jogador do adversário no campo para escolher quem vai marcá-lo.")}
          </p>
        )}
      </div>
    </div>
  );
}
