# 🌟 星空集成使用示例与最佳实践

## 📚 概述

本文档提供了MoTarium星空背景组件的实际使用示例和最佳实践指南。通过这些示例，开发者可以快速掌握如何在不同场景下集成和优化星空背景效果。

## 🚀 快速入门示例

### 基础集成

```typescript
// BasicStarfieldExample.tsx
import React, { useRef, useEffect } from 'react';
import { StarfieldBackground, StarfieldBackgroundRef } from '../components/StarfieldBackground';
import { EarthMoonSystemState, DEFAULT_STARFIELD_CONFIG } from '../types/EarthMoonIntegration';

export const BasicStarfieldExample: React.FC = () => {
  const starfieldRef = useRef<StarfieldBackgroundRef>(null);
  
  // 基础地月系统状态
  const systemState: EarthMoonSystemState = {
    earth: {
      position: new THREE.Vector3(0, 0, 0),
      rotation: new THREE.Euler(0, 0, 0.408), // 地轴倾斜23.4度
      scale: 1
    },
    moon: {
      position: new THREE.Vector3(384, 0, 0),
      rotation: new THREE.Euler(0, 0, 0),
      scale: 0.273,
      phase: 0.5
    },
    camera: {
      position: new THREE.Vector3(0, 0, 600),
      target: new THREE.Vector3(192, 0, 0)
    },
    lighting: {
      sunDirection: new THREE.Vector3(1, 0, 0),
      ambientIntensity: 0.1,
      directionalIntensity: 1.0
    }
  };

  // 基础出生信息
  const birthInfo = {
    datetime: new Date('2024-03-20T12:00:00Z'), // 春分点
    latitude: 39.9042,  // 北京
    longitude: 116.4074
  };

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <StarfieldBackground
        ref={starfieldRef}
        systemState={systemState}
        adaptationConfig={DEFAULT_STARFIELD_CONFIG}
        cameraPreset="wide-angle"
        birthInfo={birthInfo}
        displayOptions={{
          showConstellations: true,
          showPlanets: true,
          showMansions: false
        }}
        onStarfieldReady={(scene) => {
          console.log('星空背景已准备就绪');
        }}
      />
    </div>
  );
};
```

## 🎯 高级应用示例

### 1. 智能地月合照系统

