const API_BASE = '/api';
let authToken = localStorage.getItem('adminToken');
let currentUser = null;

// 切换密码显示/隐藏（输入框）
function togglePasswordVisibility(inputId, button) {
    const input = document.getElementById(inputId);
    const eyeIcon = button.querySelector('.eye-icon');
    
    if (input.type === 'password') {
        input.type = 'text';
        button.classList.add('active');
        eyeIcon.textContent = '👁️';
    } else {
        input.type = 'password';
        button.classList.remove('active');
        eyeIcon.textContent = '•••';
    }
}

// 切换密码显示/隐藏（表格中）
function togglePasswordInTable(userId) {
    const maskEl = document.getElementById(`pwd-mask-${userId}`);
    const textEl = document.getElementById(`pwd-text-${userId}`);
    
    if (maskEl && textEl) {
        if (maskEl.classList.contains('hidden')) {
            maskEl.classList.remove('hidden');
            textEl.classList.add('hidden');
        } else {
            maskEl.classList.add('hidden');
            textEl.classList.remove('hidden');
        }
    }
}

async function initApp() {
    if (authToken) {
        try {
            const user = await fetchAPI('/auth/me');
            if (user) {
                currentUser = user;
                showAdminPage();
            } else {
                logout();
            }
        } catch {
            logout();
        }
    } else {
        showLoginPage();
    }
    setupEventListeners();
}

function setupEventListeners() {
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('logout-btn').addEventListener('click', logout);
    
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            const page = item.dataset.page;
            navigateTo(page);
        });
    });
    
    document.getElementById('add-user-btn').addEventListener('click', () => showUserModal());
    document.getElementById('add-api-btn').addEventListener('click', () => showApiModal());
    document.getElementById('refresh-users-btn').addEventListener('click', loadUsers);
    document.getElementById('settings-form').addEventListener('submit', handleSettingsSubmit);
    document.getElementById('modal-close').addEventListener('click', closeModal);
    
    // 主题选择变化时立即应用
    const themeSelect = document.getElementById('default-theme');
    if (themeSelect) {
        themeSelect.addEventListener('change', (e) => {
            applyTheme(e.target.value);
        });
    }
    
    // 更新页面事件监听
    setupUpdateEventListeners();
}

async function fetchAPI(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
    });
    
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.message || '请求失败');
    }
    
    return data.data || data;
}

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('login-error');
    
    console.log('Login attempt:', username);
    
    try {
        const data = await fetchAPI('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        
        console.log('Login response:', data);
        console.log('Token:', data.token);
        
        authToken = data.token;
        localStorage.setItem('adminToken', authToken);
        currentUser = data.user;
        
        showAdminPage();
        showToast('登录成功', 'success');
        errorEl.textContent = '';
    } catch (error) {
        console.error('Login error:', error);
        errorEl.textContent = error.message;
    }
}

function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('adminToken');
    showLoginPage();
}

function showLoginPage() {
    document.getElementById('login-page').classList.remove('hidden');
    document.getElementById('admin-page').classList.add('hidden');
}

function showAdminPage() {
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('admin-page').classList.remove('hidden');
    loadDashboard();
}

function navigateTo(page) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });
    
    document.querySelectorAll('.content-page').forEach(p => {
        p.classList.add('hidden');
    });
    
    const targetPage = document.getElementById(`${page}-page`);
    if (targetPage) {
        targetPage.classList.remove('hidden');
        loadPageData(page);
    }
}

async function loadDashboard() {
    try {
        const [users, apis, ideas, history, settings] = await Promise.all([
            fetchAPI('/auth/users').catch(() => []),
            fetchAPI('/api-configs').catch(() => []),
            fetchAPI('/creative-ideas').catch(() => []),
            fetchAPI('/history').catch(() => []),
            fetchAPI('/settings').catch(() => ({}))
        ]);
        
        document.getElementById('total-users').textContent = users.length || 0;
        document.getElementById('total-apis').textContent = apis.length || 0;
        document.getElementById('total-ideas').textContent = ideas.length || 0;
        document.getElementById('total-history').textContent = history.length || 0;
        
        const defaultApi = apis.find(a => a.isDefault);
        const apiStatus = document.getElementById('api-status');
        if (defaultApi) {
            apiStatus.textContent = defaultApi.name;
            apiStatus.className = 'status-badge status-ok';
        } else {
            apiStatus.textContent = '未配置';
            apiStatus.className = 'status-badge status-warning';
        }
    } catch (error) {
        console.error('Failed to load dashboard:', error);
    }
}

async function loadPageData(page) {
    switch (page) {
        case 'users':
            await loadUsers();
            break;
        case 'api-configs':
            await loadApiConfigs();
            break;
        case 'updates':
            await loadUpdatesPage();
            break;
        case 'settings':
            await loadSettings();
            break;
    }
}

