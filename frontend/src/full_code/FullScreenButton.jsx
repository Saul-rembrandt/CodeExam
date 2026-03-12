import React from 'react';
import { useNavigate } from 'react-router-dom';
import './FullScreenButton.css';

const FullScreenButton = () => {
  const navigate = useNavigate();

  const handleGoFullScreen = () => {
    // 跳转到全屏代码编辑页面
    navigate('/fullscreen-code');
  };

  return (
    <button 
      className="fullscreen-btn"
      onClick={handleGoFullScreen}
      title="进入全屏代码编辑模式"
    >
      <span className="fullscreen-icon">⛶</span>
      <span>全屏编辑</span>
    </button>
  );
};

export default FullScreenButton;