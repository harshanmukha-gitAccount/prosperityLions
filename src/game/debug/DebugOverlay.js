import { Container, Graphics, TextStyle, Text } from "pixi.js";

/**
 * DebugOverlay - A debugging tool to highlight and inspect PixiJS containers
 * 
 * This overlay draws visual boundaries around selected containers to help
 * developers identify and inspect elements in the PixiJS scene graph.
 */
export class DebugOverlay {
  constructor(app) {
    this.app = app;
    this.container = new Container();
    this.container.label = "DebugOverlay";
    this.container.name = "DebugOverlay";
    this.container.zIndex = 9999;
    
    // Highlight graphics
    this.highlightGraphics = new Graphics();
    this.highlightGraphics.label = "DebugHighlight";
    this.highlightGraphics.name = "DebugHighlight";
    this.container.addChild(this.highlightGraphics);
    
    // Info text
    this.infoText = new Text({
      text: "",
      style: new TextStyle({
        fill: 0x00ff00,
        fontSize: 12,
        fontFamily: "monospace",
        backgroundColor: 0x000000,
        padding: 4
      })
    });
    this.infoText.label = "DebugInfoText";
    this.infoText.name = "DebugInfoText";
    this.infoText.visible = false;
    this.container.addChild(this.infoText);
    
    // Currently selected container
    this.selectedContainer = null;
    this.animationTime = 0;
    
    // Container registry for easy access
    this.registeredContainers = new Map();
    
    // Animation ticker
    this.app.ticker.add(() => this.update());
  }

  /**
   * Register a container for debugging
   * @param {string} name - Unique name for the container
   * @param {Container} container - The PixiJS container to register
   */
  register(name, container) {
    if (!container) return;
    
    // Store reference with metadata
    this.registeredContainers.set(name, {
      container,
      name,
      originalLabel: container.label || "",
      originalName: container.name || ""
    });
    
    // Ensure container has consistent labeling
    container.label = container.label || name;
    container.name = container.name || name;
  }

  /**
   * Select and highlight a container by name
   * @param {string} name - Name of the container to select
   */
  select(name) {
    // Clear previous selection
    this.clear();
    
    const registered = this.registeredContainers.get(name);
    if (!registered) {
      console.warn(`[DebugOverlay] Container "${name}" not found in registry`);
      console.log("Available containers:", Array.from(this.registeredContainers.keys()));
      return false;
    }
    
    this.selectedContainer = registered.container;
    this._drawHighlight();
    this._showInfo(registered);
    
    console.log(`[DebugOverlay] Selected: ${name}`, registered.container);
    return true;
  }

  /**
   * Select a container directly (without using registry)
   * @param {Container} container - The container to highlight
   * @param {string} name - Optional name for display
   */
  selectDirect(container, name = "Unknown") {
    this.clear();
    
    if (!container) {
      console.warn("[DebugOverlay] No container provided");
      return false;
    }
    
    this.selectedContainer = container;
    this._drawHighlight();
    
    const info = {
      container,
      name: name || container.label || container.name || "Unknown",
      originalLabel: container.label || "",
      originalName: container.name || ""
    };
    this._showInfo(info);
    
    console.log(`[DebugOverlay] Selected: ${info.name}`, container);
    return true;
  }

  /**
   * Clear the current selection and highlight
   */
  clear() {
    this.selectedContainer = null;
    this.highlightGraphics.clear();
    this.infoText.visible = false;
  }

  /**
   * List all registered containers
   */
  list() {
    console.group("DebugOverlay - Registered Containers");
    this.registeredContainers.forEach((info, name) => {
      console.log(`${name}:`, info.container);
    });
    console.groupEnd();
    return Array.from(this.registeredContainers.keys());
  }

  /**
   * Draw highlight around the selected container
   */
  _drawHighlight() {
    if (!this.selectedContainer) return;
    
    const container = this.selectedContainer;
    
    // Get container bounds
    const bounds = container.getBounds();
    
    if (bounds.width === 0 && bounds.height === 0) {
      console.warn("[DebugOverlay] Container has zero bounds:", container);
      return;
    }
    
    // Draw highlighted border with animation
    this.highlightGraphics.clear();
    
    // Outer glow
    this.highlightGraphics
      .rect(bounds.x - 4, bounds.y - 4, bounds.width + 8, bounds.height + 8)
      .stroke({ width: 2, color: 0x00ff00, alpha: 0.8 });
    
    // Inner line
    this.highlightGraphics
      .rect(bounds.x - 2, bounds.y - 2, bounds.width + 4, bounds.height + 4)
      .stroke({ width: 1, color: 0xffffff, alpha: 0.5 });
    
    // Corner markers
    const cornerSize = 8;
    const corners = [
      [bounds.x - 2, bounds.y - 2],
      [bounds.x + bounds.width - cornerSize + 2, bounds.y - 2],
      [bounds.x - 2, bounds.y + bounds.height - cornerSize + 2],
      [bounds.x + bounds.width - cornerSize + 2, bounds.y + bounds.height - cornerSize + 2]
    ];
    
    corners.forEach(([cx, cy]) => {
      this.highlightGraphics
            .rect(cx, cy, cornerSize, cornerSize)
            .fill({ color: 0x00ff00, alpha: 0.6 });
    });
  }

