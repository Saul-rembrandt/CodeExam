# 多语言答题系统 - Docker 版

一个开箱即用的在线编程练习平台，支持多语言答题、在线运行与结果反馈。
通过 Docker 一键启动前后端与执行器，适合本地演示、教学和竞赛原型。

## 项目亮点

- 多语言判题：Go、Python、C++、Java、JavaScript、C#、Ruby、PHP、Rust
- 前后端分离：Go 后端 + React 前端，WebSocket 实时反馈
- 一键部署：Docker Compose 编排，启动即用
- 题库内置：内置不同难度题目，便于快速体验

## 技术栈

- 后端：Go、SQLite、WebSocket
- 前端：React、Vite
- 部署：Docker / Docker Compose

## 快速启动

```bash
./start.sh
```

访问 http://localhost:5173

## 项目结构

```
.
├── backend/
│   ├── main.go              # 启动入口
│   ├── database.go          # 数据库初始化
│   ├── auth.go              # 用户认证
│   ├── languages.go         # 语言配置
│   ├── executor.go          # 代码执行
│   ├── routes.go            # 路由定义
│   ├── websocket.go         # WebSocket处理
│   ├── Dockerfile           # 后端镜像
│   ├── Dockerfile.executor  # 执行器镜像
│   └── questions/           # 题目数据
├── frontend/
│   ├── src/App.jsx          # 主界面
│   ├── Dockerfile           # 前端镜像
│   └── package.json
├── docker-compose.yml       # 服务配置
└── start.sh                 # 启动脚本
```

## 支持的语言

- Go, Python, C++, Java, JavaScript, C#, Ruby, PHP, Rust

## 常用命令

| 命令 | 说明 |
|------|------|
| `./start.sh` | 启动所有服务 |
| `docker-compose ps` | 查看容器状态 |
| `docker-compose logs -f` | 查看日志 |
| `docker-compose down -v` | 停止并清理 |
| `./health-check.sh` | 检查系统状态 |

## API 端点

| 方法 | 端点 | 说明 |
|------|------|------|
| POST | /api/auth/register | 用户注册 |
| POST | /api/auth/login | 用户登录 |
| GET | /api/questions | 获取题目 |
| GET | /api/languages | 获取语言 |
| POST | /api/submit | 提交代码 |
| WS | /ws | WebSocket |

## 端口配置

- 后端API: 8081
- 前端UI: 5173

## 数据库

SQLite 数据库位置: `coding-data/coding.db`

表结构:
- `users` - 用户账户
- `submissions` - 代码提交
- `tokens` - 认证令牌

## 文件说明

### 后端 Go 代码分工

| 文件 | 职责 |
|------|------|
| main.go | 启动入口，路由配置 |
| database.go | SQLite 初始化和连接管理 |
| auth.go | 用户注册/登录，认证处理 |
| languages.go | 语言配置和模板 |
| executor.go | 代码编译执行和测试 |
| routes.go | HTTP 路由处理 |
| websocket.go | WebSocket 连接处理 |

### Docker 文件

| 文件 | 说明 |
|------|------|
| backend/Dockerfile | Go 后端镜像 |
| backend/Dockerfile.executor | 多语言执行环境 |
| frontend/Dockerfile | React 前端镜像 |
| docker-compose.yml | 服务编排 |
