import "./styles.css";
import { prefetch } from "./data";

const RELOAD_KEY = "reloaded-at";

addEventListener("vite:preloadError", () => {
  if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < 60_000) return;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  location.reload();
});

prefetch(location.pathname, location.search);

const root = document.getElementById("root");
if (root) import("./app").then(({ mount }) => mount(root));
