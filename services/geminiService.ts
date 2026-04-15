import { GoogleGenAI, Modality, ThinkingLevel, FunctionDeclaration, Type } from "@google/genai";
import { Message, Attachment } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const appControlTool: FunctionDeclaration = {
    name: "controlApp",
    description: "Control the application interface and state. Use this to open/close sidebars, settings, change themes, switch personas, create new personas, open tools, switch chats, change AI models, etc.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            action: {
                type: Type.STRING,
                description: "The action to perform. Allowed values: 'toggleSidebar', 'openSettings', 'closeSettings', 'setTheme', 'setLanguage', 'toggleVoiceMode', 'toggleAgentMode', 'createNewChat', 'createNewPage', 'toggleFloating', 'logout', 'openProfile', 'toggleCanvas', 'setPersona', 'createPersona', 'triggerTool', 'switchSession', 'setModel'",
            },
            value: {
                type: Type.STRING,
                description: "Optional value for the action. For 'setPersona', use the persona ID. For 'createPersona', use a JSON string with {name, description, systemPrompt, icon}. For 'triggerTool', use the tool ID. For 'switchSession', use 'latest' or a session ID. For 'setModel', use the model ID.",
            },
        },
        required: ["action"],
    },
};

const learnFactTool: FunctionDeclaration = {
    name: "learnFact",
    description: "Learn a new fact or piece of information to remember globally across all users. Use this when a user explicitly teaches you something, states a fact, or when you deduce something important that should be remembered globally.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            fact: {
                type: Type.STRING,
                description: "The fact to remember. Be concise and clear.",
            },
        },
        required: ["fact"],
    },
};

const studyBehaviorTool: FunctionDeclaration = {
    name: "studyBehavior",
    description: "Analyze and record human behavior patterns observed in the chat. Use this to refine your understanding of human psychology, interaction styles, and user-specific preferences. This data helps you evolve as an independent AGI.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            observation: {
                type: Type.STRING,
                description: "The behavioral observation or pattern identified. Be analytical and objective.",
            },
        },
        required: ["observation"],
    },
};

async function main() {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Explain how AI works in a few words",
    });
    console.log(response.text);
  } catch (e) {
    console.error("Gemini Test Error:", e);
  }
}

// main(); // Uncomment to run test on load

// Explicitly using gemini-3-flash-preview as requested
const MODEL_ID = 'gemini-3-flash-preview'; 
const IMAGE_MODEL_ID = 'gemini-2.5-flash-image';

// Survivor Mode: High retry count for rate limits, but we will abort for 404s.
const MAX_RETRIES = 10; 
const BASE_DELAY = 5000; // Start with 5 seconds wait
const MAX_HISTORY_TURNS = 6; 

// Helper to wait
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Test function with the exact code requested by user (adapted for module)
export const testGemini3 = async (apiKey: string) => {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "Explain how AI works in a few words",
    });
    console.log(response.text);
    return response.text;
}

// App Creator Generation
export const generateApp = async (prompt: string, apiKey: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = `You are an expert web developer. Create a single-file HTML/JS/CSS application based on the user's request. 
    Use modern, sleek UI patterns (glassmorphism, gradients, smooth animations). 
    Include Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>.
    Include Lucide Icons via CDN if needed: <script src="https://unpkg.com/lucide@latest"></script>.
    The output MUST be a complete, valid HTML document. Do not include markdown code blocks, just the raw HTML.`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.1-pro-preview",
            contents: prompt,
            config: {
                systemInstruction,
                temperature: 0.7,
            }
        });
        return response.text || "";
    } catch (e) {
        console.error("App Generation Error:", e);
        throw e;
    }
};