```typescript
// SmartEarthMoonPhoto.tsx
import React, { useRef, useState, useCallback } from 'react';
import { StarfieldBackgroundRef } from '../components/StarfieldBackground';

interface PhotoSession {
  id: string;
  timestamp: Date;
  cameraPreset: CameraPreset;
  systemState: EarthMoonSystemState;
  quality: 'low' | 'medium' | 'high';
}

export const SmartEarthMoonPhoto: React.FC = () => {
  const starfieldRef = useRef<StarfieldBackgroundRef>(null);
  const [photoSessions, setPhotoSessions] = useState<PhotoSession[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);

  // 智能拍摄位置计算
  const calculateSmartPhotoPositions = useCallback(() => {
    if (!starfieldRef.current) return [];

    const earthPos = new THREE.Vector3(0, 0, 0);
    const moonPos = new THREE.Vector3(384, 0, 0);
    
    // 计算多个最佳拍摄角度
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    const optimalPositions = angles.map(angle => {
      const radAngle = (angle * Math.PI) / 180;
      const rotatedMoonPos = moonPos.clone().applyAxisAngle(
        new THREE.Vector3(0, 1, 0), 
        radAngle
      );
      
      return starfieldRef.current?.getOptimalCameraPosition(earthPos, rotatedMoonPos);
    }).filter(Boolean);

    return optimalPositions;
  }, []);

  // 自动拍摄序列
  const startPhotoSequence = useCallback(async () => {
    setIsCapturing(true);
    
    const positions = calculateSmartPhotoPositions();
    const presets: CameraPreset[] = ['wide-angle', 'earth-orbit', 'lunar-surface'];
    
    for (let i = 0; i < positions.length; i++) {
      const position = positions[i];
      const preset = presets[i % presets.length];
      
      // 更新系统状态
      starfieldRef.current?.updateSystemState({
        camera: {
          position: position.position,
          target: position.lookAt
        }
      });
      
      // 切换相机预设
      starfieldRef.current?.switchCameraPreset(preset);
      
      // 等待相机移动完成
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // 创建拍摄记录
      const photoSession: PhotoSession = {
        id: `photo_${Date.now()}_${i}`,
        timestamp: new Date(),
        cameraPreset: preset,
        systemState: getCurrentSystemState(), // 获取当前状态的函数
        quality: determinePhotoQuality() // 根据性能确定质量
      };
      
      setPhotoSessions(prev => [...prev, photoSession]);
      
      console.log(`拍摄完成: ${photoSession.id} - ${preset}`);
    }
    
    setIsCapturing(false);
  }, []);

  // 根据性能确定拍摄质量
  const determinePhotoQuality = (): 'low' | 'medium' | 'high' => {
    const perfInfo = starfieldRef.current?.getPerformanceInfo();
    
    if (!perfInfo) return 'medium';
    
    if (perfInfo.fps >= 50) return 'high';
    if (perfInfo.fps >= 30) return 'medium';
    return 'low';
  };

  // 应用拍摄质量设置
  const applyQualitySettings = (quality: 'low' | 'medium' | 'high') => {
    const qualityConfigs = {
      low: {
        backgroundOpacity: 0.5,
        atmosphereGradient: false,
        brightnessFactor: 0.7,
        showMilkyWay: false
      },
      medium: {
        backgroundOpacity: 0.8,
        atmosphereGradient: true,
        brightnessFactor: 1.0,
        showMilkyWay: false
      },
      high: {
        backgroundOpacity: 1.0,
        atmosphereGradient: true,
        brightnessFactor: 1.3,
        showMilkyWay: true
      }
    };
    
    starfieldRef.current?.updateAdaptation(qualityConfigs[quality]);
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      {/* 星空背景 */}
      <StarfieldBackground
        ref={starfieldRef}
        systemState={systemState}
        adaptationConfig={DEFAULT_STARFIELD_CONFIG}
        cameraPreset="wide-angle"
        birthInfo={birthInfo}
        displayOptions={{ showPlanets: true, showConstellations: true }}
      />

      {/* 拍摄控制面板 */}
      <div style={{
        position: 'absolute',
        top: 20,
        left: 20,
        background: 'rgba(0,0,0,0.8)',
        color: 'white',
        padding: '20px',
        borderRadius: '10px',
        minWidth: '300px'
      }}>
        <h3>📸 智能拍摄系统</h3>
        
        <button
          onClick={startPhotoSequence}
          disabled={isCapturing}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: isCapturing ? '#666' : '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: isCapturing ? 'not-allowed' : 'pointer',
            marginBottom: '15px'
          }}
        >
          {isCapturing ? '拍摄中...' : '开始智能拍摄'}
        </button>

        <div>
          <h4>拍摄记录 ({photoSessions.length})</h4>
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {photoSessions.map(session => (
              <div key={session.id} style={{
                padding: '8px',
                border: '1px solid #444',
                borderRadius: '4px',
                marginBottom: '8px',
                fontSize: '12px'
              }}>
                <div><strong>{session.cameraPreset}</strong></div>
                <div>质量: {session.quality}</div>
                <div>{session.timestamp.toLocaleTimeString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
```

### 2. 实时天体追踪展示

