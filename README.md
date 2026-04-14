# Quiz App

A trivia quiz application powered by the [Open Trivia Database](https://opentdb.com/) API. Test your knowledge across dozens of categories with timed multiple-choice questions.

![Screenshot](screenshot.png)

## Demo

[Play Now](https://josedasilva11.github.io/quiz-app/)

## Features

- **Category Selection** - Choose from 20+ trivia categories fetched from the API
- **Difficulty Levels** - Easy, Medium, or Hard
- **Configurable Length** - 5, 10, 15, or 20 questions per quiz
- **15-Second Timer** - Animated countdown with color warnings
- **Progress Tracking** - Visual progress bar and live score counter
- **Instant Feedback** - Correct/wrong answer highlighting after each question
- **Results Breakdown** - Review every question with your answer vs. the correct one
- **High Scores** - Top 20 scores saved locally with category and difficulty info
- **Keyboard Support** - Press Enter to advance to the next question
- **Dark Theme** - Purple accent on a dark background
- **Responsive Design** - Works on desktop, tablet, and mobile
- **No Dependencies** - Built with vanilla HTML, CSS, and JavaScript

## Tech Stack

- HTML5 / CSS3 / JavaScript (ES6+)
- [Open Trivia DB API](https://opentdb.com/api_config.php) (free, no key required)
- GitHub Pages for hosting

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/josedasilva11/quiz-app.git
   ```
2. Open `index.html` in your browser.

No build step or dependencies required.

## API

Questions are fetched from the Open Trivia Database:

```
https://opentdb.com/api.php?amount=10&category=9&difficulty=medium&type=multiple
```

## License

MIT
