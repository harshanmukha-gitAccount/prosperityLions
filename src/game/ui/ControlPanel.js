import { Container, Graphics, Text } from "pixi.js";

function createButton(label, width = 120, height = 48) {
  const button = new Container();
  button.label = `Button_${label}`;
  button.name = `Button_${label}`;
  const bg = new Graphics().roundRect(0, 0, width, height, 10).fill(0x2c3f68);
  bg.label = `ButtonBg_${label}`;
  bg.name = `ButtonBg_${label}`;
  bg.stroke({ width: 2, color: 0x95a8d8, alpha: 0.8 });
  const txt = new Text({
    text: label,
    style: { fill: 0xffffff, fontSize: 18, fontWeight: "bold" }
  });
  txt.anchor.set(0.5);
  txt.x = width / 2;
  txt.y = height / 2;

  button.eventMode = "static";
  button.cursor = "pointer";
  button.addChild(bg, txt);
  button.setLabel = (next) => {
    txt.text = next;
  };
  return button;
}

/**
 * Creates a circular button with a label centered inside
 * @param {string} label - The text to display on the button
 * @param {number} radius - The radius of the circle (default: 40)
 * @returns {Container} - The button container
 */
function createCircularButton(label, radius = 40) {
  const button = new Container();
  button.label = `CircularButton_${label}`;
  button.name = `CircularButton_${label}`;

  // Create circular background with gradient effect
  const bg = new Graphics();
  bg.circle(radius, radius, radius).fill({ color: 0x2c3f68 });
  bg.circle(radius, radius, radius).stroke({ width: 3, color: 0x95a8d8, alpha: 0.9 });
  bg.label = `CircularButtonBg_${label}`;
  bg.name = `CircularButtonBg_${label}`;

  // Create text label
  const txt = new Text({
    text: label,
    style: { fill: 0xffffff, fontSize: 14, fontWeight: "bold" }
  });
  txt.anchor.set(0.5);
  txt.x = radius;
  txt.y = radius;

  // Add hover/press effects
  button.eventMode = "static";
  button.cursor = "pointer";
  button.addChild(bg, txt);

  // Store reference to background for visual feedback
  button.bg = bg;
  button.txt = txt;

  // Add visual feedback on pointer events
  button.on("pointerdown", () => {
    bg.clear();
    bg.circle(radius, radius, radius).fill({ color: 0x1a2a4a });
    bg.circle(radius, radius, radius).stroke({ width: 3, color: 0x95a8d8, alpha: 1 });
  });

  button.on("pointerup", () => {
    bg.clear();
    bg.circle(radius, radius, radius).fill({ color: 0x2c3f68 });
    bg.circle(radius, radius, radius).stroke({ width: 3, color: 0x95a8d8, alpha: 0.9 });
  });

  button.on("pointerupoutside", () => {
    bg.clear();
    bg.circle(radius, radius, radius).fill({ color: 0x2c3f68 });
    bg.circle(radius, radius, radius).stroke({ width: 3, color: 0x95a8d8, alpha: 0.9 });
  });

  button.on("pointerover", () => {
    bg.clear();
    bg.circle(radius, radius, radius).fill({ color: 0x3a4f7a });
    bg.circle(radius, radius, radius).stroke({ width: 3, color: 0xb5c8f8, alpha: 1 });
  });

  button.on("pointerout", () => {
    bg.clear();
    bg.circle(radius, radius, radius).fill({ color: 0x2c3f68 });
    bg.circle(radius, radius, radius).stroke({ width: 3, color: 0x95a8d8, alpha: 0.9 });
  });

  return button;
}

export class ControlPanel {
  constructor({ config, onAction }) {
    this.config = config;
    this.onAction = onAction;
    this.container = new Container();
    this.container.label = "ControlPanelContainer";
    this.container.name = "ControlPanelContainer";
    this.selectedAutoSpins = config.autoSpinOptions[0];
    this.betIndex = 0;
    this.isSpinning = false;
    this.autoSpinActive = false;
    this.autoSpinRemaining = 0;

    // Circular spin/stop buttons (toggle behavior)
    this.spinBtn = createCircularButton("SPIN", 40);
    this.stopBtn = createCircularButton("STOP", 40);
    this.stopBtn.visible = false; // Initially hidden

    // Other control buttons (rectangular)
    this.autoBtn = createButton("AUTOSPIN");
    this.autoCountBtn = createButton(`${this.selectedAutoSpins}`, 88);
    this.betMinusBtn = createButton("-", 44);
    this.betPlusBtn = createButton("+", 44);
    this.settingsBtn = createButton("SETTINGS", 140);
    this.historyBtn = createButton("HISTORY", 130);
    this.paytableBtn = createButton("PAYTABLE", 130);
    this.rulesBtn = createButton("RULES", 100);

    this.betText = new Text({
      text: `Bet: ${this.currentBet}`,
      style: { fill: 0xffffff, fontSize: 20, fontWeight: "bold" }
    });
    this.betText.label = "BetText";
    this.betText.name = "BetText";
    this.betText.y = 55;

    // Auto spin remaining display
    this.autoSpinText = new Text({
      text: "",
      style: { fill: 0xffffff, fontSize: 18, fontWeight: "bold" }
    });
    this.autoSpinText.label = "AutoSpinText";
    this.autoSpinText.name = "AutoSpinText";
    this.autoSpinText.y = 80;
    this.autoSpinText.visible = false;

    // Auto spin selection popup
    this.autoSpinPopup = this.#createAutoSpinPopup();
    this.container.addChild(this.autoSpinPopup);

    this.#layout();
    this.#bindEvents();
  }

