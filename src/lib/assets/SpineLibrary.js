import { Container, Graphics, Text } from "pixi.js";

export class SpineLibrary {
  constructor() {
    this.registry = new Map();
  }

  register(name, factory) {
    this.registry.set(name, factory);
  }

  create(name) {
    if (this.registry.has(name)) {
      return this.registry.get(name)();
    }

    // Placeholder object until real Spine assets are connected.
    const node = new Container();
    const bg = new Graphics().roundRect(0, 0, 220, 60, 8).fill(0x24314f);
    const label = new Text({
      text: `Spine: ${name}`,
      style: { fontSize: 18, fill: 0xffffff }
    });
    label.x = 12;
    label.y = 20;
    node.addChild(bg, label);
    return node;
  }
}