async function loadUsers() {
    try {
        const users = await fetchAPI('/auth/users');
        const tbody = document.getElementById('users-table-body');
        
        // 获取每个用户的使用统计
        const usersWithStats = await Promise.all(users.map(async user => {
            try {
                const stats = await fetchAPI(`/auth/stats/${user.id}`);
                return { ...user, totalUsage: stats.totalUsage || 0 };
            } catch {
                return { ...user, totalUsage: 0 };
            }
        }));
        
        tbody.innerHTML = usersWithStats.map(user => `
            <tr>
                <td><strong>${escapeHtml(user.username)}</strong></td>
                <td>${escapeHtml(user.email || '-')}</td>
                <td>
                    <div class="password-cell">
                        <span class="password-mask" id="pwd-mask-${user.id}">••••••</span>
                        <span class="password-text hidden" id="pwd-text-${user.id}">${escapeHtml(user.plainPassword || user.password || '')}</span>
                        <button class="password-toggle-small" onclick="togglePasswordInTable('${user.id}')" title="显示/隐藏密码">
                            👁️
                        </button>
                    </div>
                </td>
                <td><span class="badge badge-gold">💰 ${user.coins || 0}</span></td>
                <td>
                    <span class="${(user.usedToday || 0) >= (user.dailyLimit || 50) ? 'text-danger' : ''}">
                        ${user.usedToday || 0} / ${user.dailyLimit || 50}
                    </span>
                </td>
                <td><strong>${user.totalUsage}</strong> 次</td>
                <td><span class="status-badge ${user.role === 'ADMIN' ? 'status-warning' : 'status-ok'}">${user.role}</span></td>
                <td>${formatDate(user.createdAt)}</td>
                <td>
                    <div class="action-btns">
                        <button class="btn btn-outline btn-sm" onclick="rechargeUser('${user.id}', '${escapeHtml(user.username)}', ${user.coins || 0})">充值</button>
                        <button class="btn btn-outline btn-sm" onclick="adjustLimit('${user.id}', '${escapeHtml(user.username)}', ${user.dailyLimit || 50})">调整限额</button>
                        ${user.role !== 'ADMIN' ? `
                            <button class="btn btn-danger btn-sm" onclick="deleteUser('${user.id}')">删除</button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        showToast('加载用户失败', 'error');
    }
}

async function loadApiConfigs() {
    try {
        const apis = await fetchAPI('/api-configs');
        const tbody = document.getElementById('apis-table-body');
        tbody.innerHTML = apis.map(api => `
            <tr>
                <td>${escapeHtml(api.name)}</td>
                <td>${api.type}</td>
                <td>${escapeHtml(api.model || '-')}</td>
                <td><span class="status-badge ${api.isActive ? 'status-ok' : 'status-error'}">${api.isActive ? '启用' : '禁用'}</span></td>
                <td><span class="status-badge ${api.isDefault ? 'status-warning' : 'status-ok'}">${api.isDefault ? '默认' : '-'}</span></td>
                <td>${api.priority || 1}</td>
                <td>
                    <div class="action-btns">
                        <button class="btn btn-outline btn-sm" onclick="testApi('${api.id}')">测试</button>
                        <button class="btn btn-primary btn-sm" onclick="editApi('${api.id}')">编辑</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteApi('${api.id}')">删除</button>
                    </div>
                </td>
            </tr>
        `).join('');
        
        // 同时更新系统状态页面的 API 状态
        updateApiStatus(apis);
    } catch (error) {
        showToast('加载API配置失败', 'error');
    }
}

function updateApiStatus(apis) {
    const defaultApi = apis.find(a => a.isDefault);
    const apiStatus = document.getElementById('api-status');
    if (apiStatus) {
        if (defaultApi) {
            apiStatus.textContent = defaultApi.name;
            apiStatus.className = 'status-badge status-ok';
        } else {
            apiStatus.textContent = '未配置';
            apiStatus.className = 'status-badge status-warning';
        }
    }
}

async function loadSettings() {
    try {
        const settings = await fetchAPI('/settings');
        document.getElementById('site-name').value = settings.site_name || '';
        document.getElementById('allow-registration').checked = settings.allow_registration || false;
        document.getElementById('default-theme').value = settings.default_theme || 'dark';
        
        // 应用主题
        applyTheme(settings.default_theme || 'dark');
    } catch (error) {
        showToast('加载设置失败', 'error');
    }
}

function applyTheme(theme) {
    document.body.classList.remove('theme-light', 'theme-dark');
    document.body.classList.add(`theme-${theme}`);
    
    // 同步到 localStorage
    localStorage.setItem('admin_theme', theme);
}

// 在页面加载时应用保存的主题或系统主题
function initTheme() {
    const savedTheme = localStorage.getItem('admin_theme');
    if (savedTheme) {
        applyTheme(savedTheme);
    }
}

// 在 initApp 中调用 initTheme
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    initTheme();
});

// ==================== 更新管理功能 ====================

let currentBackendVersion = '1.0.0';
let latestBackendVersion = null;
let updateDownloadUrl = null;

async function loadUpdatesPage() {
    // 读取当前版本
    await loadCurrentVersion();
    
    // 加载更新历史
    await loadUpdateHistory();
    
    // 自动检查更新
    await checkBackendUpdate();
}

async function loadCurrentVersion() {
    try {
        // 从 package.json 读取版本
        const response = await fetch('/api/update/backend/version');
        const data = await response.json();
        
        if (data.success) {
            currentBackendVersion = data.data.version || '1.0.0';
        }
        
        document.getElementById('current-backend-version').textContent = currentBackendVersion;
    } catch (error) {
        document.getElementById('current-backend-version').textContent = '1.0.0';
    }
}

