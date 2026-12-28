import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { garderHorsLigne } from "./lib/data";
import "./lib/installation";
import { surveiller } from "./lib/maj";

surveiller(() => { garderHorsLigne().catch(() => {}); });

ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
