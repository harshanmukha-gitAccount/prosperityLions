export class SoundLibrary {
  constructor() {
    this.bank = new Map();
    this.muted = false;
  }

  register(name, source) {
    this.bank.set(name, source);
  }

  setMuted(muted) {
    this.muted = muted;
  }

  play(name) {
    if (this.muted) return;
    const entry = this.bank.get(name);
    if (!entry) return;

    // Accept either an Audio object, callback, or play-capable object.
    if (typeof entry === "function") {
      entry();
      return;
    }
    if (typeof entry.play === "function") {
      entry.currentTime = 0;
      entry.play();
    }
  }

  stop(name) {
    const entry = this.bank.get(name);
    if (!entry || typeof entry.pause !== "function") return;
    entry.pause();
    if ("currentTime" in entry) {
      entry.currentTime = 0;
    }
  }
}
