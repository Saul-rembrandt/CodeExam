import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Terminal, 
  Code2, 
  CheckCircle, 
  XCircle, 
  Play, 
  Sun, 
  Moon, 
  Send, 
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Clock,
  Database,
  Tag,
  BookOpen,
  Maximize2,
  Minimize2,
  Loader2,
  Settings,
  MoreHorizontal
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import Editor from '@monaco-editor/react';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8081/api');
const WS_BASE = (import.meta.env.VITE_WS_URL || 'ws://localhost:8081/ws');

// 难度标签配置
const DIFFICULTY_CONFIG = {
  easy: { label: '简单', color: '#2CBF6E', bgColor: 'rgba(44, 191, 110, 0.15)' },
  medium: { label: '中等', color: '#FFB800', bgColor: 'rgba(255, 184, 0, 0.15)' },
  hard: { label: '困难', color: '#FF4D4D', bgColor: 'rgba(255, 77, 77, 0.15)' },
  expert: { label: '专家', color: '#9B59B6', bgColor: 'rgba(155, 89, 182, 0.15)' }
};

// 模拟题目数据
const MOCK_QUESTION = {
  id: 1,
  title: '两数之和',
  difficulty: 'medium',
  points: 100,
  time_limit: '1s',
  memory_limit: '64MB',
  description: `给定一个整数数组 \`nums\` 和一个整数目标值 \`target\`，请你在该数组中找出 **和为目标值** *target* 的那 **两个** 整数，并返回它们的数组下标。

你可以假设每种输入只会对应一个答案。但是，数组中同一个元素在答案里不能重复出现。

你可以按任意顺序返回答案。`,
  input_format: `第一行包含两个整数 \`n\` 和 \`target\`，分别表示数组长度和目标值。

第二行包含 \`n\` 个整数，表示数组 \`nums\`。`,
  output_format: `输出两个整数，表示两个数的下标（从0开始），用空格分隔。`,
  constraints: `- $10^4 \\leq nums.length \\leq 10^4$
- $-10^9 \\leq nums[i] \\leq 10^9$
- $-10^9 \\leq target \\leq 10^9$
- **只会存在一个有效答案**`,
  test_cases: [
    { input: '4 9\n2 7 11 15', output: '0 1' },
    { input: '3 6\n3 2 4', output: '1 2' }
  ],
  tags: ['数组', '哈希表'],
  relatedProblems: [
    { id: 2, title: '三数之和', difficulty: 'medium' },
    { id: 3, title: '两数之和 II - 输入有序数组', difficulty: 'easy' },
    { id: 4, title: '四数之和', difficulty: 'medium' }
  ]
};

// 语言配置
const LANGUAGES = [
  { id: 'go', name: 'Go', template: `package main

import "fmt"

func twoSum(nums []int, target int) []int {
    // 在此编写你的代码
    
}

func main() {
    var n, target int
    fmt.Scan(&n, &target)
    nums := make([]int, n)
    for i := 0; i < n; i++ {
        fmt.Scan(&nums[i])
    }
    result := twoSum(nums, target)
    fmt.Printf("%d %d\\n", result[0], result[1])
}` },
  { id: 'java', name: 'Java', template: `import java.util.*;

public class Main {
    public static int[] twoSum(int[] nums, int target) {
        // 在此编写你的代码
        
    }
    
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) {
            nums[i] = sc.nextInt();
        }
        int[] result = twoSum(nums, target);
        System.out.println(result[0] + " " + result[1]);
    }
}` },
  { id: 'cpp', name: 'C++', template: `#include <bits/stdc++.h>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
    // 在此编写你的代码
    
}

int main() {
    int n, target;
    cin >> n >> target;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) {
        cin >> nums[i];
    }
    vector<int> result = twoSum(nums, target);
    cout << result[0] << " " << result[1] << endl;
    return 0;
}` },
  { id: 'python', name: 'Python', template: `def two_sum(nums, target):
    # 在此编写你的代码
    pass

if __name__ == "__main__":
    n, target = map(int, input().split())
    nums = list(map(int, input().split()))
    result = two_sum(nums, target)
    print(f"{result[0]} {result[1]}")` }
];

