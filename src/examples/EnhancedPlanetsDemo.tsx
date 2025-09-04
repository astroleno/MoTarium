import React, { useRef, useState } from 'react';
import { StarryScene } from '../components/StarryScene.final';
import { BirthInfo } from '../core/astronomy/calculator';

// 增强行星效果演示
export const EnhancedPlanetsDemo: React.FC = () => {
  const [currentDemo, setCurrentDemo] = useState(0);
  
  // 不同的演示场景
  const demoScenarios = [
    {
      name: "春分日太阳系全景",
      description: "展示所有行星的增强视觉效果，包括土星光环、木星大红斑等",
      birthInfo: {
        datetime: new Date('2024-03-20T12:00:00Z'), // 春分日
        latitude: 0, // 赤道
        longitude: 0
      } as BirthInfo,
      showPlanets: true,
      showConstellations: true
    },
    {
      name: "夏至日金星水星会合",
      description: "近距离观察内行星的精美纹理和大气效果",
      birthInfo: {
        datetime: new Date('2024-06-21T12:00:00Z'), // 夏至日
        latitude: 30, // 北纬30度
        longitude: 120 // 东经120度
      } as BirthInfo,
      showPlanets: true,
      showConstellations: false
    },
    {
      name: "秋分日木土近距会合",
      description: "展示气态巨行星的条纹纹理和光环系统",
      birthInfo: {
        datetime: new Date('2024-09-22T18:00:00Z'), // 秋分日
        latitude: 45, // 北纬45度
        longitude: -75 // 西经75度
      } as BirthInfo,
      showPlanets: true,
      showConstellations: true
    },
    {
      name: "冬至日火星冲日",
      description: "火星最佳观测时机，展示红色星球的地形特征",
      birthInfo: {
        datetime: new Date('2024-12-21T00:00:00Z'), // 冬至日
        latitude: -30, // 南纬30度
        longitude: 150 // 东经150度
      } as BirthInfo,
      showPlanets: true,
      showConstellations: true
    }
  ];

  const currentScenario = demoScenarios[currentDemo];

  const switchDemo = (index: number) => {
    setCurrentDemo(index);
  };

  const nextDemo = () => {
    setCurrentDemo((prev) => (prev + 1) % demoScenarios.length);
  };

  const prevDemo = () => {
    setCurrentDemo((prev) => (prev - 1 + demoScenarios.length) % demoScenarios.length);
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', background: '#000' }}>
      {/* 增强的星空场景 */}
      <StarryScene
        birthInfo={currentScenario.birthInfo}
        showConstellations={currentScenario.showConstellations}
        showMansions={false}
        showPlanets={currentScenario.showPlanets}
        viewMode="equatorial"
      />

      {/* 演示控制面板 */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.9)',
        color: 'white',
        padding: '25px',
        borderRadius: '15px',
        maxWidth: '400px',
        backdropFilter: 'blur(10px)',
        border: '2px solid rgba(255, 255, 255, 0.2)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        <h2 style={{ 
          margin: '0 0 15px 0', 
          color: '#4CAF50',
          textShadow: '0 0 10px rgba(76, 175, 80, 0.5)'
        }}>
          🌟 增强行星系统演示
        </h2>
        
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ 
            margin: '0 0 10px 0', 
            fontSize: '18px',
            color: '#FFC107'
          }}>
            场景 {currentDemo + 1}: {currentScenario.name}
          </h3>
          <p style={{ 
            margin: '0 0 15px 0', 
            fontSize: '14px', 
            lineHeight: '1.4',
            color: '#E0E0E0'
          }}>
            {currentScenario.description}
          </p>
          
          <div style={{ fontSize: '12px', color: '#999' }}>
            <div>📅 时间: {currentScenario.birthInfo.datetime.toLocaleString()}</div>
            <div>📍 位置: {currentScenario.birthInfo.latitude}°, {currentScenario.birthInfo.longitude}°</div>
          </div>
        </div>

        {/* 场景切换按钮 */}
        <div style={{ 
          display: 'flex', 
          gap: '10px', 
          marginBottom: '20px',
          justifyContent: 'center'
        }}>
          <button
            onClick={prevDemo}
            style={{
              padding: '8px 15px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = '#1976D2'}
            onMouseOut={(e) => e.target.style.backgroundColor = '#2196F3'}
          >
            ← 上一个
          </button>
          
          <button
            onClick={nextDemo}
            style={{
              padding: '8px 15px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = '#1976D2'}
            onMouseOut={(e) => e.target.style.backgroundColor = '#2196F3'}
          >
            下一个 →
          </button>
        </div>

        {/* 快速切换选项 */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ marginBottom: '10px', fontSize: '14px', color: '#FFC107' }}>
            🎯 快速切换场景:
          </div>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr 1fr', 
            gap: '8px' 
          }}>
            {demoScenarios.map((scenario, index) => (
              <button
                key={index}
                onClick={() => switchDemo(index)}
                style={{
                  padding: '8px 12px',
                  backgroundColor: currentDemo === index ? '#4CAF50' : '#444',
                  color: 'white',
                  border: currentDemo === index ? '2px solid #81C784' : '1px solid #666',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  textAlign: 'left',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  if (currentDemo !== index) {
                    e.target.style.backgroundColor = '#555';
                  }
                }}
                onMouseOut={(e) => {
                  if (currentDemo !== index) {
                    e.target.style.backgroundColor = '#444';
                  }
                }}
              >
                {scenario.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* 特效说明 */}
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.2)',
          paddingTop: '15px',
          fontSize: '12px',
          lineHeight: '1.4'
        }}>
          <div style={{ color: '#4CAF50', marginBottom: '8px' }}>
            ✨ <strong>增强特效包括:</strong>
          </div>
          <div style={{ color: '#E0E0E0' }}>
            • 🌞 太阳: 动态火焰纹理 + 边缘光晕<br/>
            • 🌙 月球: 逼真陨石坑表面纹理<br/>
            • 🔴 火星: 极地冰盖 + 地形特征<br/>
            • 🟤 木星: 大气条纹 + 大红斑<br/>
            • 🟡 土星: 精美光环系统<br/>
            • ⚡ 所有行星: 自转动画 + 程序化纹理
          </div>
        </div>
      </div>

      {/* 使用提示 */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '15px',
        borderRadius: '10px',
        fontSize: '12px',
        maxWidth: '250px'
      }}>
        <div style={{ color: '#FFC107', marginBottom: '8px' }}>
          🎮 <strong>操作提示:</strong>
        </div>
        <div style={{ color: '#E0E0E0', lineHeight: '1.4' }}>
          • 鼠标拖拽: 旋转视角<br/>
          • 滚轮: 缩放距离<br/>
          • 左侧面板: 切换演示场景<br/>
          • 观察行星细节和动画效果
        </div>
      </div>

      {/* 性能指示器 */}
      <div style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        background: 'rgba(0, 0, 0, 0.7)',
        color: 'white',
        padding: '10px',
        borderRadius: '8px',
        fontSize: '11px',
        fontFamily: 'monospace'
      }}>
        <div style={{ color: '#4CAF50' }}>📊 增强渲染模式</div>
        <div>高精度纹理 + 动态着色器</div>
      </div>
    </div>
  );
};

export default EnhancedPlanetsDemo;