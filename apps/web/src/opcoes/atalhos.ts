/**
 * Atalhos de teclado, como no Brasfoot (F2 salva, F3 opções, F4 jogos, F5 tabela...). A lista
 * aparece na tela Opções e no painel de ajuda (tecla ?).
 */
import { t } from "@newbras/textos";

export interface Atalho {
  tecla: string;
  oQue: string;
}

export const ATALHOS_DA_CARREIRA: readonly Atalho[] = [
  { tecla: "F2", oQue: t("Salvar o jogo agora") },
  { tecla: "F3", oQue: t("Opções") },
  { tecla: "F4", oQue: t("Jogos do seu time") },
  { tecla: "F5", oQue: t("Tabelas e competições") },
  { tecla: "F6", oQue: t("Finanças e estádio") },
  { tecla: "F7", oQue: t("Notícias (Início)") },
  { tecla: "F8", oQue: t("Mercado: procurar times e jogadores") },
  { tecla: "F9", oQue: t("Amistosos e excursões (Jogos)") },
  { tecla: "Ctrl+F", oQue: t("Finanças") },
  { tecla: "Ctrl+T", oQue: t("Calendário de jogos") },
  { tecla: t("1 a 9, 0 e P"), oQue: t("Trocar de aba") },
  { tecla: "?", oQue: t("Esta lista de atalhos") },
  { tecla: "Esc", oQue: t("Fechar a janela aberta") },
];

export const ATALHOS_DA_PARTIDA: readonly Atalho[] = [
  { tecla: t("Espaço ou Enter"), oQue: t("Pausar (para substituições e tática) e continuar") },
  { tecla: "F1", oQue: t("Velocidade lenta") },
  { tecla: "F2", oQue: t("Velocidade normal") },
  { tecla: "F3", oQue: t("Velocidade rápida") },
];
