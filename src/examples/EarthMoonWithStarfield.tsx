import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { StarfieldBackground, StarfieldBackgroundRef } from '../components/StarfieldBackground';
import { 
  EarthMoonSystemState, 
  CameraPreset, 
  StarfieldAdaptationConfig 
} from '../types/EarthMoonIntegration';

// 地月合照系统示例组件
export const EarthMoonWithStarfield: React.FC = () => {
  const starfieldRef = useRef<StarfieldBackgroundRef>(null);
  
  // 地月系统状态
  const [systemState, setSystemState] = useState<EarthMoonSystemState>({
    earth: {
      position: new THREE.Vector3(0, 0, 0),
      rotation: new THREE.Euler(0, 0, 0),
      scale: 1
    },
    moon: {
      position: new THREE.Vector3(384, 0, 0), // 地月距离约38.4万公里
      rotation: new THREE.Euler(0, 0, 0),
      scale: 0.27, // 月球相对地球的大小比例
      phase: 0.5 // 上弦月
    },
    camera: {
      position: new THREE.Vector3(0, 0, 600),
      target: new THREE.Vector3(192, 0, 0) // 地月中点
    },
    lighting: {
      sunDirection: new THREE.Vector3(1, 0, 0),
      ambientIntensity: 0.1,
      directionalIntensity: 1.0
    }
  });

  // 星空适配配置
  const [adaptationConfig, setAdaptationConfig] = useState<StarfieldAdaptationConfig>({
    backgroundOpacity: 0.8,
    atmosphereGradient: true,
    horizonLevel: 0,
    rotationSpeed: 0.0001,
    brightnessFactor: 1.0,
    showMilkyWay: true
  });

  // 相机预设
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('wide-angle');

  // 出生信息（示例）
  const birthInfo = {
    datetime: new Date('2024-03-20T12:00:00Z'), // 春分日
    latitude: 39.9042, // 北京纬度
    longitude: 116.4074 // 北京经度
  };

  // 显示选项
  const displayOptions = {
    showConstellations: true,
    showPlanets: true,
    showMansions: false
  };

  // 处理相机预设切换
  const handleCameraPresetChange = (preset: CameraPreset) => {
    setCameraPreset(preset);
    starfieldRef.current?.switchCameraPreset(preset);
  };

  // 调整星空亮度
  const handleBrightnessChange = (brightness: number) => {
    setAdaptationConfig(prev => ({
      ...prev,
      brightnessFactor: brightness
    }));
    starfieldRef.current?.adjustStarfieldBrightness(brightness);
  };

  // 获取最佳拍摄位置
  const getOptimalPhotoPosition = () => {
    if (!starfieldRef.current) return;
    
    const optimalPos = starfieldRef.current.getOptimalCameraPosition(
      systemState.earth.position,
      systemState.moon.position
    );
    
    // 更新系统状态
    setSystemState(prev => ({
      ...prev,
      camera: {
        position: optimalPos.position,
        target: optimalPos.lookAt
      }
    }));
    
    console.log('最佳拍摄位置:', optimalPos);
  };

  // 星空场景准备回调
  const handleStarfieldReady = (scene: THREE.Scene) => {
    console.log('星空背景场景已准备就绪:', scene);
    
    // 可以在这里添加地球和月球模型到场景中
    // addEarthAndMoonToScene(scene);
  };

  // 相机变化回调
  const handleCameraChange = (camera: THREE.Camera) => {
    console.log('相机位置已更新:', camera.position);
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* 星空背景层 */}
      <StarfieldBackground
        ref={starfieldRef}
        systemState={systemState}
        adaptationConfig={adaptationConfig}
        cameraPreset={cameraPreset}
        birthInfo={birthInfo}
        displayOptions={displayOptions}
        onStarfieldReady={handleStarfieldReady}
        onCameraChange={handleCameraChange}
      />

      {/* 控制面板 */}
      <div style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '20px',
        borderRadius: '10px',
        minWidth: '300px',
        zIndex: 1000
      }}>
        <h3 style={{ margin: '0 0 15px 0' }}>🌍 地月合照控制面板</h3>
        
        {/* 相机预设选择 */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>📷 相机预设:</label>
          <select 
            value={cameraPreset} 
            onChange={(e) => handleCameraPresetChange(e.target.value as CameraPreset)}
            style={{ 
              width: '100%', 
              padding: '5px', 
              borderRadius: '5px',
              backgroundColor: '#333',
              color: 'white',
              border: '1px solid #555'
            }}
          >
            <option value="wide-angle">广角全景</option>
            <option value="earth-orbit">地球轨道</option>
            <option value="moon-orbit">月球轨道</option>
            <option value="lagrange-point">拉格朗日点</option>
            <option value="earth-surface">地面仰望</option>
            <option value="lunar-surface">月面俯瞰</option>
          </select>
        </div>

        {/* 星空亮度调节 */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>
            ✨ 星空亮度: {adaptationConfig.brightnessFactor.toFixed(1)}
          </label>
          <input
            type="range"
            min="0.3"
            max="2.0"
            step="0.1"
            value={adaptationConfig.brightnessFactor}
            onChange={(e) => handleBrightnessChange(parseFloat(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        {/* 背景透明度调节 */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>
            🌌 背景透明度: {adaptationConfig.backgroundOpacity.toFixed(1)}
          </label>
          <input
            type="range"
            min="0.2"
            max="1.0"
            step="0.1"
            value={adaptationConfig.backgroundOpacity}
            onChange={(e) => {
              const newOpacity = parseFloat(e.target.value);
              setAdaptationConfig(prev => ({
                ...prev,
                backgroundOpacity: newOpacity
              }));
              starfieldRef.current?.updateAdaptation({ backgroundOpacity: newOpacity });
            }}
            style={{ width: '100%' }}
          />
        </div>

        {/* 大气层渐变开关 */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              type="checkbox"
              checked={adaptationConfig.atmosphereGradient}
              onChange={(e) => {
                setAdaptationConfig(prev => ({
                  ...prev,
                  atmosphereGradient: e.target.checked
                }));
              }}
            />
            🌅 大气层渐变效果
          </label>
        </div>

        {/* 最佳拍摄位置按钮 */}
        <button
          onClick={getOptimalPhotoPosition}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          📸 获取最佳拍摄位置
        </button>

        {/* 性能信息显示 */}
        <div style={{ 
          marginTop: '15px', 
          padding: '10px', 
          backgroundColor: 'rgba(255,255,255,0.1)', 
          borderRadius: '5px',
          fontSize: '12px'
        }}>
          <div>🎯 性能信息:</div>
          <div>FPS: {starfieldRef.current?.getPerformanceInfo().fps.toFixed(1) || '--'}</div>
          <div>LOD: {starfieldRef.current?.getPerformanceInfo().lodLevel || '--'}</div>
          <div>可见星数: {starfieldRef.current?.getPerformanceInfo().visibleStars || '--'}</div>
        </div>
      </div>

      {/* 使用说明 */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.7)',
        color: 'white',
        padding: '15px',
        borderRadius: '8px',
        maxWidth: '300px',
        fontSize: '12px',
        zIndex: 1000
      }}>
        <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>💡 使用说明:</div>
        <div>• 鼠标拖拽旋转视角</div>
        <div>• 滚轮缩放距离</div>
        <div>• 右侧面板调节星空效果</div>
        <div>• "最佳拍摄位置" 自动调整相机</div>
      </div>
    </div>
  );
};

export default EarthMoonWithStarfield;