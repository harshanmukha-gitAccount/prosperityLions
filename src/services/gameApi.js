const AURA_OPERATOR_BASE_URL = import.meta.env.VITE_AURA_OPERATOR_BASE_URL || "https://dev-demo-operator.aura-play.com";
const AURA_RGS_BASE_URL = import.meta.env.VITE_AURA_RGS_BASE_URL || "https://dev-rgs.aura-play.com";
const AURA_TENANT = import.meta.env.VITE_AURA_TENANT || "agsdemo";
const AURA_GAME = import.meta.env.VITE_AURA_GAME || "prosperity-lion";
const AURA_CURRENCY = import.meta.env.VITE_AURA_CURRENCY || "USD";
const AURA_LANGUAGE = import.meta.env.VITE_AURA_LANGUAGE || "en";
const AURA_CREATE_BALANCE = import.meta.env.VITE_AURA_CREATE_BALANCE || "100000000";

// State management for Aura session
const auraState = {
  token: null,
  sessionId: null,
  playerId: null,
  gameConfig: null,
  balance: null
};

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { 
      "Content-Type": "application/json", 
      ...(options.headers || {}) 
    },
    ...options
  });
  
  const text = await response.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  
  if (!response.ok) {
    const error = new Error(`Aura request failed: ${response.status}`);
    error.status = response.status;
    error.payload = json;
    throw error;
  }
  return { json, headers: response.headers };
}

function debugLog(message, data = null) {
  console.log(`[AURA API] ${message}`);
  if (data) {
    console.log('[AURA API DATA]', JSON.stringify(data, null, 2));
  }
}

function firstDefined(source, paths) {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
}

function getByPath(source, path) {
  return path.split(".").reduce((acc, key) => (acc && key in acc ? acc[key] : undefined), source);
}

function toNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

async function ensureAuraSession() {
  if (auraState.token && auraState.sessionId && auraState.playerId) {
    return;
  }

  debugLog("Creating new Aura player session...");

  // Step 1: Create player
  const createResponse = await requestJson(`${AURA_OPERATOR_BASE_URL}/internal/player/create`, {
    method: "POST",
    body: JSON.stringify({
      balance: Number(AURA_CREATE_BALANCE),
      tenant: AURA_TENANT,
      currency: AURA_CURRENCY,
      language: AURA_LANGUAGE
    })
  });

  auraState.token = firstDefined(createResponse.json, ["token", "data.token", "result.token"]);
  auraState.balance = toNumber(firstDefined(createResponse.json, ["balance", "data.balance", "result.balance"]), 1000);
  
  if (!auraState.token) {
    throw new Error("Unable to parse token from Aura create-player response.");
  }

  debugLog("Player created", { token: auraState.token, balance: auraState.balance });

  // Step 2: Authorize game
  const authResponse = await requestJson(`${AURA_RGS_BASE_URL}/client/player/authorize-game`, {
    method: "POST",
    body: JSON.stringify({
      tenant: AURA_TENANT,
      game: AURA_GAME,
      language: AURA_LANGUAGE,
      token: auraState.token
    })
  });
  
  debugLog("Authorize response", authResponse.json);
  
  auraState.sessionId = firstDefined(authResponse.json, ["sessionId", "data.sessionId", "result.sessionId"]) || 
                       authResponse.headers.get("x-session-id");
  auraState.playerId = firstDefined(authResponse.json, ["playerId", "data.playerId", "result.playerId"]) || 
                      authResponse.headers.get("x-player-id");
  
  // Use playerId from response if available
  if (!auraState.playerId && authResponse.json.playerId) {
    auraState.playerId = authResponse.json.playerId;
  }
  
  if (!auraState.playerId) {
    throw new Error(`Unable to parse player id from Aura authorize response. Player: ${auraState.playerId}`);
  }
  
  // Set dummy session ID if not available
  if (!auraState.sessionId) {
    auraState.sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    debugLog("Using dummy session ID", { sessionId: auraState.sessionId });
  }

  debugLog("Game authorized", { 
    sessionId: auraState.sessionId, 
    playerId: auraState.playerId 
  });

  // Step 3: Get game configuration
  const settingUrl = `${AURA_RGS_BASE_URL}/${AURA_GAME}/game-setting?tenant=${encodeURIComponent(
    AURA_TENANT
  )}&game=${encodeURIComponent(AURA_GAME)}&token=${encodeURIComponent(auraState.token)}&currency=${encodeURIComponent(
    AURA_CURRENCY
  )}`;
  
  const configResponse = await requestJson(settingUrl, {
    method: "GET",
    headers: { "Content-Type": "text/plain" }
  });

  auraState.gameConfig = configResponse.json;
  
  debugLog("Game configuration loaded", auraState.gameConfig);
}

