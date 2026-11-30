import { h, defineComponent, onMounted, onUnmounted, watch } from "vue";
import DefaultTheme from "vitepress/theme";
import { useRoute } from "vitepress";
import "./custom.css";
import "./landing.css";
import HomeLanding from "./components/HomeLanding.vue";
import BackToTop from "./components/BackToTop.vue";

// Mermaid diagrams render asynchronously, so use a delegated click handler
// that works regardless of when the SVG appears or how often it re-renders.
let zoomKeydownHandler: ((e: KeyboardEvent) => void) | null = null;

function closeDiagramZoom() {
  document.querySelector(".z-mermaid-zoom")?.remove();
  document.body.style.overflow = "";
  if (zoomKeydownHandler) {
    document.removeEventListener("keydown", zoomKeydownHandler);
    zoomKeydownHandler = null;
  }
}

function openDiagramZoom(svg: SVGSVGElement) {
  closeDiagramZoom();
  const overlay = document.createElement("div");
  overlay.className = "z-mermaid-zoom";

  const close = document.createElement("button");
  close.className = "z-mermaid-zoom-close";
  close.type = "button";
  close.setAttribute("aria-label", "Close diagram");
  close.textContent = "×";

  const canvas = document.createElement("div");
  canvas.className = "z-mermaid-zoom-canvas";
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute("width");
  clone.removeAttribute("height");
  clone.removeAttribute("style");
  canvas.appendChild(clone);

  close.addEventListener("click", closeDiagramZoom);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target === canvas) closeDiagramZoom();
  });

  overlay.appendChild(close);
  overlay.appendChild(canvas);
  document.body.appendChild(overlay);
  document.body.style.overflow = "hidden";
  zoomKeydownHandler = (e: KeyboardEvent) => {
    if (e.key === "Escape") closeDiagramZoom();
  };
  document.addEventListener("keydown", zoomKeydownHandler);
}

function onDiagramClick(e: MouseEvent) {
  if (window.getSelection()?.toString()) return;
  const target = e.target as Element | null;
  const host = target?.closest?.(".mermaid");
  if (!host) return;
  const svg = host.querySelector("svg");
  if (!svg) return;
  e.preventDefault();
  openDiagramZoom(svg as SVGSVGElement);
}

export default {
  extends: DefaultTheme,
  enhanceApp({ app }: { app: any }) {
    app.component("HomeLanding", HomeLanding);
  },
  Layout: defineComponent({
    setup() {
      const route = useRoute();
      const isHome = () => /^\/(?:0\.16|0\.15\.2)?\/?$/.test(route.path);
      const syncHome = () => {
        if (typeof document === "undefined") return;
        document.documentElement.classList.toggle("is-home", isHome());
      };
      syncHome();
      watch(() => route.path, syncHome);
      onMounted(() => {
        const el = document.querySelector(".VPNavBarTitle .title");
        const span = el && el.querySelector("span");
        if (span && span.textContent && span.textContent.endsWith(".") && !span.querySelector(".nav-dot")) {
          span.innerHTML = span.textContent.slice(0, -1) + '<span class="nav-dot">.</span>';
        }
        document.addEventListener("click", onDiagramClick);
      });
      onUnmounted(() => {
        document.removeEventListener("click", onDiagramClick);
        closeDiagramZoom();
      });
      return () =>
        h(DefaultTheme.Layout, {}, {
          "home-hero": () => h(HomeLanding),
          "home-features": () => null,
          "layout-bottom": () => h(BackToTop),
        });
    },
  }),
};
