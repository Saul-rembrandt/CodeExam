import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './FullCodeEditor.css';

// 模拟题目数据
const problemData = {
  id: 1,
  title: "两数之和",
  difficulty: "中等",
  description: `## 题目描述
给定一个整数数组 \`nums\` 和一个整数目标值 \`target\`，请你在该数组中找出 **和为目标值** \`target\` 的那 **两个** 整数，并返回它们的数组下标。

你可以假设每种输入只会对应一个答案。但是，数组中同一个元素在答案里不能重复出现。

你可以按任意顺序返回答案。

### 示例 1：
\`\`\`
输入：nums = [2,7,11,15], target = 9
输出：[0,1]
解释：因为 nums[0] + nums[1] == 9 ，返回 [0, 1] 。
\`\`\`

### 示例 2：
\`\`\`
输入：nums = [3,2,4], target = 6
输出：[1,2]
\`\`\`

### 提示：
- \`2 <= nums.length <= 10^4\`
- \`-10^9 <= nums[i] <= 10^9\`
- \`-10^9 <= target <= 10^9\`
- **只会存在一个有效答案**
`,
  tags: ["数组", "哈希表"],
  similarProblems: ["三数之和", "四数之和", "两数之和 II - 输入有序数组"]
};

// 模拟各语言初始代码
const initialCode = {
  go: `func twoSum(nums []int, target int) []int {
    // 在这里编写代码
    return nil
}`,
  java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // 在这里编写代码
        return null;
    }
}`,
  python: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        # 在这里编写代码
        pass`,
  javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
