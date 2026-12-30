// Keep the app's in-memory decks and selected deck ID in one place.
const decks = [];
let selectedDeckId = null;
let nextDeckId = 1;
let nextFlashcardId = 1;
let currentFlashcardIndex = 0;

// Get the existing page elements so the controls can update the interface.
const deckSelect = document.getElementById("deck-select");
const newDeckNameInput = document.getElementById("new-deck-name");
const newDeckNameError = document.getElementById("new-deck-name-error");
const createDeckButton = document.getElementById("create-deck-button");
const deckCreationFeedback = document.getElementById("deck-creation-feedback");
const questionInput = document.getElementById("question-input");
const questionValidationMessage = document.getElementById("question-validation-message");
const answerInput = document.getElementById("answer-input");
const answerValidationMessage = document.getElementById("answer-validation-message");
const addFlashcardButton = document.getElementById("add-flashcard-button");
const flashcardCreationFeedback = document.getElementById("flashcard-creation-feedback");
const searchInput = document.getElementById("flashcard-search");
const previousCardButton = document.getElementById("previous-card-button");
const flipCardButton = document.getElementById("flip-card-button");
const nextCardButton = document.getElementById("next-card-button");
const shuffleCardsButton = document.getElementById("shuffle-cards-button");
const flashcardSideHeading = document.getElementById("flashcard-side-heading");
const flashcardContent = document.getElementById("flashcard-content");
const appStatusMessage = document.getElementById("app-status-message");
const cardCounter = document.getElementById("card-counter");
const flashcardForm = document.getElementById("flashcard-form");

// Find the selected deck and send updates to the page's accessible status area.
function getSelectedDeck() {
  return decks.find((deck) => deck.id === selectedDeckId) || null;
}

function updateStatus(message) {
  appStatusMessage.textContent = message;
}

function getDeckNameError(rawName) {
  if (rawName.length === 0) {
    return "Enter a deck name.";
  }

  const name = rawName.trim();

  if (name.length === 0) {
    return "A deck name cannot contain only spaces.";
  }

  const duplicateDeck = decks.some(
    (deck) => deck.name.toLowerCase() === name.toLowerCase()
  );

  if (duplicateDeck) {
    return "A deck with this name already exists. Choose a different name.";
  }

  return "";
}

// Show the error as the input's description; focusing the field announces it.
function showDeckNameError(message) {
  newDeckNameError.textContent = message;
  newDeckNameError.hidden = false;
  newDeckNameInput.setAttribute("aria-invalid", "true");
}

function clearDeckNameError() {
  newDeckNameError.textContent = "";
  newDeckNameError.hidden = true;
  newDeckNameInput.removeAttribute("aria-invalid");
}

function clearDeckCreationFeedback() {
  deckCreationFeedback.textContent = "";
}

function getFlashcardFieldError(value, fieldName) {
  if (value.length === 0) {
    return `Enter a ${fieldName.toLowerCase()}.`;
  }

  if (value.trim().length === 0) {
    return `The ${fieldName.toLowerCase()} cannot contain only spaces.`;
  }

  return "";
}

function showFlashcardFieldError(input, messageElement, message) {
  messageElement.textContent = message;
  messageElement.hidden = false;
  input.setAttribute("aria-invalid", "true");
}

function clearFlashcardFieldError(input, messageElement) {
  messageElement.textContent = "";
  messageElement.hidden = true;
  input.removeAttribute("aria-invalid");
}

function clearFlashcardCreationFeedback() {
  flashcardCreationFeedback.textContent = "";
}

function handleFlashcardFieldInvalid(input, messageElement, fieldName) {
  clearFlashcardCreationFeedback();
  showFlashcardFieldError(
    input,
    messageElement,
    getFlashcardFieldError(input.value, fieldName)
  );
}

function handleFlashcardFieldInput(input, messageElement, fieldName) {
  clearFlashcardCreationFeedback();

  if (input.getAttribute("aria-invalid") !== "true") {
    return;
  }

  const validationError = getFlashcardFieldError(input.value, fieldName);

  if (validationError) {
    showFlashcardFieldError(input, messageElement, validationError);
  } else {
    clearFlashcardFieldError(input, messageElement);
  }
}

// Enable only the controls that make sense for the selected deck.
function updateSelectedDeckView() {
  const selectedDeck = getSelectedDeck();
  const hasSelectedDeck = selectedDeck !== null;
  const hasCards = hasSelectedDeck && selectedDeck.cards.length > 0;

  questionInput.disabled = !hasSelectedDeck;
  answerInput.disabled = !hasSelectedDeck;
  addFlashcardButton.disabled = !hasSelectedDeck;
  searchInput.disabled = !hasCards;
  previousCardButton.disabled = !hasCards;
  flipCardButton.disabled = !hasCards;
  nextCardButton.disabled = !hasCards;
  shuffleCardsButton.disabled = !hasCards;

  flashcardSideHeading.textContent = "Question";

  if (!selectedDeck) {
    flashcardContent.textContent = "Choose a deck to see its flashcards.";
    cardCounter.textContent = "Card 0 of 0.";
    return;
  }

  if (!hasCards) {
    currentFlashcardIndex = 0;
    flashcardContent.textContent =
      `"${selectedDeck.name}" is empty. Add a flashcard to get started.`;
    cardCounter.textContent = "Card 0 of 0.";
    return;
  }

  if (
    currentFlashcardIndex < 0 ||
    currentFlashcardIndex >= selectedDeck.cards.length
  ) {
    currentFlashcardIndex = 0;
  }

  const currentFlashcard = selectedDeck.cards[currentFlashcardIndex];
  cardCounter.textContent =
    `Card ${currentFlashcardIndex + 1} of ${selectedDeck.cards.length}.`;
  flashcardContent.textContent = currentFlashcard.question;
}

