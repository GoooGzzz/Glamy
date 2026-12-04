import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AdminDashboard from "./components/AdminDashboard";
import "./styles.css";
import "./glamy-premium.css";
import "./admin.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {window.location.pathname.replace(/\/$/, "") === "/admin" ? <AdminDashboard /> : <App />}
  </React.StrictMode>,
);