export const gameApi = {
  async init() {
    try {
      await ensureAuraSession();
      
      // Extract configuration from game setting response
      const paytable = firstDefined(auraState.gameConfig, ["paytable", "data.paytable", "result.paytable"]) || {};
      const betOptions = firstDefined(auraState.gameConfig, ["bets", "betSizes", "data.bets", "result.bets"]) || [1, 2, 5, 10, 20, 50];
      const rules = firstDefined(auraState.gameConfig, ["rules", "data.rules", "result.rules"]) || [
        "Press SPIN to start reels.",
        "STOP interrupts and settles reels early.",
        "AUTOSPIN runs selected count.",
        "Horizontal 3-of-a-kind lines award wins.",
        "WILD substitutes all symbols."
      ];

      return {
        balance: auraState.balance,
        defaultBet: betOptions[0] || 1,
        bets: betOptions.map(b => toNumber(b, 1)),
        autoSpinOptions: [10, 20, 30, 40, 50],
        tenant: AURA_TENANT,
        game: AURA_GAME,
        provider: "aura-play",
        paytable,
        rules
      };
    } catch (error) {
      console.error("Failed to initialize Aura session:", error);
      throw new Error("Failed to initialize game. Please try again.");
    }
  },

  async spin(payload) {
    try {
      await ensureAuraSession();

      const betSize = Number(payload?.betSize ?? payload?.bet ?? 1);
      const betLevel = Number(payload?.betLevel ?? 1);

      debugLog("Making wager request", {
        betSize,
        betLevel,
        game: AURA_GAME,
        token: auraState.token,
        tenant: AURA_TENANT
      });

      const wagerResponse = await requestJson(`${AURA_RGS_BASE_URL}/${AURA_GAME}/wager`, {
        method: "POST",
        headers: {
          "x-player-id": auraState.playerId,
          "x-game": AURA_GAME,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          betSize,
          betLevel,
          game: AURA_GAME,
          token: auraState.token,
          tenant: AURA_TENANT
        })
      });

      const raw = wagerResponse.json;
      debugLog("Wager response received", raw);

      // Parse matrix from Aura response (convert flat array to 2D)
      let matrix = [
        ["A", "B", "C"],
        ["D", "E", "WILD"],
        ["A", "B", "C"]
      ]; // fallback 3x3 matrix
      
      if (Array.isArray(raw.matrix) && raw.matrix.length === 9) {
        // Convert flat array to 3x3 matrix
        matrix = [
          [raw.matrix[0], raw.matrix[3], raw.matrix[6]],
          [raw.matrix[1], raw.matrix[4], raw.matrix[7]],
          [raw.matrix[2], raw.matrix[5], raw.matrix[8]]
        ];
      }

      // Parse line wins from Aura response
      const lineWins = Array.isArray(raw.winLines) ? raw.winLines : [];

      // Parse win amount and balance
      const totalWin = toNumber(raw.winAmount ?? raw.totalWin ?? 0, 0);
      const balanceAfter = toNumber(raw.endingBalance ?? raw.balanceAfter ?? raw.balance ?? auraState.balance, auraState.balance);
      auraState.balance = balanceAfter;

      // Return Aura API response exactly as-is
      const auraResponse = {
        ...raw,
        ts: new Date().toISOString()
      };

      debugLog("Spin completed", {
        matrix,
        totalWin,
        balanceAfter,
        lineWins
      });

      return auraResponse;
    } catch (error) {
      console.error("Aura wager request failed:", error);
      throw new Error("Failed to process spin. Please try again.");
    }
  },

  paytable() {
    if (!auraState.gameConfig) {
      throw new Error("Game not initialized. Call init() first.");
    }
    
    const paytable = firstDefined(auraState.gameConfig, ["paytable", "data.paytable", "result.paytable"]) || {};
    return { symbols: ["A", "B", "C", "D", "E", "WILD"], paytable };
  },

  rules() {
    if (!auraState.gameConfig) {
      throw new Error("Game not initialized. Call init() first.");
    }
    
    const rules = firstDefined(auraState.gameConfig, ["rules", "data.rules", "result.rules"]) || [
      "Press SPIN to start reels.",
      "STOP interrupts and settles reels early.",
      "AUTOSPIN runs selected count.",
      "Horizontal 3-of-a-kind lines award wins.",
      "WILD substitutes all symbols."
    ];
    return { rules };
  },

  history(limit = 20) {
    // For now, return empty history since we don't have a backend to store it
    // In a real implementation, you might want to store spins locally in localStorage
    return { entries: [] };
  }
};