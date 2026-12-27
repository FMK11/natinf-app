import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { garderHorsLigne } from "./lib/data";
import "./lib/installation";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  if (!navigator.serviceWorker.controller)
    navigator.serviceWorker.addEventListener("controllerchange", () => { garderHorsLigne().catch(() => {}); }, { once: true });
  navigator.serviceWorker.register("./sw.js").catch(() => {}); // sans lui, l'app marche en ligne seulement
}

ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