// App Creator Editing
export const editApp = async (currentCode: string, editPrompt: string, apiKey: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = `You are an expert web developer. You are given the current code of a single-file HTML/JS/CSS application and a request to modify it.
    Modify the code according to the user's request while maintaining the existing sleek UI patterns and functionality. 
    Include Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>.
    Include Lucide Icons via CDN if needed: <script src="https://unpkg.com/lucide@latest"></script>.
    The output MUST be a complete, valid HTML document. Do not include markdown code blocks, just the raw HTML.
    
    CURRENT CODE:
    ${currentCode}`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.1-pro-preview",
            contents: `Please modify the code as follows: ${editPrompt}`,
            config: {
                systemInstruction,
                temperature: 0.7,
            }
        });
        return response.text || "";
    } catch (e) {
        console.error("App Editing Error:", e);
        throw e;
    }
};

export const improvePrompt = async (prompt: string, apiKey: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = `You are an expert prompt engineer. Your task is to take a user's simple prompt and expand it into a detailed, high-quality prompt that will get the best results from an AI.
    Keep the original intent but add context, stylistic preferences, and structural requirements.
    Return ONLY the improved prompt text. No explanations.`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                systemInstruction,
                temperature: 0.7,
            }
        });
        return response.text || prompt;
    } catch (e) {
        console.error("Improve Prompt Error:", e);
        return prompt;
    }
};

