import { db } from "./firebaseConfig.js";

import {
  doc,
  runTransaction
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// All eight binary and hex modes use the same topic document.
const binaryModes = {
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

// Keep four arguments for compatibility with your game engines.
export async function saveBinaryScore(topic, mode, score, accuracy) {
  const sessionCode = localStorage.getItem("sessionCode");
  const deviceID = localStorage.getItem("deviceID");

  if (!sessionCode || !deviceID) {
    throw new Error("Missing sessionCode or deviceID.");
  }

  const config = binaryModes[mode];

  if (!config) {
    throw new Error(`Unsupported binary mode: ${mode}`);
  }

  const numericScore = Number(score);
  const numericAccuracy = Number(accuracy);

  if (
    !Number.isFinite(numericScore) ||
    !Number.isFinite(numericAccuracy) ||
    numericScore < 0 ||
    numericAccuracy < 0 ||
    numericAccuracy > 100
  ) {
    throw new Error("Invalid score or accuracy.");
  }

  const topicRef = doc(
    db,
    "sessions",
    sessionCode,
    "players",
    deviceID,
    "topics",
    "binary"
  );

  console.log("Saving binary score:", {
    topic,
    mode,
    score: numericScore,
    accuracy: numericAccuracy,
    path: topicRef.path
  });

  try {
    const result = await runTransaction(db, async transaction => {
      const snapshot = await transaction.get(topicRef);
      const previous = snapshot.exists() ? snapshot.data() : {};

      const previousScore = Number(previous[config.score] ?? -1);
      const previousAccuracy = Number(previous[config.accuracy] ?? 0);

      const isBetter =
        numericScore > previousScore ||
        (
          numericScore === previousScore &&
          numericAccuracy > previousAccuracy
        );

      if (!isBetter) {
        return "unchanged";
      }

      transaction.set(
        topicRef,
        {
          [config.score]: numericScore,
          [config.accuracy]: numericAccuracy,
          [config.date]: new Date().toISOString()
        },
        { merge: true }
      );

      return "saved";
    });

    console.log(
      result === "saved"
        ? `✅ ${mode} personal best saved.`
        : `ℹ️ ${mode} existing personal best retained.`
    );

    return result;
  } catch (error) {
    console.error("❌ Binary score save failed:", error);
    throw error;
  }
}
