/**
 * 运行模式切换组件
 * 允许用户在本地模式和云端模式之间切换
 */

import React, { useState } from 'react';
import { RuntimeMode } from '../services/abstract/types';
import { useRuntimeMode, useDataService } from '../contexts/DataServiceContext';

export function ModeSwitcher() {
  const { mode, switchMode, isLocal, isCloud } = useRuntimeMode();
  const { isInitializing } = useDataService();
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingMode, setPendingMode] = useState<RuntimeMode | null>(null);

  const handleModeClick = (newMode: RuntimeMode) => {
    if (mode === newMode) return;
    setPendingMode(newMode);
    setShowConfirm(true);
  };

  const confirmSwitch = async () => {
    if (!pendingMode) return;

    try {
      await switchMode(pendingMode);
      setShowConfirm(false);
      setPendingMode(null);
    } catch (error) {
      alert('模式切换失败: ' + (error as Error).message);
    }
  };

  return (
    <div className="relative">
      {/* 模式切换按钮组 */}
      <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
        <button
          onClick={() => handleModeClick(RuntimeMode.LOCAL)}
          disabled={isInitializing}
          className={`
            px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200
            ${isLocal
              ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }
            ${isInitializing ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            本地模式
          </span>
        </button>

        <button
          onClick={() => handleModeClick(RuntimeMode.CLOUD)}
          disabled={isInitializing}
          className={`
            px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200
            ${isCloud
              ? 'bg-white dark:bg-gray-700 text-purple-600 dark:text-purple-400 shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }
            ${isInitializing ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
            </svg>
            云端模式
          </span>
        </button>
      </div>

      {/* 当前模式指示器 */}
      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        {isLocal ? (
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            数据存储在本地，无需登录
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
            数据存储在云端，支持团队协作
          </span>
        )}
      </div>

      {/* 确认对话框 */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              切换运行模式
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              确定要切换到{pendingMode === RuntimeMode.LOCAL ? '本地' : '云端'}模式吗？
              {pendingMode === RuntimeMode.CLOUD && (
                <span className="block mt-2 text-sm text-amber-600 dark:text-amber-400">
                  注意：云端模式需要登录账号
                </span>
              )}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowConfirm(false);
                  setPendingMode(null);
                }}
                className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
              >
                取消
              </button>
              <button
                onClick={confirmSwitch}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                确认切换
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 初始化中指示器 */}
      {isInitializing && (
        <div className="absolute -bottom-8 left-0 right-0 text-center">
          <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
            <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            正在初始化...
          </span>
        </div>
      )}
    </div>
  );
}
