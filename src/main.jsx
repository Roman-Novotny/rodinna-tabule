import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

// Service worker = instalace na plochu + push notifikace
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js");
}

createRoot(document.getElementById("root")).render(<App />);