// 可折叠面板组件
const CollapsibleSection = ({ title, children, defaultOpen = false, isDark }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  
  return (
    <div className={`border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between py-3 px-4 text-sm font-medium transition-colors ${
          isDark ? 'hover:bg-gray-800/50 text-gray-300' : 'hover:bg-gray-100 text-gray-700'
        }`}
      >
        <span>{title}</span>
        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </button>
      {isOpen && (
        <div className={`px-4 pb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          {children}
        </div>
      )}
    </div>
  );
};

// 提交结果弹窗
const SubmitResultModal = ({ result, onClose, isDark }) => {
  if (!result) return null;
  
  const isSuccess = result.passed;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className={`w-full max-w-md rounded-xl shadow-2xl overflow-hidden ${
        isDark ? 'bg-[#1A1A1A] border border-gray-800' : 'bg-white border border-gray-200'
      }`}>
        <div className={`p-6 text-center ${
          isSuccess 
            ? 'bg-gradient-to-b from-green-500/20 to-transparent' 
            : 'bg-gradient-to-b from-red-500/20 to-transparent'
        }`}>
          <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
            isSuccess ? 'bg-green-500/20' : 'bg-red-500/20'
          }`}>
            {isSuccess ? (
              <CheckCircle size={32} className="text-green-500" />
            ) : (
              <XCircle size={32} className="text-red-500" />
            )}
          </div>
          <h3 className={`text-2xl font-bold mb-2 ${isSuccess ? 'text-green-500' : 'text-red-500'}`}>
            {isSuccess ? '通过' : '未通过'}
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            {result.message}
          </p>
        </div>
        
        <div className={`p-6 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <div className={`text-xs uppercase tracking-wider mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                执行用时
              </div>
              <div className={`text-lg font-mono font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {result.time_used || '0ms'}
              </div>
            </div>
            <div className="text-center">
              <div className={`text-xs uppercase tracking-wider mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                内存消耗
              </div>
              <div className={`text-lg font-mono font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {result.memory_used || '0MB'}
              </div>
            </div>
            <div className="text-center">
              <div className={`text-xs uppercase tracking-wider mb-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                得分
              </div>
              <div className={`text-lg font-mono font-bold ${isSuccess ? 'text-green-500' : 'text-red-500'}`}>
                {result.score || 0}
              </div>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className={`w-full py-2.5 rounded-lg font-medium transition-colors ${
              isSuccess 
                ? 'bg-green-500 hover:bg-green-600 text-white' 
                : 'bg-gray-500 hover:bg-gray-600 text-white'
            }`}
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
};

// 主组件
const FullScreenCoding = ({ question = MOCK_QUESTION, onExit }) => {
  const [isDark, setIsDark] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState('go');
  const [code, setCode] = useState('');
  const [leftWidth, setLeftWidth] = useState(45); // 左侧宽度百分比
  const [isDragging, setIsDragging] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState('');
  const [activeTab, setActiveTab] = useState('console'); // console | testcase
  const [isRunning, setIsRunning] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [testInput, setTestInput] = useState('');
  const containerRef = useRef(null);
  const wsRef = useRef(null);

  // 初始化代码和测试输入
  useState(() => {
    const lang = LANGUAGES.find(l => l.id === selectedLanguage);
    if (lang) {
      setCode(lang.template);
    }
    if (question?.test_cases?.[0]) {
      setTestInput(question.test_cases[0].input);
    }
  });

  // WebSocket 连接
  useEffect(() => {
    const ws = new WebSocket(WS_BASE);
    ws.onopen = () => {
      console.log('WebSocket Connected');
    };
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'progress') {
        setConsoleOutput(prev => prev + `\n[${data.step}] ${data.content}`);
      } else if (data.type === 'result') {
        setIsRunning(false);
        if (data.result.is_test_result) {
          setConsoleOutput(data.result.output || data.result.message);
        } else {
          setSubmitResult(data.result);
        }
      } else if (data.type === 'error') {
        setConsoleOutput(prev => prev + `\nError: ${data.content}`);
        setIsRunning(false);
      }
    };
    ws.onclose = () => {
      console.log('WebSocket Disconnected');
    };
    wsRef.current = ws;
    
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // 拖拽调整宽度
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
    if (newWidth >= 30 && newWidth <= 70) {
      setLeftWidth(newWidth);
    }
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // 重置代码
  const handleResetCode = () => {
    const lang = LANGUAGES.find(l => l.id === selectedLanguage);
    setCode(lang?.template || '');
    setConsoleOutput('');
  };

  // 执行代码
  const handleRunCode = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setConsoleOutput('WebSocket not connected. Please wait...');
      return;
    }
    setIsRunning(true);
    setActiveTab('console');
    setConsoleOutput('正在执行...');
    wsRef.current.send(JSON.stringify({
      question_id: question.id,
      code: code,
      is_test: true,
      user_input: testInput,
      language: selectedLanguage,
      user_id: 0
    }));
  };

  // 提交代码
  const handleSubmitCode = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setConsoleOutput('WebSocket not connected. Please wait...');
      return;
    }
    setIsRunning(true);
    wsRef.current.send(JSON.stringify({
      question_id: question.id,
      code: code,
      is_test: false,
      language: selectedLanguage,
      user_id: 0
    }));
  };

  // 获取难度配置
  const difficulty = DIFFICULTY_CONFIG[question.difficulty] || DIFFICULTY_CONFIG.medium;

  // 主题样式
  const themeStyles = isDark ? {
    bg: 'bg-[#1A1A1A]',
    text: 'text-[#E8E8E8]',
    textSecondary: 'text-gray-400',
    border: 'border-gray-800',
    panelBg: 'bg-[#282828]',
    leftPanelBg: 'bg-[#1E1E1E]',
    hoverBg: 'hover:bg-gray-800',
    codeBg: 'bg-[#1E1E1E]',
    accent: 'text-blue-400'
  } : {
    bg: 'bg-white',
    text: 'text-[#262626]',
    textSecondary: 'text-gray-500',
    border: 'border-gray-200',
    panelBg: 'bg-gray-50',
    leftPanelBg: 'bg-[#FAFAFA]',
    hoverBg: 'hover:bg-gray-100',
    codeBg: 'bg-white',
    accent: 'text-blue-600'
  };

  return (
    <div className={`fixed inset-0 ${themeStyles.bg} ${themeStyles.text} flex flex-col overflow-hidden`}>
      {/* 顶部导航栏 */}
      <header className={`h-12 flex items-center justify-between px-4 border-b ${themeStyles.border} shrink-0`}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Code2 size={20} className="text-blue-500" />
            <span className="font-semibold text-sm">CodeExam</span>
          </div>
          <div className={`w-px h-5 ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
          <span className="text-sm font-medium">{question.title}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsDark(!isDark)}
            className={`p-2 rounded-lg transition-colors ${themeStyles.hoverBg}`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            onClick={onExit}
            className={`p-2 rounded-lg transition-colors ${themeStyles.hoverBg}`}
            title="退出全屏"
          >
            <Minimize2 size={18} />
          </button>
        </div>
      </header>

      {/* 主内容区 */}
      <div ref={containerRef} className="flex-1 flex overflow-hidden">
        {/* 左侧题目描述区 */}
        <div 
          className={`h-full overflow-y-auto ${themeStyles.leftPanelBg}`}
          style={{ width: `${leftWidth}%` }}
        >
          <div className="p-6 max-w-3xl">
            {/* 标题和难度 */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold mb-3">{question.title}</h1>
              <div className="flex items-center gap-3">
                <span 
                  className="px-2.5 py-1 rounded-full text-xs font-medium"
                  style={{ 
                    color: difficulty.color, 
                    backgroundColor: difficulty.bgColor 
                  }}
                >
                  {difficulty.label}
                </span>
                <span className={`text-xs ${themeStyles.textSecondary}`}>
                  积分: {question.points}
                </span>
              </div>
            </div>

            {/* 限制信息 */}
            <div className={`flex items-center gap-6 mb-6 text-xs ${themeStyles.textSecondary}`}>
              <span className="flex items-center gap-1.5">
                <Clock size={14} />
                时间限制: {question.time_limit}
              </span>
              <span className="flex items-center gap-1.5">
                <Database size={14} />
                内存限制: {question.memory_limit}
              </span>
            </div>

            {/* 题目描述 */}
            <div className="space-y-6">
              <section>
                <h2 className="text-lg font-semibold mb-3">题目描述</h2>
                <div className={`prose ${isDark ? 'prose-invert' : ''} prose-sm max-w-none`}>
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm, remarkMath]} 
                    rehypePlugins={[rehypeKatex]}
                  >
                    {question.description}
                  </ReactMarkdown>
                </div>
              </section>

              {question.input_format && (
                <section>
                  <h2 className="text-lg font-semibold mb-3">输入格式</h2>
                  <div className={`prose ${isDark ? 'prose-invert' : ''} prose-sm max-w-none`}>
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {question.input_format}
                    </ReactMarkdown>
                  </div>
                </section>
              )}

              {question.output_format && (
                <section>
                  <h2 className="text-lg font-semibold mb-3">输出格式</h2>
                  <div className={`prose ${isDark ? 'prose-invert' : ''} prose-sm max-w-none`}>
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {question.output_format}
                    </ReactMarkdown>
                  </div>
                </section>
              )}

              {question.constraints && (
                <section>
                  <h2 className="text-lg font-semibold mb-3">数据范围</h2>
                  <div className={`prose ${isDark ? 'prose-invert' : ''} prose-sm max-w-none`}>
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {question.constraints}
                    </ReactMarkdown>
                  </div>
                </section>
              )}

              {/* 样例 */}
              {question.test_cases?.map((tc, idx) => (
                <div key={idx}>
                  <h2 className="text-lg font-semibold mb-3">样例 {idx + 1}</h2>
                  <div className="space-y-3">
                    <div>
                      <div className={`text-xs mb-1.5 ${themeStyles.textSecondary}`}>输入:</div>
                      <pre className={`p-3 rounded-lg text-sm font-mono overflow-x-auto ${themeStyles.codeBg} border ${themeStyles.border}`}>
                        {tc.input}
                      </pre>
                    </div>
                    <div>
                      <div className={`text-xs mb-1.5 ${themeStyles.textSecondary}`}>输出:</div>
                      <pre className={`p-3 rounded-lg text-sm font-mono overflow-x-auto ${themeStyles.codeBg} border ${themeStyles.border}`}>
                        {tc.output}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 可折叠区域 */}
            <div className={`mt-8 border-t ${themeStyles.border}`}>
              <CollapsibleSection 
                title="相关标签" 
                isDark={isDark}
                defaultOpen={false}
              >
                <div className="flex flex-wrap gap-2">
                  {question.tags?.map((tag, idx) => (
                    <span 
                      key={idx}
                      className={`px-2 py-1 rounded text-xs ${
                        isDark ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <Tag size={12} className="inline mr-1" />
                      {tag}
                    </span>
                  ))}
                </div>
              </CollapsibleSection>
              
              <CollapsibleSection 
                title="相似题目" 
                isDark={isDark}
                defaultOpen={false}
              >
                <div className="space-y-2">
                  {question.relatedProblems?.map((problem) => {
                    const probDiff = DIFFICULTY_CONFIG[problem.difficulty];
                    return (
                      <div 
                        key={problem.id}
                        className={`flex items-center justify-between py-2 px-3 rounded cursor-pointer transition-colors ${
                          isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-sm">{problem.title}</span>
                        <span 
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{ 
                            color: probDiff.color, 
                            backgroundColor: probDiff.bgColor 
                          }}
                        >
                          {probDiff.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CollapsibleSection>
            </div>
          </div>
        </div>

        {/* 拖拽条 */}
        <div
          className={`w-1 cursor-col-resize flex items-center justify-center transition-colors ${
            isDragging 
              ? (isDark ? 'bg-blue-500' : 'bg-blue-600') 
              : (isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-200 hover:bg-gray-300')
          }`}
          onMouseDown={handleMouseDown}
        >
          <div className={`w-0.5 h-8 rounded-full ${isDark ? 'bg-gray-600' : 'bg-gray-400'}`} />
        </div>

        {/* 右侧代码编辑器区 */}
        <div 
          className="h-full flex flex-col"
          style={{ width: `${100 - leftWidth}%` }}
        >
          {/* 编辑器工具栏 */}
          <div className={`h-12 flex items-center justify-between px-4 border-b ${themeStyles.border} shrink-0`}>
            <div className="flex items-center gap-2">
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className={`px-3 py-1.5 rounded text-sm font-medium border outline-none transition-colors ${
                  isDark 
                    ? 'bg-[#282828] border-gray-700 text-gray-200 hover:border-gray-600' 
                    : 'bg-white border-gray-300 text-gray-700 hover:border-gray-400'
                }`}
              >
                {LANGUAGES.map(lang => (
                  <option key={lang.id} value={lang.id}>{lang.name}</option>
                ))}
              </select>
              <button
                onClick={handleResetCode}
                className={`p-2 rounded-lg transition-colors ${themeStyles.hoverBg}`}
                title="重置代码"
              >
                <RotateCcw size={16} />
              </button>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={handleRunCode}
                disabled={isRunning}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isDark 
                    ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' 
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                } disabled:opacity-50`}
              >
                {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                执行代码
              </button>
              <button
                onClick={handleSubmitCode}
                disabled={isRunning}
                className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium bg-blue-500 hover:bg-blue-600 text-white transition-colors disabled:opacity-50"
              >
                {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                提交
              </button>
            </div>
          </div>

          {/* 代码编辑器 */}
          <div className="flex-1 overflow-hidden">
            <Editor
              height="100%"
              language={selectedLanguage}
              theme={isDark ? "vs-dark" : "light"}
              value={code}
              onChange={setCode}
              options={{
                fontSize: 14,
                lineHeight: 22,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
                padding: { top: 16 },
                renderLineHighlight: 'all',
                smoothScrolling: true,
                cursorBlinking: 'smooth',
              }}
            />
          </div>

          {/* 底部控制台 */}
          <div className={`h-48 border-t ${themeStyles.border} flex flex-col shrink-0`}>
            {/* 控制台标签 */}
            <div className={`flex items-center border-b ${themeStyles.border}`}>
              <button
                onClick={() => setActiveTab('console')}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'console'
                    ? 'border-blue-500 text-blue-500'
                    : `border-transparent ${themeStyles.textSecondary} hover:text-current`
                }`}
              >
                <Terminal size={14} className="inline mr-1.5" />
                控制台
              </button>
              <button
                onClick={() => setActiveTab('testcase')}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'testcase'
                    ? 'border-blue-500 text-blue-500'
                    : `border-transparent ${themeStyles.textSecondary} hover:text-current`
                }`}
              >
                <BookOpen size={14} className="inline mr-1.5" />
                测试用例
              </button>
            </div>

            {/* 控制台内容 */}
            <div className="flex-1 overflow-y-auto p-4">
              {activeTab === 'console' ? (
                <pre className={`text-sm font-mono whitespace-pre-wrap ${
                  consoleOutput ? '' : themeStyles.textSecondary
                }`}>
                  {consoleOutput || '点击"执行代码"查看运行结果...'}
                </pre>
              ) : (
                <div className="space-y-3">
                  <div className={`text-xs ${themeStyles.textSecondary} mb-2`}>
                    自定义测试输入:
                  </div>
                  <textarea
                    value={testInput}
                    onChange={(e) => setTestInput(e.target.value)}
                    placeholder="在此输入测试数据..."
                    className={`w-full h-24 p-3 rounded-lg text-sm font-mono resize-none border outline-none transition-colors ${
                      isDark 
                        ? 'bg-[#282828] border-gray-700 text-gray-200 focus:border-gray-600' 
                        : 'bg-white border-gray-300 text-gray-700 focus:border-gray-400'
                    }`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 提交结果弹窗 */}
      <SubmitResultModal 
        result={submitResult} 
        onClose={() => setSubmitResult(null)}
        isDark={isDark}
      />
    </div>
  );
};

export default FullScreenCoding;
