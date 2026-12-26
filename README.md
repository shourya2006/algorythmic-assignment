# AITutor

A tutor for one book chapter that gives hints and never the answer to an exercise. The chapter is "Binary Trees" from [Open Data Structures](https://opendatastructures.org) by Pat Morin (Java edition, pages 133 to 151).

- It answers from the chapter, also from its diagrams and code, and shows the page it used.
- When a student asks for a solution, it gives one small hint and one question. When they answer it, it says if that step is right and asks about the next one.
- It says so when something isn't in the chapter.
- Every reply is checked before the student sees it.

## How it works

**Once, when the chapter is prepared** (`npm run prepare-chapter`)

1. `scripts/lines.js` reads the text of the PDF with its positions, so code keeps its indentation.
2. `scripts/pieces.js` turns the lines into 76 pieces: text, code, diagrams and exercises. Each one knows its page.
3. `scripts/drawing.js` reads the circles and lines of each diagram, so it knows which numbers are joined.
4. `scripts/figures.js` saves each diagram as an image, and a vision model explains it.
5. `scripts/names.js` lets an AI write down the other names of each piece of code, such as BFS for `bfTraverse()`, so the words of a student find it too.
6. `server/meaning.js` turns every piece into 768 numbers that stand for its meaning. They are kept in a file, so there is no database.

`npm run solve` lets an AI solve the exercises. Only the check gets to see these solutions. The file is not in this repository, so the live site reads it from a private setting.

**For every question**

1. `server/understand.js` reads the chat and works out what the student means now. "Explain it a bit more" becomes a full question, so there are no fixed rules for follow-ups. The browser sends the last 8 messages along, because the server remembers nothing.
2. `server/search.js` turns that question into numbers too and takes the 8 closest pieces. A small AI in `server/widen.js` notices when a student asks about a whole kind of thing or the whole chapter, so more pieces come along.
3. `server/guard.js` asks a second transformer, made only for small decisions, if the student wants an exercise solved or just answered a question of the tutor.
4. `server/tutor.js` lets the first transformer reply. If neither is the case, it is free to help with anything in the chapter: explain, compare, or convert the book's code to another language. If the student wants a solution, it may only give a hint. If they answered, it says if that step is right and asks about the next one, but it does not confirm a bare guess of the final answer. Only for a practice question that the tutor made up itself, the student may choose to see the answer after a hint (`server/practice.js`).
5. `server/check.js` looks for wrong comparisons, page numbers, long hints and wrongly drawn trees with plain code. Then the guard reads the reply twice: once next to the solutions, to stop leaks, and once next to the chapter, to stop wrong facts. When a student asks for a solution, the leak check never sees their message, so begging can't change its mind. It only sees what they say when they answer a step, to judge if it is right.
6. A reply that fails is written again once. If that one fails too, the student gets a safe hint or is sent to the right place in the chapter. A reply that could not be checked is never shown.

**When a student speaks** (`server/voice.js`)

The microphone button records the question, and Whisper turns it into text in the box, so the student can correct it before sending. The browser measures the volume first, because Whisper makes up words when nobody speaks. If Whisper is not available, Gemini Transcribe takes over.

## Run it

You need Node 24.

```bash
npm install
cp .env.example .env
npm run server
npm run client
```

Put your own keys in `.env`. The two last commands run in two terminals. Then open http://localhost:5180.

| Command | What it does |
|---|---|
| `npm test` | Checks the parsing, the search, the rules and the route |
| `npm run search-check` | Asks 14 questions in a student's words and counts how often a right page is in the first 3 |
| `npm run follow-ups` | Sends 12 follow-ups, such as "explain it a bit more", and counts how often the tutor stays on the right pages |
| `npm run questions` | Sends the 20 test messages and saves every reply |
| `npm run results` | Prints the test results and writes them to `tests/RESULTS.md` |

## Where AI was used

I decided how the tutor should work, and Claude Code wrote the code from those decisions.

**My decisions**

- Search without a database, by meaning, with a transformer
- Save each diagram as an image and let a vision model explain it
- Use a second, separate transformer as the guard, so the tutor itself can help freely
- No hardcoded answers, and no fixed rules for follow-up questions
- Voice input, the doodle design, and what the tutor says when something isn't in the chapter

**What Claude Code did**

- Helped me write the code where I stucked and drafted the 20 tests
- Fine-tuned the application a bit and provided ideas to make the application better.

**AI inside the app**

- `gemini-helium` explained the 10 diagrams and solved the exercises for the guard
- `gemini-embedding-001` compares meanings, and `gemini-3.1-flash-lite` works out what a follow-up means
- `gemini-3.5-flash-lite` writes the replies, and `gemini-decision-2` is the guard
- `whisper-large-v3-turbo` turns speech into text, with `gemini-transcribe-1` behind it
- Groq models step in when Google is busy

## Limits

- The parser fits this book. Another book may hide other characters in its fonts.
- The AI services are free ones with small daily limits. When they are used up, the tutor asks the student to come back later.
- The guard is an AI too, so a leak can still slip through. The [test results](tests/RESULTS.md) show where it did.

The chapter is used under [CC BY 2.5 CA](https://creativecommons.org/licenses/by/2.5/ca/).