```typescript
// RealTimeAstronomyTracker.tsx
import React, { useRef, useEffect, useState } from 'react';
import { AstronomyCalculator } from '../core/astronomy/calculator';

export const RealTimeAstronomyTracker: React.FC = () => {
  const starfieldRef = useRef<StarfieldBackgroundRef>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [trackingData, setTrackingData] = useState<any>(null);
  const [isTracking, setIsTracking] = useState(false);

  // 实时更新系统
  useEffect(() => {
    if (!isTracking) return;

    const updateInterval = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      
      // 计算实时天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialData = calculator.calculateCelestialPositions(now);
      
      setTrackingData({
        timestamp: now,
        celestialBodies: celestialData,
        moonPhase: calculateMoonPhase(now),
        sunPosition: calculateSunPosition(now)
      });
      
      // 更新地月位置
      updateEarthMoonPositions(celestialData);
      
    }, 60000); // 每分钟更新

    return () => clearInterval(updateInterval);
  }, [isTracking]);

  const updateEarthMoonPositions = (celestialData: any[]) => {
    const earthData = celestialData.find(body => body.name === 'earth');
    const moonData = celestialData.find(body => body.name === 'moon');
    
    if (earthData && moonData && starfieldRef.current) {
      const earthPos = CoordinateConverter.equatorialToThreeJS({
        ra: earthData.equatorial.ra,
        dec: earthData.equatorial.dec,
        distance: 0
      });
      
      const moonPos = CoordinateConverter.equatorialToThreeJS({
        ra: moonData.equatorial.ra,
        dec: moonData.equatorial.dec,
        distance: 384
      });
      
      starfieldRef.current.updateSystemState({
        earth: {
          position: earthPos,
          rotation: new THREE.Euler(0, currentTime.getTime() * 0.000001, 0.408),
          scale: 1
        },
        moon: {
          position: moonPos,
          rotation: new THREE.Euler(),
          scale: 0.273,
          phase: trackingData?.moonPhase || 0.5
        }
      });
    }
  };

  const toggleTracking = () => {
    setIsTracking(!isTracking);
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <StarfieldBackground
        ref={starfieldRef}
        systemState={systemState}
        adaptationConfig={DEFAULT_STARFIELD_CONFIG}
        cameraPreset="wide-angle"
        birthInfo={birthInfo}
        displayOptions={{ showPlanets: true, showConstellations: true }}
      />

      {/* 实时数据面板 */}
      <div style={{
        position: 'absolute',
        top: 20,
        right: 20,
        background: 'rgba(0,0,0,0.85)',
        color: 'white',
        padding: '20px',
        borderRadius: '10px',
        minWidth: '280px',
        fontFamily: 'monospace'
      }}>
        <h3>🔭 实时天体追踪</h3>
        
        <button
          onClick={toggleTracking}
          style={{
            width: '100%',
            padding: '8px',
            backgroundColor: isTracking ? '#f44336' : '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            marginBottom: '15px'
          }}
        >
          {isTracking ? '停止追踪' : '开始追踪'}
        </button>

        <div style={{ fontSize: '12px', lineHeight: '1.4' }}>
          <div><strong>当前时间:</strong></div>
          <div>{currentTime.toLocaleString()}</div>
          
          {trackingData && (
            <>
              <div style={{ marginTop: '10px' }}>
                <strong>月相:</strong> {(trackingData.moonPhase * 100).toFixed(1)}%
              </div>
              
              <div style={{ marginTop: '10px' }}>
                <strong>可见行星:</strong>
              </div>
              {trackingData.celestialBodies
                .filter((body: any) => ['venus', 'mars', 'jupiter', 'saturn'].includes(body.name))
                .map((planet: any) => (
                  <div key={planet.name} style={{ marginLeft: '10px' }}>
                    {planet.name}: {planet.equatorial.ra.toFixed(1)}°, {planet.equatorial.dec.toFixed(1)}°
                  </div>
                ))}
            </>
          )}
          
          <div style={{ marginTop: '15px', borderTop: '1px solid #444', paddingTop: '10px' }}>
            <strong>性能信息:</strong>
            <div>FPS: {starfieldRef.current?.getPerformanceInfo().fps.toFixed(1) || '--'}</div>
            <div>LOD: {starfieldRef.current?.getPerformanceInfo().lodLevel || '--'}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
```

