// ============================================
// SESSION-ONLY LEADERBOARD SYSTEM
// ============================================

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

console.log("SESSION DEBUG:", {
  sessionCode,
  deviceID,
  nickname
});


// ============================================
// SESSION ACCESS CHECK
// ============================================

if (!sessionCode || !deviceID) {
  console.warn("No session information found.");

  window.location.replace("login.html");
}


// ============================================
// TOPIC INFORMATION
// ============================================

const params = new URLSearchParams(window.location.search);

const topic = params.get("topic") || "";

function safeTopicName(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

const safeTopic = safeTopicName(topic);


// ============================================
// LEADERBOARD TITLE
// ============================================

function setLeaderboardTitle() {
  const titleEl = document.getElementById("leaderboardTitle");

  if (!titleEl) return;

  titleEl.textContent = topic
    ? `${topic} — Session ${sessionCode} Leaderboard`
    : `Session ${sessionCode} — Leaderboard`;
}


// ============================================
// AVAILABLE MODES
// ============================================

const topicModes = {
  "variables and values": [
    "theory",
    "matching",
    "exam"
  ],

  "data types": [
    "theory",
    "matching",
    "exam"
  ],

  "binary": [
    "btd",
    "btd_easy",
    "dtb",
    "dtb_easy",
    "ba",
    "ba_easy"
  ]
};

const validModes =
  topicModes[topic.trim().toLowerCase()] ||
  ["theory", "matching", "exam"];


// ============================================
// HTML SECTION CONFIGURATION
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
  }
};


// ============================================
// SCORE HELPERS
// ============================================

function firstValue(data, fields, fallback = undefined) {
  for (const field of fields) {
    if (
      data[field] !== undefined &&
      data[field] !== null &&
      data[field] !== ""
    ) {
      return data[field];
    }
  }

  return fallback;
}

function numberValue(data, fields, fallback = 0) {
  const value = firstValue(data, fields);

  if (value === undefined) return fallback;

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

function hasValue(data, fields) {
  return fields.some(field =>
    data[field] !== undefined &&
    data[field] !== null &&
    data[field] !== ""
  );
}


// ============================================
// MODE FIELD CONFIGURATION
// ============================================

// These are the field names this reader accepts.
// Make sure they match your score-saving code.

const binaryFields = {
  btd: {
    score: ["btdScore", "btd_score"],
    accuracy: ["btdAccuracy", "btd_accuracy"],
    date: ["btdDate", "btd_date"]
  },

  btd_easy: {
    score: ["btdEasyScore", "btd_easyScore", "btd_easy_score"],
    accuracy: ["btdEasyAccuracy", "btd_easyAccuracy", "btd_easy_accuracy"],
    date: ["btdEasyDate", "btd_easyDate", "btd_easy_date"]
  },

  dtb: {
    score: ["dtbScore", "dtb_score"],
    accuracy: ["dtbAccuracy", "dtb_accuracy"],
    date: ["dtbDate", "dtb_date"]
  },

  dtb_easy: {
    score: ["dtbEasyScore", "dtb_easyScore", "dtb_easy_score"],
    accuracy: ["dtbEasyAccuracy", "dtb_easyAccuracy", "dtb_easy_accuracy"],
    date: ["dtbEasyDate", "dtb_easyDate", "dtb_easy_date"]
  },

  ba: {
    score: ["baScore", "ba_score"],
    accuracy: ["baAccuracy", "ba_accuracy"],
    date: ["baDate", "ba_date"]
  },

  ba_easy: {
    score: ["baEasyScore", "ba_easyScore", "ba_easy_score"],
    accuracy: ["baEasyAccuracy", "ba_easyAccuracy", "ba_easy_accuracy"],
    date: ["baEasyDate", "ba_easyDate", "ba_easy_date"]
  }
};


// ============================================
// NORMALISE PLAYER SCORES
// ============================================

function normaliseScore(player, topicData, mode) {
  const data = {
    ...player,
    ...topicData
  };

  const entry = {
    nickname: player.nickname || "Player",
    deviceID: player.deviceID || "",
    mode,
    date: "",
    score: 0,
    accuracy: 0,
    time: 0,
    correct: 0,
    wrong: 0,
    netScore: 0,
    hasScore: false
  };

  // THEORY
  if (mode === "theory") {
    const scoreFields = ["theoryScore"];
    const accuracyFields = ["theoryAccuracy"];

    entry.score = numberValue(data, scoreFields);
    entry.accuracy = numberValue(data, accuracyFields);
    entry.date = firstValue(data, ["theoryDate"], "");

    entry.hasScore = hasValue(data, scoreFields);

    return entry;
  }

  // MATCHING
  if (mode === "matching") {
    const scoreFields = ["matchScore", "matchingScore"];
    const timeFields = ["matchTime", "matchingTime"];
    const accuracyFields = ["matchAccuracy", "matchingAccuracy"];

    entry.score = numberValue(data, scoreFields);
    entry.time = numberValue(data, timeFields);
    entry.accuracy = numberValue(data, accuracyFields);
    entry.date = firstValue(data, ["matchDate", "matchingDate"], "");

    entry.hasScore = hasValue(data, scoreFields);

    return entry;
  }

  // EXAM
  if (mode === "exam") {
    const correctFields = ["examCorrect", "totalCorrect"];
    const wrongFields = ["examWrong", "totalWrong"];
    const netFields = ["examNet", "netScore"];

    entry.correct = numberValue(data, correctFields);
    entry.wrong = numberValue(data, wrongFields);

    entry.netScore = numberValue(
      data,
      netFields,
      entry.correct - entry.wrong
    );

    entry.date = firstValue(data, ["examDate"], "");

    entry.hasScore =
      hasValue(data, netFields) ||
      hasValue(data, correctFields) ||
      hasValue(data, wrongFields);

    return entry;
  }

  // BINARY MODES
  if (binaryFields[mode]) {
    const fields = binaryFields[mode];

    entry.score = numberValue(data, fields.score);
    entry.accuracy = numberValue(data, fields.accuracy);
    entry.date = firstValue(data, fields.date, "");

    entry.hasScore = hasValue(data, fields.score);

    return entry;
  }

  return entry;
}


// ============================================
// LOAD ALL SESSION PLAYERS
// ============================================

async function loadSessionPlayers() {
  if (!sessionCode) return [];

  console.log("Loading session players:", sessionCode);

  const playersRef = collection(
    db,
    "sessions",
    sessionCode,
    "players"
  );

  const playersSnap = await getDocs(playersRef);

  console.log("Players found:", playersSnap.size);

  const players = await Promise.all(
    playersSnap.docs.map(async playerDoc => {
      const player = playerDoc.data();

      const playerDeviceID =
        player.deviceID || playerDoc.id;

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
          player: {
            ...player,
            deviceID: playerDeviceID
          },
          topicData: topicSnap.exists()
            ? topicSnap.data()
            : {}
        };

      } catch (error) {
        console.error(
          "Failed to load topic for player:",
          playerDoc.id,
          error
        );

        return {
          player: {
            ...player,
            deviceID: playerDeviceID
          },
          topicData: {},
          loadFailed: true
        };
      }
    })
  );

  return players;
}


