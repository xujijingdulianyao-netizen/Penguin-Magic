# FlowCanvas Enterprise Deployment Guide

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Company Network                           │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │ Employee PC │  │ Employee PC │  │ Employee PC │             │
│  │  (Frontend) │  │  (Frontend) │  │  (Frontend) │             │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘             │
│         │                │                │                      │
│         └────────────────┼────────────────┘                      │
│                          │                                       │
│                          ▼                                       │
│  ┌─────────────────────────────────────────────┐                │
│  │         Admin PC / Server                   │                │
│  │  ┌─────────────────────────────────────┐   │                │
│  │  │        Backend Service              │   │                │
│  │  │  • Port: 3000                       │   │                │
│  │  │  • Admin Panel: /admin              │   │                │
│  │  │  • User Management                  │   │                │
│  │  │  • Centralized Data Storage         │   │                │
│  │  └─────────────────────────────────────┘   │                │
│  └─────────────────────────────────────────────┘                │
└─────────────────────────────────────────────────────────────────┘
```

## Deployment Steps

### 1. Backend Deployment (Admin PC/Server)

#### Install Backend Service

1. **Copy backend files to server:**
   ```
   C:\FlowCanvas\Backend\
   ├── node.exe
   ├── nssm.exe
   ├── src/
   ├── prisma/
   ├── public/
   ├── uploads/
   ├── .env
   └── *.bat
   ```

2. **Configure environment:**
   Edit `C:\FlowCanvas\Backend\.env`:
   ```env
   PORT=3000
   HOST=0.0.0.0
   NODE_ENV=production
   JWT_SECRET=your-secret-key-here
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=your-admin-password
   ```

3. **Install as Windows Service:**
   Run as Administrator:
   ```cmd
   cd C:\FlowCanvas\Backend
   install-service.bat
   ```

4. **Verify installation:**
   - Open browser: `http://localhost:3000/admin`
   - Login with admin credentials
   - Create employee accounts

#### Configure Firewall

Allow port 3000 through Windows Firewall:
```cmd
netsh advfirewall firewall add rule name="FlowCanvas Backend" dir=in action=allow protocol=tcp localport=3000
```

### 2. Frontend Deployment (Employee PCs)

#### Install Frontend Application

1. **Run installer:**
   ```
   FlowCanvas-Setup-x.x.x.exe
   ```

2. **First Launch Configuration:**
   - On first launch, a configuration dialog appears
   - Select "Enterprise" mode
   - Enter backend server address:
     - Example: `http://192.168.1.100:3000`
     - Or: `http://server.company.com:3000`
   - Click "Test Connection" to verify
   - Click "Save & Connect"

3. **Login:**
   - Use credentials created by admin
   - All data is stored on the central server

### 3. Configuration Options

#### Frontend Configuration Storage

Configuration is stored in localStorage:
```javascript
// Backend server URL
localStorage.setItem('flowcanvas_backend_url', 'http://192.168.1.100:3000');

// Enterprise mode flag
localStorage.setItem('flowcanvas_enterprise_mode', 'true');
```

#### Switching Between Modes

**To change backend server:**
1. Open browser DevTools (F12)
2. Clear localStorage:
   ```javascript
   localStorage.removeItem('flowcanvas_backend_url');
   ```
3. Reload application
4. Configuration dialog will appear again

**To switch to standalone mode:**
1. Clear enterprise mode flag:
   ```javascript
   localStorage.setItem('flowcanvas_enterprise_mode', 'false');
   ```
2. Reload application

### 4. Network Requirements

#### Port Requirements

| Port | Protocol | Purpose | Direction |
|------|----------|---------|-----------|
| 3000 | TCP | Backend API | Inbound to server |
| 3000 | TCP | Frontend connection | Outbound from clients |

#### Recommended Network Setup

1. **Static IP for server:**
   - Assign static IP to admin PC/server
   - Example: `192.168.1.100`

2. **DNS (optional):**
   - Add DNS entry for easier access
   - Example: `flowcanvas-server.company.com`

3. **Port forwarding (if needed):**
   - If server is behind router, forward port 3000

### 5. Security Considerations

#### Backend Security

1. **Change default admin password:**
   - Login to admin panel
   - Go to User Management
   - Change admin password immediately

2. **Use strong JWT secret:**
   - Generate random string (32+ characters)
   - Update in `.env` file
   - Restart service

3. **Enable HTTPS (recommended for production):**
   - Use reverse proxy (nginx/IIS)
   - Configure SSL certificate
   - Update frontend to use `https://`

#### Network Security

1. **Firewall rules:**
   - Only allow port 3000 from internal network
   - Block external access if not needed

2. **Employee accounts:**
   - Create individual accounts for each employee
   - Use strong passwords
   - Regular password rotation

### 6. Troubleshooting

#### Connection Issues

**Frontend cannot connect to backend:**

1. **Check server is running:**
   ```cmd
   sc query FlowCanvasBackend
   ```

2. **Test from client:**
   ```cmd
   curl http://192.168.1.100:3000/api/health
   ```

3. **Check firewall:**
   ```cmd
   netsh advfirewall firewall show rule name="FlowCanvas Backend"
   ```

4. **Verify IP address:**
   - On server, check IP: `ipconfig`
   - Ensure clients use correct IP

#### Service Won't Start

1. **Check logs:**
   ```
   C:\FlowCanvas\Backend\logs\error.log
   ```

2. **Verify database:**
   ```cmd
   cd C:\FlowCanvas\Backend
   npx prisma db push
   ```

3. **Check port availability:**
   ```cmd
   netstat -ano | findstr :3000
   ```

### 7. Maintenance

#### Backup

**Database backup:**
```cmd
cd C:\FlowCanvas\Backend
copy prisma\dev.db prisma\dev.db.backup
```

**Uploads backup:**
```cmd
xcopy uploads \\backup-server\flowcanvas-uploads /s /i
```

#### Updates

**Backend update:**
1. Stop service: `net stop FlowCanvasBackend`
2. Replace files
3. Run migrations: `npx prisma db push`
4. Start service: `net start FlowCanvasBackend`

**Frontend update:**
1. Distribute new installer to employees
2. Run installer (preserves configuration)

### 8. Development vs Production

#### Development Mode

For development, you can use standalone mode:
```javascript
localStorage.setItem('flowcanvas_enterprise_mode', 'false');
```

This allows frontend to start its own backend on port 8765.

#### Production Mode

For company deployment:
```javascript
localStorage.setItem('flowcanvas_enterprise_mode', 'true');
localStorage.setItem('flowcanvas_backend_url', 'http://192.168.1.100:3000');
```

Frontend connects to remote backend, no local service started.

## Quick Reference

### Default URLs

| Component | URL | Notes |
|-----------|-----|-------|
| Backend API | `http://localhost:3000/api` | Server-side |
| Admin Panel | `http://localhost:3000/admin` | Server-side |
| Health Check | `http://localhost:3000/api/health` | Server-side |

### Configuration Keys

| Key | Purpose | Example |
|-----|---------|---------|
| `flowcanvas_backend_url` | Backend server address | `http://192.168.1.100:3000` |
| `flowcanvas_enterprise_mode` | Enable enterprise mode | `true` |
| `flowcanvas-runtime-mode` | Current runtime mode | `cloud` |

### Service Commands

```cmd
# Check status
sc query FlowCanvasBackend

# Start service
net start FlowCanvasBackend

# Stop service
net stop FlowCanvasBackend

# Restart service
net stop FlowCanvasBackend && net start FlowCanvasBackend
```
