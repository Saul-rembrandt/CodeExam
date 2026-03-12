import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Terminal, Code2, CheckCircle, XCircle, Play, Sun, Moon, Send, Keyboard, Award, Timer, HardDrive, LayoutList, Loader2, LogOut, LogIn, Maximize2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import Editor from '@monaco-editor/react';
import { FullCodeEditor } from './full_code';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8081/api');
const WS_BASE = (import.meta.env.VITE_WS_URL || 'ws://localhost:8081/ws');

function App() {
  const [isDark, setIsDark] = useState(true);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [authForm, setAuthForm] = useState({ username: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  
  const [questions, setQuestions] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('go');
  const [code, setCode] = useState('');
  const [userInput, setUserInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [testOutput, setTestOutput] = useState('');
  const [editorHeight, setEditorHeight] = useState(400);
  const [wsStatus, setWsStatus] = useState({ connected: false, disconnectCount: 0, lastDisconnectAt: null });
  const wsRef = useRef(null);
  const [showFullscreen, setShowFullscreen] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setUser(JSON.parse(savedUser));
      fetchQuestions();
      fetchLanguages();
      setupWebSocket();
    }
  }, []);

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const fetchLanguages = async () => {
    try {
      const resp = await axios.get(`${API_BASE}/languages`);
      setLanguages(resp.data);
    } catch (err) {
      console.error('Failed to fetch languages', err);
    }
  };

  const fetchQuestions = async () => {
    try {
      const resp = await axios.get(`${API_BASE}/questions`);
      setQuestions(resp.data);
      if (resp.data.length > 0) {
        selectQuestion(resp.data[0]);
      }
    } catch (err) {
      console.error('Failed to fetch questions', err);
    }
  };

  const setupWebSocket = () => {
    const ws = new WebSocket(WS_BASE);
    ws.onopen = () => {
      console.log('WebSocket Connected');
      setWsStatus(prev => ({ ...prev, connected: true }));
    };
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'progress') {
        setTestOutput(prev => prev + `\n[${data.step}] ${data.content}`);
      } else if (data.type === 'result') {
        setResult(data.result);
        setLoading(false);
        if (data.result.is_test_result) {
          setTestOutput(data.result.output || data.result.message);
        }
      } else if (data.type === 'error') {
        setTestOutput(prev => prev + `\nError: ${data.content}`);
        setLoading(false);
      }
    };
    ws.onclose = () => {
      const now = new Date().toLocaleString();
      setWsStatus(prev => ({
        connected: false,
        disconnectCount: prev.disconnectCount + 1,
        lastDisconnectAt: now
      }));
      setTimeout(setupWebSocket, 3000);
    };
    wsRef.current = ws;
  };

  const handleRegister = async () => {
    try {
      setAuthError('');
      const resp = await axios.post(`${API_BASE}/auth/register`, {
        username: authForm.username,
        email: authForm.email,
        password: authForm.password,
        is_signup: true
      });
      localStorage.setItem('token', resp.data.token);
      localStorage.setItem('user', JSON.stringify({
        id: resp.data.user_id,
        username: resp.data.username,
        email: resp.data.email
      }));
      setUser({ id: resp.data.user_id, username: resp.data.username, email: resp.data.email });
      setAuthMode(null);
      setAuthForm({ username: '', email: '', password: '' });
      fetchQuestions();
      fetchLanguages();
      setupWebSocket();
    } catch (err) {
      setAuthError(err.response?.data?.error || 'Registration failed');
    }
  };

  const handleLogin = async () => {
    try {
      setAuthError('');
      const resp = await axios.post(`${API_BASE}/auth/login`, {
        username: authForm.username,
        password: authForm.password
      });
      localStorage.setItem('token', resp.data.token);
      localStorage.setItem('user', JSON.stringify({
        id: resp.data.user_id,
        username: resp.data.username,
        email: resp.data.email
      }));
      setUser({ id: resp.data.user_id, username: resp.data.username, email: resp.data.email });
      setAuthMode(null);
      setAuthForm({ username: '', email: '', password: '' });
      fetchQuestions();
      fetchLanguages();
      setupWebSocket();
    } catch (err) {
      setAuthError(err.response?.data?.error || 'Login failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setAuthMode(null);
    setAuthForm({ username: '', email: '', password: '' });
    if (wsRef.current) wsRef.current.close();
  };

  const selectQuestion = (q) => {
    setSelectedQuestion(q);
    const langTemplate = languages.find(l => l.id === selectedLanguage)?.template || q.template;
    setCode(langTemplate);
    setResult(null);
    setTestOutput('');
  };

  const handleLanguageChange = (langId) => {
    setSelectedLanguage(langId);
    const langTemplate = languages.find(l => l.id === langId)?.template || selectedQuestion?.template;
    setCode(langTemplate);
  };

  const handleRunTest = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setTestOutput('WebSocket not connected. Please wait...');
      return;
    }
    setLoading(true);
    setTestOutput('Initiating test run...');
    setResult(null);
    wsRef.current.send(JSON.stringify({
      question_id: selectedQuestion.id,
      code: code,
      is_test: true,
      user_input: userInput,
      language: selectedLanguage,
      user_id: user?.id || 0
    }));
  };

  const handleSubmit = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setTestOutput('WebSocket not connected. Please wait...');
      return;
    }
    setLoading(true);
    setResult(null);
    setTestOutput('Initiating submission...');
    wsRef.current.send(JSON.stringify({
      question_id: selectedQuestion.id,
      code: code,
      is_test: false,
      language: selectedLanguage,
      user_id: user?.id || 0
    }));
  };

  const handleEditorChange = (value) => {
    setCode(value);
  };

  const handleEditorDidMount = (editor, monaco) => {
    const updateHeight = () => {
      const contentHeight = editor.getContentHeight();
      setEditorHeight(Math.max(400, contentHeight));
    };
    editor.onDidContentSizeChange(updateHeight);
    updateHeight();
  };

  const panelClass = isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200';

  if (!user) {
    return (
      <div className={`fixed inset-0 flex items-center justify-center p-4 transition-colors duration-300 ${isDark ? 'bg-black' : 'bg-gray-100'}`}>
        <div className={`w-full max-w-md p-8 rounded-2xl shadow-2xl border ${panelClass}`}>
          <div className="flex items-center justify-center gap-3 mb-8">
            <Code2 className="text-blue-500" size={28} />
            <h1 className="text-2xl font-bold">Go Coding System</h1>
          </div>

          {authMode === null && (
            <div className="space-y-4">
              <button
                onClick={() => setAuthMode('login')}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold transition-colors"
              >
                <LogIn size={18} /> 登录
              </button>
              <button
                onClick={() => setAuthMode('register')}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-500 text-white rounded-lg font-bold transition-colors"
              >
                <LogIn size={18} /> 注册
              </button>
            </div>
          )}

          {authMode === 'login' && (
            <div className="space-y-4">
              <input
                type="text"
                placeholder="用户名"
                value={authForm.username}
                onChange={(e) => setAuthForm({...authForm, username: e.target.value})}
                className={`w-full px-4 py-2 rounded border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'} focus:outline-none`}
              />
              <input
                type="password"
                placeholder="密码"
                value={authForm.password}
                onChange={(e) => setAuthForm({...authForm, password: e.target.value})}
                className={`w-full px-4 py-2 rounded border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'} focus:outline-none`}
              />
              {authError && <div className="text-red-500 text-sm">{authError}</div>}
              <button
                onClick={handleLogin}
                className="w-full px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold transition-colors"
              >
                登录
              </button>
              <button
                onClick={() => setAuthMode(null)}
                className="w-full px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded font-bold transition-colors"
              >
                返回
              </button>
            </div>
          )}

          {authMode === 'register' && (
            <div className="space-y-4">
              <input
                type="text"
                placeholder="用户名"
                value={authForm.username}
                onChange={(e) => setAuthForm({...authForm, username: e.target.value})}
                className={`w-full px-4 py-2 rounded border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'} focus:outline-none`}
              />
              <input
                type="email"
                placeholder="邮箱"
                value={authForm.email}
                onChange={(e) => setAuthForm({...authForm, email: e.target.value})}
                className={`w-full px-4 py-2 rounded border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'} focus:outline-none`}
              />
              <input
                type="password"
                placeholder="密码"
                value={authForm.password}
                onChange={(e) => setAuthForm({...authForm, password: e.target.value})}
                className={`w-full px-4 py-2 rounded border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'} focus:outline-none`}
              />
              {authError && <div className="text-red-500 text-sm">{authError}</div>}
              <button
                onClick={handleRegister}
                className="w-full px-6 py-2 bg-green-600 hover:bg-green-500 text-white rounded font-bold transition-colors"
              >
                注册
              </button>
              <button
                onClick={() => setAuthMode(null)}
                className="w-full px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded font-bold transition-colors"
              >
                返回
              </button>
            </div>
          )}

          <button
            onClick={() => setIsDark(!isDark)}
            className={`mt-6 w-full p-2 rounded transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </div>
    );
  }

  if (showFullscreen) {
    return (
      <FullCodeEditor
        question={selectedQuestion}
        languages={languages}
        isDark={isDark}
        onToggleTheme={(newTheme) => setIsDark(newTheme)}
        onExit={() => setShowFullscreen(false)}
        onTest={async ({ code, language, questionId }) => {
          return new Promise((resolve) => {
            if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
              resolve({ output: 'WebSocket not connected', passed: false });
              return;
            }
            setLoading(true);
            setTestOutput('Initiating test run...');
            setResult(null);
            const handler = (event) => {
              const data = JSON.parse(event.data);
              if (data.type === 'result') {
                wsRef.current.removeEventListener('message', handler);
                setLoading(false);
                resolve({
                  output: data.result.output || data.result.message,
                  passed: data.result.passed,
                  runtime: data.result.time_used,
                  memory: data.result.memory_used
                });
              } else if (data.type === 'error') {
                wsRef.current.removeEventListener('message', handler);
                setLoading(false);
                resolve({ output: data.content, passed: false });
              }
            };
            wsRef.current.addEventListener('message', handler);
            wsRef.current.send(JSON.stringify({
              question_id: questionId,
              code: code,
              is_test: true,
              language: language,
              user_id: user?.id || 0
            }));
          });
        }}
        onSubmit={async ({ code, language, questionId }) => {
          return new Promise((resolve) => {
            if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
              resolve({ message: 'WebSocket not connected', passed: false });
              return;
            }
            setLoading(true);
            setResult(null);
            const handler = (event) => {
              const data = JSON.parse(event.data);
              if (data.type === 'result') {
                wsRef.current.removeEventListener('message', handler);
                setLoading(false);
                resolve({
                  passed: data.result.passed,
                  message: data.result.message,
                  runtime: data.result.time_used,
                  memory: data.result.memory_used,
                  score: data.result.score,
                  totalCases: data.result.total_points
                });
              } else if (data.type === 'error') {
                wsRef.current.removeEventListener('message', handler);
                setLoading(false);
                resolve({ message: data.content, passed: false });
              }
            };
            wsRef.current.addEventListener('message', handler);
            wsRef.current.send(JSON.stringify({
              question_id: questionId,
              code: code,
              is_test: false,
              language: language,
              user_id: user?.id || 0
            }));
          });
        }}
      />
    );
  }

  return (
    <div className={`fixed inset-0 flex items-center justify-center p-4 transition-colors duration-300 ${isDark ? 'bg-black' : 'bg-gray-100'}`}>
      <div className={`w-3/4 h-[90vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl border ${panelClass}`}>
        <header className={`h-14 border-b flex items-center justify-between px-6 shrink-0 ${isDark ? 'bg-gray-900/50' : 'bg-white/50'} backdrop-blur-sm`}>
          <div className="flex items-center gap-3">
            <Code2 className="text-blue-500" size={24} />
            <h1 className="text-lg font-bold tracking-tight">Go 多语言答题系统</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm font-mono">
              <span className="text-blue-400">👤 {user.username}</span>
            </div>
            <div className="text-[10px] flex items-center gap-4 opacity-50 font-mono">
              <div className="flex items-center gap-1">
                <div className={`w-2 h-2 rounded-full ${wsStatus.connected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
                {wsStatus.connected ? 'CONNECTED' : 'DISCONNECTED'}
              </div>
            </div>
            <button
              onClick={() => setIsDark(!isDark)}
              className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              onClick={() => setShowFullscreen(true)}
              className={`flex items-center gap-2 px-3 py-1 rounded text-sm font-bold transition-colors ${isDark ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-blue-500 hover:bg-blue-400 text-white'}`}
              title="全屏模式"
            >
              <Maximize2 size={14} /> 全屏
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-sm font-bold transition-colors"
            >
              <LogOut size={14} /> 退出
            </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <div className={`w-72 border-r flex flex-col overflow-y-auto ${isDark ? 'bg-gray-900/30' : 'bg-gray-50/50'} shrink-0`}>
            <div className="p-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
              <LayoutList size={14} /> 题目列表
            </div>
            <div className="flex-1">
              {questions.map(q => (
                <button
                  key={q.id}
                  onClick={() => selectQuestion(q)}
                  className={`w-full text-left p-4 transition-all border-b ${
                    selectedQuestion?.id === q.id
                      ? 'bg-blue-500/10 border-l-4 border-l-blue-500'
                      : isDark ? 'hover:bg-gray-800/50 border-gray-700' : 'hover:bg-gray-100 border-gray-200'
                  }`}
                >
                  <div className="font-semibold text-sm mb-1">{q.title}</div>
                  <div className="text-xs text-gray-400 font-mono">ID: {q.id} · {q.points}pts</div>
                </button>
              ))}
            </div>
          </div>

          <main className="flex-1 overflow-y-auto custom-scrollbar relative">
            {selectedQuestion ? (
              <div className="max-w-4xl mx-auto py-8 px-6 space-y-10">
                <section className="space-y-6">
                  <div className="flex justify-between items-end border-b pb-4 border-gray-800/50">
                    <div>
                      <h2 className="text-3xl font-black mb-2">{selectedQuestion.title}</h2>
                      <div className="flex gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1"><Timer size={14}/> 时间限制: {selectedQuestion.time_limit || '1s'}</span>
                        <span className="flex items-center gap-1"><HardDrive size={14}/> 空间限制: {selectedQuestion.memory_limit || '64MB'}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-3 py-1 bg-blue-600 text-white text-xs font-black rounded-full">SCORE: {selectedQuestion.points}</span>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div>
                      <h3 className="text-lg font-bold mb-3 border-l-4 border-blue-500 pl-3">题目描述</h3>
                      <div className={`prose ${isDark ? 'prose-invert' : ''} max-w-none text-sm`}>
                        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                          {selectedQuestion.description}
                        </ReactMarkdown>
                      </div>
                    </div>

                    {selectedQuestion.input_format && (
                      <div>
                        <h3 className="text-lg font-bold mb-3 border-l-4 border-blue-500 pl-3">输入格式</h3>
                        <div className={`prose ${isDark ? 'prose-invert' : ''} max-w-none text-sm opacity-90`}>
                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {selectedQuestion.input_format}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}

                    {selectedQuestion.output_format && (
                      <div>
                        <h3 className="text-lg font-bold mb-3 border-l-4 border-blue-500 pl-3">输出格式</h3>
                        <div className={`prose ${isDark ? 'prose-invert' : ''} max-w-none text-sm opacity-90`}>
                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {selectedQuestion.output_format}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}

                    {selectedQuestion.constraints && (
                      <div>
                        <h3 className="text-lg font-bold mb-3 border-l-4 border-blue-500 pl-3">数据范围</h3>
                        <div className={`prose ${isDark ? 'prose-invert' : ''} max-w-none text-sm opacity-90 italic`}>
                          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {selectedQuestion.constraints}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}

                    <div>
                      <h3 className="text-lg font-bold mb-3 border-l-4 border-blue-500 pl-3">输入样例</h3>
                      {selectedQuestion.test_cases?.slice(0, 1).map((tc, idx) => (
                        <div key={idx} className={`p-4 rounded font-mono text-sm ${isDark ? 'bg-black/40 border border-gray-800' : 'bg-gray-100 border border-gray-200'}`}>
                          <pre className="whitespace-pre-wrap">{tc.input || '(空)'}</pre>
                        </div>
                      ))}
                    </div>

                    <div>
                      <h3 className="text-lg font-bold mb-3 border-l-4 border-blue-500 pl-3">输出样例</h3>
                      {selectedQuestion.test_cases?.slice(0, 1).map((tc, idx) => (
                        <div key={idx} className={`p-4 rounded font-mono text-sm ${isDark ? 'bg-black/40 border border-gray-800' : 'bg-gray-100 border border-gray-200'}`}>
                          <pre className="whitespace-pre-wrap">{tc.output}</pre>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="space-y-4 pt-4">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <h3 className="text-lg font-bold flex items-center gap-2 italic">
                      <Terminal size={18} className="text-blue-500" /> 代码编写
                    </h3>
                    <div className="flex gap-3 items-center">
                      <select
                        value={selectedLanguage}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        className={`px-3 py-2 rounded border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'} focus:outline-none text-sm font-bold`}
                      >
                        {languages.map(lang => (
                          <option key={lang.id} value={lang.id}>{lang.name}</option>
                        ))}
                      </select>
                      <button
                        onClick={handleRunTest}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm font-bold transition-colors disabled:opacity-50"
                      >
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} 在线测试
                      </button>
                      <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm font-black transition-all shadow-lg hover:shadow-blue-500/20 disabled:opacity-50"
                      >
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} 提交运行
                      </button>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border shadow-inner overflow-hidden ${isDark ? 'border-gray-800' : 'border-gray-200'}`}
                    style={{ height: editorHeight }}
                  >
                    <Editor
                      height="100%"
                      language={selectedLanguage}
                      theme={isDark ? "vs-dark" : "light"}
                      value={code}
                      onChange={handleEditorChange}
                      onMount={handleEditorDidMount}
                      options={{
                        fontSize: 14,
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                      }}
                    />
                  </div>
                </section>

                <section className="grid grid-cols-2 gap-6 pb-12">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">自定义测试输入 (stdin)</label>
                    <textarea
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      placeholder="在此输入运行数据..."
                      className={`w-full h-32 p-3 font-mono text-xs rounded border bg-transparent focus:outline-none ${isDark ? 'border-gray-800' : 'border-gray-300'}`}
                    />
                  </div>
                  <div className="space-y-2 flex flex-col">
                    <label className="text-xs font-bold text-gray-500 uppercase">输出控制台 (stdout)</label>
                    <div className={`flex-1 p-4 rounded border font-mono text-xs whitespace-pre-wrap overflow-y-auto min-h-[128px] ${isDark ? 'bg-black/20 border-gray-800' : 'bg-gray-100 border-gray-300'}`}>
                      {testOutput || <span className="text-gray-500 italic">等待运行...</span>}
                    </div>
                  </div>

                  {result && (
                    <div className={`col-span-2 p-6 rounded-2xl border flex items-center justify-between gap-6 ${
                      result.passed ? 'bg-green-500/10 border-green-500/50' : 'bg-red-500/10 border-red-500/50'
                    }`}>
                      <div className="flex-1 space-y-2">
                        <div className={`flex items-center gap-3 font-black text-2xl ${result.passed ? 'text-green-500' : 'text-red-500'}`}>
                          {result.passed ? <CheckCircle size={32} /> : <XCircle size={32} />}
                          {result.is_test_result ? 'TEST RUN FINISHED' : (result.passed ? 'ACCEPTED' : 'WRONG ANSWER / ERROR')}
                        </div>
                        <div className="text-sm font-medium opacity-70">{result.message}</div>
                        {result.output && (
                          <div className="text-[10px] p-3 bg-black/40 rounded border border-white/5 font-mono">
                            {result.output}
                          </div>
                        )}
                      </div>

                      <div className="text-center space-y-4 px-8 border-l border-gray-700/50 min-w-[200px]">
                        {!result.is_test_result && (
                          <div>
                            <div className="text-[10px] text-gray-500 uppercase font-bold">最终分数</div>
                            <div className="text-4xl font-black">{result.score}/{result.total_points}</div>
                          </div>
                        )}
                        <div className="flex gap-4 justify-center">
                          <div>
                            <div className="text-[10px] text-gray-500 uppercase font-bold">运行时间</div>
                            <div className="text-sm font-mono font-bold text-blue-400">{result.time_used || '0ms'}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-gray-500 uppercase font-bold">运行空间</div>
                            <div className="text-sm font-mono font-bold text-green-400">{result.memory_used || '0MB'}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-500 space-y-4">
                <Code2 size={64} className="opacity-20 translate-y-2" />
                <div className="text-xl font-bold opacity-30 tracking-widest">SELECT A PROBLEM TO START</div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
