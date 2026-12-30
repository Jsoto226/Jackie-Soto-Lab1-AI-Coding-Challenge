// Keep the app's in-memory decks and selected deck ID in one place.
const STORAGE_KEY = "brainExeDecks";
const decks = [];
let selectedDeckId = null;
let nextDeckId = 1;
let nextFlashcardId = 1;
let persistenceWritesBlocked = false;
let persistenceStatusMessage = "";
let currentFlashcardIndex = 0;
let studyOrder = [];
let deckStudyOrder = [];
let activeSearchTerm = "";
let searchAnnouncementTimeout = null;
let isShowingAnswer = false;
let pendingDeleteDeckId = null;
let deleteWasConfirmed = false;
let pendingEditDeckId = null;
let pendingEditFlashcardId = null;
let pendingDeleteFlashcardDeckId = null;
let pendingDeleteFlashcardId = null;
let deleteFlashcardWasConfirmed = false;

// Get the existing page elements so the controls can update the interface.
const deckSelect = document.getElementById("deck-select");
const renameDeckButton = document.getElementById("rename-deck-button");
const deleteDeckButton = document.getElementById("delete-deck-button");
const deleteDeckDialog = document.getElementById("delete-deck-dialog");
const deleteDeckName = document.getElementById("delete-deck-name");
const deleteDeckCardCount = document.getElementById("delete-deck-card-count");
const deleteDeckCardLabel = document.getElementById("delete-deck-card-label");
const cancelDeleteDeckButton = document.getElementById(
  "cancel-delete-deck-button"
);
const confirmDeleteDeckButton = document.getElementById(
  "confirm-delete-deck-button"
);
const renameDeckDialog = document.getElementById("rename-deck-dialog");
const renameDeckForm = document.getElementById("rename-deck-form");
const renameDeckNameInput = document.getElementById("rename-deck-name");
const renameDeckNameError = document.getElementById("rename-deck-name-error");
const cancelRenameDeckButton = document.getElementById("cancel-rename-deck-button");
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
const flashcardSearchForm = document.getElementById("flashcard-search-form");
const clearSearchButton = document.getElementById("clear-search-button");
const searchResultsCount = document.getElementById("search-results-count");
const searchResultsAnnouncement = document.getElementById(
  "search-results-announcement"
);
const previousCardButton = document.getElementById("previous-card-button");
const flipCardButton = document.getElementById("flip-card-button");
const nextCardButton = document.getElementById("next-card-button");
const shuffleCardsButton = document.getElementById("shuffle-cards-button");
const flashcardDisplay = document.getElementById("flashcard-display");
const flashcardSideHeading = document.getElementById("flashcard-side-heading");
const flashcardContent = document.getElementById("flashcard-content");
const editFlashcardButton = document.getElementById("edit-flashcard-button");
const editFlashcardDialog = document.getElementById("edit-flashcard-dialog");
const editFlashcardForm = document.getElementById("edit-flashcard-form");
const editQuestionInput = document.getElementById("edit-question-input");
const editQuestionError = document.getElementById("edit-question-error");
const editAnswerInput = document.getElementById("edit-answer-input");
const editAnswerError = document.getElementById("edit-answer-error");
const cancelEditFlashcardButton = document.getElementById(
  "cancel-edit-flashcard-button"
);
const editFlashcardFeedback = document.getElementById(
  "edit-flashcard-feedback"
);
const deleteFlashcardButton = document.getElementById("delete-flashcard-button");
const deleteFlashcardDialog = document.getElementById(
  "delete-flashcard-dialog"
);
const deleteFlashcardQuestion = document.getElementById(
  "delete-flashcard-question"
);
const cancelDeleteFlashcardButton = document.getElementById(
  "cancel-delete-flashcard-button"
);
const confirmDeleteFlashcardButton = document.getElementById(
  "confirm-delete-flashcard-button"
);
const deleteFlashcardFeedback = document.getElementById(
  "delete-flashcard-feedback"
);
const appStatusMessage = document.getElementById("app-status-message");
const cardCounter = document.getElementById("card-counter");
const flashcardForm = document.getElementById("flashcard-form");

// Find the selected deck and send updates to the page's accessible status area.
function getSelectedDeck() {
  return decks.find((deck) => deck.id === selectedDeckId) || null;
}

function flashcardMatchesSearch(flashcard) {
  if (!activeSearchTerm) {
    return true;
  }

  return (
    flashcard.question.toLowerCase().includes(activeSearchTerm) ||
    flashcard.answer.toLowerCase().includes(activeSearchTerm)
  );
}

function getFilteredStudyOrder() {
  return deckStudyOrder.filter(flashcardMatchesSearch);
}

