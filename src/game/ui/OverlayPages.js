import { Container, Graphics, Text } from "pixi.js";

function pageTemplate(title, content, width, height, onClose) {
  const root = new Container();
  root.label = `Page_${title}`;
  root.name = `Page_${title}`;
  root.visible = false;
  root.eventMode = "static";

  const blocker = new Graphics().rect(0, 0, width, height).fill({ color: 0x000000, alpha: 0.55 });
  blocker.label = `PageBlocker_${title}`;
  blocker.name = `PageBlocker_${title}`;
  blocker.on("pointertap", () => onClose());
  const panel = new Graphics().roundRect(0, 0, Math.min(700, width - 80), Math.min(500, height - 80), 16).fill(0x17223d);
  panel.label = `PagePanel_${title}`;
  panel.name = `PagePanel_${title}`;
  panel.stroke({ width: 3, color: 0x5f76ab });
  panel.x = (width - panel.width) / 2;
  panel.y = (height - panel.height) / 2;

  const heading = new Text({ text: title, style: { fill: 0xffffff, fontSize: 34, fontWeight: "bold" } });
  heading.label = `PageHeading_${title}`;
  heading.name = `PageHeading_${title}`;
  heading.x = panel.x + 24;
  heading.y = panel.y + 24;

  const body = new Text({
    text: content,
    style: { fill: 0xe6ecff, fontSize: 20, wordWrap: true, wordWrapWidth: panel.width - 50 }
  });
  body.label = `PageBody_${title}`;
  body.name = `PageBody_${title}`;
  body.x = panel.x + 24;
  body.y = panel.y + 86;

  const close = new Text({ text: "Close", style: { fill: 0xffd66b, fontSize: 24, fontWeight: "bold" } });
  close.label = `PageClose_${title}`;
  close.name = `PageClose_${title}`;
  close.eventMode = "static";
  close.cursor = "pointer";
  close.x = panel.x + panel.width - 88;
  close.y = panel.y + panel.height - 46;
  close.on("pointertap", () => onClose());

  root.addChild(blocker, panel, heading, body, close);
  root.setBody = (nextText) => {
    body.text = nextText;
  };
  return root;
}

export class OverlayPages {
  constructor({ width, height }) {
    this.container = new Container();
    this.container.label = "OverlayPagesContainer";
    this.container.name = "OverlayPagesContainer";
    this.current = null;
    this.onOpen = null;
    this.onClose = null;

    this.pages = {
      paytable: pageTemplate(
        "Paytable",
        "A A A = x25\nB B B = x18\nC C C = x12\nD D D = x8\nE E E = x5\nWILD WILD WILD = x40\n\nWins are multiplied by current bet.",
        width,
        height,
        () => this.close()
      ),
      rules: pageTemplate(
        "Rules",
        "1) Press SPIN to start reels.\n2) STOP interrupts and settles reels early.\n3) AUTOSPIN runs selected spin count.\n4) Horizontal 3-symbol lines award wins.\n5) WILD substitutes for all symbols.",
        width,
        height,
        () => this.close()
      ),
      settings: pageTemplate("Settings", "Sound and gameplay settings can be connected here.", width, height, () => this.close()),
      history: pageTemplate("History", "Recent results and balance history can be shown here.", width, height, () => this.close())
    };

    Object.values(this.pages).forEach((page) => this.container.addChild(page));
  }

  open(name) {
    this.close();
    if (!this.pages[name]) return;
    this.pages[name].visible = true;
    this.current = name;
    if (this.onOpen) this.onOpen(name);
  }

  close() {
    if (!this.current) return;
    this.pages[this.current].visible = false;
    this.current = null;
    if (this.onClose) this.onClose();
  }

  isOpen() {
    return this.current !== null;
  }

  setContent(name, text) {
    if (!this.pages[name] || typeof this.pages[name].setBody !== "function") return;
    this.pages[name].setBody(text);
  }
}
