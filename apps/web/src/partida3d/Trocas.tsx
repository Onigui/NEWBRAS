/**
 * As trocas em lista: um toque em quem sai, um em quem entra. Serve também no celular, onde arrastar
 * no campinho é difícil.
 */
import { useState } from "react";
import type { JogadorPartida, LadoCampo } from "@newbras/engine";
import { NOME_POSICAO, NOME_POSICAO_CAMPO } from "@newbras/data";
import type { Partida3D } from "@newbras/engine/futebol3d";
import { t } from "@newbras/textos";
import { papelENota } from "../components/EditorFormacao";
import { Botao } from "../editor/ui";
import { corDaNota } from "../partida/NotasAoVivo";

function Linha({
  escolhido,
  onClick,
  numero,
  nome,
  detalhe,
  condicao,
  nota,
  machucado = false,
  desligado = false,
}: {
  escolhido: boolean;
  onClick: () => void;
  numero: number | undefined;
  nome: string;
  detalhe: string;
  condicao: number;
  nota?: number | undefined;
  machucado?: boolean;
  desligado?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={escolhido}
      disabled={desligado}
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left disabled:opacity-45 ${escolhido ? "bg-canarinho text-placar" : "bg-white/5 enabled:hover:bg-white/15"}`}
    >
      <span className="w-6 text-right font-placar text-lg font-black leading-none tabular-nums">
        {numero}
      </span>
      <span className="min-w-0 flex-1 truncate font-bold">
        {nome}
        {machucado && (
          <span className={`ml-2 text-xs ${escolhido ? "" : "text-[#ff8a7e]"}`}>
            {t("machucado")}
          </span>
        )}
      </span>
      <span className={`shrink-0 text-xs ${escolhido ? "" : "text-suave"}`}>{detalhe}</span>
      <span className="h-1.5 w-12 shrink-0 overflow-hidden rounded bg-black/30" title={t("Fôlego")}>
        <span
          className={`block h-full ${condicao < 60 ? "bg-[#e0564a]" : "bg-[#4fc36a]"}`}
          style={{ width: `${condicao}%` }}
        />
      </span>
      {nota !== undefined && (
        <span
          className={`w-9 shrink-0 rounded text-center text-sm font-bold tabular-nums ${corDaNota(nota)}`}
        >
          {nota.toFixed(1)}
        </span>
      )}
    </button>
  );
}

export function Trocas({
  partida,
  lado,
  porId,
  numeros,
  notas,
  onMudou,
}: {
  partida: Partida3D;
  lado: LadoCampo;
  porId: ReadonlyMap<string, JogadorPartida>;
  numeros: ReadonlyMap<string, number>;
  notas: ReadonlyMap<string, number>;
  onMudou: () => void;
}) {
  const machucados = partida.machucadosEmCampo(lado);
  const esperando = partida.trocasEsperando(lado);
  const [sai, setSai] = useState<string | null>(
    () => machucados.find((id) => !esperando.some(([s]) => s === id)) ?? null,
  );
  const vagas = partida.vagas(lado);
  const condicoes = partida.condicoes(lado);
  const emCampo = partida.emCampo(lado);
  const restantes = partida.trocasRestantes(lado);
  const vaga = sai ? vagas[emCampo.indexOf(sai)] : undefined;
  const nome = (id: string) => porId.get(id)?.nome ?? "";
  // Com alguém escolhido para sair, quem rende mais na vaga dele vem primeiro.
  const banco = partida
    .reservas(lado)
    .flatMap((id) => porId.get(id) ?? [])
    .map((j) => ({ j, nota: vaga ? papelENota(j, vaga).nota : j.forca }))
    .sort((a, b) => (vaga ? b.nota - a.nota : 0));
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-suave">
        {restantes > 0
          ? t("Escolha quem sai e depois quem entra. Restam {n} trocas, em {p} paradas.", {
              n: restantes,
              p: partida.paradasParaTrocar(lado),
            })
          : t("Sem trocas disponíveis.")}
      </p>
      {esperando.map(([s, e]) => (
        <p
          key={s}
          className="flex flex-wrap items-center gap-3 rounded-sm bg-canarinho/15 px-3 py-1.5 text-sm font-bold text-canarinho"
        >
          {t("{entra} entra no lugar de {sai} na próxima bola parada.", {
            entra: nome(e),
            sai: nome(s),
          })}
          <Botao
            onClick={() => {
              partida.desistirDaTroca(lado, s);
              onMudou();
            }}
          >
            {t("Desistir")}
          </Botao>
        </p>
      ))}
      <div className="grid grid-cols-2 gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-placar text-lg font-bold">{t("Em campo")}</h3>
          {emCampo.map((id, i) =>
            id ? (
              <Linha
                key={id}
                escolhido={sai === id}
                onClick={() => setSai(sai === id ? null : id)}
                numero={numeros.get(id)}
                nome={nome(id)}
                detalhe={NOME_POSICAO_CAMPO[partida.papeis(lado)[i]!.posicao]}
                condicao={condicoes[i] ?? 0}
                nota={notas.get(id)}
                machucado={machucados.includes(id)}
                desligado={restantes <= 0 || esperando.some(([s]) => s === id)}
              />
            ) : null,
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-placar text-lg font-bold">
            {sai ? t("Quem entra no lugar de {nome}", { nome: nome(sai) }) : t("No banco")}
          </h3>
          {banco.map(({ j, nota }) => (
            <Linha
              key={j.id}
              escolhido={false}
              onClick={() => {
                if (sai && partida.substituir(lado, sai, j.id)) {
                  setSai(null);
                  onMudou();
                }
              }}
              numero={numeros.get(j.id)}
              nome={j.nome}
              detalhe={
                sai
                  ? t("{posicao}, {forca} na vaga", {
                      posicao: NOME_POSICAO[j.posicao],
                      forca: Math.round(nota),
                    })
                  : NOME_POSICAO[j.posicao]
              }
              condicao={j.condicao ?? 100}
              desligado={!sai || restantes <= 0}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
