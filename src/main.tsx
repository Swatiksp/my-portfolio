
  import { createRoot } from "react-dom/client";
  import "./app/lib/theme";
import App from "./app/App.tsx";
  import "./styles/index.css";
import { startFxGuard } from "./app/lib/fxGuard";

startFxGuard();

  createRoot(document.getElementById("root")!).render(<App />);
  