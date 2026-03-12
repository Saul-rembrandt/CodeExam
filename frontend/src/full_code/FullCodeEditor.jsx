import React, { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import {
  Sun,
  Moon,
  Play,
  Send,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Terminal,
  CheckCircle,
  XCircle,
  Clock,
  HardDrive,
  X,
  Maximize2,
  Minimize2,
  ArrowLeft
} from 'lucide-react';
import './FullCodeEditor.css';

const FullCodeEditor = ({ question, languages = [], onSubmit, onTest, isDark: propIsDark, onToggleTheme, onExit }) => {
  const [isDark, setIsDark] = useState(propIsDark ?? true);
  const [code, setCode] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('go');
  const [leftWidth, setLeftWidth] = useState(45);
  const [isResizing, setIsResizing] = useState(false);
  const [testOutput, setTestOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  
  const [tagsExpanded, setTagsExpanded] = useState(true);
  const [similarExpanded, setSimilarExpanded] = useState(false);
  
  const containerRef = useRef(null);
  const editorRef = useRef(null);

  useEffect(() => {
    if (propIsDark !== undefined) {
      setIsDark(propIsDark);
    }
  }, [propIsDark]);

  useEffect(() => {
    if (question) {
      const defaultCode = question.template || getDefaultTemplate(selectedLanguage);
      setCode(defaultCode);
    }
  }, [question, selectedLanguage]);

  const getDefaultTemplate = (lang) => {
    const templates = {
      go: `package main

import "fmt"

func main() {
    // 在这里编写你的代码
    
}`,
      java: `public class Solution {
    public static void main(String[] args) {
        // 在这里编写你的代码
        
    }
}`,
      python: `# 在这里编写你的代码
def solution():
    pass

if __name__ == "__main__":
    solution()`,
      javascript: `// 在这里编写你的代码
function solution() {
    
}

solution();`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    // 在这里编写你的代码
    
    return 0;
}`
    };
    return templates[lang] || templates.go;
  };

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isResizing || !containerRef.current) return;
    
    const containerRect = containerRef.current.getBoundingClientRect();
    const newLeftWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
    setLeftWidth(Math.min(Math.max(newLeftWidth, 20), 80));
  }, [isResizing]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  const handleLanguageChange = (lang) => {
    setSelectedLanguage(lang);
    const langTemplate = languages.find(l => l.id === lang)?.template || getDefaultTemplate(lang);
    setCode(langTemplate);
  };

  const handleResetCode = () => {
    const defaultCode = question?.template || getDefaultTemplate(selectedLanguage);
    setCode(defaultCode);
    setTestOutput('');
    setResult(null);
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setTestOutput('正在执行代码...\n');
    setResult(null);
    
    if (onTest) {
      try {
        const res = await onTest({ code, language: selectedLanguage, questionId: question?.id });
        setTestOutput(res?.output || '执行完成');
        setResult(res);
      } catch (err) {
        setTestOutput(`执行错误: ${err.message}`);
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setTestOutput(`测试用例 1: 输入 [1,2,3], 输出 6 ✓
测试用例 2: 输入 [4,5,6], 输出 15 ✓
测试用例 3: 输入 [10,20,30], 输出 60 ✓

执行用时: 28 ms
内存消耗: 6.2 MB`);
      setResult({ passed: true, runtime: '28 ms', memory: '6.2 MB' });
    }
    setIsRunning(false);
  };

  const handleSubmit = async () => {
    setIsRunning(true);
    setShowSubmitModal(true);
    setSubmitStatus({ status: 'pending', message: '正在提交...' });
    
    if (onSubmit) {
      try {
        const res = await onSubmit({ code, language: selectedLanguage, questionId: question?.id });
        setSubmitStatus({
          status: res?.passed ? 'accepted' : 'rejected',
          message: res?.message || (res?.passed ? '通过' : '未通过'),
          runtime: res?.runtime,
          memory: res?.memory
        });
      } catch (err) {
        setSubmitStatus({ status: 'error', message: err.message });
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 2000));
      const passed = Math.random() > 0.3;
      setSubmitStatus({
        status: passed ? 'accepted' : 'rejected',
        message: passed ? '恭喜！通过所有测试用例' : '解答错误',
        runtime: '32 ms',
        memory: '6.8 MB',
        passedCases: passed ? 10 : 7,
        totalCases: 10
      });
    }
    setIsRunning(false);
  };

  const handleToggleFullscreen = () => {
    if (!isFullscreen) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
    setIsFullscreen(!isFullscreen);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleToggleTheme = () => {
    const newTheme = !isDark;
    setIsDark(newTheme);
    if (onToggleTheme) {
      onToggleTheme(newTheme);
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy':
      case '简单':
        return '#00B8A3';
      case 'medium':
      case '中等':
        return '#FFB800';
      case 'hard':
      case '困难':
        return '#FF375F';
      default:
        return '#FFB800';
    }
  };

  const sampleQuestion = question || {
    id: 1,
    title: '两数之和',
    difficulty: '中等',
    points: 100,
    time_limit: '1s',
    memory_limit: '64MB',
    description: `给定一个整数数组 \`nums\` 和一个整数目标值 \`target\`，请你在该数组中找出和为目标值 \`target\` 的那两个整数，并返回它们的数组下标。

你可以假设每种输入只会对应一个答案，并且你不能使用两次相同的元素。

你可以按任意顺序返回答案。

**示例 1：**

\`\`\`
输入：nums = [2,7,11,15], target = 9
输出：[0,1]
解释：因为 nums[0] + nums[1] == 9 ，返回 [0, 1] 。
\`\`\`

**示例 2：**

\`\`\`
输入：nums = [3,2,4], target = 6
输出：[1,2]
\`\`\`

**数学公式示例：**

时间复杂度为 $O(n)$，空间复杂度为 $O(n)$。

其中 $n$ 为数组长度。`,
    input_format: '第一行输入数组长度 n，第二行输入 n 个整数，第三行输入目标值 target。',
    output_format: '输出两个下标，用空格分隔。',
    constraints: '- $2 \\leq nums.length \\leq 10^4$\n- $-10^9 \\leq nums[i] \\leq 10^9$\n- $-10^9 \\leq target \\leq 10^9$',
    test_cases: [
      { input: '4\n2 7 11 15\n9', output: '0 1' }
    ],
    tags: ['数组', '哈希表'],
    similar_questions: [
      { id: 2, title: '三数之和', difficulty: '中等' },
      { id: 3, title: '四数之和', difficulty: '中等' }
    ]
  };

  const availableLanguages = languages.length > 0 ? languages : [
    { id: 'go', name: 'Go' },
    { id: 'java', name: 'Java' },
    { id: 'python', name: 'Python' },
    { id: 'javascript', name: 'JavaScript' },
    { id: 'cpp', name: 'C++' }
  ];

  return (
    <div
      ref={containerRef}
      className={`full-code-container ${isDark ? 'dark' : 'light'} ${isFullscreen ? 'fullscreen' : ''}`}
    >
      <div className="fc-header">
        <div className="fc-header-left">
          <button className="fc-back-btn" onClick={onExit} title="返回">
            <ArrowLeft size={18} />
          </button>
          <span className="fc-title">{sampleQuestion.title}</span>
          <span
            className="fc-difficulty"
            style={{ backgroundColor: getDifficultyColor(sampleQuestion.difficulty) }}
          >
            {sampleQuestion.difficulty || '中等'}
          </span>
        </div>
        <div className="fc-header-right">
          <button className="fc-icon-btn" onClick={handleToggleTheme} title={isDark ? '切换到浅色模式' : '切换到深色模式'}>
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="fc-icon-btn" onClick={handleToggleFullscreen} title={isFullscreen ? '退出全屏' : '全屏模式'}>
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </div>

      <div className="fc-main" style={{ '--left-width': `${leftWidth}%` }}>
        <div className="fc-left">
          <div className="fc-tabs">
            <button
              className={`fc-tab ${activeTab === 'description' ? 'active' : ''}`}
              onClick={() => setActiveTab('description')}
            >
              题目描述
            </button>
            <button
              className={`fc-tab ${activeTab === 'solutions' ? 'active' : ''}`}
              onClick={() => setActiveTab('solutions')}
            >
              题解
            </button>
            <button
              className={`fc-tab ${activeTab === 'submissions' ? 'active' : ''}`}
              onClick={() => setActiveTab('submissions')}
            >
              提交记录
            </button>
          </div>

          <div className="fc-content">
            {activeTab === 'description' && (
              <>
                <div className="fc-meta">
                  <span className="fc-meta-item">
                    <Clock size={14} />
                    <span>时间限制: {sampleQuestion.time_limit || '1s'}</span>
                  </span>
                  <span className="fc-meta-item">
                    <HardDrive size={14} />
                    <span>空间限制: {sampleQuestion.memory_limit || '64MB'}</span>
                  </span>
                </div>

                <div className="fc-description">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      code({ node, inline, className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        return !inline ? (
                          <code className={className} {...props}>
                            {children}
                          </code>
                        ) : (
                          <code className="inline-code" {...props}>
                            {children}
                          </code>
                        );
                      }
                    }}
                  >
                    {sampleQuestion.description}
                  </ReactMarkdown>
                </div>

                {sampleQuestion.input_format && (
                  <div className="fc-section">
                    <h3>输入格式</h3>
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {sampleQuestion.input_format}
                    </ReactMarkdown>
                  </div>
                )}

                {sampleQuestion.output_format && (
                  <div className="fc-section">
                    <h3>输出格式</h3>
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {sampleQuestion.output_format}
                    </ReactMarkdown>
                  </div>
                )}

                {sampleQuestion.constraints && (
                  <div className="fc-section">
                    <h3>数据范围</h3>
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {sampleQuestion.constraints}
                    </ReactMarkdown>
                  </div>
                )}

                {sampleQuestion.test_cases && sampleQuestion.test_cases.length > 0 && (
                  <div className="fc-section">
                    <h3>示例</h3>
                    <div className="fc-examples">
                      <div className="fc-example">
                        <div className="fc-example-label">输入：</div>
                        <pre className="fc-example-code">{sampleQuestion.test_cases[0].input}</pre>
                      </div>
                      <div className="fc-example">
                        <div className="fc-example-label">输出：</div>
                        <pre className="fc-example-code">{sampleQuestion.test_cases[0].output}</pre>
                      </div>
                    </div>
                  </div>
                )}

                <div className="fc-collapsible">
                  <button
                    className="fc-collapsible-header"
                    onClick={() => setTagsExpanded(!tagsExpanded)}
                  >
                    {tagsExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>相关标签</span>
                  </button>
                  {tagsExpanded && (
                    <div className="fc-collapsible-content">
                      <div className="fc-tags">
                        {(sampleQuestion.tags || ['数组', '哈希表']).map((tag, idx) => (
                          <span key={idx} className="fc-tag">{tag}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="fc-collapsible">
                  <button
                    className="fc-collapsible-header"
                    onClick={() => setSimilarExpanded(!similarExpanded)}
                  >
                    {similarExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>相似题目</span>
                  </button>
                  {similarExpanded && (
                    <div className="fc-collapsible-content">
                      <div className="fc-similar">
                        {(sampleQuestion.similar_questions || [
                          { id: 2, title: '三数之和', difficulty: '中等' },
                          { id: 3, title: '四数之和', difficulty: '中等' }
                        ]).map((q, idx) => (
                          <div key={idx} className="fc-similar-item">
                            <span className="fc-similar-title">{q.title}</span>
                            <span
                              className="fc-similar-difficulty"
                              style={{ color: getDifficultyColor(q.difficulty) }}
                            >
                              {q.difficulty}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'solutions' && (
              <div className="fc-placeholder">
                <p>暂无题解</p>
              </div>
            )}

            {activeTab === 'submissions' && (
              <div className="fc-placeholder">
                <p>暂无提交记录</p>
              </div>
            )}
          </div>
        </div>

        <div
          className={`fc-resizer ${isResizing ? 'resizing' : ''}`}
          onMouseDown={handleMouseDown}
        >
          <div className="fc-resizer-handle"></div>
        </div>

        <div className="fc-right">
          <div className="fc-editor-toolbar">
            <div className="fc-editor-toolbar-left">
              <select
                className="fc-language-select"
                value={selectedLanguage}
                onChange={(e) => handleLanguageChange(e.target.value)}
              >
                {availableLanguages.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="fc-editor-toolbar-right">
              <button className="fc-toolbar-btn" onClick={handleResetCode} title="重置代码">
                <RotateCcw size={16} />
                <span>重置</span>
              </button>
            </div>
          </div>

          <div className="fc-editor">
            <Editor
              height="100%"
              language={selectedLanguage === 'go' ? 'go' : selectedLanguage}
              value={code}
              onChange={(value) => setCode(value || '')}
              theme={isDark ? 'vs-dark' : 'light'}
              options={{
                fontSize: 14,
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                wordWrap: 'on',
                lineNumbers: 'on',
                renderLineHighlight: 'line',
                cursorBlinking: 'smooth',
                smoothScrolling: true,
                padding: { top: 16, bottom: 16 }
              }}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
            />
          </div>

          <div className="fc-console">
            <div className="fc-console-header">
              <div className="fc-console-title">
                <Terminal size={14} />
                <span>控制台</span>
              </div>
              {testOutput && (
                <button className="fc-console-clear" onClick={() => setTestOutput('')}>
                  <X size={14} />
                </button>
              )}
            </div>
            <div className="fc-console-content">
              {testOutput ? (
                <pre>{testOutput}</pre>
              ) : (
                <div className="fc-console-placeholder">
                  点击"执行代码"或"提交"按钮查看输出
                </div>
              )}
            </div>
          </div>

          <div className="fc-actions">
            <button
              className="fc-btn fc-btn-secondary"
              onClick={handleRunCode}
              disabled={isRunning}
            >
              <Play size={16} />
              <span>执行代码</span>
            </button>
            <button
              className="fc-btn fc-btn-primary"
              onClick={handleSubmit}
              disabled={isRunning}
            >
              <Send size={16} />
              <span>提交</span>
            </button>
          </div>
        </div>
      </div>

      {showSubmitModal && (
        <div className="fc-modal-overlay" onClick={() => setShowSubmitModal(false)}>
          <div className="fc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fc-modal-header">
              <h3>提交结果</h3>
              <button className="fc-modal-close" onClick={() => setShowSubmitModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="fc-modal-content">
              {submitStatus?.status === 'pending' && (
                <div className="fc-result-pending">
                  <div className="fc-spinner"></div>
                  <p>{submitStatus.message}</p>
                </div>
              )}
              {submitStatus?.status === 'accepted' && (
                <div className="fc-result-accepted">
                  <CheckCircle size={48} className="fc-result-icon success" />
                  <h4>通过</h4>
                  <p>{submitStatus.message}</p>
                  <div className="fc-result-stats">
                    <div className="fc-result-stat">
                      <span className="fc-stat-label">执行用时</span>
                      <span className="fc-stat-value">{submitStatus.runtime || '28 ms'}</span>
                    </div>
                    <div className="fc-result-stat">
                      <span className="fc-stat-label">内存消耗</span>
                      <span className="fc-stat-value">{submitStatus.memory || '6.2 MB'}</span>
                    </div>
                    {submitStatus.passedCases && (
                      <div className="fc-result-stat">
                        <span className="fc-stat-label">通过用例</span>
                        <span className="fc-stat-value">{submitStatus.passedCases}/{submitStatus.totalCases}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {submitStatus?.status === 'rejected' && (
                <div className="fc-result-rejected">
                  <XCircle size={48} className="fc-result-icon error" />
                  <h4>未通过</h4>
                  <p>{submitStatus.message}</p>
                  {submitStatus.passedCases && (
                    <div className="fc-result-stats">
                      <div className="fc-result-stat">
                        <span className="fc-stat-label">通过用例</span>
                        <span className="fc-stat-value">{submitStatus.passedCases}/{submitStatus.totalCases}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {submitStatus?.status === 'error' && (
                <div className="fc-result-error">
                  <XCircle size={48} className="fc-result-icon error" />
                  <h4>错误</h4>
                  <p>{submitStatus.message}</p>
                </div>
              )}
            </div>
            <div className="fc-modal-footer">
              <button className="fc-btn fc-btn-secondary" onClick={() => setShowSubmitModal(false)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FullCodeEditor;
