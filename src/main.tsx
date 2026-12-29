import "./styles.css";
import { prefetch } from "./data";
import { site } from "./site";

const RELOAD_KEY = "reloaded-at";

addEventListener("vite:preloadError", () => {
  if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < 60_000) return;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  location.reload();
});

const isDefaultHost = location.hostname.endsWith(".supatype.io");
if (isDefaultHost && location.origin !== site.url) {
  location.replace(site.url + location.pathname + location.search);
} else {
  prefetch(location.pathname, location.search);

  const root = document.getElementById("root");
  if (root) import("./app").then(({ mount }) => mount(root));
}