// ============================================
// LOAD PERSONAL SCORES
// ============================================

async function loadPersonalScores(mode, players) {
  const currentPlayer = players.find(
    item => item.player.deviceID === deviceID
  );

  if (currentPlayer && !currentPlayer.loadFailed) {
    const entry = normaliseScore(
      currentPlayer.player,
      currentPlayer.topicData,
      mode
    );

    return entry.hasScore ? [entry] : [];
  }

  // If the player was not found in the collection,
  // try their document directly.

  if (currentPlayer?.loadFailed) {
    return [];
  }

  try {
    const playerRef = doc(
      db,
      "sessions",
      sessionCode,
      "players",
      deviceID
    );

    const topicRef = doc(
      db,
      "sessions",
      sessionCode,
      "players",
      deviceID,
      "topics",
      safeTopic
    );

    const [playerSnap, topicSnap] = await Promise.all([
      getDoc(playerRef),
      getDoc(topicRef)
    ]);

    if (!playerSnap.exists()) return [];

    const player = {
      ...playerSnap.data(),
      deviceID
    };

    const topicData = topicSnap.exists()
      ? topicSnap.data()
      : {};

    const entry = normaliseScore(
      player,
      topicData,
      mode
    );

    return entry.hasScore ? [entry] : [];

  } catch (error) {
    console.error("Personal score error:", error);
    return [];
  }
}


// ============================================
// SORT SESSION LEADERBOARD
// ============================================

function sortLeaderboard(entries, mode) {
  const sorted = [...entries];

  if (mode === "theory") {
    sorted.sort((a, b) =>
      b.score - a.score ||
      b.accuracy - a.accuracy
    );
  }

  else if (mode === "matching") {
    sorted.sort((a, b) =>
      b.score - a.score ||
      (
        (a.time > 0 ? a.time : Infinity) -
        (b.time > 0 ? b.time : Infinity)
      ) ||
      b.accuracy - a.accuracy
    );
  }

  else if (mode === "exam") {
    sorted.sort((a, b) =>
      b.netScore - a.netScore ||
      b.correct - a.correct
    );
  }

  else {
    sorted.sort((a, b) =>
      b.score - a.score ||
      b.accuracy - a.accuracy
    );
  }

  return sorted.slice(0, 5);
}


// ============================================
// BUILD SESSION LEADERBOARD
// ============================================