### 3. 响应式多设备适配

```typescript
// ResponsiveStarfield.tsx
import React, { useRef, useEffect, useState } from 'react';

interface DeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isHighDPI: boolean;
  screenWidth: number;
  screenHeight: number;
  memoryLimit: number;
}

export const ResponsiveStarfield: React.FC = () => {
  const starfieldRef = useRef<StarfieldBackgroundRef>(null);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>({
    isMobile: false,
    isTablet: false,
    isHighDPI: false,
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    memoryLimit: 0
  });

  // 检测设备信息
  useEffect(() => {
    const detectDevice = (): DeviceInfo => {
      const userAgent = navigator.userAgent;
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
      const isTablet = /iPad|Android/i.test(userAgent) && window.innerWidth >= 768;
      const isHighDPI = window.devicePixelRatio > 1.5;
      
      // 尝试获取内存信息
      const memoryInfo = (performance as any).memory;
      const memoryLimit = memoryInfo ? memoryInfo.jsHeapSizeLimit / (1024 * 1024) : 0;

      return {
        isMobile,
        isTablet,
        isHighDPI,
        screenWidth: window.innerWidth,
        screenHeight: window.innerHeight,
        memoryLimit
      };
    };

    setDeviceInfo(detectDevice());
    
    // 监听窗口大小变化
    const handleResize = () => {
      setDeviceInfo(prev => ({
        ...prev,
        screenWidth: window.innerWidth,
        screenHeight: window.innerHeight
      }));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 根据设备信息生成优化配置
  const getOptimizedConfig = (): StarfieldAdaptationConfig => {
    let config = { ...DEFAULT_STARFIELD_CONFIG };
    
    // 移动端优化
    if (deviceInfo.isMobile) {
      config = {
        ...config,
        backgroundOpacity: 0.6,
        atmosphereGradient: false,
        brightnessFactor: 0.8,
        showMilkyWay: false,
        rotationSpeed: 0 // 禁用旋转节省性能
      };
    }
    
    // 平板优化
    if (deviceInfo.isTablet) {
      config = {
        ...config,
        backgroundOpacity: 0.8,
        atmosphereGradient: true,
        brightnessFactor: 1.0,
        showMilkyWay: deviceInfo.memoryLimit > 1024 // 内存充足时显示银河
      };
    }
    
    // 高分屏优化
    if (deviceInfo.isHighDPI && deviceInfo.isMobile) {
      config.backgroundOpacity *= 0.8;
      config.brightnessFactor *= 0.9;
    }
    
    // 小屏幕优化
    if (deviceInfo.screenWidth < 480) {
      config.backgroundOpacity *= 0.7;
      config.atmosphereGradient = false;
    }
    
    // 内存限制优化
    if (deviceInfo.memoryLimit > 0 && deviceInfo.memoryLimit < 512) {
      config.backgroundOpacity *= 0.6;
      config.showMilkyWay = false;
    }
    
    return config;
  };

  // 获取适合的相机预设
  const getOptimalCameraPreset = (): CameraPreset => {
    if (deviceInfo.isMobile) {
      return deviceInfo.screenWidth < 480 ? 'earth-orbit' : 'wide-angle';
    }
    
    if (deviceInfo.isTablet) {
      return 'wide-angle';
    }
    
    // 桌面端默认使用广角
    return 'wide-angle';
  };

  // 动态调整配置
  useEffect(() => {
    if (!starfieldRef.current) return;

    const optimizedConfig = getOptimizedConfig();
    const optimalPreset = getOptimalCameraPreset();
    
    starfieldRef.current.updateAdaptation(optimizedConfig);
    starfieldRef.current.switchCameraPreset(optimalPreset);
    
    console.log('设备适配:', {
      device: deviceInfo,
      config: optimizedConfig,
      preset: optimalPreset
    });
  }, [deviceInfo]);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <StarfieldBackground
        ref={starfieldRef}
        systemState={systemState}
        adaptationConfig={getOptimizedConfig()}
        cameraPreset={getOptimalCameraPreset()}
        birthInfo={birthInfo}
        displayOptions={{ 
          showPlanets: !deviceInfo.isMobile, // 移动端隐藏行星提升性能
          showConstellations: true,
          showMansions: false 
        }}
      />

      {/* 设备信息显示 (开发模式) */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{
          position: 'absolute',
          bottom: 20,
          right: 20,
          background: 'rgba(0,0,0,0.8)',
          color: 'white',
          padding: '15px',
          borderRadius: '8px',
          fontSize: '11px',
          fontFamily: 'monospace'
        }}>
          <div><strong>设备信息:</strong></div>
          <div>类型: {deviceInfo.isMobile ? '移动端' : deviceInfo.isTablet ? '平板' : '桌面'}</div>
          <div>屏幕: {deviceInfo.screenWidth}x{deviceInfo.screenHeight}</div>
          <div>DPR: {window.devicePixelRatio.toFixed(1)}</div>
          <div>内存: {deviceInfo.memoryLimit.toFixed(0)}MB</div>
          <div>性能: {starfieldRef.current?.getPerformanceInfo().fps.toFixed(1) || '--'} FPS</div>
        </div>
      )}
    </div>
  );
};
```

