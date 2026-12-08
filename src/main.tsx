import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import "./styles/globals.css";
import Cursor from "./components/Cursor/Cursor";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Cursor />
    <App />
  </React.StrictMode>,
);
