// Polyfill for Node.js global in browser environment
if (typeof window !== 'undefined') {
  (window as any).global = window;
}

import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
