import * as PIXI from "pixi.js";
import { SlotGame } from "./game/SlotGame";
import { initDebugOverlay } from "./game/debug/DebugOverlay";

const DESKTOP_WIDTH = 1280;
const DESKTOP_HEIGHT = 720;
const DESKTOP_SAFE_GAP = 24;

function getViewMode() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isMobileLike = Math.min(w, h) <= 900;
  if (!isMobileLike) return "desktop";
  return w >= h ? "landscape" : "portrait";
}

function applyPageBackground(mode) {
  const bgLayer = document.getElementById("bg-layer");
  const app = document.getElementById("app");
  document.body.classList.remove("desktop-mode", "landscape-mode", "portrait-mode");
  document.body.classList.add(`${mode}-mode`);

  if (mode === "desktop") {
    bgLayer.style.display = "block";
    bgLayer.style.backgroundImage = "url('/bg-desktop.svg')";
    app.style.backgroundImage = "url('/bg-desktop.svg')";
  } else if (mode === "portrait") {
    bgLayer.style.display = "none";
    app.style.backgroundImage = "url('/bg-portrait.svg')";
  } else {
    bgLayer.style.display = "none";
    app.style.backgroundImage = "url('/bg-desktop.svg')";
  }
}

function resizeAppAndCanvas(app, game) {
  const mode = getViewMode();
  applyPageBackground(mode);

  const appHost = document.getElementById("app");
  if (mode === "desktop") {
    app.renderer.resize(DESKTOP_WIDTH, DESKTOP_HEIGHT);
    const availableWidth = Math.max(320, window.innerWidth - DESKTOP_SAFE_GAP * 2);
    const availableHeight = Math.max(240, window.innerHeight - DESKTOP_SAFE_GAP * 2);
    const scale = Math.min(availableWidth / DESKTOP_WIDTH, availableHeight / DESKTOP_HEIGHT, 1);
    app.canvas.style.width = `${Math.round(DESKTOP_WIDTH * scale)}px`;
    app.canvas.style.height = `${Math.round(DESKTOP_HEIGHT * scale)}px`;
    game.resize({ width: DESKTOP_WIDTH, height: DESKTOP_HEIGHT, mode });
    appHost.style.width = `${Math.round(DESKTOP_WIDTH * scale)}px`;
    appHost.style.height = `${Math.round(DESKTOP_HEIGHT * scale)}px`;
  } else {
    app.renderer.resize(window.innerWidth, window.innerHeight);
    app.canvas.style.width = "100vw";
    app.canvas.style.height = "100vh";
    appHost.style.width = "100vw";
    appHost.style.height = "100vh";
    game.resize({ width: window.innerWidth, height: window.innerHeight, mode });
  }
}

async function bootstrap() {
  const app = new PIXI.Application();
  await app.init({
    backgroundAlpha: 0,
    antialias: true,
    width: DESKTOP_WIDTH,
    height: DESKTOP_HEIGHT
  });

  const mount = document.getElementById("app");
  mount.appendChild(app.canvas);

  const game = new SlotGame(app);
  
  // Initialize debug overlay for container highlighting
  initDebugOverlay(app, game);
  
  // Expose references so Pixi DevTools and console can inspect scene graph.
  window.PIXI = PIXI;
  window.__PIXI_APP__ = app;
  window.__SLOT_GAME__ = game;

  resizeAppAndCanvas(app, game);
  window.addEventListener("resize", () => resizeAppAndCanvas(app, game));
}

bootstrap();
