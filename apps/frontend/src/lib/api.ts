import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const apiClient = axios.create({
  baseURL: API_URL,
});

export interface Repository {
  id: string;
  name: string;
  status: 'pending' | 'completed' | 'failed';
  file_count: number;
  error_message?: string;
  created_at: string;
}

export interface RepositoryStats {
  totalFiles: number;
  [language: string]: number;
}

export interface EmbeddingStats {
  totalChunks: number;
  embeddedChunks: number;
  remainingChunks: number;
  failedChunks: number;
}

export interface SourceCitation {
  filePath: string;
  lineStart: number;
  lineEnd: number;
  content?: string;
}

export interface AskResponse {
  answer: string;
  sources: SourceCitation[];
  retrievalTimeMs: number;
  generationTimeMs: number;
  retrievedChunksCount?: number;
  totalContextCharacters?: number;
  totalContextTokensEstimate?: number;
  similarityScores?: number[];
  provider?: string;
  modelName?: string;
  cacheHit?: boolean;
  cacheType?: string;
  retrievedChunks?: any[];
}

export interface CacheStats {
  keys: number;
  info: string[];
}

export const api = {
  uploadRepository: async (file: File): Promise<{ id: string; status: string }> => {
    console.log('request sent for file:', file.name);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await apiClient.post('/repositories/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      console.log('request completed:', data);
      return data;
    } catch (err) {
      console.log('request failed:', err);
      throw err;
    }
  },

  importRepository: async (githubUrl: string): Promise<{ id: string; status: string }> => {
    const { data } = await apiClient.post('/repositories/import', { githubUrl });
    return data;
  },
  
  getRepositories: async (): Promise<Repository[]> => {
    const { data } = await apiClient.get('/repositories');
    return data;
  },

  getRepositoryStats: async (id: string): Promise<RepositoryStats> => {
    const { data } = await apiClient.get(`/repositories/${id}/stats`);
    return data;
  },

  getEmbeddingStats: async (id: string): Promise<EmbeddingStats> => {
    const { data } = await apiClient.get(`/repositories/${id}/embedding-stats`);
    return data;
  },

  askQuestion: async (repositoryId: string, question: string): Promise<AskResponse> => {
    const { data } = await apiClient.post('/ask/debug', { repositoryId, question });
    return data;
  },

  getCacheStats: async (): Promise<CacheStats> => {
    const { data } = await apiClient.get('/cache/stats');
    return data;
  },
};