## 💡 最佳实践指南

### 1. 性能优化最佳实践

```typescript
// PerformanceOptimizationGuide.tsx

// ✅ 推荐做法
const OptimalConfiguration = () => {
  // 1. 根据设备分级配置
  const getPerformanceConfig = () => {
    const benchmark = runSimplePerformanceBenchmark();
    
    if (benchmark.score > 80) {
      return HIGH_PERFORMANCE_CONFIG;
    } else if (benchmark.score > 50) {
      return MEDIUM_PERFORMANCE_CONFIG;
    } else {
      return LOW_PERFORMANCE_CONFIG;
    }
  };
  
  // 2. 使用性能监控
  const setupPerformanceMonitoring = () => {
    const monitor = setInterval(() => {
      const perfInfo = starfieldRef.current?.getPerformanceInfo();
      
      if (perfInfo && perfInfo.fps < 25) {
        // 自动降级
        starfieldRef.current?.updateAdaptation({
          backgroundOpacity: 0.5,
          atmosphereGradient: false
        });
      }
    }, 3000);
    
    return () => clearInterval(monitor);
  };
  
  // 3. 预加载和缓存
  const preloadResources = async () => {
    // 预加载星星纹理
    const textureLoader = new THREE.TextureLoader();
    await textureLoader.loadAsync('/textures/star-sprite.png');
    
    // 预计算天体位置
    const calculator = new AstronomyCalculator(birthInfo);
    const positions = calculator.calculateCelestialPositions(new Date());
    
    return { positions };
  };
};

// ❌ 避免的做法
const AvoidablePatterns = () => {
  // 1. 不要在渲染循环中创建新对象
  const badRenderLoop = () => {
    requestAnimationFrame(() => {
      // ❌ 每帧都创建新的Vector3
      const newPosition = new THREE.Vector3(Math.random(), 0, 0);
      
      // ✅ 应该复用对象
      tempVector.set(Math.random(), 0, 0);
    });
  };
  
  // 2. 不要频繁更新系统状态
  const badSystemUpdate = () => {
    setInterval(() => {
      // ❌ 每秒都更新完整状态
      starfieldRef.current?.updateSystemState(fullSystemState);
    }, 1000);
    
    // ✅ 只更新必要的部分
    starfieldRef.current?.updateSystemState({
      camera: { position: newCameraPosition }
    });
  };
};
```

### 2. 内存管理最佳实践

