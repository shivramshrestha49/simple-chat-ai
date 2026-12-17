import { GoogleGenAI, type Content } from '@google/genai';

// Reads GEMINI_API_KEY from the environment
const ai = new GoogleGenAI({});

const MODEL = 'gemini-flash-latest';
const MAX_TOKENS = 700; // limit for the history you send

const history: Content[] = [];

async function getContextLength(): Promise<number> {
    const result = await ai.models.countTokens({ model: MODEL, contents: history });
    return result.totalTokens ?? 0;
}

async function trimHistory() {
    // always keep the newest message
    while (history.length > 1 && (await getContextLength()) > MAX_TOKENS) {
        history.shift();
        // don't let the history start with a model reply
        while (history.length > 1 && history[0]?.role === 'model') {
            history.shift();
        }
    }
}

async function chat(userText: string) {
    history.push({ role: 'user', parts: [{ text: userText }] });
    await trimHistory();

    const response = await ai.models.generateContent({
        model: MODEL,
        contents: history,
    });

    history.push({ role: 'model', parts: [{ text: response.text ?? '' }] });

    console.log(response.text);
    console.log('Tokens used:', response.usageMetadata?.totalTokenCount);
}

async function main() {
    await chat('How tall is Mount Everest and where is it located?');
    await chat('Who first climbed it?');
}

main().catch(console.error);
