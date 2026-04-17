import { Container, Graphics } from "pixi.js";

export class ReelView {
  constructor({ index, rows, symbolSize, reelSpacing, symbols, textureLibrary }) {
    this.index = index;
    this.rows = rows;
    this.symbolSize = symbolSize;
    this.reelSpacing = reelSpacing;
    this.symbolKeys = symbols;
    this.textureLibrary = textureLibrary;
    this.visibleSymbols = [];
    this.spinSpeed = 0;
    this.spinning = false;
    this.pendingStop = null;
    this.framesUntilStop = 0;
    this.currentSymbols = new Array(rows).fill(symbols[0]);
    // Gap between vertical symbols (for better visual spacing)
    this.symbolGap = 15;

    this.container = new Container();
    this.reelContainer = new Container();
    this.container.label = `ReelView_${index}`;
    this.container.name = `ReelView_${index}`;
    this.reelContainer.label = `ReelSymbols_${index}`;
    this.reelContainer.name = `ReelSymbols_${index}`;
    this.container.addChild(this.reelContainer);

    const frameW = symbolSize + reelSpacing * 2;
    const frameH = rows * (symbolSize + this.symbolGap) + reelSpacing;
    this.background = new Graphics().roundRect(0, 0, frameW, frameH, 12).fill(0x11172b);
    this.background.stroke({ width: 3, color: 0x3a4d7e });
    this.background.label = `ReelBackground_${index}`;
    this.background.name = `ReelBackground_${index}`;
    this.container.addChildAt(this.background, 0);

    const mask = new Graphics().rect(reelSpacing, reelSpacing, symbolSize, rows * (symbolSize + this.symbolGap)).fill(0xffffff);
    mask.label = `ReelMask_${index}`;
    mask.name = `ReelMask_${index}`;
    this.reelContainer.mask = mask;
    this.container.addChild(mask);

    this.#seedSprites();
  }

  #seedSprites() {
    this.reelContainer.removeChildren();
    this.visibleSymbols = [];
    // Create 5 symbols (3 visible + 2 extra for seamless spinning)
    // Extra symbols at top and bottom prevent empty space during spin
    for (let i = 0; i < this.rows + 2; i += 1) {
      const key = this.symbolKeys[i % this.symbolKeys.length];
      const sprite = this.textureLibrary.createSymbolSprite(key, this.symbolSize);
      sprite.label = `Reel${this.index}_SymbolSprite_${i}`;
      sprite.name = `Reel${this.index}_SymbolSprite_${i}`;
      sprite.x = this.reelSpacing;
      sprite.y = this.reelSpacing + i * (this.symbolSize + this.symbolGap);
      this.reelContainer.addChild(sprite);
      this.visibleSymbols.push({ key, sprite });
    }
  }

  setSymbols(symbols) {
    this.currentSymbols = [...symbols];
    // Update all 5 symbols (3 visible + 2 extra)
    for (let i = 0; i < this.rows + 2; i += 1) {
      const sprite = this.visibleSymbols[i].sprite;
      const key = symbols[i % this.rows]; // Loop through symbols array
      sprite.texture = this.textureLibrary.getTexture(key, this.symbolSize);
      this.visibleSymbols[i].key = key;
      sprite.y = this.reelSpacing + i * (this.symbolSize + this.symbolGap);
    }
  }

  startSpin(speed) {
    this.spinSpeed = speed;
    this.spinning = true;
    this.pendingStop = null;
    this.framesUntilStop = 0;
    // Apply blur effect to all symbols during spin
    this.visibleSymbols.forEach((entry) => {
      entry.sprite.alpha = 0.7;
      // Note: PixiJS blur filter would require importing filters
      // For simplicity, we use alpha reduction for motion blur effect
    });
  }

  requestStop(finalSymbols, delayFrames) {
    this.pendingStop = [...finalSymbols];
    this.framesUntilStop = delayFrames;
  }

  update(deltaFrames) {
    if (!this.spinning) return false;

    const step = this.spinSpeed * deltaFrames;
    for (const entry of this.visibleSymbols) {
      entry.sprite.y += step;
    }

    const overflowThreshold = this.reelSpacing + this.rows * (this.symbolSize + this.symbolGap);
    for (const entry of this.visibleSymbols) {
      if (entry.sprite.y >= overflowThreshold + this.symbolSize) {
        entry.sprite.y -= (this.rows + 2) * (this.symbolSize + this.symbolGap);
        const next = this.symbolKeys[Math.floor(Math.random() * this.symbolKeys.length)];
        entry.key = next;
        entry.sprite.texture = this.textureLibrary.getTexture(next, this.symbolSize);
      }
    }

    if (this.pendingStop) {
      this.framesUntilStop -= deltaFrames;
      if (this.framesUntilStop <= 0) {
        this.spinning = false;
        this.spinSpeed = 0;
        // Remove blur effect when stopping
        this.visibleSymbols.forEach((entry) => {
          entry.sprite.alpha = 1.0;
          entry.sprite.x = this.reelSpacing;
        });
        
        // Add bounce effect when stopping
        this.#applyBounceEffect();
        
        this.setSymbols(this.pendingStop);
        this.pendingStop = null;
        return true;
      }
    }
    return false;
  }

  #applyBounceEffect() {
    // Create a bounce animation for natural stopping feel
    const bounceDuration = 400; // ms
    const startTime = Date.now();
    const startY = this.reelContainer.y;
    const bounceHeight = 40; // pixels - going down and coming up
    
    const animateBounce = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / bounceDuration, 1);
      
      // Ease out cubic for natural bounce
      const easeOut = 1 - Math.pow(1 - progress, 3);
      
      // Bounce down then up with more dramatic movement
      const yOffset = bounceHeight * easeOut * (1 - easeOut) * 4;
      
      this.reelContainer.y = startY + yOffset;
      
      if (progress < 1) {
        requestAnimationFrame(animateBounce);
      } else {
        // Reset to original position
        this.reelContainer.y = startY;
      }
    };
    
    animateBounce();
  }
}