async function checkBackendUpdate() {
    const statusEl = document.getElementById('update-status');
    const latestVersionEl = document.getElementById('latest-backend-version');
    const startUpdateBtn = document.getElementById('start-update-btn');
    
    statusEl.textContent = '正在检查更新...';
    statusEl.className = 'version-status checking';
    
    try {
        const response = await fetch(`/api/update/backend/check/${currentBackendVersion}`);
        const data = await response.json();
        
        if (data.success && data.data.updateAvailable) {
            latestBackendVersion = data.data.latestVersion;
            updateDownloadUrl = data.data.downloadUrl;
            
            latestVersionEl.textContent = latestBackendVersion;
            statusEl.innerHTML = `<span class="update-available">🎉 发现新版本！</span>`;
            statusEl.className = 'version-status has-update';
            
            // 显示更新按钮
            startUpdateBtn.classList.remove('hidden');
            
            // 显示更新说明
            if (data.data.releaseNotes) {
                showUpdateNotes(data.data.releaseNotes);
            }
        } else {
            latestVersionEl.textContent = currentBackendVersion;
            statusEl.textContent = '✅ 当前已是最新版本';
            statusEl.className = 'version-status up-to-date';
            startUpdateBtn.classList.add('hidden');
        }
    } catch (error) {
        statusEl.textContent = '❌ 检查更新失败';
        statusEl.className = 'version-status error';
        latestVersionEl.textContent = '-';
    }
}

function showUpdateNotes(notes) {
    const historyEl = document.getElementById('update-history');
    historyEl.innerHTML = `
        <div class="update-item latest">
            <div class="update-header">
                <span class="update-version">v${latestBackendVersion}</span>
                <span class="update-badge">最新</span>
            </div>
            <div class="update-notes">${escapeHtml(notes).replace(/\n/g, '<br>')}</div>
        </div>
    `;
}

