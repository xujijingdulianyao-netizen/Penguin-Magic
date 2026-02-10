/**
 * 数据服务上下文
 * 提供全局数据服务访问和运行模式管理
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';

import {
  RuntimeMode,
  IDataService,
} from '../services/abstract/types';

import {
  getDataService,
  getRuntimeMode,
  setRuntimeMode,
  initializeRuntimeMode,
  switchRuntimeMode,
  isLocalMode,
  isCloudMode,
} from '../services/DataServiceFactory';

// ============================================
// 上下文类型定义
// ============================================
interface DataServiceContextType {
  // 数据服务实例
  service: IDataService;
  // 当前运行模式
  mode: RuntimeMode;
  // 是否正在初始化
  isInitializing: boolean;
  // 初始化错误
  initError: Error | null;
  // 切换运行模式
  switchMode: (mode: RuntimeMode) => Promise<void>;
  // 重新初始化
  reinitialize: () => Promise<void>;
  // 模式检查
  isLocal: boolean;
  isCloud: boolean;
}

// ============================================
// 创建上下文
// ============================================
const DataServiceContext = createContext<DataServiceContextType | null>(null);

// ============================================
// Provider组件
// ============================================
interface DataServiceProviderProps {
  children: ReactNode;
}

export function DataServiceProvider({ children }: DataServiceProviderProps) {
  const [mode, setMode] = useState<RuntimeMode>(RuntimeMode.LOCAL);
  const [service, setService] = useState<IDataService>(getDataService());
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState<Error | null>(null);

  // 初始化
  useEffect(() => {
    const init = async () => {
      try {
        setIsInitializing(true);
        setInitError(null);

        // 初始化运行模式
        const initialMode = initializeRuntimeMode();
        setMode(initialMode);

        // 获取服务实例
        const dataService = getDataService();
        setService(dataService);

        // 等待服务初始化完成
        await dataService.initialize();

        console.log(`[DataService] Initialized in ${initialMode} mode`);
      } catch (error) {
        console.error('[DataService] Initialization failed:', error);
        setInitError(error instanceof Error ? error : new Error(String(error)));
      } finally {
        setIsInitializing(false);
      }
    };

    init();
  }, []);

  // 监听模式切换事件
  useEffect(() => {
    const handleModeChange = (event: CustomEvent) => {
      const newMode = getRuntimeMode();
      setMode(newMode);
      setService(getDataService());
    };

    window.addEventListener('runtime-mode-changed', handleModeChange as EventListener);

    return () => {
      window.removeEventListener('runtime-mode-changed', handleModeChange as EventListener);
    };
  }, []);

  // 切换模式
  const switchMode = useCallback(async (newMode: RuntimeMode) => {
    if (mode === newMode) return;

    setIsInitializing(true);
    setInitError(null);

    try {
      await switchRuntimeMode(newMode);
      setMode(newMode);
      setService(getDataService());
      console.log(`[DataService] Switched to ${newMode} mode`);
    } catch (error) {
      console.error('[DataService] Mode switch failed:', error);
      setInitError(error instanceof Error ? error : new Error(String(error)));
      throw error;
    } finally {
      setIsInitializing(false);
    }
  }, [mode]);

  // 重新初始化
  const reinitialize = useCallback(async () => {
    setIsInitializing(true);
    setInitError(null);

    try {
      await service.initialize();
      console.log('[DataService] Reinitialized');
    } catch (error) {
      console.error('[DataService] Reinitialization failed:', error);
      setInitError(error instanceof Error ? error : new Error(String(error)));
      throw error;
    } finally {
      setIsInitializing(false);
    }
  }, [service]);

  const value: DataServiceContextType = {
    service,
    mode,
    isInitializing,
    initError,
    switchMode,
    reinitialize,
    isLocal: isLocalMode(),
    isCloud: isCloudMode(),
  };

  return (
    <DataServiceContext.Provider value={value}>
      {children}
    </DataServiceContext.Provider>
  );
}

// ============================================
// Hook
// ============================================
export function useDataService(): DataServiceContextType {
  const context = useContext(DataServiceContext);
  if (!context) {
    throw new Error('useDataService must be used within a DataServiceProvider');
  }
  return context;
}

// ============================================
// 便捷Hooks
// ============================================

/**
 * 使用特定服务模块
 */
export function useAuthService() {
  const { service } = useDataService();
  return service.auth;
}

export function useCreativeService() {
  const { service } = useDataService();
  return service.creative;
}

export function useHistoryService() {
  const { service } = useDataService();
  return service.history;
}

export function useDesktopService() {
  const { service } = useDataService();
  return service.desktop;
}

export function useAIService() {
  const { service } = useDataService();
  return service.ai;
}

export function useApiConfigService() {
  const { service } = useDataService();
  return service.apiConfig;
}

export function useSettingsService() {
  const { service } = useDataService();
  return service.settings;
}

export function useFileService() {
  const { service } = useDataService();
  return service.file;
}

/**
 * 使用运行模式
 */
export function useRuntimeMode() {
  const { mode, switchMode, isLocal, isCloud } = useDataService();
  return { mode, switchMode, isLocal, isCloud };
}
