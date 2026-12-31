import { hideAllScreens } from "./navigation.js";
import { saveBinaryScore } from "./saveBinaryScore.js";


// ===============================
// HEX → DENARY QUIZ ENGINE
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
export function showHexBinaryRules() {
    rulesPopup.style.display = "flex";
}


// ===============================
// TIMER
// ===============================
function startHexBinaryTimer() {
    clearInterval(timerInterval);


    timerInterval = setInterval(() => {
        timeLeft--;
        document.getElementById("time").textContent = timeLeft;


        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            endHexBinaryQuiz();
        }
    }, 1000);
}


// ===============================
// START QUIZ
// ===============================
export function startHexBinaryQuiz() {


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


    startHexBinaryTimer();
    generateQuestion();
}


// ===============================
// GENERATE QUESTION
// ===============================
function generateQuestion() {


    lockInput = false;


    // Generate random 2-digit hexadecimal (00-FF)
    const hexDigits = "0123456789ABCDEF";
    const length = 2;


    let hex = "";
    for (let i = 0; i < length; i++) {
        hex += hexDigits[Math.floor(Math.random() * 16)];
    }


    // Convert hex → denary
    correctAnswer = parseInt(hex, 16);


    document.getElementById("questionBox").textContent =
        `Convert ${hex} to denary`;


    let answers = [correctAnswer];


    // Generate wrong denary answers
    while (answers.length < 12) {

        let wrong = Math.floor(Math.random() * 256);

        if (!answers.includes(wrong)) answers.push(wrong);
    }


    answers.sort(() => Math.random() - 0.5);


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
async function endHexBinaryQuiz() {


    clearInterval(timerInterval);


    const buttons = document.querySelectorAll(".quiz-btn");
    buttons.forEach(btn => btn.disabled = true);


    endScoreText.textContent = `Final Score: ${score}`;
    endAccuracyText.textContent = `Accuracy: ${accuracy.toFixed(0)}%`;


    if (endPopup) endPopup.style.display = "flex";


    try {


        const result = await saveBinaryScore("hex to denary", "htd", score, accuracy);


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