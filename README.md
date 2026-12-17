# chat-app-ai

A small TypeScript project for learning the Gemini API with [`@google/genai`](https://www.npmjs.com/package/@google/genai).

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```
   GEMINI_API_KEY=your_api_key_here
   ```

   `.env` is listed in `.gitignore`. Don't commit your key.

## Run

```bash
npm start
```

This runs `src/basic_chat/index.ts`, which asks two related questions and prints each answer with its token usage.

## Token handling

`src/basic_chat/index.ts` keeps the conversation in a `history` array. Before each request it:

1. Counts the history's tokens with `ai.models.countTokens()`.
2. Removes the oldest messages while the count is above `MAX_TOKENS` (700). The newest message is always kept.

`MAX_TOKENS` limits the history sent to the model, not the length of the reply.

## Project structure

| Path | Description |
| --- | --- |
| `src/basic_chat/index.ts` | Chat with history and token trimming |
| `src/index.js` | Minimal single-request example |
| `src/tools/index.ts` | Empty for now |

## Type check

```bash
npx tsc --noEmit
```
