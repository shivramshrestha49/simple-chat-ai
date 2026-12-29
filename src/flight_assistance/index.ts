import { GoogleGenAI, type Content, type GenerateContentConfig, type Part } from '@google/genai';

// Reads GEMINI_API_KEY from the environment
const ai = new GoogleGenAI({});

const MODEL = 'gemini-flash-latest';

function getAvailableFlights(departure: string, destination: string): string[] {
    console.log('Getting available flights');
    if (departure == 'SFO' && destination == 'LAX') {
        return ['UA 123', 'AA 456'];
    }
    if (departure == 'DFW' && destination == 'LAX') {
        return ['AA 789'];
    }
    return ['66 FSFG'];
}

function reserveFlight(flightNumber: string): string | 'FULLY_BOOKED' {
    if (flightNumber.length == 6) {
        console.log(`Reserving flight ${flightNumber}`);
        return '123456';
    } else {
        return 'FULLY_BOOKED';
    }
}

const context: Content[] = [];

const config: GenerateContentConfig = {
    systemInstruction: 'You are a helpful assistant that gives information about flights and makes reservations',
    temperature: 0.0,
    tools: [
        {
            functionDeclarations: [
                {
                    name: 'getAvailableFlights',
                    description: 'returns the available flights for a given departure and destination',
                    parametersJsonSchema: {
                        type: 'object',
                        properties: {
                            departure: {
                                type: 'string',
                                description: 'The departure airport code'
                            },
                            destination: {
                                type: 'string',
                                description: 'The destination airport code'
                            }
                        },
                        required: ['departure', 'destination']
                    }
                },
                {
                    name: 'reserveFlight',
                    description: 'makes a reservation for a given flight number',
                    parametersJsonSchema: {
                        type: 'object',
                        properties: {
                            flightNumber: {
                                type: 'string',
                                description: 'The flight number to reserve'
                            }
                        },
                        required: ['flightNumber']
                    }
                }
            ]
        }
    ]
};

function runTool(name: string | undefined, args: Record<string, unknown>) {
    if (name === 'getAvailableFlights') {
        return getAvailableFlights(String(args.departure), String(args.destination));
    }
    if (name === 'reserveFlight') {
        return reserveFlight(String(args.flightNumber));
    }
    throw new Error(`Unknown tool: ${name}`);
}

async function callGeminiWithFunctions() {
    let response = await ai.models.generateContent({ model: MODEL, contents: context, config });
    console.log("responsefromtheModel", JSON.stringify(response));
    // keep going while the model asks for tools
    while (response.functionCalls?.length) {
        context.push(response.candidates![0]!.content!);

        // every requested call needs a matching result
        const results: Part[] = response.functionCalls.map((toolCall) => ({
            functionResponse: {
                id: toolCall.id,
                name: toolCall.name,
                response: { output: runTool(toolCall.name, toolCall.args ?? {}) }
            }
        }));
        context.push({ role: 'user', parts: results });

        response = await ai.models.generateContent({ model: MODEL, contents: context, config });
    }

    // remember the reply for the next question
    context.push(response.candidates![0]!.content!);
    console.log(response.text);
}

console.log('Hello from flight assistant chatbot!');
process.stdin.addListener('data', async function (input) {
    const userInput = input.toString().trim();
    if (!userInput) return;

    const turnStart = context.length;
    context.push({ role: 'user', parts: [{ text: userInput }] });

    try {
        await callGeminiWithFunctions();
    } catch (error) {
        context.length = turnStart; // drop the failed turn so the chat can continue
        console.error(error);
    }
});