import { Container, Graphics, Text } from "pixi.js";
import { GAME_CONFIG } from "../config/gameConfig";
import { ReelController } from "./reels/ReelController";
import { ControlPanel } from "./ui/ControlPanel";
import { OverlayPages } from "./ui/OverlayPages";
import { WinDisplay } from "./ui/WinDisplay";
import { TextureLibrary } from "../lib/assets/TextureLibrary";
import { SpineLibrary } from "../lib/assets/SpineLibrary";
import { SoundLibrary } from "../lib/audio/SoundLibrary";
import { gameApi } from "../services/gameApi";

export class SlotGame {
  constructor(app) {
    this.app = app;
    this.config = GAME_CONFIG;
    this.state = "idle";
    this.bet = this.config.bets[0];
    this.totalWin = 0;
    this.autoSpinRemaining = 0;
    this.autoSpinActive = false;
    this.balance = 0;
    this.backendReady = false;
    this.baseWidth = 1280;
    this.baseHeight = 720;

    this.root = new Container();
    this.root.label = "SlotGameRoot";
    this.root.name = "SlotGameRoot";
    this.app.stage.addChild(this.root);
    this.world = new Container();
    this.world.label = "GameWorld";
    this.world.name = "GameWorld";
    this.root.addChild(this.world);

    this.textureLibrary = new TextureLibrary(this.app.renderer);
    this.spineLibrary = new SpineLibrary();
    this.soundLibrary = new SoundLibrary();

    this.#drawBackground();
    this.#buildGameObjects();
    this.#layout();
    this.#initFromBackend();

    this.app.ticker.add((ticker) => this.update(ticker.deltaTime));
  }

