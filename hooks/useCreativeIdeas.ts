/"""
 * 创意库Hook - 使用新服务层
 * 展示如何迁移现有代码到新的抽象服务层
"""

import { useState, useEffect, useCallback } from 'react';
import { useCreativeService } from '../contexts/DataServiceContext';
import { CreativeIdea } from '../types';

interface UseCreativeIdeasOptions {
  autoLoad?: boolean;
}

interface UseCreativeIdeasReturn {
  ideas: CreativeIdea[];
  isLoading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  createIdea: (idea: Omit<CreativeIdea, 'id'>) => Promise<CreativeIdea>;
  updateIdea: (id: number, idea: Partial<CreativeIdea>) => Promise<CreativeIdea>;
  deleteIdea: (id: number) => Promise<void>;
  toggleFavorite: (id: number) => Promise<boolean>;
  importIdeas: (ideas: CreativeIdea[]) => Promise<void>;
  exportIdeas: () => Promise<CreativeIdea[]>;
}

export function useCreativeIdeas(options: UseCreativeIdeasOptions = {}): UseCreativeIdeasReturn {
  const { autoLoad = true } = options;
  const creativeService = useCreativeService();

  const [ideas, setIdeas] = useState<CreativeIdea[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // 加载创意列表
  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await creativeService.getCreativeIdeas();
      setIdeas(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      console.error('Failed to load creative ideas:', err);
    } finally {
      setIsLoading(false);
    }
  }, [creativeService]);

  // 自动加载
  useEffect(() => {
    if (autoLoad) {
      refresh();
    }
  }, [autoLoad, refresh]);

  // 创建创意
  const createIdea = useCallback(async (idea: Omit<CreativeIdea, 'id'>) => {
    const newIdea = await creativeService.createCreativeIdea(idea);
    setIdeas(prev => [...prev, newIdea]);
    return newIdea;
  }, [creativeService]);

  // 更新创意
  const updateIdea = useCallback(async (id: number, idea: Partial<CreativeIdea>) => {
    const updated = await creativeService.updateCreativeIdea(id, idea);
    setIdeas(prev => prev.map(i => i.id === id ? updated : i));
    return updated;
  }, [creativeService]);

  // 删除创意
  const deleteIdea = useCallback(async (id: number) => {
    await creativeService.deleteCreativeIdea(id);
    setIdeas(prev => prev.filter(i => i.id !== id));
  }, [creativeService]);

  // 切换收藏
  const toggleFavorite = useCallback(async (id: number) => {
    const isFavorite = await creativeService.toggleFavorite(id);
    setIdeas(prev => prev.map(i =>
      i.id === id ? { ...i, isFavorite } : i
    ));
    return isFavorite;
  }, [creativeService]);

  // 导入创意
  const importIdeas = useCallback(async (newIdeas: CreativeIdea[]) => {
    await creativeService.importIdeas(newIdeas);
    await refresh(); // 重新加载
  }, [creativeService, refresh]);

  // 导出创意
  const exportIdeas = useCallback(async () => {
    return creativeService.exportIdeas();
  }, [creativeService]);

  return {
    ideas,
    isLoading,
    error,
    refresh,
    createIdea,
    updateIdea,
    deleteIdea,
    toggleFavorite,
    importIdeas,
    exportIdeas,
  };
}
