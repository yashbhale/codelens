import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const PRIMARY_MODEL = 'gemini-flash-latest';
const FALLBACK_MODEL = 'gemini-2.5-flash';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function checkGeminiConnection(): Promise<void> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set in environment variables. Gemini generation will be unavailable.');
  }
  
  try {
    let model = genAI.getGenerativeModel({ model: PRIMARY_MODEL });
    try {
      // Lightweight check with primary model
      await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
        generationConfig: { maxOutputTokens: 1 }
      });
    } catch (e) {
      console.warn(`Primary model ${PRIMARY_MODEL} check failed, trying fallback ${FALLBACK_MODEL}...`);
      model = genAI.getGenerativeModel({ model: FALLBACK_MODEL });
      await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
        generationConfig: { maxOutputTokens: 1 }
      });
    }
  } catch (error: any) {
    throw new Error(`Failed to connect to Gemini API: ${error.message}`);
  }
}

export interface GenerationResult {
  answer: string;
  promptSent: string;
  modelName: string;
  tokenUsage?: any;
  provider?: string;
}

export interface AnswerGenerator {
  generateAnswer(question: string, context: string): Promise<GenerationResult>;
}

class GeminiGenerator implements AnswerGenerator {
  async generateAnswer(question: string, context: string): Promise<GenerationResult> {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('Gemini API key is not configured.');
    }

    const prompt = `You are a helpful coding assistant analyzing a codebase.
Answer the user's question using ONLY the provided code snippets.
If the answer cannot be found in the snippets, reply exactly with: "I could not find relevant information in this repository."
Do not include any source citations or references to the file paths in your output.

Context Snippets:
----------------
${context}
----------------

Question: ${question}
Answer:`;

    let result;
    let usedModelName = PRIMARY_MODEL;

    try {
      const model = genAI.getGenerativeModel({ model: PRIMARY_MODEL });
      result = await model.generateContent(prompt);
    } catch (error) {
      console.warn(`Primary model ${PRIMARY_MODEL} failed during generation, falling back to ${FALLBACK_MODEL}:`, error);
      usedModelName = FALLBACK_MODEL;
      const fallbackModel = genAI.getGenerativeModel({ model: FALLBACK_MODEL });
      result = await fallbackModel.generateContent(prompt);
    }

    const response = result.response;
    
    return {
      answer: response.text().trim(),
      promptSent: prompt,
      modelName: usedModelName,
      tokenUsage: response.usageMetadata,
      provider: 'gemini'
    };
  }
}

class OllamaGenerator implements AnswerGenerator {
  async generateAnswer(question: string, context: string): Promise<GenerationResult> {
    const modelName = process.env.OLLAMA_GENERATION_MODEL || 'llama3.2:1b';
    const baseUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
    
    const prompt = `You are a helpful coding assistant analyzing a codebase.
Answer the user's question using ONLY the provided code snippets.
If the answer cannot be found in the snippets, reply exactly with: "I could not find relevant information in this repository."
Do not include any source citations or references to the file paths in your output.

Context Snippets:
----------------
${context}
----------------

Question: ${question}
Answer:`;

    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelName,
        prompt: prompt,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama generation failed: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      answer: data.response.trim(),
      promptSent: prompt,
      modelName: modelName,
      provider: 'ollama'
    };
  }
}

export async function generateAnswer(question: string, context: string): Promise<GenerationResult> {
  const provider = process.env.GENERATION_PROVIDER || 'ollama';
  let generator: AnswerGenerator;

  if (provider === 'gemini') {
    generator = new GeminiGenerator();
  } else {
    generator = new OllamaGenerator();
  }

  return generator.generateAnswer(question, context);
}