function updateStudyOrderForActiveSearch(
  preferredIndex = 0,
  preferredFlashcardId = null
) {
  const selectedDeck = getSelectedDeck();
  studyOrder = selectedDeck ? getFilteredStudyOrder() : [];

  if (studyOrder.length === 0) {
    currentFlashcardIndex = 0;
    return;
  }

  const preferredIndexInResults = preferredFlashcardId
    ? studyOrder.findIndex((card) => card.id === preferredFlashcardId)
    : -1;

  currentFlashcardIndex =
    preferredIndexInResults >= 0
      ? preferredIndexInResults
      : Math.min(Math.max(preferredIndex, 0), studyOrder.length - 1);
}

function clearFlashcardSearch() {
  if (searchAnnouncementTimeout !== null) {
    clearTimeout(searchAnnouncementTimeout);
    searchAnnouncementTimeout = null;
  }

  searchInput.value = "";
  activeSearchTerm = "";
  searchResultsAnnouncement.textContent = "";
}

function handleFlashcardSearchInput() {
  const searchTerm = searchInput.value.trim().toLowerCase();

  if (searchTerm === activeSearchTerm) {
    const selectedDeck = getSelectedDeck();
    clearSearchButton.disabled =
      !selectedDeck ||
      selectedDeck.cards.length === 0 ||
      searchInput.value.length === 0;
    return;
  }

  activeSearchTerm = searchTerm;
  updateStudyOrderForActiveSearch(0);
  currentFlashcardIndex = 0;
  isShowingAnswer = false;
  renderCurrentFlashcard("", false);
  announceSearchResultsAfterPause();
  console.log("Flashcard search updated:", {
    hasSearchTerm: Boolean(searchTerm),
  });
  console.log(
    "Matching flashcard IDs:",
    studyOrder.map((flashcard) => flashcard.id)
  );
}

function clearFlashcardSearchInput() {
  searchInput.value = "";
  handleFlashcardSearchInput();
  searchInput.focus();
}

function updateSearchResultsCount() {
  const selectedDeck = getSelectedDeck();
  const totalCount = selectedDeck ? selectedDeck.cards.length : 0;
  const matchingCount = selectedDeck ? studyOrder.length : 0;
  const matchingLabel = matchingCount === 1 ? "flashcard" : "flashcards";

  searchResultsCount.textContent =
    `${matchingCount} matching ${matchingLabel} of ${totalCount} total.`;
}

function announceSearchResultsAfterPause() {
  if (searchAnnouncementTimeout !== null) {
    clearTimeout(searchAnnouncementTimeout);
  }

  searchAnnouncementTimeout = setTimeout(() => {
    const selectedDeck = getSelectedDeck();
    const totalCount = selectedDeck ? selectedDeck.cards.length : 0;
    const matchingCount = selectedDeck ? studyOrder.length : 0;
    const matchingLabel = matchingCount === 1 ? "flashcard" : "flashcards";

    searchResultsAnnouncement.textContent = activeSearchTerm
      ? `Search results for "${searchInput.value.trim()}": ${matchingCount} ` +
          `matching ${matchingLabel} of ${totalCount} total.`
      : `Search cleared. Showing all ${totalCount} flashcards.`;
    searchAnnouncementTimeout = null;
  }, 300);
}

function updateStatus(message) {
  appStatusMessage.textContent = message;
}

function showPersistenceStatus(message) {
  persistenceStatusMessage = message;
  updateStatus(message);
}

function isValidSavedDeckData(savedData) {
  if (
    typeof savedData !== "object" ||
    savedData === null ||
    Array.isArray(savedData) ||
    !Array.isArray(savedData.decks)
  ) {
    return false;
  }

  const deckIds = new Set();
  const deckNames = new Set();
  const flashcardIds = new Set();

  for (const deck of savedData.decks) {
    if (
      typeof deck !== "object" ||
      deck === null ||
      Array.isArray(deck) ||
      typeof deck.id !== "string" ||
      deck.id.trim().length === 0 ||
      typeof deck.name !== "string" ||
      deck.name.trim().length === 0 ||
      !Array.isArray(deck.cards) ||
      deckIds.has(deck.id) ||
      deckNames.has(deck.name.trim().toLowerCase())
    ) {
      return false;
    }

    deckIds.add(deck.id);
    deckNames.add(deck.name.trim().toLowerCase());

    for (const flashcard of deck.cards) {
      if (
        typeof flashcard !== "object" ||
        flashcard === null ||
        Array.isArray(flashcard) ||
        typeof flashcard.id !== "string" ||
        flashcard.id.trim().length === 0 ||
        typeof flashcard.question !== "string" ||
        flashcard.question.trim().length === 0 ||
        typeof flashcard.answer !== "string" ||
        flashcard.answer.trim().length === 0 ||
        flashcardIds.has(flashcard.id)
      ) {
        return false;
      }

      flashcardIds.add(flashcard.id);
    }
  }

  return true;
}