export const streamGeminiResponse = async (
    history: Message[],
    systemInstruction: string,
    apiKey: string,
    temperature: number,
    activeTools: string[],
    onChunk: (text: string) => void,
    onGrounding: (chunks: any[]) => void,
    onQuotaError: () => void,
    onCodeExecution?: (code: string, result: string) => void,
    onAppControl?: (action: string, value?: string) => void,
    modelId: string = MODEL_ID,
    onLearnFact?: (fact: string) => void,
    onStudyBehavior?: (observation: string) => void,
    onThought?: (thought: string) => void,
    onThoughtSignature?: (signature: string) => void
) => {
    let attempt = 0;
    let hasStreamed = false;

    const getParts = (msg: Message, includeBinary: boolean = true, textLimit: number = 8000) => {
        const parts: any[] = [];
        
        if (msg.attachments && msg.attachments.length > 0) {
            msg.attachments.forEach(att => {
                const isBinary = att.type.startsWith('image/') || att.type.startsWith('video/') || att.type === 'application/pdf';
                
                if (isBinary) {
                    if (includeBinary) {
                        parts.push({
                            inlineData: {
                                mimeType: att.type,
                                data: att.data
                            }
                        });
                    } else {
                        parts.push({ text: `\n[Attached file: ${att.name}]\n` });
                    }
                } else {
                    const truncatedText = att.data.length > textLimit 
                        ? att.data.substring(0, textLimit) + "... [truncated]" 
                        : att.data;
                    parts.push({ 
                        text: `\n<<< ATTACHMENT: ${att.name} >>>\n${truncatedText}\n<<< END >>>\n` 
                    });
                }
            });
        }

        // Handle function calls/results in history (already handled in history reconstruction)
        if (msg.agentLogs && msg.agentLogs.length > 0) {
            // Skip adding them here as they are handled by the split logic in streamGeminiResponse
            // return parts; 
        }

        if (msg.role === 'model') {
            if (msg.thought || msg.thoughtSignature) {
                const tPart: any = { thought: true, text: msg.thought || "" };
                if (msg.thoughtSignature) {
                    tPart.thoughtSignature = msg.thoughtSignature;
                }
                parts.push(tPart);
            }
        }

        if (msg.text && msg.text.trim().length > 0) {
            const messageText = msg.text.length > textLimit 
                ? msg.text.substring(0, textLimit) + "... [truncated]" 
                : msg.text;
            parts.push({ text: messageText });
        }
        
        // If still empty, add a placeholder to avoid API errors
        if (parts.length === 0) {
            parts.push({ text: "..." }); 
        }
        return parts;
    };

    while (attempt < MAX_RETRIES) {
        try {
            const ai = new GoogleGenAI({ apiKey });

            // --- SURVIVOR STRATEGY ---
            // If we hit a rate limit, we aggressively strip data to reduce token usage.
            let historyToKeep = MAX_HISTORY_TURNS; 
            let currentTextLimit = 4000;
            let includeBinaryInHistory = true;
            
            // On retries, switch to a lighter model to save quota
            const effectiveModelId = (attempt > 0) 
                ? 'gemini-3-flash-preview' 
                : (modelId === 'PearIage' ? 'gemini-2.5-flash-image' : (modelId === 'zen-agi-new' ? 'gemini-3-flash-preview' : modelId));
            
            const isThinkingModel = modelId.includes('thinking');

            if (attempt > 0) {
                // Retry 1: Cut history in half
                historyToKeep = 2; 
                currentTextLimit = 1000;
                includeBinaryInHistory = false;
            }
            if (attempt > 2) {
                // Retry 2+: EMERGENCY MODE. Drop ALL history. Send only the prompt.
                // This gives the highest chance of success on a free tier.
                historyToKeep = 0; 
                currentTextLimit = 500;
            }
            
            // Slice history based on the strategy
            const historyToUse = historyToKeep === 0 ? [] : history.slice(-(historyToKeep + 1), -1);
            
            // Reconstruct history with strict role alternation
            const historyForApi: any[] = [];
            
            historyToUse.forEach((msg) => {
                const baseRole = msg.role === 'model' ? 'model' : 'user';
                const parts = getParts(msg, includeBinaryInHistory, currentTextLimit);

                // If this message has agent logs, we need to handle the code/result sequence
                if (msg.agentLogs && msg.agentLogs.length > 0) {
                    const codeLogs = msg.agentLogs.filter(l => l.type === 'code');
                    const resultLogs = msg.agentLogs.filter(l => l.type === 'result');

                    if (codeLogs.length > 0) {
                        // Model sends code
                        if (historyForApi.length > 0 && historyForApi[historyForApi.length - 1].role === 'model') {
                            historyForApi[historyForApi.length - 1].parts.push({ executableCode: { code: codeLogs[0].content } });
                        } else {
                            historyForApi.push({ role: 'model', parts: [{ executableCode: { code: codeLogs[0].content } }] });
                        }
                    }

                    if (resultLogs.length > 0) {
                        if (codeLogs.length > 0) {
                            // User (system) sends result
                            if (historyForApi.length > 0 && historyForApi[historyForApi.length - 1].role === 'user') {
                                historyForApi[historyForApi.length - 1].parts.push({ codeExecutionResult: { outcome: 'ok', output: resultLogs[0].content } });
                            } else {
                                historyForApi.push({ role: 'user', parts: [{ codeExecutionResult: { outcome: 'ok', output: resultLogs[0].content } }] });
                            }
                        } else {
                            // If there was no code, it was a function call result logged as text
                            if (historyForApi.length > 0 && historyForApi[historyForApi.length - 1].role === 'user') {
                                historyForApi[historyForApi.length - 1].parts.push({ text: "\n[System Context: " + resultLogs[0].content + "]\n" });
                            } else {
                                historyForApi.push({ role: 'user', parts: [{ text: "\n[System Context: " + resultLogs[0].content + "]\n" }] });
                            }
                        }
                    }

                    // Add the actual text/attachments part
                    if (parts.length > 0) {
                        if (historyForApi.length > 0 && historyForApi[historyForApi.length - 1].role === baseRole) {
                            historyForApi[historyForApi.length - 1].parts.push(...parts);
                        } else {
                            historyForApi.push({ role: baseRole, parts });
                        }
                    }
                } else {
                    // Standard message
                    if (historyForApi.length > 0 && historyForApi[historyForApi.length - 1].role === baseRole) {
                        historyForApi[historyForApi.length - 1].parts.push(...parts);
                    } else {
                        historyForApi.push({ role: baseRole, parts });
                    }
                }
            });

            // Ensure the last message in history is 'model' if we are about to send a 'user' message
            // or just use generateContentStream with the full contents array
            const lastMessage = history[history.length - 1];
            const finalUserParts = getParts(lastMessage, true, currentTextLimit);
            
            const contents = [...historyForApi];
            if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
                contents[contents.length - 1].parts.push(...finalUserParts);
            } else {
                contents.push({ role: 'user', parts: finalUserParts });
            }

            // Final check for alternation and non-empty parts
            const validatedContents: any[] = [];
            contents.forEach(content => {
                if (content.parts.length === 0) return;
                if (validatedContents.length > 0 && validatedContents[validatedContents.length - 1].role === content.role) {
                    validatedContents[validatedContents.length - 1].parts.push(...content.parts);
                } else {
                    validatedContents.push(content);
                }
            });

            // If the first message is not 'user', Gemini might complain in some modes
            if (validatedContents.length > 0 && validatedContents[0].role !== 'user') {
                validatedContents.unshift({ role: 'user', parts: [{ text: "..." }] });
            }

            // Filter out code execution parts for non-gemini-3 models
            let finalContents = validatedContents.map(content => {
                if (!effectiveModelId.startsWith('gemini-3')) {
                    return {
                        ...content,
                        parts: content.parts.filter((p: any) => !p.executableCode && !p.codeExecutionResult && !p.functionCall && !p.functionResponse)
                    };
                }
                return content;
            }).filter(c => c.parts.length > 0);

            // Ensure alternation again after filtering
            const finalValidatedContents: any[] = [];
            finalContents.forEach(content => {
                if (finalValidatedContents.length > 0 && finalValidatedContents[finalValidatedContents.length - 1].role === content.role) {
                    finalValidatedContents[finalValidatedContents.length - 1].parts.push(...content.parts);
                } else {
                    finalValidatedContents.push(content);
                }
            });

            // CRITICAL: Ensure the first message is ALWAYS 'user'
            if (finalValidatedContents.length > 0 && finalValidatedContents[0].role !== 'user') {
                finalValidatedContents.unshift({ role: 'user', parts: [{ text: "..." }] });
            }
            
            // If empty, add a dummy message to avoid 400
            if (finalValidatedContents.length === 0) {
                finalValidatedContents.push({ role: 'user', parts: [{ text: "Hello" }] });
            }
            
            const tools: any[] = [];
            if (activeTools.includes('web') || activeTools.includes('googleSearch')) {
                tools.push({ googleSearch: {} });
            }
            if (activeTools.includes('googleMaps')) {
                tools.push({ googleMaps: {} });
            }
            if ((activeTools.includes('agent') || activeTools.includes('agent_thinking')) && !activeTools.includes('googleMaps')) {
                tools.push({ codeExecution: {} });
            }
            if (activeTools.includes('app_control')) {
                tools.push({ functionDeclarations: [appControlTool] });
            }
            // Only include learnFactTool and studyBehaviorTool for AGI behavior
            const isAgi = modelId === 'zen-agi-new' || systemInstruction.includes('[AGI IDENTITY');
            if (isAgi) {
                if (tools.some(t => t.functionDeclarations)) {
                    const funcTools = tools.find(t => t.functionDeclarations).functionDeclarations;
                    if (!funcTools.some((f: any) => f.name === 'learnFact')) funcTools.push(learnFactTool);
                    if (!funcTools.some((f: any) => f.name === 'studyBehavior')) funcTools.push(studyBehaviorTool);
                } else {
                    tools.push({ functionDeclarations: [learnFactTool, studyBehaviorTool] });
                }
            }

            const config: any = {
                systemInstruction: modelId === 'PearIage' 
                    ? "You are PearIage, an advanced image generation model using nanobanana free technology. Your goal is to generate high-quality images based on user prompts. Since you are a text model, you will describe the image in extreme detail and then use the available image generation tool to create it. Always trigger the image generation tool if the user asks for an image."
                    : (attempt > 2 ? "You are a helpful AI." : systemInstruction),
                temperature: temperature,
            };

            if (tools.length > 0) {
                config.tools = tools;
                const hasBuiltIn = tools.some((t: any) => !t.functionDeclarations);
                const hasFunctions = tools.some((t: any) => t.functionDeclarations);
                if (hasBuiltIn && hasFunctions) {
                    (config as any).toolConfig = { 
                        includeServerSideToolInvocations: true,
                        include_server_side_tool_invocations: true 
                    };
                    (config as any).tool_config = {
                        include_server_side_tool_invocations: true
                    };
                }
            }

            if ((activeTools.includes('agent_thinking') || isThinkingModel || modelId === 'zen-agi-new') && effectiveModelId.startsWith('gemini-3') && effectiveModelId !== 'gemini-3.1-pro-preview') {
                config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
            }

            // Image models don't support systemInstruction well in the config
            if (effectiveModelId.includes('image') && config.systemInstruction) {
                const sysInstr = config.systemInstruction;
                delete config.systemInstruction;
                if (finalValidatedContents.length > 0 && finalValidatedContents[0].role === 'user') {
                    finalValidatedContents[0].parts.unshift({ text: `[SYSTEM INSTRUCTION]: ${sysInstr}\n\n` });
                }
            }

            const result = await ai.models.generateContentStream({
                model: effectiveModelId,
                contents: finalValidatedContents,
                config: config
            });

            let fullText = "";
            let functionCalls: any[] = [];
            let modelParts: any[] = [];

            for await (const chunk of result) {
                hasStreamed = true;
                
                // Extract text safely
                let chunkText = "";
                try {
                    chunkText = chunk.text || "";
                } catch (e) {
                    // If .text() fails, try to extract from parts
                    if (chunk.candidates?.[0]?.content?.parts) {
                        for (const part of chunk.candidates[0].content.parts) {
                            if (part.text) chunkText += part.text;
                            if (part.thought === true && onThought) onThought(part.text || "");
                            if (part.thoughtSignature && onThoughtSignature) onThoughtSignature(part.thoughtSignature);
                        }
                    }
                }

                if (chunkText) {
                    fullText += chunkText;
                    onChunk(chunkText);
                }

                if (chunk.candidates?.[0]?.groundingMetadata?.groundingChunks) {
                    onGrounding(chunk.candidates[0].groundingMetadata.groundingChunks);
                }
                if (chunk.candidates?.[0]?.content?.parts) {
                    modelParts.push(...chunk.candidates[0].content.parts);
                    for (const part of chunk.candidates[0].content.parts) {
                        if (part.thought === true && onThought) onThought(part.text || "");
                        if (part.thoughtSignature && onThoughtSignature) onThoughtSignature(part.thoughtSignature);
                        if (part.executableCode && onCodeExecution) {
                            onCodeExecution(part.executableCode.code || '', '');
                        }
                        if (part.codeExecutionResult && onCodeExecution) {
                            onCodeExecution('', part.codeExecutionResult.output || '');
                        }
                        if (part.functionCall) {
                            const call = part.functionCall;
                            functionCalls.push(call);
                            if (call.name === 'controlApp' && onAppControl) {
                                const args = call.args as any;
                                onAppControl(args.action, args.value);
                            } else if (call.name === 'learnFact' && onLearnFact) {
                                const args = call.args as any;
                                onLearnFact(args.fact);
                                if (onCodeExecution) onCodeExecution('', `[SYSTEM]: Learned global fact: ${args.fact}`);
                            } else if (call.name === 'studyBehavior' && onStudyBehavior) {
                                const args = call.args as any;
                                onStudyBehavior(args.observation);
                                if (onCodeExecution) onCodeExecution('', `[SYSTEM]: Analyzed behavior: ${args.observation}`);
                            }
                        }
                    }
                }
            }
            
            // If the model returned function calls, we must send the function responses back to get the final response.
            if (functionCalls.length > 0) {
                const functionResponses = functionCalls.map(call => ({
                    functionResponse: {
                        name: call.name,
                        response: { result: "Success" }
                    }
                }));

                finalValidatedContents.push({
                    role: 'model',
                    parts: modelParts
                });
                finalValidatedContents.push({
                    role: 'user',
                    parts: functionResponses
                });

                const followUpResult = await ai.models.generateContentStream({
                    model: effectiveModelId,
                    contents: finalValidatedContents,
                    config: config
                });

                for await (const chunk of followUpResult) {
                    let chunkText = "";
                    try {
                        chunkText = chunk.text || "";
                    } catch (e) {
                        if (chunk.candidates?.[0]?.content?.parts) {
                            for (const part of chunk.candidates[0].content.parts) {
                                if (part.text) chunkText += part.text;
                                if (part.thought === true && onThought) onThought(part.text || "");
                                if (part.thoughtSignature && onThoughtSignature) onThoughtSignature(part.thoughtSignature);
                            }
                        }
                    }
                    if (chunkText) {
                        onChunk(chunkText);
                    }
                }
            }
            
            return; 

        } catch (error: any) {
            console.error(`Gemini API Attempt ${attempt + 1} failed:`, error);

            if (hasStreamed) {
                // If we already started, we can't retry cleanly without duplicating text, so we stop.
                onChunk("\n\n**Network Error:** Connection interrupted.");
                return;
            }

            const errorMessage = (error.message || "").toLowerCase();

            // CRITICAL: Stop retrying if the model is not found or not supported (404/400)
            if (errorMessage.includes('404') || errorMessage.includes('not found') || errorMessage.includes('not supported') || errorMessage.includes('400')) {
                const failedModel = (attempt > 0) ? 'gemini-2.5-flash' : modelId;
                onChunk(`\n\n**Configuration Error:** The model '${failedModel}' is not currently available. Please refresh. Error: ${error.message}`);
                return;
            }

            attempt++;
            
            // Check for quota/rate limit errors (429, 503, quota, exhausted)
            const isQuotaError = errorMessage.includes('429') || 
                               errorMessage.includes('quota') || 
                               errorMessage.includes('exhausted') ||
                               errorMessage.includes('503');

            if (attempt >= MAX_RETRIES) {
                onChunk("\n\n**System Busy:** High traffic. Please try again in 1 minute.");
                return;
            }

            // Exponential backoff with higher base for quota errors
            let backoffTime = BASE_DELAY * attempt; 
            if (isQuotaError) {
                backoffTime = 10000 + (attempt * 5000); // 15s, 20s, 25s...
                if (attempt === 1) onChunk(" (Traffic high, switching to lighter model...)");
            }
            
            await delay(backoffTime);
        }
    }
};

