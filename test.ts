import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
async function run() {
    try {
        const chat = ai.chats.create({ model: 'gemini-2.5-flash' });
        const result = await chat.sendMessageStream({ message: [{text: "hi"}] } as any);
        for await (const chunk of result) {
            console.log(chunk.text);
        }
    } catch (e) {
        console.error("Error:", e);
    }
}
run();
