const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const MODEL_NAME = 'nomic-embed-text';
const MAX_RETRIES = 3;
const BATCH_SIZE = 10;
const INITIAL_RETRY_DELAY_MS = 1000;

export interface ChunkToEmbed {
  id: string;
  content: string;
}

export interface EmbeddedChunk {
  id: string;
  embedding: number[];
  model: string;
}

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function checkOllamaConnection(): Promise<void> {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`);
    if (!res.ok) {
      throw new Error(`Ollama returned status ${res.status}`);
    }
  } catch (error) {
    console.error('Failed to connect to Ollama at', OLLAMA_URL);
    throw new Error('Ollama is unavailable. Please ensure Ollama is running on your host machine and accessible at ' + OLLAMA_URL);
  }
}

async function embedSingleChunkWithRetry(chunk: ChunkToEmbed, attempt = 1): Promise<EmbeddedChunk> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL_NAME,
        prompt: chunk.content,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return {
      id: chunk.id,
      embedding: data.embedding,
      model: MODEL_NAME,
    };
  } catch (error) {
    if (attempt <= MAX_RETRIES) {
      const waitTime = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
      console.warn(`Embedding failed for chunk ${chunk.id}. Retrying in ${waitTime}ms (Attempt ${attempt}/${MAX_RETRIES}). Error:`, (error as Error).message);
      await delay(waitTime);
      return embedSingleChunkWithRetry(chunk, attempt + 1);
    }
    throw error;
  }
}

export async function processEmbeddingBatch(chunks: ChunkToEmbed[]): Promise<EmbeddedChunk[]> {
  // Using Promise.all for concurrent requests within a batch
  const embeddedChunks = await Promise.all(chunks.map(chunk => embedSingleChunkWithRetry(chunk)));
  return embeddedChunks;
}

export async function generateQueryEmbedding(query: string): Promise<number[]> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL_NAME,
        prompt: query,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.embedding;
  } catch (error) {
    console.error('Failed to generate query embedding:', error);
    throw error;
  }
}

export const EMBEDDING_BATCH_SIZE = BATCH_SIZE;
