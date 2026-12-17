import { GoogleGenAI } from '@google/genai';

// Reads GEMINI_API_KEY from the environment
const ai = new GoogleGenAI({})

async function main() {
    const response = await ai.models.generateContent({
        model: 'gemini-flash-latest',
        contents: 'How tall is mount Everest and whee it is located?'
    })
    console.log(response.text);
}

main();
