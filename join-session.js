// ===============================
// IMPORTS
// ===============================
import { db } from "./firebaseConfig.js";
import { doc, setDoc, getDoc, getDocFromServer } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { setCurrentUser } from "./userManager.js";


// ===============================
// RESET LOCAL DATA WHEN NEW SESSION STARTS
// ===============================
function resetSessionData(newSessionCode) {
  try {
    console.log("🔄 resetSessionData() START — newSessionCode:", newSessionCode);

    // Clear cached Firestore data
    if (typeof indexedDB !== "undefined") {
      indexedDB.deleteDatabase("firebaseLocalStorageDb");
      indexedDB.deleteDatabase("firestore");
    }

    // DO NOT KEEP OLD deviceID — THIS CAUSED OVERWRITES
    localStorage.removeItem("deviceID");

    // Remove old nickname
    localStorage.removeItem("nickname");

    // Set new session code
    localStorage.setItem("sessionCode", newSessionCode);

    console.log("✅ resetSessionData() COMPLETE — deviceID cleared, nickname cleared");
  } catch (err) {
    console.warn("⚠️ resetSessionData() ERROR:", err);
  }
}



// ===============================
// 1. GET SESSION CODE
// ===============================
const sessionCode = localStorage.getItem("sessionCode");
if (!sessionCode) {
  alert("No session code found. Please join again.");
  window.location.href = "index.html";
}


// ===============================
// 2. ALWAYS GENERATE NEW DEVICE ID
// ===============================
let deviceID = crypto.randomUUID();
localStorage.setItem("deviceID", deviceID);
console.log("🆕 NEW DEVICE ID GENERATED:", deviceID);


// ===============================
// 3. ALWAYS GENERATE NEW RANDOM COLOUR + ANIMAL + NUMBER
// ===============================
function generateNickname() {

  const colours = [
    "Blue","Red","Green","Yellow","Purple","Orange",
    "Silver","Gold","Bronze",
    "Pink","Violet","Indigo","Brown","Peach",
    "Charcoal","Grey","Turquoise"
  ];

  const animals = [
    "Elephant","Zebra","Giraffe","Crocodile","Alligator",
    "Hippo","Gazelle","Antelope","Moose","Butterfly",
    "Deer","Reindeer","Camel","Llama","Alpaca",
    "Kangaroo","Wallaby","Koala","Panda","Sloth",
    "Orangutan","Chimpanzee","Bullet Ant","Wasp",
    "Meerkat","Otter","Beaver","Raccoon","T-Rex",
    "Porcupine","Armadillo","Anteater","Dog","Cat",
    "Wild Boar","Hyena","Unicorn","Horse","Mammoth",
    "Polar Bear","Grizzly Bear","Dragon","Iguana",
    "Chameleon","Rabbit","Fox","Duck 🦆","Turtle",
    "Anaconda","Rattlesnake","King Cobra","Hornet",
    "Scorpion","Spider","Octopus","Squid","Jellyfish",
    "Dolphin","Whale","Seal","Penguin","Flamingo",
    "Peacock","Ostrich","Emu","Parrot","Macaw",
    "Pelican","Swan","Stork","Vulture","Falcon",
    "Woodpecker","Sword Fish","Lion","Tiger",
    "Jaguar","Snow Leopard","Wolverine","Cheetah","Panther",
    "Mantis","Grasshopper","Goat","Whale","Rhino","Owl","Bat"
  ];

  const colour = colours[Math.floor(Math.random() * colours.length)];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  const number = Math.floor(Math.random() * 100) + 1;

  return `${colour} ${animal} ${number}`;
}

let nickname = generateNickname();
localStorage.setItem("nickname", nickname);
console.log("🆕 NEW RANDOM NICKNAME:", nickname);


// ===============================
// 4. ADD / UPDATE PLAYER IN SESSION
// ===============================
async function joinSession() {
  try {
    console.log("🚀 joinSession() START — sessionCode:", sessionCode);

    const sessionRef = doc(db, "sessions", sessionCode);
    const sessionSnap = await getDocFromServer(sessionRef);

    if (!sessionSnap.exists()) {
      alert("Invalid session code. Please try again.");
      window.location.href = "index.html";
      return;
    }

    // Reset local data (clears old deviceID)
    resetSessionData(sessionCode);

    // Reapply new deviceID + nickname after reset
    localStorage.setItem("deviceID", deviceID);
    localStorage.setItem("nickname", nickname);

    const playerRef = doc(db, "sessions", sessionCode, "players", deviceID);
    const existing = await getDocFromServer(playerRef);

    if (!existing.exists()) {
      console.log("🆕 Creating NEW PLAYER in session:", deviceID);

      await setDoc(playerRef, {
        deviceID,
        nickname,
        theoryScore: 0,
        theoryAccuracy: 0,
        matchScore: 0,
        examNet: 0,
        examCorrect: 0,
        examWrong: 0,
        safeTopic: "",
        joinedAt: Date.now()
      });
    } else {
      console.log("ℹ️ Player already existed — SHOULD NOT HAPPEN NOW");
    }

    // Create user object
    const userObj = {
      id: deviceID,
      username: nickname,
      provider: "session",
      school: `SESSION_${sessionCode}`,
      createdAt: Date.now()
    };

    setCurrentUser(userObj);

    localStorage.setItem("userWelcomeName", nickname);

    console.log("🎉 joinSession() COMPLETE — redirecting to home.html");
    window.location.href = "home.html";

  } catch (err) {
    console.error("❌ joinSession() ERROR:", err);
    alert("Could not join session. Check Firestore rules or network.");
    window.location.href = "index.html";
  }
}

joinSession();