```typescript
// MemoryManagement.tsx

class StarfieldMemoryManager {
  private geometryPool: THREE.BufferGeometry[] = [];
  private materialPool: THREE.Material[] = [];
  private textureCache: Map<string, THREE.Texture> = new Map();
  
  // 对象池管理
  getGeometry(): THREE.BufferGeometry {
    return this.geometryPool.pop() || new THREE.BufferGeometry();
  }
  
  returnGeometry(geometry: THREE.BufferGeometry) {
    // 清理属性
    Object.keys(geometry.attributes).forEach(key => {
      geometry.deleteAttribute(key);
    });
    
    this.geometryPool.push(geometry);
  }
  
  // 纹理缓存
  getCachedTexture(url: string): Promise<THREE.Texture> {
    if (this.textureCache.has(url)) {
      return Promise.resolve(this.textureCache.get(url)!);
    }
    
    const loader = new THREE.TextureLoader();
    return loader.loadAsync(url).then(texture => {
      this.textureCache.set(url, texture);
      return texture;
    });
  }
  
  // 内存清理
  cleanup() {
    // 清理几何体池
    this.geometryPool.forEach(geometry => geometry.dispose());
    this.geometryPool = [];
    
    // 清理材质池
    this.materialPool.forEach(material => material.dispose());
    this.materialPool = [];
    
    // 清理纹理缓存
    this.textureCache.forEach(texture => texture.dispose());
    this.textureCache.clear();
  }
}

// 使用示例
const memoryManager = new StarfieldMemoryManager();

// 在组件卸载时清理
useEffect(() => {
  return () => {
    memoryManager.cleanup();
  };
}, []);
```

### 3. 错误处理最佳实践

```typescript
// ErrorHandling.tsx

const RobustStarfieldComponent = () => {
  const [error, setError] = useState<string | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  
  // WebGL支持检测
  const checkWebGLSupport = (): boolean => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      
      if (!gl) {
        throw new Error('WebGL not supported');
      }
      
      // 检查关键扩展
      const requiredExtensions = ['OES_element_index_uint', 'ANGLE_instanced_arrays'];
      for (const ext of requiredExtensions) {
        if (!gl.getExtension(ext)) {
          console.warn(`WebGL extension ${ext} not supported`);
        }
      }
      
      return true;
    } catch (e) {
      setError('您的浏览器不支持WebGL，将使用简化模式');
      setFallbackMode(true);
      return false;
    }
  };
  
  // 错误边界
  const handleStarfieldError = (error: Error) => {
    console.error('StarfieldBackground Error:', error);
    
    if (error.message.includes('WebGL')) {
      setError('WebGL渲染错误，切换到兼容模式');
      setFallbackMode(true);
    } else if (error.message.includes('memory')) {
      setError('内存不足，降低渲染质量');
      starfieldRef.current?.updateAdaptation({
        backgroundOpacity: 0.5,
        showMilkyWay: false
      });
    } else {
      setError('渲染组件遇到问题，请刷新页面');
    }
  };
  
  // 回退模式组件
  const FallbackStarfield = () => (
    <div style={{
      width: '100%',
      height: '100%',
      background: 'linear-gradient(to bottom, #000011 0%, #000033 100%)',
      position: 'relative'
    }}>
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        color: 'white',
        textAlign: 'center'
      }}>
        <h3>⭐ 简化星空模式</h3>
        <p>使用CSS渐变背景替代WebGL渲染</p>
      </div>
      
      {/* CSS动画星星 */}
      {Array.from({ length: 50 }).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: '2px',
            height: '2px',
            backgroundColor: 'white',
            borderRadius: '50%',
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animation: `twinkle ${2 + Math.random() * 3}s infinite`
          }}
        />
      ))}
      
      <style>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
  
  useEffect(() => {
    checkWebGLSupport();
  }, []);
  
  if (fallbackMode) {
    return <FallbackStarfield />;
  }
  
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <StarfieldBackground
        ref={starfieldRef}
        systemState={systemState}
        adaptationConfig={DEFAULT_STARFIELD_CONFIG}
        cameraPreset="wide-angle"
        birthInfo={birthInfo}
        displayOptions={{ showPlanets: true }}
        onStarfieldReady={() => setError(null)}
      />
      
      {error && (
        <div style={{
          position: 'absolute',
          top: 20,
          left: 20,
          background: 'rgba(255, 152, 0, 0.9)',
          color: 'white',
          padding: '15px',
          borderRadius: '8px',
          maxWidth: '300px'
        }}>
          <strong>⚠️ 注意:</strong> {error}
        </div>
      )}
    </div>
  );
};
```

