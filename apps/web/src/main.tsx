import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { aplicarNoDocumento } from "./opcoes/preferencias";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Elemento #root não encontrado");

// Menos movimento escolhido nas Opções vale desde a primeira tela.
aplicarNoDocumento();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
