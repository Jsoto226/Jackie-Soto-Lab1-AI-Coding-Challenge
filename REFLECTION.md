## Lab Reflection

### 1. Where did AI save me time?

GitHub Copilot helped me create the initial structure, styling, and JavaScript functionality much faster than I could have independently. As a beginner transitioning into software development, it also helped me explore concepts that I am still learning.

### 2. What did AI get wrong?

One issue I discovered was that flashcard success messages remained visible when switching between decks. Copilot also struggled when I asked it to implement too many CRUD features at once. It sometimes provided explanations instead of making the requested changes.

This taught me that AI-generated code still requires human review and testing.

### 3. What code was refactored?

function clearDeckScopedFeedback() {
  clearDeckCreationFeedback();
  clearFlashcardCreationFeedback();
  clearFlashcardFieldError(questionInput, questionValidationMessage);
  clearFlashcardFieldError(answerInput, answerValidationMessage);
  editFlashcardFeedback.textContent = "";
  deleteFlashcardFeedback.textContent = "";
}

During testing, I noticed that old success and validation messages were still appearing when switching between flashcard decks.

With Copilot's assistance, we consolidated the cleanup logic into a reusable function called clearDeckScopedFeedback().

This function clears outdated feedback and validation errors without deleting the user's flashcards or draft text. It also helps reduce repetitive code and makes the application easier to maintain.

This helped me better understand the DRY (Don't Repeat Yourself) principle and why reusable functions are important in software development.



### 4. How did I improve accessibility?

I included accessibility requirements throughout my prompts. We focused on semantic HTML, form labels, keyboard navigation, visible focus indicators, confirmation dialogs, and accessible feedback.

During code review, we also identified potential issues involving disabled controls and duplicate screen reader announcements.

### 5. How did my prompting improve?

Initially, I gave Copilot large prompts containing several features. This sometimes caused confusion or incomplete implementations.

I learned that smaller, more specific prompts produced better results. Including clear requirements, limitations, expected behavior, and testing criteria helped me maintain more control over the development process.

## Final Thoughts

This project taught me that using AI is not the same as understanding everything it generates.

Although I successfully built a working application with AI assistance, I still have more to learn about the underlying JavaScript and how the different functions work together.

Coming from a fashion design and product development background, I found similarities between working with AI and developing physical products. Both require clear specifications, prototypes, testing, revisions, and quality control.

My goal moving forward is to become more confident in reading, explaining, debugging, and eventually writing code independently.

## Known Limitations

- Data is stored locally in the user's browser.
- Flashcards do not synchronize across devices.
- Clearing browser storage may remove saved flashcards.
- Additional manual accessibility and storage failure testing is needed.

---

Built with curiosity, patience, purple, teal, and a few developer brain.exe crashes. 🧠