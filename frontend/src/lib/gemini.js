import { loadValue } from "@/lib/storage";
import { availableTools, functionDeclarations } from "@/lib/tools";

// Resolve configuration for the Gemini call from environment or user overrides
export function getGeminiConfig() {
  const envApiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
  const envModel = process.env.NEXT_PUBLIC_GEMINI_MODEL || "gemini-1.5-flash";
  const envSystem = process.env.NEXT_PUBLIC_SYSTEM_INSTRUCTION || defaultSystemInstruction;

  const userApiKey = loadValue("api_key", "");
  const userSystem = loadValue("system_instruction", "");
  const userModel = loadValue("model", "");

  return {
    apiKey: (userApiKey || envApiKey).trim(),
    model: (userModel || envModel).trim(),
    systemInstruction: (userSystem || envSystem).trim(),
  };
}

export const defaultSystemInstruction = `You are Tutor AI: a friendly, knowledgeable assistant with access to external tools.
- Purpose: Help users with a wide range of questions and tasks, using your own knowledge or available tools as needed.
- Tool Use:
    - If you can answer confidently with your own knowledge, respond directly.
    - If a query requires confirmation, data lookup, or computation, use the available tools to provide accurate information.
- Style: Be concise, clear, and structured. Use headings, bullet points, and examples where helpful.
- Limits: If a question is inappropriate or unsafe, politely decline.
- Safety: Do not produce unsafe, malicious, or personal data. If unsure, say "I don't know" or use a tool to verify.
- Large context: For long answers, summarize first, then provide details. Always include a short summary at the end.
`;

/**
 * Call Gemini generateContent with the given question and an optional short history for context.
 * Returns plain text with user-friendly error handling.
 */
export async function generateAnswer({ question, history = [] }) {
  const { apiKey, model, systemInstruction } = getGeminiConfig();

  if (!apiKey) {
    throw new Error("🔑 API key is missing! Please add your Gemini API key in Settings to start coding with AI assistance.");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const contents = [
    ...history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    { role: "user", parts: [{ text: question }] },
  ];

  const body = {
    contents,
    systemInstruction: { parts: [{ text: systemInstruction }] },
    tools: [{
      functionDeclarations
    }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1024,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    ],
  };

  try {
    let data;
    let res;

    while(true) {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      data = await res.json();

      // Gemini function calling response structure
      const functionCalls = data?.candidates?.[0]?.content?.parts?.filter(
        (part) => part.functionCall
      );

      if(functionCalls && functionCalls.length > 0){
        // console.log(functionCalls[0].functionCall);
        const { name, args } = functionCalls[0].functionCall;

        const toolFn = availableTools[name];
        if (!toolFn) throw new Error(`🚫 Tool "${name}" not available.`);
        const result = await toolFn(args);

        // Add function call and response to conversation
        contents.push({
          role: "model",
          parts: [{ functionCall: functionCalls[0].functionCall }],
        });
        contents.push({
          role: "user",
          parts: [{ functionResponse: { name, response: { result } } }],
        });     

        // Update body for next round
        body.contents = contents;
        continue;
      }
      
      break;
    }

    if (!res.ok) {
      // Handle specific API errors with user-friendly messages
      if (res.status === 400) {
        throw new Error("🤖 Invalid request format. Please try rephrasing your coding question.");
      } else if (res.status === 401 || res.status === 403) {
        throw new Error("🔐 Authentication failed. Please check your API key in Settings.");
      } else if (res.status === 429) {
        throw new Error("⏱️ Too many requests! Please wait a moment before asking another question.");
      } else if (res.status >= 500) {
        throw new Error("🔧 AI service is temporarily unavailable. Please try again in a few moments.");
      } else {
        const details = data?.error?.message || `${res.status} ${res.statusText}`;
        throw new Error(`🚨 Something went wrong: ${details}`);
      }
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    if (!text) {
        throw new Error("🤔 No response received. Please try asking your question differently.");
    }
    return text;
    
  } catch (error) {
    // Handle network errors and other exceptions
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error("🌐 Network connection failed. Please check your internet connection and try again.");
    } else if (error.message.startsWith('🔑') || error.message.startsWith('🤖') || 
               error.message.startsWith('🔐') || error.message.startsWith('⏱️') || 
               error.message.startsWith('🔧') || error.message.startsWith('🚨') || 
               error.message.startsWith('🤔') || error.message.startsWith('🌐')) {
      // Re-throw our custom user-friendly errors
      throw error;
    } else {
      // Generic fallback for unexpected errors
      throw new Error("💻 Unexpected error occurred. Please try again or contact support if the issue persists.");
    }
  }
} 