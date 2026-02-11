/**
 * 数据服务工厂
 * 根据运行模式创建对应的数据服务实例
 */

import {
  RuntimeMode,
  IDataService,
} from './abstract/types';

import { getLocalDataService } from './local/LocalDataService';
import { getCloudDataService } from './cloud/CloudDataService';

// 当前运行模式
let currentMode: RuntimeMode = RuntimeMode.LOCAL;

// 缓存的服务实例
let cachedService: IDataService | null = null;

/**
 * 获取数据服务实例
 * 根据当前运行模式返回对应的服务实现
 */
export function getDataService(mode?: RuntimeMode): IDataService {
  const targetMode = mode || currentMode;

  // 如果模式没变且已有缓存，直接返回
  if (cachedService && mode === undefined) {
    return cachedService;
  }

  // 根据模式创建对应的服务
  switch (targetMode) {
    case RuntimeMode.LOCAL:
      cachedService = getLocalDataService();
      break;
    case RuntimeMode.CLOUD:
      cachedService = getCloudDataService();
      break;
    default:
      throw new Error(`Unknown runtime mode: ${targetMode}`);
  }

  return cachedService;
}

/**
 * 设置运行模式
 * 切换模式时会重新创建服务实例
 */
export function setRuntimeMode(mode: RuntimeMode): void {
  if (currentMode === mode) {
    return;
  }

  // 销毁旧服务
  if (cachedService) {
    cachedService.destroy().catch(console.error);
  }

  currentMode = mode;
  cachedService = null;

  // 保存到本地存储，下次启动时恢复
  localStorage.setItem('flowcanvas-runtime-mode', mode);

  // 初始化新服务
  const service = getDataService();
  service.initialize().catch(console.error);
}

/**
 * 获取当前运行模式
 */
export function getRuntimeMode(): RuntimeMode {
  return currentMode;
}

/**
 * 检查是否为企业部署模式
 * 企业模式下前端只连接远程后端，不启动本地服务
 */
function isEnterpriseMode(): boolean {
  // 从 localStorage 读取企业模式配置
  return localStorage.getItem('flowcanvas_enterprise_mode') === 'true';
}

/**
 * 获取后端服务器地址
 * 优先从 localStorage 读取，否则使用默认值
 */
function getBackendUrl(): string {
  const savedUrl = localStorage.getItem('flowcanvas_backend_url');
  if (savedUrl) {
    return savedUrl;
  }
  // 默认使用相对路径或本地地址
  return 'http://localhost:3000';
}

/**
 * 初始化运行模式
 * 从本地存储恢复或设置默认值
 * 
 * 企业部署模式：
 * - 前端只使用云端模式连接远程后端
 * - 不启动本地后端服务
 * 
 * 标准模式：
 * - 未登录时强制使用本地模式
 * - 已登录时从存储恢复模式
 */
export function initializeRuntimeMode(): RuntimeMode {
  // 检查是否为企业部署模式
  if (isEnterpriseMode()) {
    currentMode = RuntimeMode.CLOUD;
    localStorage.setItem('flowcanvas-runtime-mode', currentMode);
    console.log('[RuntimeMode] Enterprise mode: using cloud mode only');
    console.log('[RuntimeMode] Backend URL:', getBackendUrl());
    
    // 初始化服务
    const service = getDataService();
    service.initialize().catch(console.error);
    
    return currentMode;
  }

  // 标准模式：检查是否有登录状态
  const hasAuthToken = localStorage.getItem('cloud_auth_token');
  const rememberMe = localStorage.getItem('cloud_remember_me') === 'true';
  
  // 如果没有登录状态，强制使用本地模式
  if (!hasAuthToken || !rememberMe) {
    currentMode = RuntimeMode.LOCAL;
    localStorage.setItem('flowcanvas-runtime-mode', currentMode);
    console.log('[RuntimeMode] Not logged in, using local mode');
  } else {
    // 已登录，从本地存储恢复模式
    const savedMode = localStorage.getItem('flowcanvas-runtime-mode') as RuntimeMode;
    if (savedMode && Object.values(RuntimeMode).includes(savedMode)) {
      currentMode = savedMode;
    } else {
      // 默认使用本地模式
      currentMode = RuntimeMode.LOCAL;
      localStorage.setItem('flowcanvas-runtime-mode', currentMode);
    }
  }

  // 初始化服务
  const service = getDataService();
  service.initialize().catch(console.error);

  return currentMode;
}

/**
 * 切换运行模式
 * 自动处理服务切换和数据迁移提示
 */
export async function switchRuntimeMode(mode: RuntimeMode): Promise<void> {
  if (currentMode === mode) {
    return;
  }

  const oldMode = currentMode;

  // 切换模式
  setRuntimeMode(mode);

  console.log(`Switched from ${oldMode} mode to ${mode} mode`);

  // 触发模式切换事件，供UI组件监听
  window.dispatchEvent(new CustomEvent('runtime-mode-changed', {
    detail: { oldMode, newMode: mode },
  }));
}

/**
 * 检查当前是否为本地模式
 */
export function isLocalMode(): boolean {
  return currentMode === RuntimeMode.LOCAL;
}

/**
 * 检查当前是否为云端模式
 */
export function isCloudMode(): boolean {
  return currentMode === RuntimeMode.CLOUD;
}
