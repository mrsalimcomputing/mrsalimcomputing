import { hideAllScreens } from "./navigation.js";
import { saveBinaryScore } from "./saveBinaryScore.js";

// ===============================
// BINARY ADDITION QUIZ ENGINE (ACCURACY SYSTEM)
// ===============================

let score = 0;
let timeLeft = 60;
let correctAnswer = null;
let timerInterval = null;
let lockInput = false;

let correctAnswers = 0;
let questionsAttempted = 0;
let accuracy = 0;

// DOM elements
const rulesPopup = document.getElementById("binaryRulesPopup");
const endPopup = document.getElementById("binaryEndPopup");
const endScoreText = document.getElementById("binaryEndScore");
const endAccuracyText = document.getElementById("binaryEndAccuracy");
const startBtn = document.getElementById("startBinaryBtn");
const playAgainBtn = document.getElementById("playAgainBinaryBtn");
const quitBtn = document.getElementById("binaryQuitBtn");

// ===============================
// SHOW RULES
// ===============================
export function showBinaryAdditionRules() {
    rulesPopup.style.display = "flex";
}

// ===============================
// TIMER
// ===============================
function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        timeLeft--;
        document.getElementById("time").textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            endQuiz();
        }
    }, 1000);
}

// ===============================
// START QUIZ
// ===============================
export function startBinaryAdditionQuiz() {

    rulesPopup.style.display = "none";
    endPopup.style.display = "none";

    hideAllScreens();
    document.getElementById("gameScreen").style.display = "block";

    score = 0;
    timeLeft = 60;
    lockInput = false;

    correctAnswers = 0;
    questionsAttempted = 0;
    accuracy = 0;
    updateStatsBar();

    document.getElementById("time").textContent = timeLeft;

    startTimer();
    generateQuestion();
}

// ===============================
// GENERATE QUESTION
// 8-BIT INPUTS → 9-BIT ANSWERS
// ===============================
function generateQuestion() {

    lockInput = false;

    // Generate two 8-bit numbers (0–255)
    const a = Math.floor(Math.random() * 256);
    const b = Math.floor(Math.random() * 256);

    // Display both numbers as 8-bit binary
    const binA = a.toString(2).padStart(8, "0");
    const binB = b.toString(2).padStart(8, "0");

    // Add normally without removing the carry bit
    const sum = a + b;

    // Always display the correct answer as 9 bits
    correctAnswer = sum.toString(2).padStart(9, "0");

    // Display the question
    document.getElementById("questionBox").textContent =
        `${binA} + ${binB}`;

    // Include the correct answer
    let answers = [correctAnswer];

    // Generate 11 unique incorrect answers
    while (answers.length < 12) {

        // Possible sums range from 0 to 510
        const wrongNumber = Math.floor(Math.random() * 511);

        // Convert every answer to 9-bit binary
        const wrong = wrongNumber
            .toString(2)
            .padStart(9, "0");

        // Prevent duplicate answers
        if (!answers.includes(wrong)) {
            answers.push(wrong);
        }
    }

    // Shuffle answer positions
    answers.sort(() => Math.random() - 0.5);

    // Update all 12 answer buttons
    const buttons = document.querySelectorAll(".quiz-btn");

    buttons.forEach((btn, index) => {
        btn.disabled = false;
        btn.textContent = answers[index];
        btn.onclick = () => checkAnswer(answers[index]);
    });
}

// ===============================
// CHECK ANSWER (ACCURACY SYSTEM)
// ===============================
function checkAnswer(selected) {

    if (lockInput) return;
    lockInput = true;

    const buttons = document.querySelectorAll(".quiz-btn");
    buttons.forEach(btn => btn.disabled = true);

    const isCorrect = selected === correctAnswer;

    questionsAttempted++;

    if (isCorrect) {
        correctAnswers++;
        score += 1;
        flashCorrect();
    } else {
        score = Math.max(0, score - 1);
        flashWrong();
    }

    accuracy = (correctAnswers / questionsAttempted) * 100;

    updateStatsBar();

    generateQuestion();
}

// ===============================
// VISUAL FEEDBACK
// ===============================
function flashCorrect() {
    const box = document.getElementById("questionBox");
    box.style.background = "#c8ffcc";
    setTimeout(() => box.style.background = "#ffffff", 150);
}

function flashWrong() {
    const box = document.getElementById("questionBox");
    box.style.background = "#ffcccc";
    setTimeout(() => box.style.background = "#ffffff", 150);
}

// ===============================
// END QUIZ
// ===============================
async function endQuiz() {

    clearInterval(timerInterval);

    const buttons = document.querySelectorAll(".quiz-btn");
    buttons.forEach(btn => btn.disabled = true);

    endScoreText.textContent = `Final Score: ${score}`;
    endAccuracyText.textContent = `Accuracy: ${accuracy.toFixed(0)}%`;

    // ⭐ SAVE SCORE FOR LEADERBOARD
    if (endPopup) endPopup.style.display = "flex";
    try {
        const result = await saveBinaryScore("binary addition", "ba", score, accuracy);
        console.log("Score save result:", result);
    } catch (error) {
        console.error("Score could not be saved:", error);
        alert("Your score could not be saved. Please check your connection.");
    }

    endPopup.style.display = "flex";
}

// ===============================
// UPDATE TOP BAR
// ===============================
function updateStatsBar() {
    document.getElementById("score").textContent = score;
    document.getElementById("questionCount").textContent = questionsAttempted;
    document.getElementById("accuracy").textContent = `${accuracy.toFixed(0)}%`;
}



if (quitBtn) {
    quitBtn.onclick = () => {
        clearInterval(timerInterval);
        window.history.back();
    };
}