  /**
   * Show info text about the selected container
   */
  _showInfo(info) {
    if (!this.selectedContainer) return;
    
    const bounds = this.selectedContainer.getBounds();
    const containerName = info.name;
    const type = this.selectedContainer.constructor.name;
    const children = this.selectedContainer.children?.length || 0;
    
    this.infoText.text = `${containerName}\n${type} | ${Math.round(bounds.width)}x${Math.round(bounds.height)}\nChildren: ${children}`;
    
    // Position info text near the container
    this.infoText.x = bounds.x;
    this.infoText.y = bounds.y - this.infoText.height - 5;
    this.infoText.visible = true;
  }

  /**
   * Update animation
   */
  update() {
    if (!this.selectedContainer) return;
    
    this.animationTime += 0.05;
    
    // Pulse effect for corner markers
    const pulse = 0.6 + Math.sin(this.animationTime) * 0.4;
    
    // Redraw with updated alpha for pulse effect
    const container = this.selectedContainer;
    const bounds = container.getBounds();
    
    this.highlightGraphics.clear();
    
    // Outer glow with pulse
    this.highlightGraphics
      .rect(bounds.x - 4, bounds.y - 4, bounds.width + 8, bounds.height + 8)
      .stroke({ width: 2, color: 0x00ff00, alpha: pulse });
    
    // Inner line
    this.highlightGraphics
      .rect(bounds.x - 2, bounds.y - 2, bounds.width + 4, bounds.height + 4)
      .stroke({ width: 1, color: 0xffffff, alpha: 0.5 });
    
    // Corner markers with pulse
    const cornerSize = 8;
    const corners = [
      [bounds.x - 2, bounds.y - 2],
      [bounds.x + bounds.width - cornerSize + 2, bounds.y - 2],
      [bounds.x - 2, bounds.y + bounds.height - cornerSize + 2],
      [bounds.x + bounds.width - cornerSize + 2, bounds.y + bounds.height - cornerSize + 2]
    ];
    
    corners.forEach(([cx, cy]) => {
      this.highlightGraphics
            .rect(cx, cy, cornerSize, cornerSize)
            .fill({ color: 0x00ff00, alpha: pulse });
    });
  }

  /**
   * Get the overlay container to add to the stage
   */
  getContainer() {
    return this.container;
  }
}

// Create global instance and expose debugging functions
let debugOverlayInstance = null;

/**
 * Initialize the debug overlay system
 * @param {PIXI.Application} app - The PixiJS application instance
 * @param {SlotGame} game - The slot game instance
 */
export function initDebugOverlay(app, game) {
  if (debugOverlayInstance) {
    console.warn("[DebugOverlay] Already initialized");
    return debugOverlayInstance;
  }
  
  debugOverlayInstance = new DebugOverlay(app);
  app.stage.addChild(debugOverlayInstance.getContainer());
  
  // Register main game containers
  if (game) {
    debugOverlayInstance.register("SlotGameRoot", game.root);
    debugOverlayInstance.register("GameWorld", game.world);
    
    if (game.reelController) {
      debugOverlayInstance.register("ReelController", game.reelController.container);
    }
    
    if (game.winDisplay) {
      debugOverlayInstance.register("WinDisplay", game.winDisplay.container);
    }
    
    if (game.controlPanel) {
      debugOverlayInstance.register("ControlPanel", game.controlPanel.container);
    }
    
    if (game.overlayPages) {
      debugOverlayInstance.register("OverlayPages", game.overlayPages.container);
    }
    
    if (game.bg) {
      debugOverlayInstance.register("GameBackground", game.bg);
    }
    
    if (game.statusText) {
      debugOverlayInstance.register("StatusText", game.statusText);
    }
  }
  
  // Expose global functions
  window.selectPixiContainer = (name) => debugOverlayInstance.select(name);
  window.clearPixiSelection = () => debugOverlayInstance.clear();
  window.listPixiContainers = () => debugOverlayInstance.list();
  window.__DEBUG_OVERLAY__ = debugOverlayInstance;
  
  console.log("[DebugOverlay] Initialized. Use:");
  console.log("  selectPixiContainer(name) - Select a container");
  console.log("  clearPixiSelection() - Clear selection");
  console.log("  listPixiContainers() - List all containers");
  
  return debugOverlayInstance;
}