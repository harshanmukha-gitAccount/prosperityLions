import { Container } from "pixi.js";
import { ReelView } from "./ReelView";

export class ReelController {
  constructor({ config, textureLibrary }) {
    this.config = config;
    this.textureLibrary = textureLibrary;
    this.container = new Container();
    this.container.label = "ReelControllerContainer";
    this.container.name = "ReelControllerContainer";
    this.reels = [];
    this.isSpinning = false;
    this.onSpinComplete = null;
    this.seed = 1337;
    this.currentMatrix = [];
    this.forcedWinData = null;

    for (let col = 0; col < config.reelCols; col += 1) {
      const reel = new ReelView({
        index: col,
        rows: config.reelRows,
        symbolSize: config.symbolSize,
        reelSpacing: config.reelSpacing,
        symbols: config.symbols,
        textureLibrary: this.textureLibrary
      });
      reel.container.label = `Reel_${col}`;
      reel.container.name = `Reel_${col}`;
      reel.container.x = col * (config.symbolSize + config.reelSpacing * 2 + config.reelSpacing);
      this.container.addChild(reel.container);
      this.reels.push(reel);
    }
    this.#resetBoard();
  }

  #random() {
    this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }

  #pickSymbol() {
    const idx = Math.floor(this.#random() * this.config.symbols.length);
    return this.config.symbols[idx];
  }

  #resetBoard() {
    const matrix = [];
    for (let c = 0; c < this.config.reelCols; c += 1) {
      const colSymbols = [];
      for (let r = 0; r < this.config.reelRows; r += 1) {
        colSymbols.push(this.#pickSymbol());
      }
      matrix.push(colSymbols);
      this.reels[c].setSymbols(colSymbols);
    }
    this.currentMatrix = matrix;
  }

  startSpin(targetMatrix = null, forcedWinData = null) {
    if (this.isSpinning) return;
    this.isSpinning = true;
    this.targetMatrix = targetMatrix ?? this.#buildResultMatrix();
    this.forcedWinData = forcedWinData;
    this.reels.forEach((reel) => reel.startSpin(this.config.reelSpinSpeed));
  }

  setSpinResult(targetMatrix, forcedWinData = null) {
    this.targetMatrix = targetMatrix;
    this.forcedWinData = forcedWinData;
  }

  stopSpin(immediate = false) {
    if (!this.isSpinning) return;
    this.reels.forEach((reel, index) => {
      // If immediate, stop all reels at once with 0 delay
      // Otherwise, use cascading delay for natural stop
      const delay = immediate ? 0 : 30 + index * 20;
      reel.requestStop(this.targetMatrix[index], delay);
    });
  }

  update(deltaFrames) {
    if (!this.isSpinning) return;
    let stoppedCount = 0;
    for (const reel of this.reels) {
      reel.update(deltaFrames);
      if (!reel.spinning) stoppedCount += 1;
    }

    if (stoppedCount === this.reels.length) {
      this.isSpinning = false;
      this.currentMatrix = this.targetMatrix;
      const winData = this.forcedWinData ?? this.evaluateWin(this.currentMatrix);
      this.forcedWinData = null;
      if (this.onSpinComplete) this.onSpinComplete(winData, this.currentMatrix);
    }
  }

  #buildResultMatrix() {
    const matrix = [];
    for (let col = 0; col < this.config.reelCols; col += 1) {
      const symbols = [];
      for (let row = 0; row < this.config.reelRows; row += 1) {
        symbols.push(this.#pickSymbol());
      }
      matrix.push(symbols);
    }
    return matrix;
  }

  evaluateWin(matrix, bet = 1) {
    let totalWin = 0;
    const lineWins = [];

    for (let row = 0; row < this.config.reelRows; row += 1) {
      const line = matrix.map((col) => col[row]);
      const base = line.find((s) => s !== "WILD") || "WILD";
      const isMatch = line.every((s) => s === base || s === "WILD" || base === "WILD");
      if (!isMatch) continue;
      const pay = this.config.paytable[base]?.[3] ?? 0;
      if (pay <= 0) continue;

      const amount = pay * bet;
      totalWin += amount;
      lineWins.push({ row, symbol: base, amount });
    }

    return { totalWin, lineWins };
  }
}
