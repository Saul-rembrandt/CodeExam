# Backend 代码架构

## 文件分工

### main.go (50 行)
启动入口，配置Gin路由和WebSocket

### database.go
- SQLite 数据库连接
- 初始化表结构（users, submissions, tokens）
- 数据库关闭处理

### auth.go
- `RegisterHandler()` - 用户注册接口
- `LoginHandler()` - 用户登录接口
- `LanguagesHandler()` - 获取语言列表
- `hashPassword()` - MD5密码哈希
- `generateToken()` - 生成认证令牌

### languages.go
- `SupportedLanguages` - 9种语言配置
- 每个语言的编译命令、运行命令、模板

### executor.go (200行)
- `ExecuteCode()` - 测试模式执行代码
- `SubmitCode()` - 提交模式执行代码
- `formatDuration()` - 格式化执行时间

### routes.go
- `QuestionsHandler()` - GET /api/questions
- `SubmitHandler()` - POST /api/submit
- `SetupRoutes()` - 路由配置
- `LoadQuestions()` - 加载题库

### websocket.go
- `WebSocketHandler()` - WebSocket 连接处理
- `SetupWebSocket()` - WS路由配置
- 支持实时代码执行

## 数据流

```
用户请求 → main.go → routes.go → executor.go → 返回结果
                  ↓
            auth.go → database.go → SQLite
            
WebSocket → websocket.go → executor.go → 实时推送
```

## 编译构建

```bash
go mod download
go build -o main
```

## 端口：8081
