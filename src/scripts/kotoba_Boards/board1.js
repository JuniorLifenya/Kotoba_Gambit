const BOARD1_STEPS = [

  // MOVE 1: NAME
  {
    id: "name",

    prompt: {
      ja: "はじめまして！お名前は何ですか？",
      en: "Nice to meet you! What is your name?"
    },

    instruction: "Introduce yourself.",

    type: "text",

    label: "Your name",
    placeholder: "アレックス",

    frame: "私は + name + です。",

    build: (value) => `私は${value}です。`,

    noteTitle: "The topic marker は",

    noteText:
      "は introduces what the sentence is about. " +
      "When used as this grammatical particle, it is pronounced 'wa'.",

    reply: (value) => ({
      ja: `${value}さんですね。よろしくお願いします！`,
      en: `So you are ${value}. Nice to meet you!`
    })
  },


  // MOVE 2: ORIGIN
  {
    id: "origin",

    prompt: {
      ja: "どちらから来ましたか？",
      en: "Where are you from?"
    },

    instruction: "Choose your country of origin.",

    type: "choice",

    frame: "Country + から来ました。",

    choices: [
      { value: "ノルウェー", en: "Norway" },
      { value: "カナダ", en: "Canada" },
      { value: "インド", en: "India" },
      { value: "アメリカ", en: "United States" }
    ],

    build: (value) => `${value}から来ました。`,

    noteTitle: "The particle から",

    noteText:
      "から marks the point of origin. " +
      "来ました is the polite past form of 来る (to come).",

    reply: (value) => ({
      ja: `${value}から来たんですね！`,
      en: `Ah, so you are from ${value}!`
    })
  },


  // MOVE 3: OCCUPATION
  {
    id: "occupation",

    prompt: {
      ja: "何をしていますか？",
      en: "What do you do?"
    },

    instruction: "Choose an occupation or activity.",

    type: "choice",

    frame: "私は + occupation + です。",

    choices: [
      { value: "学生", en: "Student" },
      { value: "会社員", en: "Company employee" },
      { value: "教師", en: "Teacher" },
      { value: "エンジニア", en: "Engineer" }
    ],

    build: (value) => `私は${value}です。`,

    noteTitle: "The polite ending です",

    noteText:
      "です forms a polite nominal predicate. " +
      "Here it allows you to identify your occupation or role.",

    reply: (value) => ({
      ja: `${value}なんですね。なるほど！`,
      en: `I see! So you are ${value}.`
    })
  },


  // MOVE 4: PREFERENCES
  {
    id: "preference",

    prompt: {
      ja: "何が好きですか？",
      en: "What do you like?"
    },

    instruction: "Choose something you enjoy.",

    type: "choice",

    frame: "私は + interest + が好きです。",

    choices: [
      { value: "音楽", en: "Music" },
      { value: "スポーツ", en: "Sports" },
      { value: "読書", en: "Reading" },
      { value: "映画", en: "Movies" }
    ],

    build: (value) => `${value}が好きです。`,

    noteTitle: "好き and the particle が",

    noteText:
      "好き describes something that you like. " +
      "In this construction, が marks the thing that is liked. " +
      "Notice that the topic can be omitted when it is understood.",

    reply: (value) => ({
      ja: `${value}が好きなんですね！`,
      en: `So you like ${value}!`
    })
  },


  // MOVE 5: ASK A QUESTION
  {
    id: "question",

    prompt: {
      ja: "今度は、あなたから質問してください。",
      en: "Now, ask me a question."
    },

    instruction: "Select a question to continue the conversation.",

    type: "choice",

    frame: "Construct a complete question.",

    choices: [
      {
        value: "趣味は何ですか？",
        en: "What are your hobbies?"
      },
      {
        value: "好きな食べ物は何ですか？",
        en: "What food do you like?"
      }
    ],

    build: (value) => value,

    noteTitle: "Question formation",

    noteText:
      "何 means 'what'. か marks a polite question. " +
      "Notice how the question can be built around a topic.",

    reply: (value) => {
      if (value === "趣味は何ですか？") {
        return {
          ja: "私の趣味は読書です。",
          en: "My hobby is reading."
        };
      }

      return {
        ja: "寿司が好きです。",
        en: "I like sushi."
      };
    }
  }

];


// ======================================================
// BOARD I — INTERACTION ENGINE
// ======================================================