function getNextGeneratedId(prefix, existingIds) {
  let highestId = 0;
  const idPattern = new RegExp(`^${prefix}-(\\d+)$`);

  for (const id of existingIds) {
    const match = idPattern.exec(id);
    if (match) {
      highestId = Math.max(highestId, Number(match[1]));
    }
  }

  return highestId + 1;
}

function renderDeckOptions() {
  while (deckSelect.options.length > 1) {
    deckSelect.remove(1);
  }

  for (const deck of decks) {
    const option = document.createElement("option");
    option.value = deck.id;
    option.textContent = deck.name;
    deckSelect.appendChild(option);
  }

  deckSelect.value = selectedDeckId || "";
}

function loadDecks() {
  persistenceWritesBlocked = false;
  persistenceStatusMessage = "";
  let savedData;

  try {
    const savedValue = window.localStorage.getItem(STORAGE_KEY);

    if (savedValue === null) {
      decks.length = 0;
      selectedDeckId = null;
      nextDeckId = 1;
      nextFlashcardId = 1;
      deckStudyOrder = [];
      studyOrder = [];
      currentFlashcardIndex = 0;
      isShowingAnswer = false;
      clearFlashcardSearch();
      renderDeckOptions();
      console.log("No saved Brain.exe data found; starting with empty decks.");
      return true;
    }

    savedData = JSON.parse(savedValue);
  } catch (error) {
    persistenceWritesBlocked = true;
    const message =
      error instanceof SyntaxError
        ? "Saved Brain.exe data is corrupted. It was left unchanged, and changes in this session will not be saved."
        : "Brain.exe could not access saved data in this browser. Changes in this session will not be saved.";
    showPersistenceStatus(message);
    console.error("Could not load saved Brain.exe data.", error);
    return false;
  }

  if (!isValidSavedDeckData(savedData)) {
    persistenceWritesBlocked = true;
    showPersistenceStatus(
      "Saved Brain.exe data has an invalid format. It was left unchanged, and changes in this session will not be saved."
    );
    console.error("Saved Brain.exe data failed structure validation.");
    return false;
  }

  decks.length = 0;
  for (const savedDeck of savedData.decks) {
    decks.push({
      id: savedDeck.id,
      name: savedDeck.name,
      cards: savedDeck.cards.map((flashcard) => ({
        id: flashcard.id,
        question: flashcard.question,
        answer: flashcard.answer,
      })),
    });
  }

  const selectedDeckIsValid =
    typeof savedData.selectedDeckId === "string" &&
    decks.some((deck) => deck.id === savedData.selectedDeckId);
  selectedDeckId = selectedDeckIsValid ? savedData.selectedDeckId : null;

  if (
    savedData.selectedDeckId !== null &&
    savedData.selectedDeckId !== undefined &&
    !selectedDeckIsValid
  ) {
    console.warn(
      "Saved selected deck ID was not found; no deck was selected:",
      savedData.selectedDeckId
    );
  }

  nextDeckId = getNextGeneratedId(
    "deck",
    decks.map((deck) => deck.id)
  );
  const flashcardIds = [];
  for (const deck of decks) {
    for (const flashcard of deck.cards) {
      flashcardIds.push(flashcard.id);
    }
  }
  nextFlashcardId = getNextGeneratedId("card", flashcardIds);
  if (
    Number.isSafeInteger(savedData.nextDeckId) &&
    savedData.nextDeckId > nextDeckId
  ) {
    nextDeckId = savedData.nextDeckId;
  }
  if (
    Number.isSafeInteger(savedData.nextFlashcardId) &&
    savedData.nextFlashcardId > nextFlashcardId
  ) {
    nextFlashcardId = savedData.nextFlashcardId;
  }

  const selectedDeck = getSelectedDeck();
  deckStudyOrder = selectedDeck ? selectedDeck.cards.slice() : [];
  studyOrder = deckStudyOrder.slice();
  currentFlashcardIndex = 0;
  isShowingAnswer = false;
  clearFlashcardSearch();
  renderDeckOptions();
  console.log("Loaded saved Brain.exe data:", {
    deckCount: decks.length,
    flashcardCount: flashcardIds.length,
    selectedDeckId,
  });
  return true;
}