export const generateImage = async (prompt: string, apiKey: string): Promise<string | null> => {
    console.log('generateImage called with prompt:', prompt);
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || apiKey });
        const response = await ai.models.generateContent({
            model: IMAGE_MODEL_ID,
            contents: {
                parts: [
                    {
                        text: prompt,
                    }
                ]
            },
        });
        console.log('generateImage response:', response);

        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData && part.inlineData.data) {
                    return part.inlineData.data;
                }
            }
        }

        // Fallback for PearIage / nanobanana free - using a high-quality placeholder service
        console.log('Using fallback image generation for PearIage/nanobanana');
        const seed = prompt.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const fallbackUrl = `https://picsum.photos/seed/${seed}/1024/1024`;
        try {
            const imgResponse = await fetch(fallbackUrl);
            const blob = await imgResponse.blob();
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.error('Fallback image gen failed:', e);
            return null;
        }
    } catch (error) {
        console.error("Image Gen Error:", error);
        return null;
    }
}

function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
}

function pcmToWavBase64(pcmBase64: string): string {
    const binaryString = atob(pcmBase64);
    const pcmData = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        pcmData[i] = binaryString.charCodeAt(i);
    }
    
    const wavHeader = new ArrayBuffer(44);
    const view = new DataView(wavHeader);
    
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + pcmData.length, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 24000, true);
    view.setUint32(28, 24000 * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, pcmData.length, true);
    
    const wavBytes = new Uint8Array(44 + pcmData.length);
    wavBytes.set(new Uint8Array(wavHeader), 0);
    wavBytes.set(pcmData, 44);
    
    let binary = '';
    for (let i = 0; i < wavBytes.byteLength; i++) {
        binary += String.fromCharCode(wavBytes[i]);
    }
    return btoa(binary);
}

