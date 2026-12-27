import "./style.css";
import { mountApp } from "./app.ts";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  throw new Error("找不到应用根节点");
}

mountApp(root);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline cache is optional; the app still works online.
    });
  });
}
