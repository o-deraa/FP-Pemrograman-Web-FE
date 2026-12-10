import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ConfigErrorScreen } from "./components/ConfigErrorScreen";
import { ENV } from "./config/env";
import "./index.css";
import { AuthProvider } from "./features/auth/AuthProvider";

const root = createRoot(document.getElementById("root")!);
root.render(
  <React.StrictMode>
    {ENV.configError ? <ConfigErrorScreen message={ENV.configError} /> : <BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter>}
  </React.StrictMode>,
);