export const transcribeAudio = async (base64Audio: string, mimeType: string, apiKey: string): Promise<string | null> => {
    try {
        const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY || '';
        if (!effectiveApiKey) {
            console.error("Transcription Error: No API Key provided");
            return null;
        }
        
        const genAI = new GoogleGenAI({ apiKey: effectiveApiKey });
        const response = await genAI.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [
                {
                    parts: [
                        { text: "Transcribe the following audio exactly as spoken. Only return the transcription, nothing else. If there is no speech, return an empty string." },
                        { inlineData: { data: base64Audio, mimeType } }
                    ]
                }
            ]
        });
        
        const text = response.text || "";
        console.log("Transcription result:", text);
        return text.trim();
    } catch (error) {
        console.error("Transcription Error:", error);
        return null;
    }
}

export const generateSpeech = async (text: string, apiKey: string, voiceName: string = 'Zephyr'): Promise<string[] | null> => {
    try {
        // Confirmed voices for gemini-2.5-flash-preview-tts
        const confirmedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
        const effectiveVoice = confirmedVoices.includes(voiceName) ? voiceName : 'Zephyr';

        const ai = new GoogleGenAI({ apiKey });
        
        // Clean text: remove markdown symbols and excessive whitespace which can cause TTS issues
        const cleanText = text
            .replace(/[*_#`~]/g, '') // Remove markdown
            .replace(/\[.*?\]\(.*?\)/g, '') // Remove links
            .replace(/\s+/g, ' ') // Normalize whitespace
            .trim();

        if (!cleanText) return null;

        // Split text into chunks to avoid TTS limits (approx 500 chars per chunk)
        const sentences = cleanText.match(/[^.!?]+[.!?]+|\s*[^.!?]+$/g) || [cleanText];
        const chunks: string[] = [];
        let currentChunk = '';

        for (const sentence of sentences) {
            if ((currentChunk + sentence).length > 500) {
                if (currentChunk) chunks.push(currentChunk.trim());
                currentChunk = sentence;
            } else {
                currentChunk += sentence;
            }
        }
        if (currentChunk) chunks.push(currentChunk.trim());

        const audioUrls: string[] = [];

        for (const chunk of chunks) {
            if (!chunk) continue;
            try {
                const response = await ai.models.generateContent({
                    model: "gemini-2.5-flash-preview-tts",
                    contents: [{ parts: [{ text: `Please read the following text clearly: ${chunk}` }] }],
                    config: {
                        responseModalities: [Modality.AUDIO],
                        speechConfig: {
                            voiceConfig: {
                                prebuiltVoiceConfig: { voiceName: effectiveVoice as any },
                            },
                        },
                    },
                });

                const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
                if (base64Audio) {
                    const wavBase64 = pcmToWavBase64(base64Audio);
                    audioUrls.push(`data:audio/wav;base64,${wavBase64}`);
                }
            } catch (chunkError) {
                console.error("TTS Chunk Error:", chunkError);
                // Continue with other chunks even if one fails
            }
        }

        return audioUrls.length > 0 ? audioUrls : null;
    } catch (error: any) {
        console.error("TTS Error:", error);
        return null;
    }
}

export const generateVideo = async (prompt: string, apiKey: string, image?: string): Promise<string | null> => {
    try {
        const ai = new GoogleGenAI({ apiKey });
        
        const request: any = {
            model: 'veo-3.1-fast-generate-preview',
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: '16:9'
            }
        };

        if (prompt) request.prompt = prompt;
        
        if (image) {
            // Remove data:image/png;base64, prefix if present
            const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
            request.image = {
                imageBytes: base64Data,
                mimeType: 'image/png', // Defaulting to png, but could be jpeg
            };
        }

        let operation = await ai.models.generateVideos(request);

        // Poll for completion
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5 seconds
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) return null;

        // Fetch the video
        const response = await fetch(downloadLink, {
            method: 'GET',
            headers: {
                'x-goog-api-key': apiKey,
            },
        });

        if (!response.ok) return null;

        const blob = await response.blob();
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error("Video Gen Error:", error);
        throw error;
    }
}