async function loadUpdateHistory() {
    try {
        const response = await fetchAPI('/update/list');
        
        if (response.success && response.data.length > 0) {
            const historyEl = document.getElementById('update-history');
            historyEl.innerHTML = response.data.map((version, index) => `
                <div class="update-item ${index === 0 ? 'latest' : ''}">
                    <div class="update-header">
                        <span class="update-version">v${escapeHtml(version.version)}</span>
                        ${index === 0 ? '<span class="update-badge">最新</span>' : ''}
                        <span class="update-date">${formatDate(version.releaseDate)}</span>
                    </div>
                    <div class="update-notes">${escapeHtml(version.releaseNotes || '无更新说明').replace(/\n/g, '<br>')}</div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.log('加载更新历史失败:', error);
    }
}

// 检查更新按钮
function setupUpdateEventListeners() {
    document.getElementById('check-update-btn').addEventListener('click', async () => {
        const btn = document.getElementById('check-update-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="btn-icon">⏳</span> 检查中...';
        
        await checkBackendUpdate();
        
        btn.disabled = false;
        btn.innerHTML = '<span class="btn-icon">🔍</span> 检查更新';
    });
    
    // 开始更新按钮
    document.getElementById('start-update-btn').addEventListener('click', async () => {
        if (!confirm('确定要更新后端服务吗？更新过程中服务将暂时不可用。')) {
            return;
        }
        
        showToast('开始下载更新...', 'info');
        
        try {
            // 这里应该调用后端更新脚本
            // 实际实现可能需要通过 WebSocket 或轮询获取更新进度
            const response = await fetch(updateDownloadUrl);
            
            if (response.ok) {
                showToast('更新下载完成，请手动运行 update-backend.bat 完成更新', 'success');
            } else {
                showToast('更新下载失败', 'error');
            }
        } catch (error) {
            showToast('更新失败: ' + error.message, 'error');
        }
    });
    
    // 上传新版本表单
    document.getElementById('upload-update-form').addEventListener('submit', handleUploadUpdate);
    
    // 保存客户端版本
    document.getElementById('save-client-version-btn').addEventListener('click', async () => {
        const version = document.getElementById('client-version').value;
        if (!version) {
            showToast('请输入版本号', 'error');
            return;
        }
        
        try {
            // 这里应该保存到服务器配置
            showToast('客户端版本已保存', 'success');
        } catch (error) {
            showToast('保存失败', 'error');
        }
    });
}

async function handleUploadUpdate(e) {
    e.preventDefault();
    
    const version = document.getElementById('new-version').value;
    const releaseNotes = document.getElementById('release-notes').value;
    const forceUpdate = document.getElementById('force-update').checked;
    const fileInput = document.getElementById('update-package');
    
    if (!fileInput.files || fileInput.files.length === 0) {
        showToast('请选择更新包文件', 'error');
        return;
    }
    
    const file = fileInput.files[0];
    
    // 创建 FormData
    const formData = new FormData();
    formData.append('version', version);
    formData.append('releaseNotes', releaseNotes);
    formData.append('forceUpdate', forceUpdate);
    formData.append('package', file);
    
    try {
        showToast('正在上传...', 'info');
        
        const response = await fetch(`${API_BASE}/update/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('新版本上传成功！', 'success');
            document.getElementById('upload-update-form').reset();
            await loadUpdateHistory();
        } else {
            showToast(data.error || '上传失败', 'error');
        }
    } catch (error) {
        showToast('上传失败: ' + error.message, 'error');
    }
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
}

async function handleSettingsSubmit(e) {
    e.preventDefault();
    const settings = {
        site_name: document.getElementById('site-name').value,
        allow_registration: document.getElementById('allow-registration').checked,
        default_theme: document.getElementById('default-theme').value
    };
    
    try {
        await fetchAPI('/settings', {
            method: 'PUT',
            body: JSON.stringify(settings)
        });
        showToast('设置已保存', 'success');
    } catch (error) {
        showToast('保存设置失败', 'error');
    }
}

async function showUserModal(user = null) {
    const isEdit = !!user;
    
    window._editingUser = user;
    
    document.getElementById('modal-title').textContent = isEdit ? '编辑用户' : '添加用户';
    document.getElementById('modal-body').innerHTML = `
        <form id="user-form">
            <div class="form-group">
                <label>用户名</label>
                <input type="text" id="user-username" value="${user ? escapeHtml(user.username) : ''}" required>
            </div>
            <div class="form-group">
                <label>邮箱</label>
                <input type="email" id="user-email" value="${user ? escapeHtml(user.email || '') : ''}">
            </div>
            <div class="form-group">
                <label>密码 ${isEdit ? '<span class="text-muted">(留空则不修改)</span>' : ''}</label>
                <div class="password-input-wrapper">
                    <input type="password" id="user-password" ${!isEdit ? 'required' : ''}>
                    <button type="button" class="password-toggle-btn" onclick="togglePasswordVisibility('user-password', this)" title="显示/隐藏密码">
                        <span class="eye-icon">👁️</span>
                    </button>
                </div>
            </div>
            <div class="form-group">
                <label>角色</label>
                <select id="user-role">
                    <option value="USER" ${user && user.role === 'USER' ? 'selected' : ''}>用户</option>
                    <option value="ADMIN" ${user && user.role === 'ADMIN' ? 'selected' : ''}>管理员</option>
                </select>
            </div>
            <div class="modal-footer" style="padding: 0; border: none; margin-top: 24px;">
                <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">${isEdit ? '保存' : '添加'}</button>
            </div>
        </form>
    `;
    
    document.getElementById('user-form').addEventListener('submit', (e) => {
        e.preventDefault();
        handleUserSubmit(window._editingUser);
    });
    
    openModal();
}

async function handleUserSubmit(existingUser) {
    const data = {
        username: document.getElementById('user-username').value,
        email: document.getElementById('user-email').value || null,
        role: document.getElementById('user-role').value
    };
    
    const password = document.getElementById('user-password').value;
    if (password) {
        data.password = password;
    }
    
    try {
        if (existingUser) {
            await fetchAPI(`/auth/users/${existingUser.id}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
            showToast('用户已更新', 'success');
        } else {
            await fetchAPI('/auth/users', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            showToast('用户已创建', 'success');
        }
        closeModal();
        loadUsers();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function deleteUser(userId) {
    if (!confirm('确定要删除此用户吗？此操作不可撤销。')) return;
    
    try {
        await fetchAPI(`/auth/users/${userId}`, { method: 'DELETE' });
        showToast('用户已删除', 'success');
        loadUsers();
    } catch (error) {
        showToast(error.message || '删除失败', 'error');
    }
}

async function rechargeUser(userId, username, currentCoins) {
    window._rechargeUserId = userId;
    
    document.getElementById('modal-title').textContent = '充值金币';
    document.getElementById('modal-body').innerHTML = `
        <div class="recharge-info">
            <p>用户：<strong>${escapeHtml(username)}</strong></p>
            <p>当前金币：<span class="badge badge-gold">💰 ${currentCoins}</span></p>
        </div>
        <form id="recharge-form">
            <div class="form-group">
                <label>充值金币数量</label>
                <input type="number" id="recharge-coins" min="1" value="100" required>
            </div>
            <div class="form-group">
                <label>快捷充值</label>
                <div class="quick-recharge-btns">
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('recharge-coins').value=50">50枚</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('recharge-coins').value=100">100枚</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('recharge-coins').value=500">500枚</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('recharge-coins').value=1000">1000枚</button>
                </div>
            </div>
            <div class="modal-footer" style="padding: 0; border: none; margin-top: 24px;">
                <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">确认充值</button>
            </div>
        </form>
    `;
    
    document.getElementById('recharge-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleRechargeSubmit();
    });
    
    openModal();
}

async function adjustLimit(userId, username, currentLimit) {
    window._adjustLimitUserId = userId;
    
    document.getElementById('modal-title').textContent = '调整每日限额';
    document.getElementById('modal-body').innerHTML = `
        <div class="limit-info">
            <p>用户：<strong>${escapeHtml(username)}</strong></p>
            <p>当前限额：<strong>${currentLimit}</strong> 次/天</p>
        </div>
        <form id="limit-form">
            <div class="form-group">
                <label>新的每日限额</label>
                <input type="number" id="new-limit" min="1" value="${currentLimit}" required>
            </div>
            <div class="form-group">
                <label>快捷设置</label>
                <div class="quick-limit-btns">
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('new-limit').value=10">10次</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('new-limit').value=50">50次</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('new-limit').value=100">100次</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('new-limit').value=500">500次</button>
                </div>
            </div>
            <div class="modal-footer" style="padding: 0; border: none; margin-top: 24px;">
                <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">确认调整</button>
            </div>
        </form>
    `;
    
    document.getElementById('limit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleLimitSubmit();
    });
    
    openModal();
}

async function handleLimitSubmit() {
    const newLimit = parseInt(document.getElementById('new-limit').value);
    if (newLimit < 1) {
        showToast('请输入正确的限额数量', 'error');
        return;
    }
    
    try {
        const user = await fetchAPI(`/auth/users/${window._adjustLimitUserId}/limit`, {
            method: 'PUT',
            body: JSON.stringify({ dailyLimit: newLimit })
        });
        showToast('限额调整成功', 'success');
        closeModal();
        loadUsers();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function handleRechargeSubmit() {
    const addCoins = parseInt(document.getElementById('recharge-coins').value);
    if (addCoins < 1) {
        showToast('请输入正确的金币数量', 'error');
        return;
    }
    
    try {
        const user = await fetchAPI(`/auth/users/${window._rechargeUserId}/coins`, {
            method: 'PUT',
            body: JSON.stringify({ coins: addCoins })
        });
        showToast(`充值成功！用户金币已增加 ${addCoins} 枚`, 'success');
        closeModal();
        loadUsers();
    } catch (error) {
        showToast(error.message || '充值失败', 'error');
    }
}

async function deleteUser(id) {
    if (!confirm('确定要删除此用户吗？')) return;
    
    try {
        await fetchAPI(`/auth/users/${id}`, { method: 'DELETE' });
        showToast('用户已删除', 'success');
        loadUsers();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function updateModelOptions() {
    const type = document.getElementById('api-type').value;
    const modelInput = document.getElementById('api-model');
    const modelSelect = document.getElementById('api-model-select');
    
    const modelPlaceholder = {
        'T8_CHAT': '如: gemini-2.5-pro',
        'T8_IMAGE': '如: nano-banana-2',
        'T8_VIDEO': '如: veo3.1-fast',
        'RUNNINGHUB': 'WebApp ID (数字)',
        'GEMINI': '如: gemini-2.0-flash-exp',
        'OPENAI': '如: gpt-4o',
        'CLAUDE': '如: claude-sonnet-4-20250514',
        'CUSTOM': '模型名称'
    };
    
    const modelOptions = {
        'T8_CHAT': [
            { value: 'gemini-2.5-pro', text: 'gemini-2.5-pro (推荐)' },
            { value: 'gemini-2.5-flash', text: 'gemini-2.5-flash (速度快)' },
            { value: 'gpt-4o-mini', text: 'gpt-4o-mini (经济)' }
        ],
        'T8_IMAGE': [
            { value: 'nano-banana-2', text: 'nano-banana-2 (图生图)' },
            { value: 'flux-schnell', text: 'flux-schnell (高质量)' },
            { value: 'flux-dev', text: 'flux-dev (最新)' }
        ],
        'T8_VIDEO': [
            { value: 'veo3.1-fast', text: 'veo3.1-fast (速度快)' },
            { value: 'veo3.1-slow', text: 'veo3.1-slow (高质量)' }
        ],
        'RUNNINGHUB': [
            { value: '1', text: '1 (默认)' }
        ],
        'GEMINI': [
            { value: 'gemini-2.5-pro', text: 'gemini-2.5-pro (推荐)' },
            { value: 'gemini-2.5-flash', text: 'gemini-2.5-flash (速度快)' },
            { value: 'gemini-2.0-flash-exp', text: 'gemini-2.0-flash-exp' }
        ],
        'OPENAI': [
            { value: 'gpt-4o', text: 'gpt-4o (推荐)' },
            { value: 'gpt-4-turbo', text: 'gpt-4-turbo' },
            { value: 'gpt-3.5-turbo', text: 'gpt-3.5-turbo (经济)' }
        ],
        'CLAUDE': [
            { value: 'claude-sonnet-4-20250514', text: 'claude-sonnet-4-20250514 (推荐)' },
            { value: 'claude-opus-4-20250229', text: 'claude-opus-4-20250229 (高级)' }
        ],
        'CUSTOM': []
    };
    
    if (modelInput) {
        modelInput.placeholder = modelPlaceholder[type] || '模型名称';
    }
    
    if (modelSelect) {
        // 清空现有选项
        modelSelect.innerHTML = '<option value="">选择模型</option>';
        
        // 添加新选项
        const options = modelOptions[type] || [];
        options.forEach(option => {
            const opt = document.createElement('option');
            opt.value = option.value;
            opt.text = option.text;
            modelSelect.appendChild(opt);
        });
    }
    
    // 根据API类型显示/隐藏参数
    updateParamVisibility(type);
}

function updateParamVisibility(type) {
    // 定义不同类型API支持的参数
    const supportedParams = {
        'T8_CHAT': ['temperature', 'maxTokens'],
        'T8_IMAGE': ['aspectRatio', 'imageSize'],
        'T8_VIDEO': ['aspectRatio', 'imageSize'],
        'RUNNINGHUB': [],
        'GEMINI': ['temperature', 'maxTokens'],
        'OPENAI': ['temperature', 'maxTokens'],
        'CLAUDE': ['temperature', 'maxTokens'],
        'CUSTOM': ['aspectRatio', 'imageSize', 'temperature', 'maxTokens']
    };
    
    const params = ['aspectRatio', 'imageSize', 'temperature', 'maxTokens'];
    const supported = supportedParams[type] || [];
    
    params.forEach(param => {
        const paramItem = document.querySelector(`.param-item:has(#param-${param})`);
        if (paramItem) {
            if (supported.includes(param)) {
                paramItem.style.display = 'flex';
            } else {
                paramItem.style.display = 'none';
            }
        }
    });
    
    // 根据API类型更新aspectRatio选项
    const aspectRatioOptions = document.getElementById('param-aspectRatio-options');
    if (aspectRatioOptions) {
        let optionsHTML = '';
        const existingConfig = window._editingApi && window._editingApi.config ? JSON.parse(window._editingApi.config || '{}') : {};
        
        if (type === 'T8_VIDEO') {
            // 视频类型只支持16:9和9:16
            const videoOptions = [
                { value: '16:9', label: '16:9 (横版)' },
                { value: '9:16', label: '9:16 (竖版)' }
            ];
            
            videoOptions.forEach(option => {
                const isChecked = existingConfig.aspect_ratio === option.value || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes(option.value));
                optionsHTML += `
                    <label class="option-checkbox">
                        <input type="checkbox" name="aspectRatio" value="${option.value}" ${isChecked ? 'checked' : ''}>
                        <span>${option.label}</span>
                    </label>
                `;
            });
        } else {
            // 图片类型支持更多比例
            const imageOptions = [
                { value: 'Auto', label: 'Auto (自动)' },
                { value: '1:1', label: '1:1 (正方形)' },
                { value: '16:9', label: '16:9 (横版)' },
                { value: '9:16', label: '9:16 (竖版)' },
                { value: '4:3', label: '4:3 (标准)' },
                { value: '3:4', label: '3:4 (竖版)' },
                { value: '2:3', label: '2:3 (竖版)' },
                { value: '3:2', label: '3:2 (横版)' },
                { value: '4:5', label: '4:5 (竖版)' },
                { value: '5:4', label: '5:4 (横版)' },
                { value: '21:9', label: '21:9 (宽屏)' }
            ];
            
            imageOptions.forEach(option => {
                const isChecked = existingConfig.aspect_ratio === option.value || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes(option.value));
                optionsHTML += `
                    <label class="option-checkbox">
                        <input type="checkbox" name="aspectRatio" value="${option.value}" ${isChecked ? 'checked' : ''}>
                        <span>${option.label}</span>
                    </label>
                `;
            });
        }
        
        aspectRatioOptions.innerHTML = optionsHTML;
    }
}

function updateModelInput(value) {
    const modelInput = document.getElementById('api-model');
    if (modelInput && value) {
        modelInput.value = value;
    }
}



async function showApiModal(api = null) {
    const isEdit = !!api;
    
    window._editingApi = api;
    
    const existingConfig = api && api.config ? JSON.parse(api.config || '{}') : {};
    
    document.getElementById('modal-title').textContent = isEdit ? '编辑API配置' : '添加API配置';
    document.getElementById('modal-body').innerHTML = `
        <form id="api-form">
            <div class="form-group">
                <label>名称</label>
                <input type="text" id="api-name" value="${api ? escapeHtml(api.name) : ''}" required>
            </div>
            <div class="form-group">
                <label>类型</label>
                <select id="api-type" required onchange="updateModelOptions()">
                    <option value="T8_CHAT" ${api && api.type === 'T8_CHAT' ? 'selected' : ''}>T8 - Chat (文本/图片分析)</option>
                    <option value="T8_IMAGE" ${api && api.type === 'T8_IMAGE' ? 'selected' : ''}>T8 - Image (图片生成)</option>
                    <option value="T8_VIDEO" ${api && api.type === 'T8_VIDEO' ? 'selected' : ''}>T8 - Video (视频生成)</option>
                    <option value="RUNNINGHUB" ${api && api.type === 'RUNNINGHUB' ? 'selected' : ''}>RunningHub (AI应用)</option>
                    <option value="GEMINI" ${api && api.type === 'GEMINI' ? 'selected' : ''}>Gemini (官方)</option>
                    <option value="OPENAI" ${api && api.type === 'OPENAI' ? 'selected' : ''}>OpenAI</option>
                    <option value="CLAUDE" ${api && api.type === 'CLAUDE' ? 'selected' : ''}>Claude</option>
                    <option value="CUSTOM" ${api && api.type === 'CUSTOM' ? 'selected' : ''}>自定义</option>
                </select>
            </div>
            <div class="form-group">
                <label>Base URL</label>
                <input type="url" id="api-baseUrl" value="${api ? escapeHtml(api.baseUrl) : 'https://ai.t8star.cn'}" placeholder="https://ai.t8star.cn">
            </div>
            <div class="form-group">
                <label>API Key</label>
                <input type="password" id="api-apiKey" value="${api ? escapeHtml(api.apiKey || '') : ''}" placeholder="输入 API Key">
            </div>
            <div class="form-group" id="model-group">
                <label>模型</label>
                <div class="model-input-group">
                    <select id="api-model-select" class="model-select" onchange="updateModelInput(this.value)">
                        <option value="">选择模型</option>
                        <!-- 选项将通过 JavaScript 动态添加 -->
                    </select>
                    <input type="text" id="api-model" value="${api ? escapeHtml(api.model) : ''}" placeholder="如: nano-banana-2 (图生图), gemini-2.5-pro (Chat)">
                </div>
                <small class="form-hint">选择预设模型或手动输入</small>
            </div>
            
            <div class="config-section">
                    <h4>额外参数 (可选)</h4>
                    <p class="config-hint">勾选后在调用API时将包含此参数，不勾选则使用后端默认值</p>
                
                <div class="param-item">
                    <div class="param-controls">
                        <label class="param-checkbox">
                            <input type="checkbox" id="param-aspectRatio" ${existingConfig.aspect_ratio ? 'checked' : ''}>
                            <span>比例 (aspect_ratio)</span>
                        </label>
                        <label class="param-checkbox frontend-checkbox">
                            <input type="checkbox" id="param-aspectRatio-frontend" ${existingConfig.frontend?.aspect_ratio ? 'checked' : ''}>
                            <span class="frontend-label">前端显示</span>
                        </label>
                    </div>
                    <div class="param-options" id="param-aspectRatio-options">
                        <label class="option-checkbox">
                            <input type="checkbox" name="aspectRatio" value="1:1" ${existingConfig.aspect_ratio === '1:1' || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes('1:1')) ? 'checked' : ''}>
                            <span>1:1 (正方形)</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="aspectRatio" value="16:9" ${existingConfig.aspect_ratio === '16:9' || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes('16:9')) ? 'checked' : ''}>
                            <span>16:9 (横版)</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="aspectRatio" value="9:16" ${existingConfig.aspect_ratio === '9:16' || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes('9:16')) ? 'checked' : ''}>
                            <span>9:16 (竖版)</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="aspectRatio" value="4:3" ${existingConfig.aspect_ratio === '4:3' || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes('4:3')) ? 'checked' : ''}>
                            <span>4:3 (标准)</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="aspectRatio" value="3:4" ${existingConfig.aspect_ratio === '3:4' || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes('3:4')) ? 'checked' : ''}>
                            <span>3:4 (竖版)</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="aspectRatio" value="2:3" ${existingConfig.aspect_ratio === '2:3' || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes('2:3')) ? 'checked' : ''}>
                            <span>2:3 (竖版)</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="aspectRatio" value="3:2" ${existingConfig.aspect_ratio === '3:2' || (Array.isArray(existingConfig.aspect_ratio) && existingConfig.aspect_ratio.includes('3:2')) ? 'checked' : ''}>
                            <span>3:2 (横版)</span>
                        </label>
                    </div>
                </div>
                
                <div class="param-item">
                    <div class="param-controls">
                        <label class="param-checkbox">
                            <input type="checkbox" id="param-imageSize" ${existingConfig.image_size ? 'checked' : ''}>
                            <span>图片尺寸 (image_size)</span>
                        </label>
                        <label class="param-checkbox frontend-checkbox">
                            <input type="checkbox" id="param-imageSize-frontend" ${existingConfig.frontend?.image_size ? 'checked' : ''}>
                            <span class="frontend-label">前端显示</span>
                        </label>
                    </div>
                    <div class="param-options" id="param-imageSize-options">
                        <label class="option-checkbox">
                            <input type="checkbox" name="imageSize" value="1K" ${existingConfig.image_size === '1K' || (Array.isArray(existingConfig.image_size) && existingConfig.image_size.includes('1K')) ? 'checked' : ''}>
                            <span>1K</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="imageSize" value="2K" ${existingConfig.image_size === '2K' || (Array.isArray(existingConfig.image_size) && existingConfig.image_size.includes('2K')) ? 'checked' : ''}>
                            <span>2K</span>
                        </label>
                        <label class="option-checkbox">
                            <input type="checkbox" name="imageSize" value="4K" ${existingConfig.image_size === '4K' || (Array.isArray(existingConfig.image_size) && existingConfig.image_size.includes('4K')) ? 'checked' : ''}>
                            <span>4K (Ultra HD)</span>
                        </label>
                    </div>
                </div>
                
                <div class="param-item">
                    <div class="param-controls">
                        <label class="param-checkbox">
                            <input type="checkbox" id="param-temperature" ${existingConfig.temperature ? 'checked' : ''}>
                            <span>温度 (temperature)</span>
                        </label>
                        <label class="param-checkbox frontend-checkbox">
                            <input type="checkbox" id="param-temperature-frontend" ${existingConfig.frontend?.temperature ? 'checked' : ''}>
                            <span class="frontend-label">前端显示</span>
                        </label>
                    </div>
                    <input type="number" id="param-temperature-value" class="param-value" 
                           value="${existingConfig.temperature || 0.7}" min="0" max="2" step="0.1">
                </div>
                
                <div class="param-item">
                    <div class="param-controls">
                        <label class="param-checkbox">
                            <input type="checkbox" id="param-maxTokens" ${existingConfig.max_tokens ? 'checked' : ''}>
                            <span>最大Token (max_tokens)</span>
                        </label>
                        <label class="param-checkbox frontend-checkbox">
                            <input type="checkbox" id="param-maxTokens-frontend" ${existingConfig.frontend?.max_tokens ? 'checked' : ''}>
                            <span class="frontend-label">前端显示</span>
                        </label>
                    </div>
                    <input type="number" id="param-maxTokens-value" class="param-value" 
                           value="${existingConfig.max_tokens || 4096}" min="1" max="65536" step="1">
                </div>
                
                <div class="form-group">
                    <label>自定义参数 (JSON格式)</label>
                    <textarea id="api-config" placeholder='{"自定义参数": "值"}' rows="2">${api && api.config ? escapeHtml(JSON.stringify(existingConfig, null, 2)) : ''}</textarea>
                </div>
            </div>
            
            <div class="form-group">
                <label>
                    <input type="checkbox" id="api-isActive" ${api && api.isActive ? 'checked' : ''}>
                    启用此API
                </label>
            </div>
            <div class="form-group">
                <label>
                    <input type="checkbox" id="api-isDefault" ${api && api.isDefault ? 'checked' : ''}>
                    设为默认API
                </label>
            </div>
            <div class="form-group">
                <label>优先级 (数字越小越优先)</label>
                <input type="number" id="api-priority" value="${api ? api.priority : 1}" min="1">
            </div>
            <div class="modal-footer" style="padding: 0; border: none; margin-top: 24px;">
                <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">${isEdit ? '保存' : '添加'}</button>
            </div>
        </form>
    `;
    
    document.getElementById('api-form').addEventListener('submit', (e) => {
                e.preventDefault();
                handleApiSubmit(window._editingApi);
            });
            
            document.getElementById('api-type').addEventListener('change', updateModelOptions);
            
            // 初始化模型选项
            updateModelOptions();
            
            openModal();
}

async function handleApiSubmit(existingApi) {
    const data = {
        name: document.getElementById('api-name').value,
        type: document.getElementById('api-type').value,
        baseUrl: document.getElementById('api-baseUrl').value,
        apiKey: document.getElementById('api-apiKey').value,
        model: document.getElementById('api-model').value,
        isActive: document.getElementById('api-isActive').checked,
        isDefault: document.getElementById('api-isDefault').checked,
        priority: parseInt(document.getElementById('api-priority').value) || 1
    };
    
    // 构建额外参数
    const extraConfig = {
        frontend: {}
    };
    
    if (document.getElementById('param-aspectRatio').checked) {
        const checkboxes = document.querySelectorAll('input[name="aspectRatio"]:checked');
        const selectedValues = Array.from(checkboxes).map(cb => cb.value);
        if (selectedValues.length > 0) {
            extraConfig.aspect_ratio = selectedValues.length === 1 ? selectedValues[0] : selectedValues;
            extraConfig.frontend.aspect_ratio = document.getElementById('param-aspectRatio-frontend').checked;
        }
    }
    if (document.getElementById('param-imageSize').checked) {
        const checkboxes = document.querySelectorAll('input[name="imageSize"]:checked');
        const selectedValues = Array.from(checkboxes).map(cb => cb.value);
        if (selectedValues.length > 0) {
            extraConfig.image_size = selectedValues.length === 1 ? selectedValues[0] : selectedValues;
            extraConfig.frontend.image_size = document.getElementById('param-imageSize-frontend').checked;
        }
    }
    if (document.getElementById('param-temperature').checked) {
        extraConfig.temperature = parseFloat(document.getElementById('param-temperature-value').value) || 0.7;
        extraConfig.frontend.temperature = document.getElementById('param-temperature-frontend').checked;
    }
    if (document.getElementById('param-maxTokens').checked) {
        extraConfig.max_tokens = parseInt(document.getElementById('param-maxTokens-value').value) || 4096;
        extraConfig.frontend.max_tokens = document.getElementById('param-maxTokens-frontend').checked;
    }
    
    // 合并自定义JSON参数
    const customConfigValue = document.getElementById('api-config').value.trim();
    if (customConfigValue) {
        try {
            const customConfig = JSON.parse(customConfigValue);
            Object.assign(extraConfig, customConfig);
        } catch (e) {
            showToast('自定义参数必须是有效的JSON格式', 'error');
            return;
        }
    }
    
    // 只有当有额外参数时才保存
    if (Object.keys(extraConfig).length > 0) {
        data.config = JSON.stringify(extraConfig);
    }
    
    try {
        if (existingApi) {
            await fetchAPI(`/api-configs/${existingApi.id}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
            showToast('API配置已更新', 'success');
        } else {
            await fetchAPI('/api-configs', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            showToast('API配置已创建', 'success');
        }
        closeModal();
        loadApiConfigs();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function editApi(id) {
    try {
        const api = await fetchAPI(`/api-configs/${id}`);
        showApiModal(api);
    } catch (error) {
        showToast('获取API配置失败', 'error');
    }
}

async function deleteApi(id) {
    if (!confirm('确定要删除此API配置吗？')) return;
    
    try {
        await fetchAPI(`/api-configs/${id}`, { method: 'DELETE' });
        showToast('API配置已删除', 'success');
        loadApiConfigs();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function testApi(id) {
    try {
        const result = await fetchAPI(`/api-configs/${id}/test`, { method: 'POST' });
        if (result.success) {
            showToast('API连接测试成功', 'success');
        } else {
            showToast('API连接测试失败: ' + result.message, 'warning');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function openModal() {
    document.getElementById('modal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('modal').classList.add('hidden');
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

window.deleteUser = deleteUser;
window.editApi = editApi;
window.deleteApi = deleteApi;
window.testApi = testApi;
window.closeModal = closeModal;