// Log the current in-memory state to help inspect deck creation while learning.
function logDeckState() {
  console.log("Decks:", decks);
  console.log("Selected deck ID:", selectedDeckId);
}

// Create a deck from a validated name and select it immediately.
function createDeck() {
  const rawName = newDeckNameInput.value;
  const name = rawName.trim();
  const validationError = getDeckNameError(rawName);

  if (validationError) {
    clearDeckCreationFeedback();
    showDeckNameError(validationError);
    newDeckNameInput.focus();
    return;
  }

  clearDeckNameError();

  const deck = {
    id: `deck-${nextDeckId}`,
    name,
    cards: [],
  };
  nextDeckId += 1;
  decks.push(deck);

  const option = document.createElement("option");
  option.value = deck.id;
  option.textContent = deck.name;
  deckSelect.appendChild(option);

  deckSelect.value = deck.id;
  selectedDeckId = deck.id;
  currentFlashcardIndex = 0;
  newDeckNameInput.value = "";

  updateSelectedDeckView();
  deckCreationFeedback.textContent =
    `Created and selected the "${deck.name}" deck.`;
  logDeckState();
}

// Clear validation as soon as the user fixes the current input problem.
function handleDeckNameInput() {
  clearDeckCreationFeedback();

  if (newDeckNameError.hidden) {
    return;
  }

  const validationError = getDeckNameError(newDeckNameInput.value);

  if (validationError) {
    showDeckNameError(validationError);
  } else {
    clearDeckNameError();
  }
}

// Switch the active deck when the user chooses a different dropdown option.
function selectDeck() {
  selectedDeckId = deckSelect.value || null;
  currentFlashcardIndex = 0;
  const selectedDeck = getSelectedDeck();

  updateSelectedDeckView();
  updateStatus(
    selectedDeck
      ? `Selected the "${selectedDeck.name}" deck.`
      : "No deck is selected."
  );
  logDeckState();
}

function handleFlashcardFormSubmit(event) {
  event.preventDefault();
  clearFlashcardCreationFeedback();

  const selectedDeck = getSelectedDeck();

  if (!selectedDeck) {
    flashcardCreationFeedback.textContent =
      "Select a deck before adding a flashcard.";
    return;
  }

  const questionError = getFlashcardFieldError(questionInput.value, "Question");
  const answerError = getFlashcardFieldError(answerInput.value, "Answer");

  if (questionError) {
    showFlashcardFieldError(
      questionInput,
      questionValidationMessage,
      questionError
    );
  } else {
    clearFlashcardFieldError(questionInput, questionValidationMessage);
  }

  if (answerError) {
    showFlashcardFieldError(answerInput, answerValidationMessage, answerError);
  } else {
    clearFlashcardFieldError(answerInput, answerValidationMessage);
  }

  if (questionError || answerError) {
    (questionError ? questionInput : answerInput).focus();
    return;
  }

  const flashcard = {
    id: `card-${nextFlashcardId}`,
    question: questionInput.value.trim(),
    answer: answerInput.value.trim(),
  };
  nextFlashcardId += 1;
  selectedDeck.cards.push(flashcard);
  currentFlashcardIndex = selectedDeck.cards.length - 1;

  flashcardForm.reset();
  clearFlashcardFieldError(questionInput, questionValidationMessage);
  clearFlashcardFieldError(answerInput, answerValidationMessage);
  updateSelectedDeckView();

  flashcardCreationFeedback.textContent =
    `Flashcard added to the "${selectedDeck.name}" deck.`;
  console.log("Created flashcard:", flashcard);
  console.log("Updated selected deck:", selectedDeck);
  logDeckState();
  questionInput.focus();
}

// Connect the deck controls and form to their beginner-friendly handlers.
createDeckButton.addEventListener("click", createDeck);
newDeckNameInput.addEventListener("input", handleDeckNameInput);
deckSelect.addEventListener("change", selectDeck);
questionInput.addEventListener("invalid", () => {
  handleFlashcardFieldInvalid(
    questionInput,
    questionValidationMessage,
    "Question"
  );
});
questionInput.addEventListener("input", () => {
  handleFlashcardFieldInput(
    questionInput,
    questionValidationMessage,
    "Question"
  );
});
answerInput.addEventListener("invalid", () => {
  handleFlashcardFieldInvalid(answerInput, answerValidationMessage, "Answer");
});
answerInput.addEventListener("input", () => {
  handleFlashcardFieldInput(answerInput, answerValidationMessage, "Answer");
});
flashcardForm.addEventListener("submit", handleFlashcardFormSubmit);

// Set the initial empty-deck message and log the starting application state.
updateSelectedDeckView();
logDeckState();