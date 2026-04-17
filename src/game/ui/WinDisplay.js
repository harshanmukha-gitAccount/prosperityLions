import { Container, Graphics, Text } from "pixi.js";

export class WinDisplay {
  constructor({ config }) {
    this.config = config;
    this.container = new Container();
    this.container.label = "WinDisplayContainer";
    this.container.name = "WinDisplayContainer";
    this.totalWinText = new Text({
      text: "Total Win: 0",
      style: { fill: 0xffdd5f, fontSize: 36, fontWeight: "bold" }
    });
    this.totalWinText.label = "TotalWinText";
    this.totalWinText.name = "TotalWinText";
    this.lastWinText = new Text({
      text: "Last Win: 0",
      style: { fill: 0xffffff, fontSize: 24 }
    });
    this.lastWinText.label = "LastWinText";
    this.lastWinText.name = "LastWinText";
    this.lastWinText.y = 42;
    this.container.addChild(this.totalWinText, this.lastWinText);
    this.highlightLayer = new Container();
    this.highlightLayer.label = "WinHighlightLayer";
    this.highlightLayer.name = "WinHighlightLayer";
    this.container.addChild(this.highlightLayer);
  }

  updateTotals(totalWin, spinWin) {
    this.totalWinText.text = `Total Win: ${totalWin}`;
    this.lastWinText.text = `Last Win: ${spinWin}`;
  }

  clearHighlights() {
    this.highlightLayer.removeChildren();
  }

  showWinningRows(rows) {
    this.clearHighlights();
    const rowHeight = this.config.symbolSize;
    const reelW = this.config.symbolSize + this.config.reelSpacing * 2;
    const boardW = this.config.reelCols * (reelW + this.config.reelSpacing) - this.config.reelSpacing;

    for (const row of rows) {
      const y = this.config.reelSpacing + row * rowHeight;
      const rect = new Graphics()
        .roundRect(0, y, boardW, rowHeight, 8)
        .fill({ color: 0xf4dc77, alpha: 0.15 })
        .stroke({ width: 3, color: 0xf4dc77 });
      this.highlightLayer.addChild(rect);
    }
  }
}
