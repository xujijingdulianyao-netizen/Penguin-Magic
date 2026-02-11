/**
 * 云端数据服务实现
 * 调用远程REST API，用于企业部署
 */

import {
  RuntimeMode,
  IDataService,
  IAuthService,
  ICreativeService,
  IHistoryService,
  IDesktopService,
  IAIService,
  IApiConfigService,
  ISettingsService,
  IFileService,
  User,
  AuthCredentials,
  AuthResponse,
  ApiConfig,
  GenerateImageParams,
  EditImageParams,
} from '../abstract/types';

import {
  CreativeIdea,
  GenerationHistory,
  DesktopItem,
  GeneratedContent,
} from '../../types';

// ============================================
// 配置
// ============================================
// 获取后端API基础地址
// 优先从 localStorage 读取（员工可配置），其次从环境变量读取
function getApiBaseUrl(): string {
  // 从 localStorage 读取配置的后端地址
  const savedUrl = localStorage.getItem('flowcanvas_backend_url');
  if (savedUrl) {
    // 确保 URL 以 /api 结尾
    return savedUrl.endsWith('/api') ? savedUrl : `${savedUrl}/api`;
  }
  
  // 从环境变量读取（打包时配置）
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  
  // 默认使用本地地址
  return 'http://localhost:3000/api';
}

// ============================================
// HTTP请求工具
// ============================================
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('flowcanvas-token');
  const API_BASE_URL = getApiBaseUrl();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Token过期，清除登录状态
      localStorage.removeItem('flowcanvas-token');
      localStorage.removeItem('flowcanvas-refresh-token');
      window.location.href = '/login';
    }
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

// ============================================
// 云端认证服务
// ============================================
class CloudAuthService implements IAuthService {
  async login(credentials: AuthCredentials): Promise<AuthResponse> {
    const response = await fetchApi<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    // 保存token
    localStorage.setItem('flowcanvas-token', response.token);
    localStorage.setItem('flowcanvas-refresh-token', response.refreshToken);

    return response;
  }

  async logout(): Promise<void> {
    try {
      await fetchApi('/auth/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('flowcanvas-token');
      localStorage.removeItem('flowcanvas-refresh-token');
    }
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      return await fetchApi<User>('/auth/me');
    } catch (error) {
      return null;
    }
  }

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const response = await fetchApi<AuthResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });

    localStorage.setItem('flowcanvas-token', response.token);
    localStorage.setItem('flowcanvas-refresh-token', response.refreshToken);

    return response;
  }

  async isAuthenticated(): Promise<boolean> {
    const token = localStorage.getItem('flowcanvas-token');
    if (!token) return false;

    try {
      const user = await this.getCurrentUser();
      return user !== null;
    } catch {
      return false;
    }
  }
}

// ============================================
// 云端创意服务
// ============================================
class CloudCreativeService implements ICreativeService {
  async getCreativeIdeas(): Promise<CreativeIdea[]> {
    return fetchApi<CreativeIdea[]>('/creative-ideas');
  }

  async getCreativeIdea(id: number): Promise<CreativeIdea | null> {
    try {
      return await fetchApi<CreativeIdea>(`/creative-ideas/${id}`);
    } catch {
      return null;
    }
  }

  async createCreativeIdea(idea: Omit<CreativeIdea, 'id'>): Promise<CreativeIdea> {
    return fetchApi<CreativeIdea>('/creative-ideas', {
      method: 'POST',
      body: JSON.stringify(idea),
    });
  }

  async updateCreativeIdea(id: number, idea: Partial<CreativeIdea>): Promise<CreativeIdea> {
    return fetchApi<CreativeIdea>(`/creative-ideas/${id}`, {
      method: 'PUT',
      body: JSON.stringify(idea),
    });
  }

  async deleteCreativeIdea(id: number): Promise<void> {
    await fetchApi(`/creative-ideas/${id}`, { method: 'DELETE' });
  }