var twoSum = function(nums, target) {
    // 在这里编写代码
};`
};

const FullCodeEditor = () => {
  const navigate = useNavigate();
  const [language, setLanguage] = useState('go');
  const [code, setCode] = useState(initialCode.go);
  const [leftWidth, setLeftWidth] = useState(50);
  const [tagsExpanded, setTagsExpanded] = useState(true);
  const [similarExpanded, setSimilarExpanded] = useState(true);
  const [consoleTab, setConsoleTab] = useState('console');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('loading'); // loading, success, error
  const [isDarkMode, setIsDarkMode] = useState(true);
  
  const resizerRef = useRef(null);
  const isDragging = useRef(false);

  // 拖拽分割条逻辑
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging.current) return;
      const containerWidth = document.querySelector('.full-code-container').offsetWidth;
      const newLeftWidth = (e.clientX / containerWidth) * 100;
      if (newLeftWidth > 20 && newLeftWidth < 80) {
        setLeftWidth(newLeftWidth);
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = 'default';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleResizerMouseDown = () => {
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
  };

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setLanguage(newLang);
    setCode(initialCode[newLang]);
  };

  const handleResetCode = () => {
    setCode(initialCode[language]);
  };

  const handleSubmit = () => {
    setShowSubmitModal(true);
    setSubmitStatus('loading');
    // 模拟提交过程
    setTimeout(() => {
      setSubmitStatus('success');
    }, 2000);
  };

  const handleRunCode = () => {
    setShowSubmitModal(true);
    setSubmitStatus('loading');
    setTimeout(() => {
      setSubmitStatus('success');
    }, 1500);
  };

  // 简单的Markdown渲染
  const renderMarkdown = (text) => {
    let html = text
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      .replace(/^- (.*$)/gim, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/\n/g, '<br/>');
    return { __html: html };
  };

  return (
    <div className={`full-code-container ${isDarkMode ? 'dark-mode' : 'light-mode'}`}>
      {/* 顶部标题栏 */}
      <div className="header-bar">
        <div className="problem-title">
          <button 
            className="back-btn"
            onClick={() => navigate(-1)}
            title="返回上一页"
          >
            ← 返回
          </button>
          <span className="problem-id">{problemData.id}.</span>
          <span className="problem-name">{problemData.title}</span>
          <span className={`difficulty-tag ${problemData.difficulty.toLowerCase()}`}>
            {problemData.difficulty}
          </span>
        </div>
        <div className="header-actions">
          <button 
            className="theme-toggle"
            onClick={() => setIsDarkMode(!isDarkMode)}
          >
            {isDarkMode ? '🌙' : '☀️'}
          </button>
        </div>
      </div>

      {/* 主内容区域 */}
      <div className="main-content">
        {/* 左侧题目描述区 */}
        <div className="left-panel" style={{ width: `${leftWidth}%` }}>
          <div className="problem-description">
            <div dangerouslySetInnerHTML={renderMarkdown(problemData.description)} />
          </div>

          {/* 相关标签折叠面板 */}
          <div className="collapse-panel">
            <div 
              className="collapse-header"
              onClick={() => setTagsExpanded(!tagsExpanded)}
            >
              <span className="collapse-icon">{tagsExpanded ? '▼' : '▶'}</span>
              <span>相关标签</span>
            </div>
            {tagsExpanded && (
              <div className="collapse-content">
                <div className="tags-container">
                  {problemData.tags.map((tag, index) => (
                    <span key={index} className="tag-item">{tag}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 相似题目折叠面板 */}
          <div className="collapse-panel">
            <div 
              className="collapse-header"
              onClick={() => setSimilarExpanded(!similarExpanded)}
            >
              <span className="collapse-icon">{similarExpanded ? '▼' : '▶'}</span>
              <span>相似题目</span>
            </div>
            {similarExpanded && (
              <div className="collapse-content">
                <ul className="similar-list">
                  {problemData.similarProblems.map((problem, index) => (
                    <li key={index} className="similar-item">{problem}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* 拖拽分割条 */}
        <div 
          className="resizer"
          ref={resizerRef}
          onMouseDown={handleResizerMouseDown}
        />

        {/* 右侧编辑器区 */}
        <div className="right-panel" style={{ width: `${100 - leftWidth}%` }}>
          {/* 编辑器工具栏 */}
          <div className="editor-toolbar">
            <select 
              className="language-select"
              value={language}
              onChange={handleLanguageChange}
            >
              <option value="go">Go</option>
              <option value="java">Java</option>
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
            </select>
            <button className="reset-btn" onClick={handleResetCode}>
              重置代码
            </button>
          </div>

          {/* 代码编辑器 */}
          <div className="code-editor">
            <div className="line-numbers">
              {code.split('\n').map((_, index) => (
                <div key={index} className="line-number">{index + 1}</div>
              ))}
            </div>
            <textarea
              className="code-textarea"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
            />
          </div>

          {/* 底部控制台 */}
          <div className="console-area">
            <div className="console-tabs">
              <button 
                className={`console-tab ${consoleTab === 'console' ? 'active' : ''}`}
                onClick={() => setConsoleTab('console')}
              >
                控制台
              </button>
            </div>
            <div className="console-content">
              {consoleTab === 'console' && (
                <div className="console-output">
                  <span className="console-prompt">{'>>>'}</span>
                  <span className="console-text">准备执行代码...</span>
                </div>
              )}
            </div>
          </div>

          {/* 底部操作按钮 */}
          <div className="action-buttons">
            <button className="run-btn" onClick={handleRunCode}>
              执行代码
            </button>
            <button className="submit-btn" onClick={handleSubmit}>
              提交
            </button>
          </div>
        </div>
      </div>

      {/* 提交状态弹窗 */}
      {showSubmitModal && (
        <div className="modal-overlay" onClick={() => setShowSubmitModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            {submitStatus === 'loading' && (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>正在处理中...</p>
              </div>
            )}
            {submitStatus === 'success' && (
              <div className="success-state">
                <div className="success-icon">✓</div>
                <h3>通过</h3>
                <p>所有测试用例通过！</p>
                <button 
                  className="close-modal-btn"
                  onClick={() => setShowSubmitModal(false)}
                >
                  关闭
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FullCodeEditor;