### 4. 性能基准测试

```typescript
// PerformanceBenchmark.tsx

interface BenchmarkResult {
  score: number;
  details: {
    webglSupport: boolean;
    maxTextureSize: number;
    maxVertexUniforms: number;
    extensions: string[];
    renderTime: number;
    memoryUsage: number;
  };
}

export const runStarfieldBenchmark = async (): Promise<BenchmarkResult> => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const gl = canvas.getContext('webgl');
  
  if (!gl) {
    return {
      score: 0,
      details: {
        webglSupport: false,
        maxTextureSize: 0,
        maxVertexUniforms: 0,
        extensions: [],
        renderTime: 0,
        memoryUsage: 0
      }
    };
  }
  
  // WebGL能力测试
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const maxVertexUniforms = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS);
  const extensions = gl.getSupportedExtensions() || [];
  
  // 渲染性能测试
  const startTime = performance.now();
  
  // 创建测试几何体
  const positions = new Float32Array(10000 * 3);
  for (let i = 0; i < positions.length; i++) {
    positions[i] = (Math.random() - 0.5) * 2;
  }
  
  // 创建并绑定缓冲区
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
  
  // 简单渲染测试
  for (let i = 0; i < 100; i++) {
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, 10000);
  }
  
  const renderTime = performance.now() - startTime;
  
  // 内存使用评估
  const memoryInfo = (performance as any).memory;
  const memoryUsage = memoryInfo ? memoryInfo.usedJSHeapSize / (1024 * 1024) : 0;
  
  // 计算综合得分
  let score = 0;
  
  // 基础WebGL支持 (40分)
  score += 40;
  
  // 纹理能力 (20分)
  score += Math.min(20, (maxTextureSize / 4096) * 20);
  
  // 顶点处理能力 (20分)
  score += Math.min(20, (maxVertexUniforms / 256) * 20);
  
  // 扩展支持 (10分)
  score += Math.min(10, (extensions.length / 30) * 10);
  
  // 渲染性能 (10分)
  const performanceScore = Math.max(0, 10 - (renderTime / 100));
  score += performanceScore;
  
  return {
    score: Math.round(score),
    details: {
      webglSupport: true,
      maxTextureSize,
      maxVertexUniforms,
      extensions,
      renderTime,
      memoryUsage
    }
  };
};

// 使用基准测试结果
export const useBenchmarkOptimization = () => {
  const [benchmark, setBenchmark] = useState<BenchmarkResult | null>(null);
  
  useEffect(() => {
    runStarfieldBenchmark().then(setBenchmark);
  }, []);
  
  const getOptimizedConfig = (): StarfieldAdaptationConfig => {
    if (!benchmark) return DEFAULT_STARFIELD_CONFIG;
    
    const { score } = benchmark;
    
    if (score >= 80) {
      return {
        backgroundOpacity: 1.0,
        atmosphereGradient: true,
        brightnessFactor: 1.2,
        showMilkyWay: true,
        rotationSpeed: 0.0002,
        horizonLevel: 0
      };
    } else if (score >= 50) {
      return {
        backgroundOpacity: 0.8,
        atmosphereGradient: true,
        brightnessFactor: 1.0,
        showMilkyWay: false,
        rotationSpeed: 0.0001,
        horizonLevel: 0
      };
    } else {
      return {
        backgroundOpacity: 0.6,
        atmosphereGradient: false,
        brightnessFactor: 0.8,
        showMilkyWay: false,
        rotationSpeed: 0,
        horizonLevel: 0
      };
    }
  };
  
  return { benchmark, getOptimizedConfig };
};
```

