# Jackie-Soto-Lab1-AI-Coding-Challenge
AI-assisted flashcard study application built with HTML, CSS, JavaScript and LocalStorage.
# 🧠 Brain.exe

### Make a deck, add flashcards, and get studying.

**Developer:** Jacqueline Soto  
**Program:** Per Scholas — AI Native Software Development  
**Assignment:** Lab 1 — An AI Coding Challenge

## Project Overview

Brain.exe is a responsive flashcard study application developed using HTML, CSS, JavaScript, and GitHub Copilot.

The goal of this project was to practice AI-assisted software development while creating a functional, accessible, and user-friendly application.

I chose a purple and teal color palette and a clean interface to make studying feel a little less intimidating.

## Features

- Create, rename, and delete flashcard decks.
- Create, edit, and delete individual flashcards.
- Flip between questions and answers.
- Navigate and shuffle flashcards.
- Search questions and answers using keywords.
- Save decks and flashcards using LocalStorage.
- Display contextual validation and feedback messages.
- Confirm destructive actions before deleting content.
- Support responsive layouts and keyboard navigation.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- LocalStorage
- GitHub Copilot
- Visual Studio Code
- GitHub Desktop
- Chrome Developer Tools
- Lighthouse

## Getting Started

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open index.html using Live Server.
4. Create a deck, add flashcards, and start studying!

No additional dependencies or API keys are required.

## Project Structure

```text
Brain.exe/
├── index.html
├── styles.css
├── app.js
├── favicon.svg
└── README.md
```

## Accessibility

Accessibility was considered throughout the development process rather than added at the end.

The application includes semantic HTML, labeled form fields, visible keyboard focus, accessible dialogs, contextual error messages, ARIA attributes, and disabled button states.

## Lighthouse Results

The final local Lighthouse audit on December 30, 2026, produced the following results:

| Category | Initial | Final |
|---|---:|---:|
| Performance | 100 | 100 |
| Accessibility | 100 | 100 |
| Best Practices | 96 | 100 |
| SEO | 90 | 100 |

The initial audit identified a missing favicon and meta description. After addressing both issues, all four categories achieved a score of 100.

These automated results do not guarantee complete WCAG compliance or replace manual accessibility testing.

## AI-Assisted Development Process

I used GitHub Copilot Agent Mode to help implement the application in smaller development stages.

My workflow included:

1. Defining feature requirements.
2. Writing detailed prompts.
3. Reviewing generated code.
4. Manually testing the application.
5. Identifying bugs and requesting targeted corrections.
6. Committing changes incrementally.

