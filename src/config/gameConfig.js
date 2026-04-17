export const GAME_CONFIG = {
  width: 1280,
  height: 720,
  reelRows: 3,
  reelCols: 3,
  reelSpacing: 10,
  symbolSize: 120,
  reelSpinSpeed: 8.4,
  reelStopDelayMs: 450,
  winDisplayMs: 1200,
  autoSpinOptions: [10, 20, 30, 50, 100, 1000],
  bets: [1, 2, 5, 10, 20, 50],
  paytable: {
    A: { 3: 25 },
    B: { 3: 18 },
    C: { 3: 12 },
    D: { 3: 8 },
    E: { 3: 5 },
    WILD: { 3: 40 }
  },
  symbols: ["A", "B", "C", "D", "E", "WILD"]
};