  async deleteMultipleCreativeIdeas(ids: number[]): Promise<void> {
    await fetchApi('/creative-ideas/batch', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }

  async toggleFavorite(id: number): Promise<boolean> {
    const result = await fetchApi<{ isFavorite: boolean }>(`/creative-ideas/${id}/favorite`, {
      method: 'POST',
    });
    return result.isFavorite;
  }

  async updateCategory(id: number, category: string): Promise<void> {
    await fetchApi(`/creative-ideas/${id}/category`, {
      method: 'PUT',
      body: JSON.stringify({ category }),
    });
  }

  async reorderIdeas(ideas: CreativeIdea[]): Promise<void> {
    await fetchApi('/creative-ideas/reorder', {
      method: 'PUT',
      body: JSON.stringify({ ideas }),
    });
  }

  async importIdeas(ideas: CreativeIdea[]): Promise<void> {
    await fetchApi('/creative-ideas/import', {
      method: 'POST',
      body: JSON.stringify({ ideas }),
    });
  }

  async exportIdeas(): Promise<CreativeIdea[]> {
    return fetchApi<CreativeIdea[]>('/creative-ideas/export');
  }

  async importById(idRange: string): Promise<void> {
    await fetchApi('/creative-ideas/import-by-id', {
      method: 'POST',
      body: JSON.stringify({ idRange }),
    });
  }
}

// ============================================
// 云端历史服务
// ============================================
class CloudHistoryService implements IHistoryService {
  async getHistory(): Promise<GenerationHistory[]> {
    return fetchApi<GenerationHistory[]>('/history');
  }

  async addHistory(history: Omit<GenerationHistory, 'id'>): Promise<GenerationHistory> {
    return fetchApi<GenerationHistory>('/history', {
      method: 'POST',
      body: JSON.stringify(history),
    });
  }

  async deleteHistory(id: number): Promise<void> {
    await fetchApi(`/history/${id}`, { method: 'DELETE' });
  }

  async clearHistory(): Promise<void> {
    await fetchApi('/history', { method: 'DELETE' });
  }

  async deleteMultiple(ids: number[]): Promise<void> {
    await fetchApi('/history/batch', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }
}

// ============================================
// 云端桌面服务
// ============================================
class CloudDesktopService implements IDesktopService {
  async getDesktopItems(): Promise<DesktopItem[]> {
    return fetchApi<DesktopItem[]>('/desktop/items');
  }

  async saveDesktopItems(items: DesktopItem[]): Promise<void> {
    await fetchApi('/desktop/items', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    });
  }