  #createAutoSpinPopup() {
    const popup = new Container();
    popup.label = "AutoSpinPopup";
    popup.name = "AutoSpinPopup";
    popup.visible = false;

    // Background blocker
    const blocker = new Graphics().rect(0, 0, 1280, 720).fill({ color: 0x000000, alpha: 0.55 });
    blocker.eventMode = "static";
    blocker.on("pointertap", () => {
      popup.visible = false;
    });

    // Panel - positioned at top like rules page
    const panel = new Graphics().roundRect(0, 0, 400, 300, 16).fill(0x17223d);
    panel.stroke({ width: 3, color: 0x5f76ab });
    panel.x = (1280 - panel.width) / 2;
    panel.y = 50; // Position at top, similar to rules page

    // Title
    const title = new Text({
      text: "Select Auto Spins",
      style: { fill: 0xffffff, fontSize: 28, fontWeight: "bold" }
    });
    title.x = panel.x + 24;
    title.y = panel.y + 24;

    // Create buttons for each auto spin option
    const options = this.config.autoSpinOptions;
    const buttonWidth = 100;
    const buttonHeight = 50;
    const startX = panel.x + (panel.width - (options.length * (buttonWidth + 15) - 15)) / 2;
    const buttonY = panel.y + 100;

    options.forEach((count, index) => {
      const btn = createButton(`${count}`, buttonWidth, buttonHeight);
      btn.x = startX + index * (buttonWidth + 15);
      btn.y = buttonY;
      btn.on("pointertap", () => {
        this.selectedAutoSpins = count;
        this.autoCountBtn.setLabel(`${count}`);
        popup.visible = false;
        this.onAction("autospin", { count: count });
      });
      popup.addChild(btn);
    });

    popup.addChild(blocker, panel, title);
    return popup;
  }

  get currentBet() {
    return this.config.bets[this.betIndex];
  }

  /**
   * Toggle the spin/stop button visibility based on spinning state
   * @param {boolean} spinning - Whether the reels are currently spinning
   */
  setSpinning(spinning) {
    this.isSpinning = spinning;
    this.spinBtn.visible = !spinning;
    this.stopBtn.visible = spinning;
  }

  /**
   * Update auto spin display with remaining count
   * @param {number} remaining - Number of auto spins remaining
   * @param {boolean} active - Whether auto spin is currently active
   */
  updateAutoSpinDisplay(remaining, active) {
    this.autoSpinActive = active;
    this.autoSpinRemaining = remaining;
    
    if (active && remaining > 0) {
      this.autoSpinText.text = `Spins: ${remaining}`;
      this.autoSpinText.style.fill = 0xffffff;
      this.autoSpinText.visible = true;
    } else {
      this.autoSpinText.visible = false;
    }
  }

  #layout() {
    // Position circular spin/stop button at bottom-right
    const spinStopContainer = new Container();
    spinStopContainer.label = "SpinStopContainer";
    spinStopContainer.name = "SpinStopContainer";
    spinStopContainer.addChild(this.spinBtn);
    spinStopContainer.addChild(this.stopBtn);
    // Center the button within its container
    this.spinBtn.x = 0;
    this.spinBtn.y = 0;
    this.stopBtn.x = 0;
    this.stopBtn.y = 0;

    // Layout other buttons in a row
    const row = [
      this.autoBtn,
      this.autoCountBtn,
      this.betMinusBtn,
      this.betPlusBtn,
      this.settingsBtn,
      this.historyBtn,
      this.paytableBtn,
      this.rulesBtn
    ];
    let x = 0;
    for (const item of row) {
      item.x = x;
      this.container.addChild(item);
      x += item.width + 10;
    }
    this.container.addChild(this.betText);
    this.container.addChild(this.autoSpinText);

    // Add spin/stop container at the end (will be positioned at bottom-right)
    this.container.addChild(spinStopContainer);
    this.spinStopContainer = spinStopContainer;
  }

  #bindEvents() {
    this.spinBtn.on("pointertap", () => this.onAction("spin"));
    this.stopBtn.on("pointertap", () => this.onAction("stop"));
    this.autoBtn.on("pointertap", () => {
      // Show auto spin selection popup instead of directly starting
      this.autoSpinPopup.visible = true;
    });

    this.autoCountBtn.on("pointertap", () => {
      const idx = this.config.autoSpinOptions.indexOf(this.selectedAutoSpins);
      const next = (idx + 1) % this.config.autoSpinOptions.length;
      this.selectedAutoSpins = this.config.autoSpinOptions[next];
      this.autoCountBtn.setLabel(`${this.selectedAutoSpins}`);
    });

    this.betMinusBtn.on("pointertap", () => {
      this.betIndex = Math.max(0, this.betIndex - 1);
      this.betText.text = `Bet: ${this.currentBet}`;
      this.onAction("betChange", { bet: this.currentBet });
    });
    this.betPlusBtn.on("pointertap", () => {
      this.betIndex = Math.min(this.config.bets.length - 1, this.betIndex + 1);
      this.betText.text = `Bet: ${this.currentBet}`;
      this.onAction("betChange", { bet: this.currentBet });
    });

    this.settingsBtn.on("pointertap", () => this.onAction("openSettings"));
    this.historyBtn.on("pointertap", () => this.onAction("openHistory"));
    this.paytableBtn.on("pointertap", () => this.onAction("openPaytable"));
    this.rulesBtn.on("pointertap", () => this.onAction("openRules"));
  }
}
