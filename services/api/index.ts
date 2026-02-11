// API 基础配置和请求封装
// 支持配置远程后端服务器地址

// 从环境变量或配置文件获取后端地址
const getApiBase = (): string => {
  // 优先从 localStorage 读取（员工可配置）
  // 使用 flowcanvas_backend_url 与配置面板保持一致
  if (typeof window !== 'undefined') {
    const savedUrl = localStorage.getItem('flowcanvas_backend_url');
    if (savedUrl && savedUrl.trim() !== '') {
      // 确保 URL 以 /api 结尾
      return savedUrl.endsWith('/api') ? savedUrl : `${savedUrl}/api`;
    }
  }
  
  // 从环境变量读取（打包时配置）
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  
  // 默认使用本地后端地址
  return 'http://localhost:3000/api';
};

// 后端API基础地址
const API_BASE = getApiBase();

/**
 * 统一 API 响应类型
 * 成功时返回 { success: true, data: T }
 * 失败时返回 { success: false, error: string, message?: string }
 */
export type ApiResponse<T> = 
  | { success: true; data: T; message?: string }
  | { success: false; data?: undefined; error: string; message?: string };

/**
 * API 错误类型
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly errorCode?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * 通用请求方法
 * 处理 HTTP 错误和业务错误
 */
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    // 处理 HTTP 错误状态码
    if (!response.ok) {
      // 尝试解析错误响应
      try {
        const errorData = await response.json();
        return {
          success: false,
          error: errorData.error || `HTTP ${response.status}: ${response.statusText}`,
          message: errorData.message,
        };
      } catch {
        return {
          success: false,
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    // 网络错误或请求失败
    const errorMessage = error instanceof Error 
      ? error.message 
      : '网络请求失败';
    
    return {
      success: false,
      error: errorMessage,
    };
  }
}

// GET 请求
export const get = <T>(endpoint: string): Promise<ApiResponse<T>> => 
  request<T>(endpoint, { method: 'GET' });

// POST 请求
export const post = <T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> =>
  request<T>(endpoint, {
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });

// PUT 请求
export const put = <T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> =>
  request<T>(endpoint, {
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  });

// DELETE 请求
export const del = <T>(endpoint: string): Promise<ApiResponse<T>> => 
  request<T>(endpoint, { method: 'DELETE' });

// 文件上传 - 保存到本地 output 目录
export const saveOutputImage = async (imageData: string, filename?: string): Promise<{ success: boolean; data?: any; error?: string }> => {
  return post('/files/save-output', { imageData, filename });
};

// 文件上传 - 保存到本地 input 目录  
export const saveInputImage = async (imageData: string, filename?: string): Promise<{ success: boolean; data?: any; error?: string }> => {
  return post('/files/save-input', { imageData, filename });
};

// 获取服务器状态
export const getServerStatus = async () => {
  return get<{
    status: string;
    version: string;
    mode: string;
    input_dir: string;
    output_dir: string;
  }>('/status');
};

export { API_BASE };