function loadSessionLeaderboard(mode, players) {
  console.log("Building session leaderboard:", mode);

  const entries = [];

  for (const item of players) {
    if (item.loadFailed) continue;

    const entry = normaliseScore(
      item.player,
      item.topicData,
      mode
    );

    if (entry.hasScore) {
      entries.push(entry);
    }
  }

  const top5 = sortLeaderboard(entries, mode);

  console.log("TOP 5:", mode, top5);

  return top5;
}


// ============================================
// FORMAT SCORES
// ============================================

function formatScore(entry, mode, personal = false) {
  const name = personal
    ? ""
    : `${entry.nickname} — `;

  const date = entry.date
    ? `, Date: ${entry.date}`
    : "";

  if (mode === "theory") {
    return (
      `${name}Score: ${entry.score}, ` +
      `Accuracy: ${entry.accuracy.toFixed(0)}%` +
      (personal ? date : "")
    );
  }

  if (mode === "matching") {
    const timeText = entry.time > 0
      ? `${entry.time.toFixed(2)}s`
      : "N/A";

    return (
      `${name}Time: ${timeText}, ` +
      `Score: ${entry.score}, ` +
      `Accuracy: ${entry.accuracy.toFixed(2)}%` +
      (personal ? date : "")
    );
  }

  if (mode === "exam") {
    return (
      `${name}Correct: ${entry.correct}, ` +
      `Wrong: ${entry.wrong}, ` +
      `Net: ${entry.netScore}` +
      (personal ? date : "")
    );
  }

  return (
    `${name}Score: ${entry.score}, ` +
    `Accuracy: ${entry.accuracy.toFixed(2)}%` +
    (personal ? date : "")
  );
}


// ============================================
// RENDER LEADERBOARD
// ============================================

function renderTop5(containerId, entries, mode, personal = false) {
  const container = document.getElementById(containerId);

  if (!container) {
    console.warn("Missing HTML container:", containerId);
    return;
  }

  container.innerHTML = "";

  if (!entries || entries.length === 0) {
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
      `${index + 1}. ${formatScore(entry, mode, personal)}`;

    container.appendChild(div);
  });
}


// ============================================
// DISPLAY ONE GAME MODE
// ============================================

async function showMode(mode, players) {
  const config = modeConfig[mode];

  if (!config) return;

  console.log("Showing mode:", mode);

  const personal = await loadPersonalScores(
    mode,
    players
  );

  const leaderboard = loadSessionLeaderboard(
    mode,
    players
  );

  renderTop5(
    config.personal,
    personal,
    mode,
    true
  );

  renderTop5(
    config.leaderboard,
    leaderboard,
    mode,
    false
  );
}


// ============================================
// HIDE ALL LEADERBOARD SECTIONS
// ============================================

function hideAllSections() {
  Object.values(modeConfig).forEach(config => {
    const section = document.getElementById(
      config.section
    );

    if (section) {
      section.style.display = "none";
    }
  });
}


// ============================================
// INITIALISE SESSION LEADERBOARDS
// ============================================

async function initLeaderboards() {
  console.log("=================================");
  console.log("SESSION LEADERBOARD START");
  console.log("Session:", sessionCode);
  console.log("Device:", deviceID);
  console.log("Nickname:", nickname);
  console.log("Topic:", topic);
  console.log("Modes:", validModes);
  console.log("=================================");

  if (!sessionCode || !deviceID) return;

  setLeaderboardTitle();
  hideAllSections();

  const container = document.querySelector(
    ".leaderboard-container"
  );

  const loadingDiv = document.createElement("div");

  loadingDiv.style.padding = "20px";
  loadingDiv.style.fontSize = "20px";
  loadingDiv.style.textAlign = "center";
  loadingDiv.style.color = "#34D399";

  loadingDiv.textContent = "Fetching leaderboard...";

  if (container) {
    container.prepend(loadingDiv);
  }

  try {
    // Load players and topic scores once.
    const players = await loadSessionPlayers();

    console.log("Session player data loaded:", players);

    // Display only modes belonging to this topic.
    for (const mode of validModes) {
      const config = modeConfig[mode];

      if (!config) continue;

      const section = document.getElementById(
        config.section
      );

      if (section) {
        section.style.display = "block";
      }

      await showMode(mode, players);
    }

    console.log("SESSION LEADERBOARD COMPLETE");

  } catch (error) {
    console.error(
      "Failed to initialise session leaderboard:",
      error
    );

    if (container) {
      const errorDiv = document.createElement("p");

      errorDiv.className = "no-data";

      errorDiv.textContent =
        "Unable to load leaderboard. Please try again.";

      container.appendChild(errorDiv);
    }

  } finally {
    loadingDiv.remove();
  }
}


// ============================================
// START WHEN PAGE IS READY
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