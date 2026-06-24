import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const useRepositories = () => {
  return useQuery({
    queryKey: ['repositories'],
    queryFn: api.getRepositories,
    refetchInterval: 5000, // Poll every 5s to update status
  });
};

export const useRepositoryStats = (id: string) => {
  return useQuery({
    queryKey: ['repository-stats', id],
    queryFn: () => api.getRepositoryStats(id),
    enabled: !!id,
  });
};

export const useEmbeddingStats = (id: string) => {
  return useQuery({
    queryKey: ['embedding-stats', id],
    queryFn: () => api.getEmbeddingStats(id),
    enabled: !!id,
    refetchInterval: 5000,
  });
};

export const useUploadRepository = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.uploadRepository,
    onMutate: (file) => {
      console.log('mutation onMutate triggered with file:', file.name);
    },
    onSuccess: () => {
      console.log('mutation onSuccess');
      queryClient.invalidateQueries({ queryKey: ['repositories'] });
    },
    onError: (err) => {
      console.log('mutation onError', err);
    }
  });
};

export const useImportRepository = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.importRepository,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['repositories'] });
    },
    onError: (err) => {
      console.error('import mutation onError', err);
    }
  });
};

export const useAskCodeLens = () => {
  return useMutation({
    mutationFn: ({ repositoryId, question }: { repositoryId: string; question: string }) => 
      api.askQuestion(repositoryId, question),
  });
};

export const useCacheStats = () => {
  return useQuery({
    queryKey: ['cache-stats'],
    queryFn: api.getCacheStats,
    refetchInterval: 10000,
  });
};
