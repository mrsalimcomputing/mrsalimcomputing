import { hideAllScreens } from "../navigation.js";
import { saveBinaryScore } from "../saveBinaryScore.js";

// ===============================
// HEX → DENARY QUIZ ENGINE
// ===============================

let score = 0;
let timeLeft = 60;
let correctAnswer = null;
let timerInterval = null;
let lockInput = false;

let questionsAttempted = 0;
let correctAnswers = 0;
let accuracy = 0;

// DOM elements
const rulesPopup = document.getElementById("binaryRulesPopup");
const endPopup = document.getElementById("binaryEndPopup");
const endScoreText = document.getElementById("binaryEndScore");
const endAccuracyText = document.getElementById("binaryEndAccuracy");
const quitBtn = document.getElementById("binaryQuitBtn");

// ===============================
// SHOW RULES
// ===============================
export function showHexDenaryRules() {
    rulesPopup.style.display = "flex";
}

// ===============================
// TIMER
// ===============================
function startHexDenaryTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        timeLeft--;

        document.getElementById("time").textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            endHexDenaryQuiz();
        }
    }, 1000);
}

// ===============================
// START QUIZ
// ===============================
export function startHexDenaryQuiz() {

    rulesPopup.style.display = "none";
    endPopup.style.display = "none";

    hideAllScreens();

    document.getElementById("gameScreen").style.display = "block";

    score = 0;
    timeLeft = 60;
    lockInput = false;

    questionsAttempted = 0;
    correctAnswers = 0;
    accuracy = 0;

    updateStatsBar();

    document.getElementById("time").textContent = timeLeft;

    startHexDenaryTimer();
    generateQuestion();
}

// ===============================
// GENERATE QUESTION
// ===============================
function generateQuestion() {

    lockInput = false;

    // Generate random 2-digit hexadecimal (00-FF)
    const number = Math.floor(Math.random() * 256);

    const hex = number.toString(16).toUpperCase().padStart(2, "0");

    // Convert hexadecimal → denary
    correctAnswer = parseInt(hex, 16);

    document.getElementById("questionBox").textContent =
        `Convert ${hex} to denary`;

    let answers = [correctAnswer];

    // Generate 11 unique wrong answers
    while (answers.length < 12) {

        const wrong = Math.floor(Math.random() * 256);

        if (!answers.includes(wrong)) {
            answers.push(wrong);
        }
    }

    // Shuffle answers
    for (let i = answers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    const buttons = document.querySelectorAll(".quiz-btn");

    buttons.forEach((btn, index) => {

        btn.disabled = false;

        btn.textContent = answers[index];

        btn.onclick = () => checkAnswer(answers[index]);
    });
}

// ===============================
// CHECK ANSWER
// ===============================
function checkAnswer(selected) {

    if (lockInput) return;

    lockInput = true;

    const buttons = document.querySelectorAll(".quiz-btn");

    buttons.forEach(btn => btn.disabled = true);

    const isCorrect = selected === correctAnswer;

    questionsAttempted++;

    if (isCorrect) {

        score += 1;
        correctAnswers++;

        flashCorrect();

    } else {

        score = Math.max(0, score - 1);

        flashWrong();
    }

    // Calculate actual accuracy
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

    setTimeout(() => {
        box.style.background = "#ffffff";
    }, 150);
}

function flashWrong() {

    const box = document.getElementById("questionBox");

    box.style.background = "#ffcccc";

    setTimeout(() => {
        box.style.background = "#ffffff";
    }, 150);
}

// ===============================
// END QUIZ
// ===============================
function endHexDenaryQuiz() {

    clearInterval(timerInterval);

    lockInput = true;

    const buttons = document.querySelectorAll(".quiz-btn");

    buttons.forEach(btn => btn.disabled = true);

    endScoreText.textContent = `Final Score: ${score}`;

    endAccuracyText.textContent =
        `Accuracy: ${accuracy.toFixed(0)}%`;

    // Save hex → denary score
    saveBinaryScore("hex to denary", "htd", score, accuracy);

    endPopup.style.display = "flex";
}

// ===============================
// UPDATE TOP BAR
// ===============================
function updateStatsBar() {

    document.getElementById("score").textContent = score;

    document.getElementById("questionCount").textContent =
        questionsAttempted;

    document.getElementById("accuracy").textContent =
        `${accuracy.toFixed(0)}%`;
}

// ===============================
// QUIT BUTTON
// ===============================
if (quitBtn) {

    quitBtn.onclick = () => {

        clearInterval(timerInterval);

        window.history.back();
    };
}
