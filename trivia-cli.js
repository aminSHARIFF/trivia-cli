#!/usr/bin/env node

const readline = require('readline');

// --- Configuration ---
const TOTAL_GAME_SECONDS = 60; // overall time cap for the whole quiz
const PER_QUESTION_SECONDS = 15; // time cap per question

const questions = [
  {
    id: 1,
    q: 'Which language runs in a web browser?',
    choices: ['A. Java', 'B. C', 'C. JavaScript', 'D. Python'],
    answer: 'C'
  },
  {
    id: 2,
    q: 'What does CSS stand for?',
    choices: ['A. Central Style Sheets', 'B. Cascading Style Sheets', 'C. Computer Style Sheets', 'D. Colorful Style Sheets'],
    answer: 'B'
  },
  {
    id: 3,
    q: 'Which company developed the React library?',
    choices: ['A. Google', 'B. Facebook', 'C. Microsoft', 'D. Twitter'],
    answer: 'B'
  },
  {
    id: 4,
    q: 'Which built-in method returns the length of a string in JavaScript?',
    choices: ['A. size()', 'B. length()', 'C. len()', 'D. substr()'],
    answer: 'B'
  },
  {
    id: 5,
    q: 'Which of these is an array iteration method?',
    choices: ['A. map()', 'B. loop()', 'C. walk()', 'D. iterate()'],
    answer: 'A'
  }
];

// --- Game state ---
let currentIndex = 0;
const responses = []; // will store {questionId, selected, correct, timedOut}
let overallTimer = null;
let overallTimeLeft = TOTAL_GAME_SECONDS;
let overallInterval = null;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: true
});

function printWelcome() {
  console.clear();
  console.log('=== Welcome to Trivia CLI ===');
  console.log(`You have ${TOTAL_GAME_SECONDS} seconds to answer as many questions as you can.`);
  console.log(`Each question has a ${PER_QUESTION_SECONDS}-second time limit.`);
  console.log('Type the letter of your choice (A, B, C, D) and press Enter.');
  console.log('Press Ctrl+C at any time to exit.');
  console.log('');
}

function startOverallTimer(onExpire) {
  overallTimeLeft = TOTAL_GAME_SECONDS;
  overallInterval = setInterval(() => {
    overallTimeLeft -= 1;
  }, 1000);
  overallTimer = setTimeout(() => {
    clearInterval(overallInterval);
    onExpire();
  }, TOTAL_GAME_SECONDS * 1000);
}

function stopOverallTimer() {
  if (overallTimer) clearTimeout(overallTimer);
  if (overallInterval) clearInterval(overallInterval);
}

function askQuestion(question) {
  return new Promise((resolve) => {
    console.log(`\nQ${question.id}: ${question.q}`);
    question.choices.forEach(choice => console.log('  ' + choice));

    let timedOut = false;

    const perQuestionTimer = setTimeout(() => {
      timedOut = true;
      console.log('\nTime is up for this question! Moving on...');
      resolve({ selected: null, timedOut: true });
    }, PER_QUESTION_SECONDS * 1000);

    rl.question('\nYour answer: ', (input) => {
      if (timedOut) return; // ignore input that arrives after timeout resolved
      clearTimeout(perQuestionTimer);
      const cleaned = (input || '').trim().toUpperCase();
      resolve({ selected: cleaned || null, timedOut: false });
    });
  });
}

async function runQuiz() {
  printWelcome();

  let finishedEarly = false;

  startOverallTimer(() => {
    console.log('\n\n=== Time is up! Overall game timer expired. ===');
    finishedEarly = true;
    endGame();
  });

  // iterate through questions sequentially
  while (currentIndex < questions.length && !finishedEarly) {
    const q = questions[currentIndex];
    console.log(`\n--- Question ${currentIndex + 1} of ${questions.length} ---`);

    // show remaining overall time
    console.log(`Overall time left: ${overallTimeLeft}s`);

    // ask and wait for answer OR per-question timeout
    const { selected, timedOut } = await askQuestion(q);

    const correct = !timedOut && selected === q.answer;

    if (timedOut) {
      console.log(`Correct answer was: ${q.answer}`);
    } else if (selected === null) {
      console.log('No answer provided.');
      console.log(`Correct answer was: ${q.answer}`);
    } else if (correct) {
      console.log('Correct! Nice one.');
    } else {
      console.log(`Incorrect. The correct answer was: ${q.answer}`);
    }

    responses.push({ questionId: q.id, selected, correct, timedOut });

    currentIndex += 1;

    // if overall time already expired, break
    if (overallTimeLeft <= 0) {
      finishedEarly = true;
      console.log('\nOverall time ran out.');
    }
  }

  // if loop ended naturally without overall timer expiry, end the game
  if (!finishedEarly) {
    endGame();
  }
}

function endGame() {
  stopOverallTimer();
  rl.pause();

  const correctCount = responses.filter(r => r.correct).length; // using array.filter
  const totalAsked = responses.length;
  const percent = totalAsked === 0 ? 0 : Math.round((correctCount / totalAsked) * 100);

  console.log('\n=== Game Over ===');
  console.log(`You answered ${correctCount} out of ${totalAsked} correctly. (${percent}%)`);

  // use array.map to make a summary (requirement: use array iteration method)
  const summaryLines = responses.map(r => {
    const q = questions.find(qq => qq.id === r.questionId);
    const sel = r.timedOut ? '[TIMED OUT]' : (r.selected || '[NO ANSWER]');
    return `Q${q.id}: ${q.q} -> Your: ${sel} | Correct: ${q.answer} | ${r.correct ? '✓' : '✗'}`;
  });

  console.log('\n--- Summary ---');
  summaryLines.forEach(line => console.log(line));

  console.log('\nThank you for playing!');
  console.log('To play again, run `node trivia-cli.js`');

  // close the readline and exit cleanly
  rl.close();
  process.exit(0);
}

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n\nDetected exit (Ctrl+C). Ending game...');
  endGame();
});

// --- Start the quiz when script is run ---
runQuiz();
