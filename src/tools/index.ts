import { GoogleGenAI, type Content, type GenerateContentConfig } from '@google/genai';

// Reads GEMINI_API_KEY from the environment
const ai = new GoogleGenAI({});

const MODEL = 'gemini-flash-latest';

function getTimeOfDay() {
    return '5:45';
}

function getOrderStatus(orderId: string) {
    console.log(`Getting the status of order ${orderId}`);
    const orderAsNumber = parseInt(orderId);
    if (orderAsNumber % 2 == 0) {
        return 'IN_PROGRESS';
    }
    return 'COMPLETED';
}

async function callGeminiWithTools() {
    const contents: Content[] = [
        {
            role: 'user',
            parts: [{ text: 'What is the status of order 1235?' }]
        }
    ];

    // the system prompt and tools go in config, not in the messages
    const config: GenerateContentConfig = {
        systemInstruction: 'You are a helpful assistant that gives information about the time of day and order status',
        tools: [
            {
                functionDeclarations: [
                    {
                        name: 'getTimeOfDay',
                        description: 'Get the time of day'
                    },
                    {
                        name: 'getOrderStatus',
                        description: 'Returns the status of an order',
                        parametersJsonSchema: {
                            type: 'object',
                            properties: {
                                orderId: {
                                    type: 'string',
                                    description: 'The id of the order to get the status of'
                                }
                            },
                            required: ['orderId']
                        }
                    }
                ]
            }
        ]
    };

    // first call: the model decides whether to use a tool
    const response = await ai.models.generateContent({ model: MODEL, contents, config });

    const toolCall = response.functionCalls?.[0];

    // no tool needed, so this is already the answer
    if (!toolCall) {
        console.log(response.text);
        return;
    }

    // invoke the tool the model asked for
    let toolResponse: string;
    if (toolCall.name === 'getTimeOfDay') {
        toolResponse = getTimeOfDay();
    } else if (toolCall.name === 'getOrderStatus') {
        // the arguments arrive already parsed, so no JSON.parse is needed
        toolResponse = getOrderStatus(String(toolCall.args?.orderId));
    } else {
        throw new Error(`Unknown tool: ${toolCall.name}`);
    }

    // keep the model's reply as it is, then add the tool result
    contents.push(response.candidates![0]!.content!);
    contents.push({
        role: 'user',
        parts: [
            {
                functionResponse: {
                    id: toolCall.id,
                    name: toolCall.name,
                    response: { output: toolResponse }
                }
            }
        ]
    });

    // second call: the model answers using the tool result
    const secondResponse = await ai.models.generateContent({ model: MODEL, contents, config });
    console.log(secondResponse.text);
}

callGeminiWithTools().catch(console.error);
