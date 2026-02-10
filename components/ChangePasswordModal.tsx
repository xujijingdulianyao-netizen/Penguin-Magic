import React, { useState } from 'react';
import { X, Eye, EyeOff, Lock, KeyRound, User, Mail, ArrowLeft } from 'lucide-react';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  // 已登录模式
  onChangePasswordWithOld?: (oldPassword: string, newPassword: string) => Promise<void>;
  // 未登录模式
  onChangePasswordWithVerify?: (username: string, email: string, newPassword: string) => Promise<void>;
  // 当前是否已登录
  isLoggedIn: boolean;
  error?: string | null;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  onChangePasswordWithOld,
  onChangePasswordWithVerify,
  isLoggedIn,
  error,
}) => {
  // 步骤：1=输入验证信息, 2=输入新密码
  const [step, setStep] = useState(1);
  
  // 已登录模式字段
  const [oldPassword, setOldPassword] = useState('');
  
  // 未登录模式字段
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  
  // 共用字段
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setStep(1);
    setOldPassword('');
    setUsername('');
    setEmail('');
    setNewPassword('');
    setConfirmPassword('');
    setLocalError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!username.trim() || !email.trim()) {
      setLocalError('请输入用户名和邮箱');
      return;
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setLocalError('请输入有效的邮箱地址');
      return;
    }

    // 进入第二步
    setStep(2);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    // 已登录模式需要验证旧密码
    if (isLoggedIn && !oldPassword.trim()) {
      setLocalError('请输入旧密码');
      return;
    }

    if (!newPassword.trim() || !confirmPassword.trim()) {
      setLocalError('请填写新密码');
      return;
    }

    if (newPassword.length < 6) {
      setLocalError('新密码长度至少为6位');
      return;
    }

    if (newPassword !== confirmPassword) {
      setLocalError('两次输入的新密码不一致');
      return;
    }

    if (isLoggedIn && oldPassword === newPassword) {
      setLocalError('新密码不能与旧密码相同');
      return;
    }

    setIsLoading(true);
    try {
      if (isLoggedIn && onChangePasswordWithOld) {
        await onChangePasswordWithOld(oldPassword, newPassword);
      } else if (!isLoggedIn && onChangePasswordWithVerify) {
        await onChangePasswordWithVerify(username, email, newPassword);
      }
      resetForm();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '修改密码失败');
    } finally {
      setIsLoading(false);
    }
  };

  const displayError = error || localError;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* 背景遮罩 */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />

      {/* 修改密码卡片 */}
      <div
        className="relative w-full max-w-[400px] rounded-2xl overflow-hidden animate-fade-in"
        style={{
          background: 'linear-gradient(180deg, rgba(30, 30, 40, 0.98) 0%, rgba(20, 20, 30, 0.98) 100%)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 关闭按钮 */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-white/10"
        >
          <X className="w-4 h-4 text-white/60" />
        </button>

        {/* 头部 */}
        <div className="px-8 pt-8 pb-6 text-center">
          <div
            className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #8b5cf6, #ec4899)' }}
          >
            <KeyRound className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-white">
            {isLoggedIn ? '修改密码' : (step === 1 ? '找回密码' : '设置新密码')}
          </h2>
          <p className="text-sm mt-1 text-white/50">
            {isLoggedIn 
              ? '请输入旧密码和新密码' 
              : (step === 1 ? '请输入用户名和邮箱验证身份' : '请设置您的新密码')
            }
          </p>
        </div>

        {/* 步骤指示器（仅未登录模式） */}
        {!isLoggedIn && (
          <div className="px-8 mb-4">
            <div className="flex items-center justify-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                step >= 1 ? 'bg-purple-500 text-white' : 'bg-white/10 text-white/40'
              }`}>
                1
              </div>
              <div className={`w-12 h-0.5 transition-all ${
                step >= 2 ? 'bg-purple-500' : 'bg-white/10'
              }`} />
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                step >= 2 ? 'bg-purple-500 text-white' : 'bg-white/10 text-white/40'
              }`}>
                2
              </div>
            </div>
          </div>
        )}

        {/* 表单 */}
        {isLoggedIn ? (
          // 已登录模式 - 直接输入旧密码和新密码
          <form onSubmit={handlePasswordSubmit} className="px-8 pb-8 space-y-4">
            {/* 错误提示 */}
            {displayError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <p className="text-xs text-red-400 text-center">{displayError}</p>
              </div>
            )}

            {/* 旧密码 */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/60">旧密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type={showOldPassword ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="请输入旧密码"
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg text-sm text-white placeholder-white/30 outline-none transition-all"
                  style={{
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'rgba(139, 92, 246, 0.5)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                >
                  {showOldPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 新密码 */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/60">新密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="请输入新密码（至少6位）"
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg text-sm text-white placeholder-white/30 outline-none transition-all"
                  style={{
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'rgba(139, 92, 246, 0.5)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 确认新密码 */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/60">确认新密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="请再次输入新密码"
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg text-sm text-white placeholder-white/30 outline-none transition-all"
                  style={{
                    background: 'rgba(0, 0, 0, 0.3)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'rgba(139, 92, 246, 0.5)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 修改密码按钮 */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: isLoading
                  ? 'rgba(139, 92, 246, 0.5)'
                  : 'linear-gradient(135deg, #8b5cf6, #ec4899)',
              }}
              onMouseEnter={(e) => {
                if (!isLoading) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(139, 92, 246, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  修改中...
                </span>
              ) : (
                '修改密码'
              )}
            </button>
          </form>
        ) : (
          // 未登录模式 - 分两步
          step === 1 ? (
            // 第一步：验证身份
            <form onSubmit={handleVerifySubmit} className="px-8 pb-8 space-y-4">
              {/* 错误提示 */}
              {displayError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <p className="text-xs text-red-400 text-center">{displayError}</p>
                </div>
              )}

              {/* 用户名 */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/60">用户名</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入用户名"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm text-white placeholder-white/30 outline-none transition-all"
                    style={{
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = 'rgba(139, 92, 246, 0.5)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                    }}
                  />
                </div>
              </div>

              {/* 邮箱 */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/60">邮箱</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="请输入注册邮箱"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm text-white placeholder-white/30 outline-none transition-all"
                    style={{
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = 'rgba(139, 92, 246, 0.5)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                    }}
                  />
                </div>
              </div>

              {/* 下一步按钮 */}
              <button
                type="submit"
                className="w-full py-3 rounded-lg text-sm font-semibold text-white transition-all"
                style={{
                  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(139, 92, 246, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                下一步
              </button>

              {/* 返回登录 */}
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2 text-xs text-white/40 hover:text-white/60 transition-colors"
              >
                返回登录
              </button>
            </form>
          ) : (
            // 第二步：设置新密码
            <form onSubmit={handlePasswordSubmit} className="px-8 pb-8 space-y-4">
              {/* 错误提示 */}
              {displayError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <p className="text-xs text-red-400 text-center">{displayError}</p>
                </div>
              )}

              {/* 显示验证信息 */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <p className="text-xs text-white/60">正在为账号 <span className="text-white/80 font-medium">{username}</span> 重置密码</p>
              </div>

              {/* 新密码 */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/60">新密码</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="请输入新密码（至少6位）"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg text-sm text-white placeholder-white/30 outline-none transition-all"
                    style={{
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = 'rgba(139, 92, 246, 0.5)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* 确认新密码 */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/60">确认新密码</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="请再次输入新密码"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg text-sm text-white placeholder-white/30 outline-none transition-all"
                    style={{
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = 'rgba(139, 92, 246, 0.5)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* 确认修改按钮 */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: isLoading
                    ? 'rgba(139, 92, 246, 0.5)'
                    : 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                }}
                onMouseEnter={(e) => {
                  if (!isLoading) {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(139, 92, 246, 0.4)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    修改中...
                  </span>
                ) : (
                  '确认修改'
                )}
              </button>

              {/* 返回上一步 */}
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full flex items-center justify-center gap-1 py-2 text-xs text-white/40 hover:text-white/60 transition-colors"
              >
                <ArrowLeft className="w-3 h-3" />
                返回上一步
              </button>
            </form>
          )
        )}
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};