  #drawBackground() {
    const bg = new Graphics()
      .rect(0, 0, this.app.screen.width, this.app.screen.height)
      .fill({ color: 0x0d1020, alpha: 0 });
    bg.label = "GameBackground";
    bg.name = "GameBackground";
    this.root.addChild(bg);
    this.bg = bg;
  }

  #buildGameObjects() {
    this.reelController = new ReelController({
      config: this.config,
      textureLibrary: this.textureLibrary
    });
    this.reelController.onSpinComplete = (winData) => this.#onSpinComplete(winData);
    this.world.addChild(this.reelController.container);

    this.winDisplay = new WinDisplay({ config: this.config });
    this.world.addChild(this.winDisplay.container);

    this.controlPanel = new ControlPanel({
      config: this.config,
      onAction: (type, payload) => this.#handleControl(type, payload)
    });
    this.world.addChild(this.controlPanel.container);

    this.overlayPages = new OverlayPages({
      width: this.app.screen.width,
      height: this.app.screen.height
    });
    this.overlayPages.onOpen = () => {
      this.state = "idle";
    };
    this.world.addChild(this.overlayPages.container);

    const spinePreview = this.spineLibrary.create("foreground_fx");
    spinePreview.label = "SpinePreview_foreground_fx";
    spinePreview.name = "SpinePreview_foreground_fx";
    spinePreview.x = 25;
    spinePreview.y = 24;
    this.world.addChild(spinePreview);

    this.statusText = new Text({
      text: "State: idle",
      style: { fill: 0xb9c8f5, fontSize: 20 }
    });
    this.statusText.label = "StatusText";
    this.statusText.name = "StatusText";
    this.world.addChild(this.statusText);
  }

  async #initFromBackend() {
    try {
      const initData = await gameApi.init();
      this.balance = Number(initData.balance ?? 0);
      this.backendReady = true;
    } catch (_error) {
      this.backendReady = false;
    }
  }

  #layout() {
    this.reelController.container.x = 350;
    this.reelController.container.y = 120;

    this.winDisplay.container.x = 350;
    this.winDisplay.container.y = 40;

    // Position control panel at bottom-left
    this.controlPanel.container.x = 24;
    this.controlPanel.container.y = this.baseHeight - 130;

    // Position spin/stop button on the right side of the reels
    // Reels are at x=350, width is approximately 3 * 140 + spacing = ~450, so right edge is around x=800
    // Place button at x=850 (50px from reels), centered vertically with reels
    const reelCenterY = 120 + (3 * 140) / 2; // 120 + 210 = 330
    this.controlPanel.spinStopContainer.x = 900;
    this.controlPanel.spinStopContainer.y = -120; // Offset by button radius

    this.statusText.x = 25;
    this.statusText.y = this.baseHeight - 36;
  }

  resize({ width = this.app.screen.width, height = this.app.screen.height, mode = "desktop" } = {}) {
    this.bg.clear().rect(0, 0, width, height).fill({ color: 0x0d1020, alpha: 0 });
    this.#layout();

    const fitScale = Math.min(width / this.baseWidth, height / this.baseHeight);
    const worldScale = mode === "desktop" ? 1 : fitScale;
    this.world.scale.set(worldScale);
    this.world.x = Math.round((width - this.baseWidth * worldScale) / 2);
    this.world.y = Math.round((height - this.baseHeight * worldScale) / 2);
  }

  #handleControl(type, payload = {}) {
    if (this.overlayPages.isOpen() && !["openPaytable", "openRules", "openSettings", "openHistory"].includes(type)) {
      return;
    }

    this.soundLibrary.play("buttonClick");

    if (type === "spin") this.#startSingleSpin();
    if (type === "stop") this.#stopSpin();
    if (type === "autospin") this.#startAutoSpin(payload.count || this.config.autoSpinOptions[0]);
    if (type === "betChange") this.bet = payload.bet;
    if (type === "openPaytable") this.#openPaytable();
    if (type === "openRules") this.#openRules();
    if (type === "openSettings") this.overlayPages.open("settings");
    if (type === "openHistory") this.#openHistory();
  }

  /**
   * Update the spin/stop button visibility based on spinning state
   */
  #updateSpinButton() {
    const isSpinning = this.state === "spinning" || this.state === "autoSpinning";
    this.controlPanel.setSpinning(isSpinning);
  }

  async #startSingleSpin() {
    if (this.state === "spinning") return;
    this.overlayPages.close();
    this.state = "spinning";
    this.#updateSpinButton(); // Show STOP button
    this.winDisplay.clearHighlights();
    this.reelController.startSpin();
    this.soundLibrary.play("spinStart");

    try {
      const response = await gameApi.spin({ bet: this.bet });
      
      // Handle both local format and raw Aura API format
      // Aura API returns: matrix (flat array), winAmount, winLines, endingBalance
      // Local format returns: matrix (2D array), totalWin, lineWins, balanceAfter
      
      // Parse balance - Aura uses endingBalance, local uses balanceAfter
      this.balance = Number(response.endingBalance ?? response.balanceAfter ?? this.balance);
      
      // Convert Aura's flat matrix to 2D if needed, and convert symbol indices to symbols
      // Aura returns numbers (0-5) representing symbol indices
      // Our game expects symbol names: ["A", "B", "C", "D", "E", "WILD"]
      const symbolMap = this.config.symbols; // ["A", "B", "C", "D", "E", "WILD"]
      
      let matrix2D = response.matrix;
      if (Array.isArray(response.matrix) && response.matrix.length === 9 && !Array.isArray(response.matrix[0])) {
        // Aura returns flat array of symbol indices, convert to 2D column-based matrix with symbol names
        // Aura matrix: [col0row0, col1row0, col2row0, col0row1, col1row1, col2row1, col0row2, col1row2, col2row2]
        matrix2D = [
          [symbolMap[response.matrix[0]] ?? "A", symbolMap[response.matrix[3]] ?? "A", symbolMap[response.matrix[6]] ?? "A"],
          [symbolMap[response.matrix[1]] ?? "A", symbolMap[response.matrix[4]] ?? "A", symbolMap[response.matrix[7]] ?? "A"],
          [symbolMap[response.matrix[2]] ?? "A", symbolMap[response.matrix[5]] ?? "A", symbolMap[response.matrix[8]] ?? "A"]
        ];
      } else if (Array.isArray(response.matrix) && response.matrix.length === 3 && Array.isArray(response.matrix[0])) {
        // If already 2D but contains numbers, convert to symbols
        matrix2D = response.matrix.map(row => 
          row.map(symbolIndex => symbolMap[symbolIndex] ?? "A")
        );
      }
      
      // Parse win amount - Aura uses winAmount, local uses totalWin
      const totalWin = Number(response.winAmount ?? response.totalWin ?? 0);
      
      // Parse line wins - Aura uses winLines, local uses lineWins
      const lineWins = response.winLines ?? response.lineWins ?? [];
      
      this.reelController.setSpinResult(matrix2D, {
        totalWin: totalWin,
        lineWins: lineWins
      });
    } catch (_error) {
      // Fallback to local reel math when backend is unavailable.
    }

    this.reelController.stopSpin();
  }

  #stopSpin() {
    if (this.state !== "spinning") return;
    // Pass true for immediate stop when user clicks STOP button
    this.reelController.stopSpin(true);
    this.#updateSpinButton(); // Show SPIN button
  }

  #startAutoSpin(count) {
    if (this.state === "spinning" || this.state === "autoSpinning") return;
    this.autoSpinRemaining = count;
    this.autoSpinActive = true;
    this.state = "autoSpinning";
    this.controlPanel.updateAutoSpinDisplay(this.autoSpinRemaining, true);
    this.#runAutoSpinTick();
  }

  #runAutoSpinTick() {
    if (this.autoSpinRemaining <= 0 || this.state === "spinning") return;
    this.autoSpinRemaining -= 1;
    this.controlPanel.updateAutoSpinDisplay(this.autoSpinRemaining, true);
    this.#startSingleSpin();
  }

  #onSpinComplete(winData) {
    const spinWin = winData.totalWin;
    this.totalWin += spinWin;
    this.winDisplay.updateTotals(this.totalWin, spinWin);
    this.winDisplay.showWinningRows(winData.lineWins.map((w) => w.row));
    this.soundLibrary.play(spinWin > 0 ? "win" : "reelStop");

    // Update spin button visibility
    this.#updateSpinButton();

    if (this.autoSpinActive) {
      if (this.autoSpinRemaining > 0) {
        // Wait for win display to be fully visible before starting next spin
        setTimeout(() => this.#runAutoSpinTick(), this.config.winDisplayMs);
      } else {
        this.autoSpinActive = false;
        this.state = "idle";
        this.#updateSpinButton(); // Ensure SPIN button is shown
        this.controlPanel.updateAutoSpinDisplay(0, false); // Hide auto spin display
      }
      return;
    }

    this.state = "idle";
    this.#updateSpinButton(); // Show SPIN button
  }

  async #openPaytable() {
    try {
      const response = await gameApi.paytable();
      const lines = Object.entries(response.paytable || {}).map(([symbol, payouts]) => {
        const amount = payouts[3] ?? 0;
        return `${symbol} ${symbol} ${symbol} = x${amount}`;
      });
      this.overlayPages.setContent("paytable", `${lines.join("\n")}\n\nWins are multiplied by current bet.`);
    } catch (_error) {
      // Keep default local text if backend is not available.
    }
    this.overlayPages.open("paytable");
  }

  async #openRules() {
    try {
      const response = await gameApi.rules();
      const content = (response.rules || []).map((rule, index) => `${index + 1}) ${rule}`).join("\n");
      if (content) this.overlayPages.setContent("rules", content);
    } catch (_error) {
      // Keep default local text if backend is not available.
    }
    this.overlayPages.open("rules");
  }

  async #openHistory() {
    try {
      const response = await gameApi.history(15);
      const entries = (response.entries || []).slice(0, 15);
      const content =
        entries.length === 0
          ? "No spin history yet."
          : entries
              .map((entry, idx) => `#${idx + 1} Bet:${entry.bet} Win:${entry.totalWin} Balance:${entry.balanceAfter}`)
              .join("\n");
      this.overlayPages.setContent("history", content);
    } catch (_error) {
      this.overlayPages.setContent("history", "Unable to load backend history.");
    }
    this.overlayPages.open("history");
  }

  update(deltaFrames) {
    this.reelController.update(deltaFrames);
    if (this.state !== "spinning" && this.state !== "autoSpinning" && this.reelController.isSpinning) {
      this.state = "spinning";
    }
    this.statusText.text = `State: ${this.state} | Bet: ${this.bet} | Balance: ${this.balance} | API: ${
      this.backendReady ? "connected" : "offline"
    } | Auto Left: ${this.autoSpinRemaining}`;
  }
}
