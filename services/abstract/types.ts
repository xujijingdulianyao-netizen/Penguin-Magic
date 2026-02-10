/**
 * 抽象服务层类型定义
 * 定义本地模式和云端模式通用的接口
 */

import {
  CreativeIdea,
  GenerationHistory,
  DesktopItem,
  GeneratedContent,
  AspectRatioType,
  ImageSizeType,
  ThirdPartyApiConfig,
} from '../../types';

// ============================================
// 运行模式枚举
// ============================================
export enum RuntimeMode {
  LOCAL = 'local',      // 本地模式：使用本地文件和SQLite
  CLOUD = 'cloud',      // 云端模式：调用远程API
}

// ============================================
// 用户相关类型
// ============================================
export interface User {
  id: string;
  username: string;
  email?: string;
  avatar?: string;
  role: 'admin' | 'user' | 'guest';
  createdAt: string;
  updatedAt: string;
}

export interface AuthCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

// ============================================
// AI生成参数
// ============================================
export interface GenerateImageParams {
  prompt: string;
  aspectRatio: AspectRatioType;
  imageSize: ImageSizeType;
  inputImages?: string[];  // base64或URL
  creativeIdeaId?: number;
  bpInputs?: Record<string, string>;
  smartPlusOverrides?: any;
  seed?: number;
}

export interface EditImageParams {
  imageUrl: string;
  prompt: string;
  mask?: string;
}

// ============================================
// API配置类型 (用于多API管理)
// ============================================
export interface ApiConfig {
  id: string;
  name: string;
  type: 'gemini' | 'openai' | 'claude' | 'custom';
  baseUrl: string;
  apiKey: string;
  model: string;
  config?: Record<string, any>;
  isActive: boolean;
  isDefault: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// 抽象服务接口
// ============================================

/**
 * 认证服务接口
 */
export interface IAuthService {
  // 登录
  login(credentials: AuthCredentials): Promise<AuthResponse>;
  // 登出
  logout(): Promise<void>;
  // 获取当前用户
  getCurrentUser(): Promise<User | null>;
  // 刷新Token
  refreshToken(refreshToken: string): Promise<AuthResponse>;
  // 检查是否已登录
  isAuthenticated(): Promise<boolean>;
}

/**
 * 创意库服务接口
 */
export interface ICreativeService {
  // 获取所有创意
  getCreativeIdeas(): Promise<CreativeIdea[]>;
  // 获取单个创意
  getCreativeIdea(id: number): Promise<CreativeIdea | null>;
  // 创建创意
  createCreativeIdea(idea: Omit<CreativeIdea, 'id'>): Promise<CreativeIdea>;
  // 更新创意
  updateCreativeIdea(id: number, idea: Partial<CreativeIdea>): Promise<CreativeIdea>;
  // 删除创意
  deleteCreativeIdea(id: number): Promise<void>;
  // 批量删除
  deleteMultipleCreativeIdeas(ids: number[]): Promise<void>;
  // 切换收藏
  toggleFavorite(id: number): Promise<boolean>;
  // 更新分类
  updateCategory(id: number, category: string): Promise<void>;
  // 排序
  reorderIdeas(ideas: CreativeIdea[]): Promise<void>;
  // 导入创意
  importIdeas(ideas: CreativeIdea[]): Promise<void>;
  // 导出创意
  exportIdeas(): Promise<CreativeIdea[]>;
  // 按ID导入
  importById(idRange: string): Promise<void>;
}

/**
 * 历史记录服务接口
 */
export interface IHistoryService {
  // 获取所有历史
  getHistory(): Promise<GenerationHistory[]>;
  // 添加历史
  addHistory(history: Omit<GenerationHistory, 'id'>): Promise<GenerationHistory>;
  // 删除历史
  deleteHistory(id: number): Promise<void>;
  // 清空历史
  clearHistory(): Promise<void>;
  // 批量删除
  deleteMultiple(ids: number[]): Promise<void>;
}

/**
 * 桌面服务接口
 */
export interface IDesktopService {
  // 获取桌面项目
  getDesktopItems(): Promise<DesktopItem[]>;
  // 保存桌面项目
  saveDesktopItems(items: DesktopItem[]): Promise<void>;
  // 添加项目
  addItem(item: Omit<DesktopItem, 'id'>): Promise<DesktopItem>;
  // 更新项目
  updateItem(id: string, item: Partial<DesktopItem>): Promise<DesktopItem>;
  // 删除项目
  deleteItem(id: string): Promise<void>;
  // 批量删除
  deleteMultiple(ids: string[]): Promise<void>;
}

/**
 * AI生成服务接口
 */
export interface IAIService {
  // 生成图片
  generateImage(params: GenerateImageParams): Promise<GeneratedContent>;
  // 编辑图片
  editImage(params: EditImageParams): Promise<GeneratedContent>;
  // 重新生成
  regenerate(historyId: number): Promise<GeneratedContent>;
  // 取消生成
  cancelGeneration(): Promise<void>;
}

/**
 * API配置服务接口
 */
export interface IApiConfigService {
  // 获取所有API配置
  getApiConfigs(): Promise<ApiConfig[]>;
  // 获取单个配置
  getApiConfig(id: string): Promise<ApiConfig | null>;
  // 创建配置
  createApiConfig(config: Omit<ApiConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiConfig>;
  // 更新配置
  updateApiConfig(id: string, config: Partial<ApiConfig>): Promise<ApiConfig>;
  // 删除配置
  deleteApiConfig(id: string): Promise<void>;
  // 测试连接
  testConnection(id: string): Promise<boolean>;
  // 获取默认配置
  getDefaultConfig(): Promise<ApiConfig | null>;
  // 设置默认配置
  setDefaultConfig(id: string): Promise<void>;
}

/**
 * 设置服务接口
 */
export interface ISettingsService {
  // 获取设置
  getSettings(): Promise<Record<string, any>>;
  // 更新设置
  updateSettings(settings: Record<string, any>): Promise<void>;
  // 获取主题
  getTheme(): Promise<string>;
  // 设置主题
  setTheme(theme: string): Promise<void>;
}

/**
 * 文件服务接口
 */
export interface IFileService {
  // 上传文件
  uploadFile(file: File): Promise<string>;
  // 下载文件
  downloadFile(url: string): Promise<Blob>;
  // 删除文件
  deleteFile(url: string): Promise<void>;
  // 获取缩略图
  getThumbnail(url: string): Promise<string>;
}

// ============================================
// 统一服务接口
// ============================================
export interface IDataService {
  auth: IAuthService;
  creative: ICreativeService;
  history: IHistoryService;
  desktop: IDesktopService;
  ai: IAIService;
  apiConfig: IApiConfigService;
  settings: ISettingsService;
  file: IFileService;
  
  // 初始化服务
  initialize(): Promise<void>;
  // 销毁服务
  destroy(): Promise<void>;
}

// ============================================
// 服务工厂类型
// ============================================
export type DataServiceFactory = (mode: RuntimeMode) => IDataService;