// Persist canonical card order only; filtering and shuffled study state stay temporary.
function saveDecks() {
  if (persistenceWritesBlocked) {
    showPersistenceStatus(
      persistenceStatusMessage ||
        "Saved Brain.exe data could not be loaded safely. Existing storage was left unchanged, and changes in this session will not be saved."
    );
    return false;
  }

  try {
    const savedData = {
      decks: decks.map((deck) => ({
        id: deck.id,
        name: deck.name,
        cards: deck.cards.map((flashcard) => ({
          id: flashcard.id,
          question: flashcard.question,
          answer: flashcard.answer,
        })),
      })),
      selectedDeckId,
      nextDeckId,
      nextFlashcardId,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData));
    console.log("Saved Brain.exe data:", {
      deckCount: decks.length,
      flashcardCount: decks.reduce(
        (total, deck) => total + deck.cards.length,
        0
      ),
      selectedDeckId,
    });

    if (persistenceStatusMessage) {
      persistenceStatusMessage = "";
      updateStatus("Brain.exe changes were saved to this browser.");
    }
    return true;
  } catch (error) {
    const message =
      error && error.name === "QuotaExceededError"
        ? "Browser storage is full. Changes are available for this session but may be lost when you leave."
        : "Brain.exe could not save changes to this browser. Changes are available for this session but may be lost when you leave.";
    showPersistenceStatus(message);
    console.error("Could not save Brain.exe data.", error);
    return false;
  }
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