  async addItem(item: Omit<DesktopItem, 'id'>): Promise<DesktopItem> {
    return fetchApi<DesktopItem>('/desktop/items', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  }

  async updateItem(id: string, item: Partial<DesktopItem>): Promise<DesktopItem> {
    return fetchApi<DesktopItem>(`/desktop/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    });
  }

  async deleteItem(id: string): Promise<void> {
    await fetchApi(`/desktop/items/${id}`, { method: 'DELETE' });
  }

  async deleteMultiple(ids: string[]): Promise<void> {
    await fetchApi('/desktop/items/batch', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }
}

// ============================================
// 云端AI服务
// ============================================
class CloudAIService implements IAIService {
  async generateImage(params: GenerateImageParams): Promise<GeneratedContent> {
    return fetchApi<GeneratedContent>('/ai/generate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async editImage(params: EditImageParams): Promise<GeneratedContent> {
    return fetchApi<GeneratedContent>('/ai/edit', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async regenerate(historyId: number): Promise<GeneratedContent> {
    return fetchApi<GeneratedContent>(`/ai/regenerate/${historyId}`, {
      method: 'POST',
    });
  }

  async cancelGeneration(): Promise<void> {
    await fetchApi('/ai/cancel', { method: 'POST' });
  }
}

// ============================================
// 云端API配置服务
// ============================================
class CloudApiConfigService implements IApiConfigService {
  async getApiConfigs(): Promise<ApiConfig[]> {
    return fetchApi<ApiConfig[]>('/api-configs');
  }

  async getApiConfig(id: string): Promise<ApiConfig | null> {
    try {
      return await fetchApi<ApiConfig>(`/api-configs/${id}`);
    } catch {
      return null;
    }
  }

  async createApiConfig(
    config: Omit<ApiConfig, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ApiConfig> {
    return fetchApi<ApiConfig>('/api-configs', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async updateApiConfig(id: string, config: Partial<ApiConfig>): Promise<ApiConfig> {
    return fetchApi<ApiConfig>(`/api-configs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  }

  async deleteApiConfig(id: string): Promise<void> {
    await fetchApi(`/api-configs/${id}`, { method: 'DELETE' });
  }

  async testConnection(id: string): Promise<boolean> {
    try {
      const result = await fetchApi<{ success: boolean }>(`/api-configs/${id}/test`);
      return result.success;
    } catch {
      return false;
    }
  }

  async getDefaultConfig(): Promise<ApiConfig | null> {
    try {
      return await fetchApi<ApiConfig>('/api-configs/default');
    } catch {
      return null;
    }
  }

  async setDefaultConfig(id: string): Promise<void> {
    await fetchApi(`/api-configs/${id}/default`, { method: 'PUT' });
  }
}

// ============================================
// 云端设置服务
// ============================================
class CloudSettingsService implements ISettingsService {
  async getSettings(): Promise<Record<string, any>> {
    return fetchApi<Record<string, any>>('/settings');
  }

  async updateSettings(settings: Record<string, any>): Promise<void> {
    await fetchApi('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  async getTheme(): Promise<string> {
    const settings = await this.getSettings();
    return settings.theme || 'dark';
  }

  async setTheme(theme: string): Promise<void> {
    await this.updateSettings({ theme });
  }
}

// ============================================
// 云端文件服务
// ============================================
class CloudFileService implements IFileService {
  async uploadFile(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);

    const token = localStorage.getItem('flowcanvas-token');
    const response = await fetch(`${API_BASE_URL}/files/upload`, {
      method: 'POST',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Upload failed');
    }

    const result = await response.json();
    return result.url;
  }

  async downloadFile(url: string): Promise<Blob> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Download failed');
    }
    return response.blob();
  }

  async deleteFile(url: string): Promise<void> {
    await fetchApi('/files/delete', {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  }

  async getThumbnail(url: string): Promise<string> {
    // 云端模式下，缩略图由服务端生成
    return url.replace('/files/', '/files/thumbnails/');
  }
}

// ============================================
// 云端数据服务主类
// ============================================
export class CloudDataService implements IDataService {
  auth: IAuthService;
  creative: ICreativeService;
  history: IHistoryService;
  desktop: IDesktopService;
  ai: IAIService;
  apiConfig: IApiConfigService;
  settings: ISettingsService;
  file: IFileService;

  constructor() {
    this.auth = new CloudAuthService();
    this.creative = new CloudCreativeService();
    this.history = new CloudHistoryService();
    this.desktop = new CloudDesktopService();
    this.ai = new CloudAIService();
    this.apiConfig = new CloudApiConfigService();
    this.settings = new CloudSettingsService();
    this.file = new CloudFileService();
  }

  async initialize(): Promise<void> {
    // 检查认证状态
    const isAuth = await this.auth.isAuthenticated();
    if (!isAuth) {
      console.log('User not authenticated, redirecting to login...');
      // 可以在这里触发登录跳转
    }
  }

  async destroy(): Promise<void> {
    // 清理资源
    console.log('Cloud data service destroyed');
  }
}

// 单例实例
let cloudDataServiceInstance: CloudDataService | null = null;

export function getCloudDataService(): CloudDataService {
  if (!cloudDataServiceInstance) {
    cloudDataServiceInstance = new CloudDataService();
  }
  return cloudDataServiceInstance;
}