## 📊 性能监控面板

```typescript
// PerformanceDashboard.tsx
export const PerformanceDashboard: React.FC<{ starfieldRef: RefObject<StarfieldBackgroundRef> }> = ({ starfieldRef }) => {
  const [perfData, setPerfData] = useState<PerformanceInfo[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    const interval = setInterval(() => {
      if (starfieldRef.current) {
        const info = starfieldRef.current.getPerformanceInfo();
        setPerfData(prev => [...prev.slice(-29), info]); // 保留最近30个数据点
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  const avgFPS = perfData.length > 0 
    ? perfData.reduce((sum, data) => sum + data.fps, 0) / perfData.length 
    : 0;
  
  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        style={{
          position: 'fixed',
          bottom: 20,
          left: 20,
          background: 'rgba(0,0,0,0.7)',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          padding: '8px 12px',
          cursor: 'pointer'
        }}
      >
        📊 性能监控
      </button>
    );
  }
  
  return (
    <div style={{
      position: 'fixed',
      bottom: 20,
      left: 20,
      background: 'rgba(0,0,0,0.9)',
      color: 'white',
      padding: '15px',
      borderRadius: '8px',
      fontFamily: 'monospace',
      fontSize: '12px',
      minWidth: '250px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h4 style={{ margin: 0 }}>📊 性能监控</h4>
        <button
          onClick={() => setIsVisible(false)}
          style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>
      
      <div style={{ marginBottom: '10px' }}>
        <div>实时FPS: {perfData.length > 0 ? perfData[perfData.length - 1].fps.toFixed(1) : '--'}</div>
        <div>平均FPS: {avgFPS.toFixed(1)}</div>
        <div>LOD级别: {perfData.length > 0 ? perfData[perfData.length - 1].lodLevel : '--'}</div>
        <div>可见星数: {perfData.length > 0 ? perfData[perfData.length - 1].visibleStars : '--'}</div>
      </div>
      
      {/* 简单的FPS曲线图 */}
      <div style={{ height: '60px', background: '#222', position: 'relative', overflow: 'hidden' }}>
        {perfData.map((data, index) => (
          <div
            key={index}
            style={{
              position: 'absolute',
              bottom: 0,
              left: `${(index / 29) * 100}%`,
              width: '3px',
              height: `${(data.fps / 60) * 100}%`,
              backgroundColor: data.fps > 45 ? '#4CAF50' : data.fps > 25 ? '#FF9800' : '#F44336'
            }}
          />
        ))}
        
        {/* 基准线 */}
        <div style={{
          position: 'absolute',
          bottom: '75%', // 45 FPS线
          left: 0,
          right: 0,
          height: '1px',
          backgroundColor: '#666',
          opacity: 0.5
        }} />
      </div>
      
      <div style={{ marginTop: '8px', fontSize: '10px', color: '#999' }}>
        绿色: 45+ FPS | 橙色: 25-45 FPS | 红色: &lt;25 FPS
      </div>
    </div>
  );
};
```

## 📝 总结

通过这些示例和最佳实践，开发者可以：

1. **快速集成**：使用基础示例快速搭建星空背景
2. **智能优化**：根据设备性能自动调节配置
3. **错误处理**：实现健壮的错误处理和回退机制
4. **性能监控**：实时监控和优化性能表现
5. **设备适配**：支持各种设备和浏览器环境

记住始终根据实际使用场景选择合适的配置，并持续监控性能指标以确保最佳用户体验。

---

*更多示例和最佳实践将持续更新，欢迎贡献您的使用经验。*