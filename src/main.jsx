import { createRoot } from "react-dom/client";
import App from "./App.jsx";
// Písma přímo z npm (fungují i offline): Lora na nadpisy a čísla, DM Sans na text
import "@fontsource/lora/500.css";
import "@fontsource/lora/600.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "./styles.css";

// Service worker = instalace na plochu + push notifikace
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js");
}

createRoot(document.getElementById("root")).render(<App />);