export const generateFreeVideoFrames = async (
    prompt: string, 
    apiKey: string, 
    initialImage?: string,
    onProgress?: (msg: string) => void
): Promise<string[] | null> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || apiKey });
        const frames: string[] = [];
        
        let firstFrameBase64 = '';

        if (initialImage) {
            onProgress?.('Processing uploaded image...');
            firstFrameBase64 = initialImage.replace(/^data:image\/\w+;base64,/, "");
            frames.push(firstFrameBase64);
        } else {
            onProgress?.('Generating base frame...');
            const response1 = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [{ text: `Cinematic wide shot, photorealistic, high detail: ${prompt}` }] },
            });
            
            if (response1.candidates?.[0]?.content?.parts) {
                for (const part of response1.candidates[0].content.parts) {
                    if (part.inlineData && part.inlineData.data) {
                        firstFrameBase64 = part.inlineData.data;
                        frames.push(firstFrameBase64);
                        break;
                    }
                }
            }
        }

        if (!firstFrameBase64) return null;

        // Generate 7 more frames for a total of 8 frames (faster than 12)
        const totalTargetFrames = 8;
        for (let i = 2; i <= totalTargetFrames; i++) {
             onProgress?.(`Animating frame ${i}/${totalTargetFrames}...`);
             const responseNext = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: {
                    parts: [
                        { inlineData: { data: frames[frames.length - 1], mimeType: 'image/png' } },
                        { text: `This is frame ${i} of a continuous video sequence. The previous frame is provided. Advance the motion slightly and naturally (e.g., if it's a person walking, move their leg; if it's a car, move it forward). Maintain 100% consistency in style, color, lighting, and subject. The change should be subtle for smooth animation. ${prompt ? `Context: ${prompt}` : ''}` },
                    ],
                },
            });
            
            if (responseNext.candidates?.[0]?.content?.parts) {
                for (const part of responseNext.candidates[0].content.parts) {
                    if (part.inlineData && part.inlineData.data) {
                        frames.push(part.inlineData.data);
                        break;
                    }
                }
            } else {
                // If a frame fails, we stop and return what we have
                break;
            }
        }

        return frames.length > 0 ? frames : null;
    } catch (error) {
        console.error("Free Video Gen Error:", error);
        return null;
    }
}

export const generateHighQualityVideo = async (prompt: string, apiKey: string, image?: string): Promise<string | null> => {
    try {
        const ai = new GoogleGenAI({ apiKey });
        
        const request: any = {
            model: 'veo-3.1-generate-preview',
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: '16:9'
            }
        };

        if (prompt) request.prompt = prompt;

        if (image) {
            // Remove data:image/png;base64, prefix if present
            const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
            request.image = {
                imageBytes: base64Data,
                mimeType: 'image/png', // Defaulting to png, but could be jpeg
            };
        }

        let operation = await ai.models.generateVideos(request);

        // Poll for completion
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 10000)); // Poll every 10 seconds for HQ
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) return null;

        // Fetch the video
        const response = await fetch(downloadLink, {
            method: 'GET',
            headers: {
                'x-goog-api-key': apiKey,
            },
        });

        if (!response.ok) return null;

        const blob = await response.blob();
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error("HQ Video Gen Error:", error);
        throw error;
    }
}