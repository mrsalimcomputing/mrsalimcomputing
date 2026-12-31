import { db } from "./firebaseConfig.js";

import {
  doc,
  getDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// ============================================
// SESSION INFORMATION
// ============================================

const sessionCode = localStorage.getItem("sessionCode");
const deviceID = localStorage.getItem("deviceID");
const nickname = localStorage.getItem("nickname");

const params = new URLSearchParams(window.location.search);
const topic = params.get("topic") || "";

function safeTopicName(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

const topicLower = topic.trim().toLowerCase();

// Only these activity names use the shared topics/binary document.
// Regular topics (including LAN and WAN) keep their original behaviour.
const binaryActivityModes = {
  "binary to denary": "btd",
  "binary to denary (easy)": "btd_easy",
  "denary to binary": "dtb",
  "denary to binary (easy)": "dtb_easy",
  "binary addition": "ba",
  "binary addition (easy)": "ba_easy",
  "hex to denary": "htd",
  "denary to hex": "dth"
};

const selectedBinaryMode = binaryActivityModes[topicLower] || null;
const safeTopic = selectedBinaryMode ? "binary" : safeTopicName(topic);

const topicModes = {
  "variables and values": ["theory", "matching", "exam"],
  "data types": ["theory", "matching", "exam"],
  "binary": ["btd", "btd_easy", "dtb", "dtb_easy", "ba", "ba_easy", "htd", "dth"]
};

const validModes = selectedBinaryMode
  ? [selectedBinaryMode]
  : topicModes[topicLower] || ["theory", "matching", "exam"];

// ============================================
// EXISTING HTML IDS
// ============================================

const modeConfig = {
  theory: {
    section: "theorySection",
    personal: "theoryPersonal",
    leaderboard: "theorySchool"
  },
  matching: {
    section: "matchingSection",
    personal: "matchingPersonal",
    leaderboard: "matchingSchool"
  },
  exam: {
    section: "examSection",
    personal: "examPersonal",
    leaderboard: "examSchool"
  },
  btd: {
    section: "btdSection",
    personal: "btdPersonal",
    leaderboard: "btdSchool"
  },
  btd_easy: {
    section: "btdEasySection",
    personal: "btdEasyPersonal",
    leaderboard: "btdEasySchool"
  },
  dtb: {
    section: "dtbSection",
    personal: "dtbPersonal",
    leaderboard: "dtbSchool"
  },
  dtb_easy: {
    section: "dtbEasySection",
    personal: "dtbEasyPersonal",
    leaderboard: "dtbEasySchool"
  },
  ba: {
    section: "baSection",
    personal: "baPersonal",
    leaderboard: "baSchool"
  },
  ba_easy: {
    section: "baEasySection",
    personal: "baEasyPersonal",
    leaderboard: "baEasySchool"
  },
  htd: {
    section: "htdSection",
    personal: "htdPersonal",
    leaderboard: "htdSchool"
  },
  dth: {
    section: "dthSection",
    personal: "dthPersonal",
    leaderboard: "dthSchool"
  }
};

// ============================================
// BINARY FIELD NAMES
// These match saveBinaryScore.js exactly.
// ============================================

const binaryFields = {
  btd: {
    score: "btdScore",
    accuracy: "btdAccuracy",
    date: "btdDate"
  },
  btd_easy: {
    score: "btdEasyScore",
    accuracy: "btdEasyAccuracy",
    date: "btdEasyDate"
  },
  dtb: {
    score: "dtbScore",
    accuracy: "dtbAccuracy",
    date: "dtbDate"
  },
  dtb_easy: {
    score: "dtbEasyScore",
    accuracy: "dtbEasyAccuracy",
    date: "dtbEasyDate"
  },
  ba: {
    score: "baScore",
    accuracy: "baAccuracy",
    date: "baDate"
  },
  ba_easy: {
    score: "baEasyScore",
    accuracy: "baEasyAccuracy",
    date: "baEasyDate"
  },
  htd: {
    score: "htdScore",
    accuracy: "htdAccuracy",
    date: "htdDate"
  },
  dth: {
    score: "dthScore",
    accuracy: "dthAccuracy",
    date: "dthDate"
  }
};

// ============================================
// VALUE HELPERS
// ============================================

function firstValue(data, fields) {
  for (const field of fields) {
    const value = data[field];

    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      return value;
    }
  }

  return undefined;
}

function numericValue(data, fields) {
  const value = firstValue(data, fields);

  if (value === undefined) return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function displayNumber(value, decimals = 0) {
  return value === null
    ? "N/A"
    : Number(value).toFixed(decimals);
}

// ============================================
// NORMALISE SCORES
// ============================================

function normaliseScore(player, topicData, mode) {
  // Topic data takes priority over player-level fields.
  const data = binaryFields[mode]
      ? { ...topicData }
      : { ...player, ...topicData };

  const entry = {
    nickname: player.nickname || player.username || "Player",
    deviceID: player.deviceID,
    score: null,
    accuracy: null,
    time: null,
    correct: null,
    wrong: null,
    netScore: null,
    date: "",
    hasScore: false
  };

  if (mode === "theory") {
    entry.score = numericValue(data, ["theoryScore"]);
    entry.accuracy = numericValue(data, ["theoryAccuracy"]);
    entry.date = firstValue(data, ["theoryDate"]) || "";
    entry.hasScore = entry.score !== null;
  }

  else if (mode === "matching") {
    entry.score = numericValue(data, ["matchScore", "matchingScore"]);
    entry.accuracy = numericValue(data, [
      "matchAccuracy",
      "matchingAccuracy"
    ]);
    entry.time = numericValue(data, ["matchTime", "matchingTime"]);
    entry.date = firstValue(data, ["matchDate", "matchingDate"]) || "";
    entry.hasScore = entry.score !== null;
  }

  else if (mode === "exam") {
    entry.correct = numericValue(data, [
      "examCorrect",
      "totalCorrect"
    ]);
    entry.wrong = numericValue(data, [
      "examWrong",
      "totalWrong"
    ]);
    entry.netScore = numericValue(data, [
      "examNet",
      "netScore"
    ]);

    if (
      entry.netScore === null &&
      entry.correct !== null &&
      entry.wrong !== null
    ) {
      entry.netScore = entry.correct - entry.wrong;
    }

    entry.date = firstValue(data, ["examDate"]) || "";
    entry.hasScore = entry.netScore !== null;
  }

  else if (binaryFields[mode]) {
    const fields = binaryFields[mode];

    // Read the mode-specific fields only.
    entry.score = numericValue(data, [fields.score]);
    entry.accuracy = numericValue(data, [fields.accuracy]);
    entry.date = firstValue(data, [fields.date]) || "";
    entry.hasScore = entry.score !== null;
  }

  return entry;
}

// ============================================
// LOAD SESSION PLAYERS ONCE
// ============================================

async function loadSessionPlayers() {
  const playersRef = collection(
    db,
    "sessions",
    sessionCode,
    "players"
  );

  const playersSnap = await getDocs(playersRef);

  return Promise.all(
    playersSnap.docs.map(async playerDoc => {
      const player = {
        ...playerDoc.data(),
        deviceID: playerDoc.id
      };

      const topicRef = doc(
        db,
        "sessions",
        sessionCode,
        "players",
        playerDoc.id,
        "topics",
        safeTopic
      );

      try {
        const topicSnap = await getDoc(topicRef);

        return {
          player,
          topicData: topicSnap.exists() ? topicSnap.data() : {},
          loadFailed: false
        };
      } catch (error) {
        console.error(
          "Failed to load player topic:",
          playerDoc.id,
          error
        );

        return {
          player,
          topicData: {},
          loadFailed: true
        };
      }
    })
  );
}

// ============================================
// SORT AND RETURN TOP FIVE
// ============================================

function getTop5(entries, mode) {
  const sorted = [...entries];

  if (mode === "exam") {
    sorted.sort((a, b) =>
      b.netScore - a.netScore ||
      (b.correct ?? 0) - (a.correct ?? 0)
    );
  }

  else if (mode === "matching") {
    sorted.sort((a, b) =>
      b.score - a.score ||
      (a.time ?? Infinity) - (b.time ?? Infinity) ||
      (b.accuracy ?? 0) - (a.accuracy ?? 0)
    );
  }

  else {
    sorted.sort((a, b) =>
      b.score - a.score ||
      (b.accuracy ?? 0) - (a.accuracy ?? 0)
    );
  }

  return sorted.slice(0, 5);
}

// ============================================
// FORMAT ENTRIES
// ============================================

function formatEntry(entry, mode, personal = false) {
  const name = personal ? "" : `${entry.nickname} — `;

  if (mode === "theory") {
    return (
      `${name}Score: ${displayNumber(entry.score)}, ` +
      `Accuracy: ${displayNumber(entry.accuracy)}%`
    );
  }

  if (mode === "matching") {
    return (
      `${name}Time: ${
        entry.time === null
          ? "N/A"
          : `${displayNumber(entry.time, 2)}s`
      }, Score: ${displayNumber(entry.score)}, ` +
      `Accuracy: ${displayNumber(entry.accuracy, 2)}%`
    );
  }

  if (mode === "exam") {
    return (
      `${name}Correct: ${displayNumber(entry.correct)}, ` +
      `Wrong: ${displayNumber(entry.wrong)}, ` +
      `Net: ${displayNumber(entry.netScore)}`
    );
  }

  return (
    `${name}Score: ${displayNumber(entry.score)}, ` +
    `Accuracy: ${displayNumber(entry.accuracy, 2)}%`
  );
}

// ============================================
// RENDER ENTRIES
// ============================================

function renderEntries(containerId, entries, mode, personal = false) {
  const container = document.getElementById(containerId);

  if (!container) {
    console.warn("Missing leaderboard container:", containerId);
    return;
  }

  container.replaceChildren();

  if (entries.length === 0) {
    const message = document.createElement("p");
    message.className = "no-data";
    message.textContent = "No scores yet.";
    container.appendChild(message);
    return;
  }

  entries.forEach((entry, index) => {
    const div = document.createElement("div");
    div.className = "entry";

    div.textContent =
      `${index + 1}. ${formatEntry(entry, mode, personal)}`;

    container.appendChild(div);
  });
}

// ============================================
// INITIALISE LEADERBOARD
// ============================================

async function initLeaderboards() {
  if (!sessionCode || !deviceID) {
    window.location.replace("login.html");
    return;
  }

  const titleEl = document.getElementById("leaderboardTitle");

  if (titleEl) {
    titleEl.textContent = topic
      ? `${topic} — Session ${sessionCode} Leaderboard`
      : `Session ${sessionCode} — Leaderboard`;
  }

  // Hide all sections first.
  Object.values(modeConfig).forEach(config => {
    const section = document.getElementById(config.section);
    if (section) section.style.display = "none";
  });

  const container = document.querySelector(".leaderboard-container");
  const loading = document.createElement("div");

  loading.textContent = "Fetching leaderboard...";
  loading.style.padding = "20px";
  loading.style.textAlign = "center";

  if (container) container.prepend(loading);

  try {
    const players = await loadSessionPlayers();

    const currentPlayer = players.find(
      item => item.player.deviceID === deviceID
    );

    for (const mode of validModes) {
      const config = modeConfig[mode];
      if (!config) continue;

      const section = document.getElementById(config.section);
      if (section) section.style.display = "block";

      const allEntries = players
        .filter(item => !item.loadFailed)
        .map(item =>
          normaliseScore(item.player, item.topicData, mode)
        )
        .filter(entry => entry.hasScore);

      const personal = currentPlayer && !currentPlayer.loadFailed
        ? allEntries.filter(entry => entry.deviceID === deviceID)
        : [];

      const top5 = getTop5(allEntries, mode);

      renderEntries(config.personal, personal, mode, true);
      renderEntries(config.leaderboard, top5, mode, false);
    }

    console.log("✅ Session leaderboard loaded:", {
      sessionCode,
      topic,
      playerCount: players.length
    });

  } catch (error) {
    console.error("❌ Leaderboard loading failed:", error);

    if (container) {
      const message = document.createElement("p");
      message.className = "no-data";
      message.textContent =
        "Unable to load leaderboard. Please try again.";
      container.appendChild(message);
    }
  } finally {
    loading.remove();
  }
}

// ============================================
// START
// ============================================

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initLeaderboards,
    { once: true }
  );
} else {
  initLeaderboards();
}