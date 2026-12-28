import "leaflet/dist/leaflet.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { LanguageProvider } from "./i18n";
import { Dashboard } from "./pages/Dashboard";
import { Driver } from "./pages/Driver";
createRoot(document.getElementById("root")!).render(<LanguageProvider>{location.pathname.startsWith("/driver") ? <Driver /> : <Dashboard />}</LanguageProvider>);
