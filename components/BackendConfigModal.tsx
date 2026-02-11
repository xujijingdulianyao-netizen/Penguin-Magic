/**
 * Backend Configuration Modal
 * For enterprise deployment - employees configure backend server address on first launch
 */

import React, { useState, useEffect } from 'react';
import { Server, Check, AlertCircle, Loader2, Globe, Settings } from 'lucide-react';

interface BackendConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: { url: string; enterpriseMode: boolean }) => void;
}

export function BackendConfigModal({ isOpen, onClose, onSave }: BackendConfigModalProps) {
  // 使用函数式初始值，确保在挂载时就获取正确的值
  const [url, setUrl] = useState(() => {
    try {
      const savedUrl = localStorage.getItem('flowcanvas_backend_url');
      console.log('[BackendConfigModal] Initializing url, savedUrl:', savedUrl);
      // 如果 savedUrl 为空字符串、null 或 undefined，使用默认值
      if (savedUrl && savedUrl.trim() !== '') {
        return savedUrl;
      }
    } catch (e) {
      console.error('[BackendConfigModal] Error reading localStorage:', e);
    }
    // 默认值
    return 'http://localhost:3000';
  });
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'none' | 'success' | 'error'>('none');
  const [errorMessage, setErrorMessage] = useState('');
  const [enterpriseMode, setEnterpriseMode] = useState(() => {
    const savedEnterpriseMode = localStorage.getItem('flowcanvas_enterprise_mode');
    return savedEnterpriseMode !== 'false';
  });

  // 当弹窗打开时重置状态，并确保 url 有默认值
  useEffect(() => {
    if (isOpen) {
      setTestResult('none');
      setErrorMessage('');
      setIsTesting(false);
      // 如果 url 为空，设置为默认值
      if (!url || url.trim() === '') {
        const defaultUrl = 'http://localhost:3000';
        console.log('[BackendConfigModal] Setting default url:', defaultUrl);
        setUrl(defaultUrl);
      }
    }
  }, [isOpen, url]);

  // Test connection to backend
  const testConnection = async () => {
    if (!url.trim()) {
      setTestResult('error');
      setErrorMessage('请输入后端服务器地址');
      return;
    }

    setIsTesting(true);
    setTestResult('none');
    setErrorMessage('');

    try {
      const apiUrl = url.endsWith('/api') ? url : `${url}/api`;
      const response = await fetch(`${apiUrl}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        setTestResult('success');
      } else {
        setTestResult('error');
        setErrorMessage(`服务器返回错误 ${response.status}`);
      }
    } catch (error) {
      setTestResult('error');
      setErrorMessage('无法连接到服务器，请检查地址');
    } finally {
      setIsTesting(false);
    }
  };

  // Save configuration
  const handleSave = () => {
    if (!url.trim()) {
      setTestResult('error');
      setErrorMessage('请输入后端服务器地址');
      return;
    }

    // Normalize URL
    let normalizedUrl = url.trim();
    if (normalizedUrl.endsWith('/')) {
      normalizedUrl = normalizedUrl.slice(0, -1);
    }

    // Save to localStorage
    localStorage.setItem('flowcanvas_backend_url', normalizedUrl);
    localStorage.setItem('flowcanvas_enterprise_mode', enterpriseMode.toString());

    onSave({ url: normalizedUrl, enterpriseMode });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#1a1a1a] shadow-2xl">
        {/* Header */}
        <div className="border-b border-white/10 bg-gradient-to-r from-blue-600/20 to-purple-600/20 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20">
              <Server className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">服务器配置</h2>
              <p className="text-sm text-white/50">连接到公司后端服务器</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-5 p-6">
          {/* Mode Selection */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-white/80">
              <Settings className="h-4 w-4" />
              部署模式
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setEnterpriseMode(true)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-4 transition-all ${
                  enterpriseMode
                    ? 'border-blue-500/50 bg-blue-500/10'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <Globe className={`h-6 w-6 ${enterpriseMode ? 'text-blue-400' : 'text-white/40'}`} />
                <span className={`text-sm font-medium ${enterpriseMode ? 'text-blue-400' : 'text-white/60'}`}>
                  企业模式
                </span>
                <span className="text-xs text-white/40">连接远程服务器</span>
              </button>
              <button
                onClick={() => setEnterpriseMode(false)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-4 transition-all ${
                  !enterpriseMode
                    ? 'border-blue-500/50 bg-blue-500/10'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <Server className={`h-6 w-6 ${!enterpriseMode ? 'text-blue-400' : 'text-white/40'}`} />
                <span className={`text-sm font-medium ${!enterpriseMode ? 'text-blue-400' : 'text-white/60'}`}>
                  独立模式
                </span>
                <span className="text-xs text-white/40">使用本地后端</span>
              </button>
            </div>
          </div>

          {/* Backend URL Input */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-white/80">
              <Server className="h-4 w-4" />
              后端服务器地址
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="http://192.168.1.100:3000"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-all focus:border-blue-500/50 focus:bg-white/10"
            />
            <p className="text-xs text-white/40">
              示例: http://192.168.1.100:3000 或 http://server.company.com:3000
            </p>
          </div>

          {/* Test Result */}
          {testResult !== 'none' && (
            <div
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
                testResult === 'success'
                  ? 'border border-green-500/30 bg-green-500/10 text-green-400'
                  : 'border border-red-500/30 bg-red-500/10 text-red-400'
              }`}
            >
              {testResult === 'success' ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>连接成功！</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4" />
                  <span>{errorMessage}</span>
                </>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={testConnection}
              disabled={isTesting}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/70 transition-all hover:bg-white/10 disabled:opacity-50"
            >
              {isTesting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  测试中...
                </>
              ) : (
                '测试连接'
              )}
            </button>
            <button
              onClick={handleSave}
              className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-blue-500/25 transition-all hover:from-blue-500 hover:to-blue-400 hover:shadow-blue-500/40"
            >
              保存并连接
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 bg-white/5 px-6 py-4">
          <p className="text-center text-xs text-white/40">
            如果您不知道服务器地址，请联系管理员
          </p>
        </div>
      </div>
    </div>
  );
}
