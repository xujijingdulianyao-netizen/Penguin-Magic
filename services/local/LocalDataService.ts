/**
 * 本地数据服务实现
 * 使用本地文件系统和后端API（与现有架构兼容）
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

// 导入现有的API模块
import * as creativeIdeasApi from '../api/creativeIdeas';
import * as historyApi from '../api/history';
import * as desktopApi from '../api/desktop';
import * as filesApi from '../api/files';
import {
  editImageWithGemini,
  generateCreativePromptFromImage,
} from '../geminiService';

// ============================================
// 本地认证服务（模拟，本地模式不需要真实认证）
// ============================================
class LocalAuthService implements IAuthService {
  private currentUser: User | null = null;

  async login(credentials: AuthCredentials): Promise<AuthResponse> {
    // 本地模式：创建默认用户
    this.currentUser = {
      id: 'local-user',
      username: credentials.username || '本地用户',
      role: 'user',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return {
      user: this.currentUser,
      token: 'local-token',
      refreshToken: 'local-refresh-token',
    };
  }

  async logout(): Promise<void> {
    this.currentUser = null;
  }

  async getCurrentUser(): Promise<User | null> {
    return this.currentUser;
  }

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    if (!this.currentUser) {
      throw new Error('No user logged in');
    }
    return {
      user: this.currentUser,
      token: 'local-token',
      refreshToken: 'local-refresh-token',
    };
  }

  async isAuthenticated(): Promise<boolean> {
    return this.currentUser !== null;
  }
}

// ============================================
// 本地创意服务
// ============================================
class LocalCreativeService implements ICreativeService {
  async getCreativeIdeas(): Promise<CreativeIdea[]> {
    return creativeIdeasApi.getCreativeIdeas();
  }

  async getCreativeIdea(id: number): Promise<CreativeIdea | null> {
    const ideas = await this.getCreativeIdeas();
    return ideas.find(idea => idea.id === id) || null;
  }

  async createCreativeIdea(idea: Omit<CreativeIdea, 'id'>): Promise<CreativeIdea> {
    return creativeIdeasApi.createCreativeIdea(idea);
  }

  async updateCreativeIdea(id: number, idea: Partial<CreativeIdea>): Promise<CreativeIdea> {
    return creativeIdeasApi.updateCreativeIdea(id, idea);
  }

  async deleteCreativeIdea(id: number): Promise<void> {
    return creativeIdeasApi.deleteCreativeIdea(id);
  }

  async deleteMultipleCreativeIdeas(ids: number[]): Promise<void> {
    return creativeIdeasApi.deleteMultipleCreativeIdeas(ids);
  }

  async toggleFavorite(id: number): Promise<boolean> {
    return creativeIdeasApi.toggleFavorite(id);
  }

  async updateCategory(id: number, category: string): Promise<void> {
    return creativeIdeasApi.updateCategory(id, category as any);
  }

  async reorderIdeas(ideas: CreativeIdea[]): Promise<void> {
    return creativeIdeasApi.reorderCreativeIdeas(ideas);
  }

  async importIdeas(ideas: CreativeIdea[]): Promise<void> {
    return creativeIdeasApi.importCreativeIdeas(ideas);
  }

  async exportIdeas(): Promise<CreativeIdea[]> {
    return creativeIdeasApi.exportCreativeIdeas();
  }

  async importById(idRange: string): Promise<void> {
    return creativeIdeasApi.importCreativeIdeasById(idRange);
  }
}

// ============================================
// 本地历史服务
// ============================================
class LocalHistoryService implements IHistoryService {
  async getHistory(): Promise<GenerationHistory[]> {
    return historyApi.getHistory();
  }

  async addHistory(history: Omit<GenerationHistory, 'id'>): Promise<GenerationHistory> {
    return historyApi.addHistory(history);
  }

  async deleteHistory(id: number): Promise<void> {
    return historyApi.deleteHistory(id);
  }

  async clearHistory(): Promise<void> {
    return historyApi.clearHistory();
  }

  async deleteMultiple(ids: number[]): Promise<void> {
    return historyApi.deleteMultipleHistory(ids);
  }
}

// ============================================
// 本地桌面服务
// ============================================
class LocalDesktopService implements IDesktopService {
  async getDesktopItems(): Promise<DesktopItem[]> {
    return desktopApi.getDesktopItems();
  }

  async saveDesktopItems(items: DesktopItem[]): Promise<void> {
    return desktopApi.saveDesktopItems(items);
  }

  async addItem(item: Omit<DesktopItem, 'id'>): Promise<DesktopItem> {
    const items = await this.getDesktopItems();
    const newItem = {
      ...item,
      id: `item-${Date.now()}`,
    } as DesktopItem;
    items.push(newItem);
    await this.saveDesktopItems(items);
    return newItem;
  }

  async updateItem(id: string, item: Partial<DesktopItem>): Promise<DesktopItem> {
    const items = await this.getDesktopItems();
    const index = items.findIndex(i => i.id === id);
    if (index === -1) {
      throw new Error(`Item not found: ${id}`);
    }
    items[index] = { ...items[index], ...item };
    await this.saveDesktopItems(items);
    return items[index];
  }

  async deleteItem(id: string): Promise<void> {
    const items = await this.getDesktopItems();
    const filtered = items.filter(i => i.id !== id);
    await this.saveDesktopItems(filtered);
  }

  async deleteMultiple(ids: string[]): Promise<void> {
    const items = await this.getDesktopItems();
    const filtered = items.filter(i => !ids.includes(i.id));
    await this.saveDesktopItems(filtered);
  }
}

// ============================================
// 本地AI服务
// ============================================
class LocalAIService implements IAIService {
  async generateImage(params: GenerateImageParams): Promise<GeneratedContent> {
    // 调用现有的geminiService
    const result = await generateCreativePromptFromImage({
      prompt: params.prompt,
      aspectRatio: params.aspectRatio,
      imageSize: params.imageSize,
      inputImages: params.inputImages,
    });
    return result;
  }

  async editImage(params: EditImageParams): Promise<GeneratedContent> {
    const result = await editImageWithGemini({
      imageUrl: params.imageUrl,
      prompt: params.prompt,
      mask: params.mask,
    });
    return result;
  }

  async regenerate(historyId: number): Promise<GeneratedContent> {
    // 获取历史记录并重新生成
    const history = await historyApi.getHistory();
    const item = history.find(h => h.id === historyId);
    if (!item) {
      throw new Error(`History not found: ${historyId}`);
    }

    return this.generateImage({
      prompt: item.prompt,
      aspectRatio: item.aspectRatio || '1:1',
      imageSize: item.imageSize || '1K',
      inputImages: item.inputImages as string[],
    });
  }

  async cancelGeneration(): Promise<void> {
    // 本地模式：取消正在进行的请求
    // 可以通过AbortController实现
    console.log('Cancel generation request');
  }
}

// ============================================
// 本地API配置服务
// ============================================
class LocalApiConfigService implements IApiConfigService {
  private storageKey = 'flowcanvas-api-configs';

  private getStorage(): ApiConfig[] {
    const data = localStorage.getItem(this.storageKey);
    return data ? JSON.parse(data) : [];
  }

  private setStorage(configs: ApiConfig[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(configs));
  }

  async getApiConfigs(): Promise<ApiConfig[]> {
    return this.getStorage();
  }

  async getApiConfig(id: string): Promise<ApiConfig | null> {
    const configs = this.getStorage();
    return configs.find(c => c.id === id) || null;
  }

  async createApiConfig(
    config: Omit<ApiConfig, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ApiConfig> {
    const configs = this.getStorage();
    const newConfig: ApiConfig = {
      ...config,
      id: `api-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    configs.push(newConfig);
    this.setStorage(configs);
    return newConfig;
  }

  async updateApiConfig(id: string, config: Partial<ApiConfig>): Promise<ApiConfig> {
    const configs = this.getStorage();
    const index = configs.findIndex(c => c.id === id);
    if (index === -1) {
      throw new Error(`API config not found: ${id}`);
    }
    configs[index] = {
      ...configs[index],
      ...config,
      updatedAt: new Date().toISOString(),
    };
    this.setStorage(configs);
    return configs[index];
  }

  async deleteApiConfig(id: string): Promise<void> {
    const configs = this.getStorage();
    const filtered = configs.filter(c => c.id !== id);
    this.setStorage(filtered);
  }

  async testConnection(id: string): Promise<boolean> {
    const config = await this.getApiConfig(id);
    if (!config) {
      throw new Error(`API config not found: ${id}`);
    }

    try {
      // 发送测试请求
      const response = await fetch(`${config.baseUrl}/v1/models`, {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
        },
      });
      return response.ok;
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }

  async getDefaultConfig(): Promise<ApiConfig | null> {
    const configs = this.getStorage();
    return configs.find(c => c.isDefault) || configs[0] || null;
  }

  async setDefaultConfig(id: string): Promise<void> {
    const configs = this.getStorage();
    configs.forEach(c => {
      c.isDefault = c.id === id;
      c.updatedAt = new Date().toISOString();
    });
    this.setStorage(configs);
  }
}

// ============================================
// 本地设置服务
// ============================================
class LocalSettingsService implements ISettingsService {
  private storageKey = 'flowcanvas-settings';

  async getSettings(): Promise<Record<string, any>> {
    const data = localStorage.getItem(this.storageKey);
    return data ? JSON.parse(data) : {};
  }

  async updateSettings(settings: Record<string, any>): Promise<void> {
    const current = await this.getSettings();
    localStorage.setItem(
      this.storageKey,
      JSON.stringify({ ...current, ...settings })
    );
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
// 本地文件服务
// ============================================
class LocalFileService implements IFileService {
  async uploadFile(file: File): Promise<string> {
    // 使用现有的文件上传逻辑
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/files/upload', {
      method: 'POST',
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
    // 调用后端删除接口
    await fetch('/api/files/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  }

  async getThumbnail(url: string): Promise<string> {
    // 使用现有的缩略图逻辑
    return filesApi.getThumbnailUrl(url);
  }
}

// ============================================
// 本地数据服务主类
// ============================================
export class LocalDataService implements IDataService {
  auth: IAuthService;
  creative: ICreativeService;
  history: IHistoryService;
  desktop: IDesktopService;
  ai: IAIService;
  apiConfig: IApiConfigService;
  settings: ISettingsService;
  file: IFileService;

  constructor() {
    this.auth = new LocalAuthService();
    this.creative = new LocalCreativeService();
    this.history = new LocalHistoryService();
    this.desktop = new LocalDesktopService();
    this.ai = new LocalAIService();
    this.apiConfig = new LocalApiConfigService();
    this.settings = new LocalSettingsService();
    this.file = new LocalFileService();
  }

  async initialize(): Promise<void> {
    // 本地模式：检查后端服务是否可用
    try {
      const response = await fetch('/api/health');
      if (!response.ok) {
        console.warn('Backend service may not be fully available');
      }
    } catch (error) {
      console.warn('Backend service not available, some features may be limited');
    }
  }

  async destroy(): Promise<void> {
    // 清理资源
    console.log('Local data service destroyed');
  }
}

// 单例实例
let localDataServiceInstance: LocalDataService | null = null;

export function getLocalDataService(): LocalDataService {
  if (!localDataServiceInstance) {
    localDataServiceInstance = new LocalDataService();
  }
  return localDataServiceInstance;
}