function clearDeckScopedFeedback() {
  clearDeckCreationFeedback();
  clearFlashcardCreationFeedback();
  clearFlashcardFieldError(questionInput, questionValidationMessage);
  clearFlashcardFieldError(answerInput, answerValidationMessage);
  editFlashcardFeedback.textContent = "";
  deleteFlashcardFeedback.textContent = "";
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

function handleEditFlashcardFieldInput(input, messageElement, fieldName) {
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

// Render the current filtered card and update only the statuses that changed.
function renderCurrentFlashcard(announcementPrefix = "", announce = true) {
  const selectedDeck = getSelectedDeck();
  const hasSelectedDeck = selectedDeck !== null;
  const hasDeckCards = hasSelectedDeck && selectedDeck.cards.length > 0;

  if (!selectedDeck) {
    deckStudyOrder = [];
    studyOrder = [];
  }

  const hasStudyCards = studyOrder.length > 0;
  renameDeckButton.disabled = !hasSelectedDeck;
  deleteDeckButton.disabled = !hasSelectedDeck;
  const hasMultipleCards = hasStudyCards && studyOrder.length > 1;
  questionInput.disabled = !hasSelectedDeck;
  answerInput.disabled = !hasSelectedDeck;
  addFlashcardButton.disabled = !hasSelectedDeck;
  editFlashcardButton.disabled = !hasStudyCards;
  deleteFlashcardButton.disabled = !hasStudyCards;
  searchInput.disabled = !hasDeckCards;
  clearSearchButton.disabled =
    !hasDeckCards || searchInput.value.length === 0;
  previousCardButton.disabled = !hasMultipleCards;
  flipCardButton.disabled = !hasStudyCards;
  nextCardButton.disabled = !hasMultipleCards;
  shuffleCardsButton.disabled = !hasMultipleCards;
  isShowingAnswer = hasStudyCards && isShowingAnswer;
  flashcardDisplay.classList.toggle("is-answer", isShowingAnswer);
  updateSearchResultsCount();

  if (!selectedDeck) {
    currentFlashcardIndex = 0;
    flashcardSideHeading.textContent = "Question";
    flashcardContent.textContent = "Choose a deck to see its flashcards.";
    cardCounter.textContent = "Card 0 of 0.";
    if (announce) {
      appStatusMessage.textContent =
        `${announcementPrefix}No deck selected. Card 0 of 0. ${flashcardContent.textContent}`;
    }
    return;
  }

  if (!hasDeckCards) {
    currentFlashcardIndex = 0;
    flashcardSideHeading.textContent = "Question";
    flashcardContent.textContent =
      `"${selectedDeck.name}" is empty. Add a flashcard to get started.`;
    cardCounter.textContent = "Card 0 of 0.";
    if (announce) {
      appStatusMessage.textContent =
        `${announcementPrefix}No cards in "${selectedDeck.name}". Card 0 of 0. ${flashcardContent.textContent}`;
    }
    return;
  }

  if (!hasStudyCards) {
    currentFlashcardIndex = 0;
    flashcardSideHeading.textContent = "No matches";
    flashcardContent.textContent =
      `No flashcards match "${searchInput.value.trim()}". ` +
      "Try a different search or clear it.";
    cardCounter.textContent = "Card 0 of 0.";
    if (announce) {
      appStatusMessage.textContent =
        `${announcementPrefix}No matching flashcards. ${flashcardContent.textContent}`;
    }
    return;
  }

  if (
    currentFlashcardIndex < 0 ||
    currentFlashcardIndex >= studyOrder.length
  ) {
    currentFlashcardIndex = 0;
  }

  const currentFlashcard = studyOrder[currentFlashcardIndex];
  const side = isShowingAnswer ? "Answer" : "Question";
  const displayedContent = isShowingAnswer
    ? currentFlashcard.answer
    : currentFlashcard.question;

  flashcardSideHeading.textContent = side;
  flashcardContent.textContent = displayedContent;
  const position = `Card ${currentFlashcardIndex + 1} of ${studyOrder.length}.`;
  cardCounter.textContent = position;
  if (announce) {
    appStatusMessage.textContent =
      `${announcementPrefix}${side} side. ${position} ${displayedContent}`;
  }
}

// Log the current in-memory state to help inspect deck creation while learning.
function logDeckState() {
  console.log(
    "Deck and flashcard counts:",
    decks.map((deck) => ({
      deckId: deck.id,
      flashcardCount: deck.cards.length,
    }))
  );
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
  clearDeckScopedFeedback();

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
  clearFlashcardSearch();
  deckStudyOrder = deck.cards.slice();
  studyOrder = deckStudyOrder.slice();
  isShowingAnswer = false;
  newDeckNameInput.value = "";

  renderCurrentFlashcard(`Created and selected the "${deck.name}" deck. `);
  deckCreationFeedback.textContent =
    `Created and selected the "${deck.name}" deck.`;
  logDeckState();
  saveDecks();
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

function getRenameDeckNameError(rawName, deckId) {
  if (rawName.length === 0) {
    return "Enter a deck name.";
  }

  const name = rawName.trim();

  if (name.length === 0) {
    return "A deck name cannot contain only spaces.";
  }

  const duplicateDeck = decks.some(
    (deck) =>
      deck.id !== deckId && deck.name.toLowerCase() === name.toLowerCase()
  );

  if (duplicateDeck) {
    return "A deck with this name already exists. Choose a different name.";
  }

  return "";
}

function showRenameDeckNameError(message) {
  renameDeckNameError.textContent = message;
  renameDeckNameError.hidden = false;
  renameDeckNameInput.setAttribute("aria-invalid", "true");
}

function clearRenameDeckNameError() {
  renameDeckNameError.textContent = "";
  renameDeckNameError.hidden = true;
  renameDeckNameInput.removeAttribute("aria-invalid");
}

function openRenameDeckDialog() {
  const selectedDeck = getSelectedDeck();

  if (!selectedDeck) {
    return;
  }

  renameDeckNameInput.value = selectedDeck.name;
  clearRenameDeckNameError();
  renameDeckDialog.showModal();
  renameDeckNameInput.focus();
  renameDeckNameInput.select();
}

function handleRenameDeckSubmit(event) {
  event.preventDefault();
  const selectedDeck = getSelectedDeck();

  if (!selectedDeck) {
    renameDeckDialog.close();
    return;
  }

  const validationError = getRenameDeckNameError(
    renameDeckNameInput.value,
    selectedDeck.id
  );

  if (validationError) {
    showRenameDeckNameError(validationError);
    renameDeckNameInput.focus();
    return;
  }

  selectedDeck.name = renameDeckNameInput.value.trim();
  const option = Array.from(deckSelect.options).find(
    (deckOption) => deckOption.value === selectedDeck.id
  );

  if (option) {
    option.textContent = selectedDeck.name;
  }

  clearRenameDeckNameError();
  clearDeckCreationFeedback();
  renameDeckDialog.close();
  renderCurrentFlashcard(`Renamed deck to "${selectedDeck.name}". `);
  logDeckState();
  saveDecks();
}

function handleRenameDeckNameInput() {
  if (renameDeckNameError.hidden) {
    return;
  }

  const selectedDeck = getSelectedDeck();
  if (!selectedDeck) {
    clearRenameDeckNameError();
    return;
  }

  const validationError = getRenameDeckNameError(
    renameDeckNameInput.value,
    selectedDeck.id
  );

  if (validationError) {
    showRenameDeckNameError(validationError);
  } else {
    clearRenameDeckNameError();
  }
}

function openDeleteDeckDialog() {
  const selectedDeck = getSelectedDeck();

  if (!selectedDeck) {
    return;
  }

  pendingDeleteDeckId = selectedDeck.id;
  deleteWasConfirmed = false;
  deleteDeckName.textContent = selectedDeck.name;
  deleteDeckCardCount.textContent = String(selectedDeck.cards.length);
  deleteDeckCardLabel.textContent =
    selectedDeck.cards.length === 1 ? "flashcard" : "flashcards";
  deleteDeckDialog.showModal();
  cancelDeleteDeckButton.focus();
  console.log("Requested deletion confirmation for deck ID:", selectedDeck.id);
}

function confirmDeleteDeck() {
  const deckIndex = decks.findIndex((deck) => deck.id === pendingDeleteDeckId);

  if (deckIndex === -1) {
    updateStatus("The selected deck could not be found. Nothing was deleted.");
    console.warn(
      "Could not delete deck; its ID was not found:",
      pendingDeleteDeckId
    );
    deleteDeckDialog.close();
    return;
  }

  const deletedDeck = decks[deckIndex];
  const deletedCardCount = deletedDeck.cards.length;
  decks.splice(deckIndex, 1);

  const option = Array.from(deckSelect.options).find(
    (deckOption) => deckOption.value === deletedDeck.id
  );
  if (option) {
    option.remove();
  }

  const nextDeck =
    decks.length > 0 ? decks[Math.min(deckIndex, decks.length - 1)] : null;
  selectedDeckId = nextDeck ? nextDeck.id : null;
  deckSelect.value = selectedDeckId || "";
  currentFlashcardIndex = 0;
  clearFlashcardSearch();
  deckStudyOrder = nextDeck ? nextDeck.cards.slice() : [];
  studyOrder = deckStudyOrder.slice();
  isShowingAnswer = false;

  clearDeckScopedFeedback();
  clearDeckNameError();
  deleteWasConfirmed = true;
  deleteDeckDialog.close();
  renderCurrentFlashcard(
    `Deleted the "${deletedDeck.name}" deck and its ${deletedCardCount} ` +
      `${deletedCardCount === 1 ? "flashcard" : "flashcards"}. `
  );
  deckCreationFeedback.textContent =
    `Deleted the "${deletedDeck.name}" deck and ${deletedCardCount} ` +
    `${deletedCardCount === 1 ? "flashcard" : "flashcards"}.`;
  console.log("Deleted deck ID and flashcard count:", {
    deckId: deletedDeck.id,
    flashcardCount: deletedCardCount,
  });
  logDeckState();
  saveDecks();
}

// Switch the active deck when the user chooses a different dropdown option.
function selectDeck() {
  selectedDeckId = deckSelect.value || null;
  currentFlashcardIndex = 0;
  const selectedDeck = getSelectedDeck();
  clearDeckScopedFeedback();
  clearFlashcardSearch();
  deckStudyOrder = selectedDeck ? selectedDeck.cards.slice() : [];
  studyOrder = deckStudyOrder.slice();
  isShowingAnswer = false;

  renderCurrentFlashcard(
    selectedDeck ? `Selected the "${selectedDeck.name}" deck. ` : ""
  );
  logDeckState();
  saveDecks();
}

function handleFlashcardFormSubmit(event) {
  event.preventDefault();
  clearFlashcardCreationFeedback();

  const selectedDeck = getSelectedDeck();

  if (!selectedDeck) {
    flashcardCreationFeedback.textContent =
      "Select a deck before adding a flashcard.";
    updateStatus("Select a deck before adding a flashcard.");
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
  deckStudyOrder.push(flashcard);
  updateStudyOrderForActiveSearch(currentFlashcardIndex, flashcard.id);
  isShowingAnswer = false;

  flashcardForm.reset();
  clearFlashcardFieldError(questionInput, questionValidationMessage);
  clearFlashcardFieldError(answerInput, answerValidationMessage);
  renderCurrentFlashcard("Flashcard added. ");

  flashcardCreationFeedback.textContent =
    `Flashcard added to the "${selectedDeck.name}" deck.`;
  console.log("Created flashcard ID:", flashcard.id);
  console.log("Updated deck flashcard count:", selectedDeck.cards.length);
  logDeckState();
  saveDecks();
  questionInput.focus();
}

function openEditFlashcardDialog() {
  const selectedDeck = getSelectedDeck();
  const displayedFlashcard = studyOrder[currentFlashcardIndex];

  if (!selectedDeck || !displayedFlashcard) {
    return;
  }

  pendingEditDeckId = selectedDeck.id;
  pendingEditFlashcardId = displayedFlashcard.id;
  editQuestionInput.value = displayedFlashcard.question;
  editAnswerInput.value = displayedFlashcard.answer;
  clearFlashcardFieldError(editQuestionInput, editQuestionError);
  clearFlashcardFieldError(editAnswerInput, editAnswerError);
  editFlashcardFeedback.textContent = "";
  editFlashcardDialog.showModal();
  editQuestionInput.focus();
  console.log(
    "Opened flashcard for editing; card ID:",
    displayedFlashcard.id
  );
}

function handleEditFlashcardSubmit(event) {
  event.preventDefault();

  const questionError = getFlashcardFieldError(
    editQuestionInput.value,
    "Question"
  );
  const answerError = getFlashcardFieldError(editAnswerInput.value, "Answer");

  if (questionError) {
    showFlashcardFieldError(
      editQuestionInput,
      editQuestionError,
      questionError
    );
  } else {
    clearFlashcardFieldError(editQuestionInput, editQuestionError);
  }

  if (answerError) {
    showFlashcardFieldError(editAnswerInput, editAnswerError, answerError);
  } else {
    clearFlashcardFieldError(editAnswerInput, editAnswerError);
  }

  if (questionError || answerError) {
    (questionError ? editQuestionInput : editAnswerInput).focus();
    return;
  }

  const deck = decks.find((item) => item.id === pendingEditDeckId);
  const flashcard = deck
    ? deck.cards.find((card) => card.id === pendingEditFlashcardId)
    : null;

  if (!flashcard) {
    updateStatus("The flashcard could not be found. No changes were saved.");
    console.warn(
      "Could not edit flashcard; deck or flashcard ID was not found:",
      pendingEditDeckId,
      pendingEditFlashcardId
    );
    editFlashcardDialog.close();
    return;
  }

  flashcard.question = editQuestionInput.value.trim();
  flashcard.answer = editAnswerInput.value.trim();
  updateStudyOrderForActiveSearch(currentFlashcardIndex, flashcard.id);
  isShowingAnswer = false;
  editFlashcardDialog.close();
  renderCurrentFlashcard("Flashcard updated successfully. ");
  editFlashcardFeedback.textContent = "Flashcard updated successfully.";
  console.log("Updated flashcard ID:", flashcard.id);
  console.log("Deck containing the updated flashcard ID:", deck.id);
  saveDecks();
}

function openDeleteFlashcardDialog() {
  const selectedDeck = getSelectedDeck();
  const displayedFlashcard = studyOrder[currentFlashcardIndex];

  if (!selectedDeck || !displayedFlashcard) {
    return;
  }

  pendingDeleteFlashcardDeckId = selectedDeck.id;
  pendingDeleteFlashcardId = displayedFlashcard.id;
  deleteFlashcardWasConfirmed = false;
  deleteFlashcardQuestion.textContent = displayedFlashcard.question;
  deleteFlashcardDialog.showModal();
  cancelDeleteFlashcardButton.focus();
  console.log(
    "Requested deletion confirmation for flashcard:",
    displayedFlashcard
  );
}

// Remove the confirmed card by ID and keep the nearest valid study position.
function confirmDeleteFlashcard() {
  const deck = decks.find((item) => item.id === pendingDeleteFlashcardDeckId);
  const deckCardIndex = deck
    ? deck.cards.findIndex((card) => card.id === pendingDeleteFlashcardId)
    : -1;
  const deckStudyOrderIndex = deckStudyOrder.findIndex(
    (card) => card.id === pendingDeleteFlashcardId
  );
  const studyOrderIndex = studyOrder.findIndex(
    (card) => card.id === pendingDeleteFlashcardId
  );

  if (
    !deck ||
    deckCardIndex === -1 ||
    deckStudyOrderIndex === -1 ||
    studyOrderIndex === -1
  ) {
    updateStatus("The flashcard could not be found. Nothing was deleted.");
    console.warn(
      "Could not delete flashcard; deck or flashcard ID was not found:",
      pendingDeleteFlashcardDeckId,
      pendingDeleteFlashcardId
    );
    deleteFlashcardDialog.close();
    return;
  }

  const deletedFlashcard = deck.cards[deckCardIndex];
  deck.cards.splice(deckCardIndex, 1);
  deckStudyOrder.splice(deckStudyOrderIndex, 1);
  updateStudyOrderForActiveSearch(studyOrderIndex);

  isShowingAnswer = false;
  deleteFlashcardWasConfirmed = true;
  editFlashcardFeedback.textContent = "";
  deleteFlashcardDialog.close();
  renderCurrentFlashcard("Flashcard deleted successfully. ");
  deleteFlashcardFeedback.textContent = "Flashcard deleted successfully.";
  console.log("Deleted flashcard ID:", deletedFlashcard.id);
  console.log("Updated deck flashcard count:", deck.cards.length);
  console.log(
    "Remaining study order IDs:",
    studyOrder.map((flashcard) => flashcard.id)
  );
  saveDecks();
}

// Move through the study order, wrapping at either end of the deck.
function showNextCard() {
  if (studyOrder.length === 0) {
    return;
  }

  currentFlashcardIndex = (currentFlashcardIndex + 1) % studyOrder.length;
  isShowingAnswer = false;
  renderCurrentFlashcard();
  console.log("Moved to next card:", currentFlashcardIndex);
}

function showPreviousCard() {
  if (studyOrder.length === 0) {
    return;
  }

  currentFlashcardIndex =
    (currentFlashcardIndex - 1 + studyOrder.length) % studyOrder.length;
  isShowingAnswer = false;
  renderCurrentFlashcard();
  console.log("Moved to previous card:", currentFlashcardIndex);
}

// Flip the visible side of the current card without moving keyboard focus.
function flipCurrentCard() {
  if (studyOrder.length === 0) {
    return;
  }

  isShowingAnswer = !isShowingAnswer;
  renderCurrentFlashcard();
  console.log("Showing answer:", isShowingAnswer);
}

// Shuffle only the study-order copy; deck.cards remains in its saved order.
function shuffleStudyOrder() {
  if (studyOrder.length < 2) {
    return;
  }

  // Fisher-Yates chooses one remaining position and swaps it into each slot.
  for (let index = studyOrder.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [studyOrder[index], studyOrder[randomIndex]] = [
      studyOrder[randomIndex],
      studyOrder[index],
    ];
  }

  let matchingCardIndex = 0;
  deckStudyOrder = deckStudyOrder.map((flashcard) => {
    if (!flashcardMatchesSearch(flashcard)) {
      return flashcard;
    }

    const shuffledFlashcard = studyOrder[matchingCardIndex];
    matchingCardIndex += 1;
    return shuffledFlashcard;
  });

  currentFlashcardIndex = 0;
  isShowingAnswer = false;
  renderCurrentFlashcard("Cards shuffled. ");
  console.log(
    "Shuffled study order IDs:",
    studyOrder.map((flashcard) => flashcard.id)
  );
}

// Connect the deck controls and form to their beginner-friendly handlers.
createDeckButton.addEventListener("click", createDeck);
renameDeckButton.addEventListener("click", openRenameDeckDialog);
deleteDeckButton.addEventListener("click", openDeleteDeckDialog);
confirmDeleteDeckButton.addEventListener("click", confirmDeleteDeck);
cancelDeleteDeckButton.addEventListener("click", () => {
  deleteDeckDialog.close();
});
deleteDeckDialog.addEventListener("close", () => {
  if (deleteWasConfirmed) {
    deckSelect.focus();
  } else {
    deleteDeckButton.focus();
    console.log("Cancelled deck deletion.");
  }
  deleteWasConfirmed = false;
  pendingDeleteDeckId = null;
});
renameDeckForm.addEventListener("submit", handleRenameDeckSubmit);
renameDeckNameInput.addEventListener("input", handleRenameDeckNameInput);
cancelRenameDeckButton.addEventListener("click", () => renameDeckDialog.close());
renameDeckDialog.addEventListener("close", () => renameDeckButton.focus());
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
flashcardSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
});
searchInput.addEventListener("input", handleFlashcardSearchInput);
clearSearchButton.addEventListener("click", clearFlashcardSearchInput);
previousCardButton.addEventListener("click", showPreviousCard);
nextCardButton.addEventListener("click", showNextCard);
flipCardButton.addEventListener("click", flipCurrentCard);
shuffleCardsButton.addEventListener("click", shuffleStudyOrder);
editFlashcardButton.addEventListener("click", openEditFlashcardDialog);
editFlashcardForm.addEventListener("submit", handleEditFlashcardSubmit);
editQuestionInput.addEventListener("input", () => {
  handleEditFlashcardFieldInput(
    editQuestionInput,
    editQuestionError,
    "Question"
  );
});
editAnswerInput.addEventListener("input", () => {
  handleEditFlashcardFieldInput(editAnswerInput, editAnswerError, "Answer");
});
deleteFlashcardButton.addEventListener("click", openDeleteFlashcardDialog);
confirmDeleteFlashcardButton.addEventListener("click", confirmDeleteFlashcard);
cancelDeleteFlashcardButton.addEventListener("click", () => {
  deleteFlashcardDialog.close();
});
deleteFlashcardDialog.addEventListener("close", () => {
  if (!deleteFlashcardWasConfirmed) {
    deleteFlashcardButton.focus();
  } else {
    const selectedDeck = getSelectedDeck();
    if (selectedDeck && selectedDeck.cards.length === 0) {
      questionInput.focus();
    } else if (selectedDeck && studyOrder.length === 0) {
      searchInput.focus();
    } else {
      deleteFlashcardButton.focus();
    }
  }

  if (!deleteFlashcardWasConfirmed) {
    console.log("Cancelled flashcard deletion.");
  }

  deleteFlashcardWasConfirmed = false;
  pendingDeleteFlashcardDeckId = null;
  pendingDeleteFlashcardId = null;
});
cancelEditFlashcardButton.addEventListener("click", () => {
  editFlashcardDialog.close();
});
editFlashcardDialog.addEventListener("close", () => {
  editFlashcardButton.focus();
  pendingEditDeckId = null;
  pendingEditFlashcardId = null;
});

// Load saved decks before rendering the selected deck and study controls.
loadDecks();
renderCurrentFlashcard();
logDeckState();
if (persistenceStatusMessage) {
  updateStatus(persistenceStatusMessage);
}