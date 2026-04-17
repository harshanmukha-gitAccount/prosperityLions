import { Graphics, RenderTexture, Sprite, Text, TextStyle, Texture } from "pixi.js";

export class TextureLibrary {
  constructor(renderer) {
    this.renderer = renderer;
    this.cache = new Map();
    this.atlasMap = new Map();
  }

  registerAtlasMap(map) {
    Object.entries(map).forEach(([symbol, frameName]) => {
      this.atlasMap.set(symbol, frameName);
    });
  }

  getTexture(symbol, size) {
    const atlasFrame = this.atlasMap.get(symbol);
    if (atlasFrame && Texture.from(atlasFrame) !== Texture.EMPTY) {
      return Texture.from(atlasFrame);
    }

    const key = `${symbol}:${size}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, this.#createPlaceholderTexture(symbol, size));
    }
    return this.cache.get(key);
  }

  createSymbolSprite(symbol, size) {
    return new Sprite(this.getTexture(symbol, size));
  }

  #createPlaceholderTexture(symbol, size) {
    const colorMap = {
      A: 0x3264ff,
      B: 0x9642e0,
      C: 0x2fbe87,
      D: 0xe09f42,
      E: 0xe05454,
      WILD: 0xd7ba37
    };

    const container = new Graphics();
    container.roundRect(0, 0, size, size, 14).fill(colorMap[symbol] ?? 0x666666);
    container.stroke({ width: 4, color: 0xffffff, alpha: 0.7 });

    const text = new Text({
      text: symbol,
      style: new TextStyle({
        fontFamily: "Arial",
        fontSize: Math.floor(size * 0.28),
        fill: 0xffffff,
        fontWeight: "bold"
      })
    });
    text.anchor.set(0.5);
    text.x = size / 2;
    text.y = size / 2;
    container.addChild(text);

    return this.renderer.generateTexture(container, {
      resolution: window.devicePixelRatio || 1,
      textureSourceOptions: { scaleMode: "linear" }
    });
  }
}