export function mountBoard1() {

  const arenaBubble =
  document.querySelector("#board1-bubble");
  
  const startButton = document.querySelector("#start-board1");
  const game = document.querySelector("#board1-game");
  const closeButton = document.querySelector("#close-board1");

  const log = document.querySelector("#board1-log");
  const builder = document.querySelector("#board1-builder");

  const form = document.querySelector("#board1-form");
  const submitButton = document.querySelector("#board1-submit");

  const preview = document.querySelector("#board1-preview");

  const progressText =
    document.querySelector("#board1-progress-text");

  const progressPercent =
    document.querySelector("#board1-progress-percent");

  const progressBar =
    document.querySelector("#board1-progress");

  const progressFill =
    document.querySelector("#board1-progress-fill");

  const noteTitle =
    document.querySelector("#board1-note-title");

  const noteText =
    document.querySelector("#board1-note-text");

  const complete =
    document.querySelector("#board1-complete");

  const restartButton =
    document.querySelector("#board1-restart");


  // Check that all required elements exist.
  const required = [
    startButton,
    game,
    closeButton,
    log,
    builder,
    form,
    submitButton,
    preview,
    complete,
    restartButton
  ];

  if (required.some(element => !element)) {
    console.error(
      "Kotoba Gambit: Board I could not initialise. " +
      "Check the Astro markup and element IDs."
    );

    return;
  }


  // SESSION STATE
  let currentStep = 0;
  let selectedValue = "";
  let choiceButtons = [];


  // --------------------------------------------------
  // CONVERSATION DISPLAY
  // --------------------------------------------------

function addBubble(speaker, japanese, english = "") {

  // Keep the conversation history in the log.
  const bubble = document.createElement("article");

  bubble.className =
    `dialogue-bubble dialogue-bubble--${speaker}`;

  const label = document.createElement("span");

  label.className = "dialogue-speaker";

  label.textContent =
    speaker === "partner" ? "PARTNER" : "YOU";

  const japaneseText = document.createElement("p");

  japaneseText.className = "dialogue-japanese";
  japaneseText.lang = "ja";
  japaneseText.textContent = japanese;

  bubble.append(label, japaneseText);

  if (english) {

    const translation = document.createElement("p");

    translation.className = "dialogue-translation";
    translation.lang = "en";
    translation.textContent = english;

    bubble.append(translation);

  }

  log.append(bubble);


  // Display the partner's dialogue above the opponent.
  if (speaker === "partner" && arenaBubble) {

    const japanese = document.createElement("span");

    japanese.lang = "ja";
    japanese.textContent = japaneseText.textContent;

    arenaBubble.replaceChildren(japanese);

    if (english) {

      const translation = document.createElement("small");

      translation.lang = "en";
      translation.textContent = english;

      arenaBubble.append(translation);

    }

    arenaBubble.hidden = false;

  }

  log.scrollTop = log.scrollHeight;

}

  // --------------------------------------------------
  // PROGRESS DISPLAY
  // --------------------------------------------------

  function updateProgress() {

    const percent =
      Math.round(
        ((currentStep + 1) / BOARD1_STEPS.length) * 100
      );

    progressText.textContent =
      `Move ${currentStep + 1} of ${BOARD1_STEPS.length}`;

    progressPercent.textContent = `${percent}%`;

    progressFill.style.width = `${percent}%`;

    progressBar.setAttribute("aria-valuenow", percent);
  }


  // --------------------------------------------------
  // SENTENCE PREVIEW
  // --------------------------------------------------

  function updatePreview() {

    const step = BOARD1_STEPS[currentStep];

    preview.textContent = selectedValue
      ? step.build(selectedValue)
      : "Your sentence will appear here.";

    submitButton.disabled = !selectedValue;
  }


  // --------------------------------------------------
  // SELECT A VOCABULARY TOKEN
  // --------------------------------------------------

  function selectValue(value) {

    selectedValue = value;

    choiceButtons.forEach(button => {

      const active =
        button.dataset.value === value;

      button.setAttribute(
        "aria-pressed",
        String(active)
      );

    });

    updatePreview();
  }


  // --------------------------------------------------
  // BUILD THE CURRENT INTERACTION
  // --------------------------------------------------

  function renderBuilder(step) {

    builder.replaceChildren();

    choiceButtons = [];

    selectedValue = "";


    // Instruction
    const instruction = document.createElement("p");

    instruction.className = "board1-instruction";

    instruction.textContent = step.instruction;


    // Grammatical frame
    const frame = document.createElement("p");

    frame.className = "board1-frame";

    frame.textContent = step.frame;


    builder.append(instruction, frame);


    // TEXT INPUT: MOVE 1
    if (step.type === "text") {

      const label = document.createElement("label");

      label.className = "board1-input-label";

      const inputId = "board1-name-input";

      label.htmlFor = inputId;

      label.textContent =
        "Your name (katakana is recommended; Latin letters are accepted)";


      const input = document.createElement("input");

      input.id = inputId;
      input.type = "text";

      input.placeholder = step.placeholder;

      input.maxLength = 24;

      input.autocomplete = "off";

      input.spellcheck = false;

      input.lang = "ja";

      input.className = "board1-text-input";


      input.addEventListener("input", () => {

        selectedValue = input.value.trim();

        updatePreview();

      });


      builder.append(label, input);

    }


    // CHOICE INPUT: MOVES 2–5
    if (step.type === "choice") {

      const tray = document.createElement("div");

      tray.className = "board1-token-tray";


      step.choices.forEach(choice => {

        const token = document.createElement("button");

        token.type = "button";

        token.className = "board1-word-token";

        token.dataset.value = choice.value;

        token.setAttribute("aria-pressed", "false");


        const japanese = document.createElement("span");

        japanese.className = "token-japanese";

        japanese.lang = "ja";

        japanese.textContent = choice.value;


        const english = document.createElement("span");

        english.className = "token-english";

        english.textContent = choice.en;


        token.append(japanese, english);


        token.addEventListener("click", () => {

          selectValue(choice.value);

        });


        choiceButtons.push(token);

        tray.append(token);

      });


      builder.append(tray);

    }


    updatePreview();
  }


  // --------------------------------------------------
  // LOAD A NEW CONVERSATIONAL TURN
  // --------------------------------------------------

  function renderStep() {

    const step = BOARD1_STEPS[currentStep];

    updateProgress();

    noteTitle.textContent = step.noteTitle;

    noteText.textContent = step.noteText;

    renderBuilder(step);

    addBubble(
      "partner",
      step.prompt.ja,
      step.prompt.en
    );

  }


  // --------------------------------------------------
  // SUBMIT THE LEARNER'S RESPONSE
  // --------------------------------------------------

  function submitMove(event) {

    event.preventDefault();


    if (!selectedValue) return;


    const step = BOARD1_STEPS[currentStep];

    const answer = selectedValue.trim();

    if (!answer) return;


    // Construct the complete Japanese sentence.
    const sentence = step.build(answer);


    // Display learner contribution.
    addBubble("learner", sentence);


    // Generate the partner's contextual response.
    const reply = step.reply(answer);

    addBubble(
      "partner",
      reply.ja,
      reply.en
    );


    // Move forward.
    currentStep++;

    selectedValue = "";


    // Check whether the Opening is complete.
    if (currentStep >= BOARD1_STEPS.length) {

      finishBoard1();

      return;
    }


    // Load the next turn.
    renderStep();

  }


  // --------------------------------------------------
  // COMPLETION
  // --------------------------------------------------

  function finishBoard1() {

    progressText.textContent = "Opening complete";

    progressPercent.textContent = "100%";

    progressFill.style.width = "100%";

    progressBar.setAttribute("aria-valuenow", 100);

    form.hidden = true;

    complete.hidden = false;

  }


  // --------------------------------------------------
  // RESET SESSION
  // --------------------------------------------------

  function resetBoard1() {

    currentStep = 0;

    selectedValue = "";

    log.replaceChildren();

    form.hidden = false;

    complete.hidden = true;

    renderStep();

  }


 // --------------------------------------------------
// ARENA TRANSITION
// --------------------------------------------------

function setArenaMode(active) {

  document.dispatchEvent(
    new CustomEvent("kotoba:arena-mode", {
      detail: { active }
    })
  );

}


// --------------------------------------------------
// OPEN BOARD I
// --------------------------------------------------

function openBoard1() {

  resetBoard1();

  game.hidden = false;

  document.body.classList.add("game-active");

  // Notify the Three.js world.
  setArenaMode(true);

  closeButton.focus();

}


// --------------------------------------------------
// CLOSE BOARD I
// --------------------------------------------------

function closeBoard1() {
  
    if (arenaBubble) {
    arenaBubble.hidden = true;
  }
  game.hidden = true;

  document.body.classList.remove("game-active");

  // Restore the introductory environment.
  setArenaMode(false);

  startButton.focus();

}


  // EVENT LISTENERS

  startButton.addEventListener("click", openBoard1);

  closeButton.addEventListener("click", closeBoard1);

  restartButton.addEventListener("click", resetBoard1);

  form.addEventListener("submit", submitMove);


  // Escape closes the current game interface.
  document.addEventListener("keydown", event => {

    if (
      event.key === "Escape" &&
      !game.hidden
    ) {
      closeBoard1();
    }

  });

}