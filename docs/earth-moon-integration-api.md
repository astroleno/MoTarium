# 🌍🌙 地月系统星空集成API文档

## 📖 概述

本文档详细介绍了MoTarium项目中星空背景组件与地月合照系统的集成API。通过这套API，开发者可以轻松地在地月场景中集成高质量的星空背景，并实现动态控制和最佳视角计算。

## 🚀 快速开始

### 安装依赖
```bash
npm install three @types/three
```

### 基础使用
```typescript
import React, { useRef } from 'react';
import { StarfieldBackground, StarfieldBackgroundRef } from '../components/StarfieldBackground';

function MyEarthMoonScene() {
  const starfieldRef = useRef<StarfieldBackgroundRef>(null);
  
  return (
    <StarfieldBackground
      ref={starfieldRef}
      systemState={systemState}
      cameraPreset="wide-angle"
      birthInfo={birthInfo}
      adaptationConfig={config}
      displayOptions={{ showPlanets: true }}
    />
  );
}
```

## 🔧 核心接口定义

### StarfieldController 接口

```typescript
interface StarfieldController {
  // 更新地月系统状态
  updateSystemState(state: Partial<EarthMoonSystemState>): void;
  
  // 切换相机预设
  switchCameraPreset(preset: CameraPreset): void;
  
  // 调节背景适配参数
  updateAdaptation(config: Partial<StarfieldAdaptationConfig>): void;
  
  // 获取最佳拍摄位置
  getOptimalCameraPosition(earthPos: Vector3, moonPos: Vector3): {
    position: Vector3;
    lookAt: Vector3;
    up?: Vector3;
  };
  
  // 计算地平线遮挡
  calculateHorizonMask(observerPos: Vector3, bodyRadius: number): Vector4;
  
  // 动态调节星空亮度
  adjustStarfieldBrightness(factor: number): void;
  
  // 获取性能信息
  getPerformanceInfo(): PerformanceInfo;
}
```

## 📋 类型定义详解

### EarthMoonSystemState

地月系统的完整状态信息：

```typescript
interface EarthMoonSystemState {
  earth: {
    position: THREE.Vector3;      // 地球世界坐标位置
    rotation: THREE.Euler;        // 地球自转角度
    scale: number;                // 地球缩放比例
  };
  moon: {
    position: THREE.Vector3;      // 月球世界坐标位置
    rotation: THREE.Euler;        // 月球自转角度  
    scale: number;                // 月球相对地球的缩放比例
    phase: number;                // 月相 (0-1: 新月到满月)
  };
  camera: {
    position: THREE.Vector3;      // 相机位置
    target: THREE.Vector3;        // 相机观察目标
    fov?: number;                // 视野角度(可选)
  };
  lighting: {
    sunDirection: THREE.Vector3;  // 太阳光照方向
    ambientIntensity: number;     // 环境光强度
    directionalIntensity: number; // 平行光强度
  };
}
```

#### 使用示例
```typescript
const systemState: EarthMoonSystemState = {
  earth: {
    position: new THREE.Vector3(0, 0, 0),
    rotation: new THREE.Euler(0, 0, 0.408), // 地球倾斜23.4度
    scale: 1
  },
  moon: {
    position: new THREE.Vector3(384, 0, 0), // 38.4万公里
    rotation: new THREE.Euler(0, 0, 0),
    scale: 0.273, // 月球直径是地球的27.3%
    phase: 0.5 // 上弦月
  },
  camera: {
    position: new THREE.Vector3(0, 200, 600),
    target: new THREE.Vector3(192, 0, 0) // 地月中点
  },
  lighting: {
    sunDirection: new THREE.Vector3(1, 0, 0),
    ambientIntensity: 0.1,
    directionalIntensity: 1.0
  }
};
```

### StarfieldAdaptationConfig

星空背景的自适应配置：

```typescript
interface StarfieldAdaptationConfig {
  backgroundOpacity: number;      // 背景透明度 (0.0-1.0)
  atmosphereGradient: boolean;    // 是否启用大气层渐变
  horizonLevel: number;          // 地平线高度 (用于遮挡)
  rotationSpeed: number;         // 星空自转速度 (弧度/帧)
  brightnessFactor: number;      // 亮度调节因子 (0.5-2.0)
  showMilkyWay: boolean;         // 是否显示银河系背景
}
```

#### 预设配置
```typescript
// 高质量配置 - 适用于桌面端
export const HIGH_QUALITY_CONFIG: StarfieldAdaptationConfig = {
  backgroundOpacity: 1.0,
  atmosphereGradient: true,
  horizonLevel: 0,
  rotationSpeed: 0.0001,
  brightnessFactor: 1.2,
  showMilkyWay: true
};

// 性能优化配置 - 适用于移动端
export const MOBILE_OPTIMIZED_CONFIG: StarfieldAdaptationConfig = {
  backgroundOpacity: 0.7,
  atmosphereGradient: false,
  horizonLevel: 0,
  rotationSpeed: 0,
  brightnessFactor: 0.8,
  showMilkyWay: false
};
```

### CameraPreset 相机预设

```typescript
type CameraPreset = 
  | 'earth-orbit'      // 地球轨道视角 - 围绕地球的轨道视角
  | 'moon-orbit'       // 月球轨道视角 - 近距离月球观察
  | 'earth-surface'    // 地面视角 - 从地面仰望星空
  | 'lunar-surface'    // 月面视角 - 从月球表面俯瞰地球
  | 'lagrange-point'   // 拉格朗日点视角 - 远距离稳定观察点
  | 'wide-angle';      // 广角全景视角 - 包含整个地月系统
```

#### 预设参数详情
```typescript
export const CAMERA_PRESETS: Record<CameraPreset, CameraConfig> = {
  'earth-orbit': {
    description: '地球轨道视角',
    relativePosition: new THREE.Vector3(0, 0, 800),
    lookAtTarget: 'earth',
    fov: 60,        // 标准视角
    near: 1,
    far: 10000
  },
  'lunar-surface': {
    description: '月面俯瞰视角',
    relativePosition: new THREE.Vector3(0, 0, 50),
    lookAtTarget: 'earth',
    fov: 70,        // 广角视野
    near: 0.1,
    far: 5000
  },
  'wide-angle': {
    description: '广角全景视角',
    relativePosition: new THREE.Vector3(0, 0, 1500),
    lookAtTarget: 'center',
    fov: 90,        // 超广角
    near: 1,
    far: 15000
  }
  // ... 其他预设
};
```

## 🎮 API方法详解

### updateSystemState()

更新地月系统状态，自动调节星空背景适配。

```typescript
// 方法签名
updateSystemState(state: Partial<EarthMoonSystemState>): void

// 使用示例
starfieldRef.current?.updateSystemState({
  camera: {
    position: new THREE.Vector3(0, 0, 1200),
    target: new THREE.Vector3(0, 0, 0)
  },
  lighting: {
    sunDirection: new THREE.Vector3(-1, 0.5, 0),
    ambientIntensity: 0.15
  }
});
```

**自动调节效果**：
- 根据相机距离调整星空密度
- 基于光照方向调节星星亮度
- 动态计算大气层效果强度

### switchCameraPreset()

切换到预定义的相机视角，所有参数自动优化。

```typescript
// 方法签名
switchCameraPreset(preset: CameraPreset): void

// 使用示例
starfieldRef.current?.switchCameraPreset('earth-orbit');

// 批量切换示例
const presets: CameraPreset[] = ['earth-orbit', 'moon-orbit', 'wide-angle'];
let currentIndex = 0;

const switchToNext = () => {
  currentIndex = (currentIndex + 1) % presets.length;
  starfieldRef.current?.switchCameraPreset(presets[currentIndex]);
};
```

**自动配置项**：
- 相机FOV、近远裁剪面
- 控制器的距离限制
- LOD系统的质量目标
- 星空密度和亮度

### getOptimalCameraPosition()

计算地月合照的最佳拍摄位置。

```typescript
// 方法签名
getOptimalCameraPosition(earthPos: Vector3, moonPos: Vector3): {
  position: Vector3;
  lookAt: Vector3;
  up?: Vector3;
}

// 使用示例
const earthPos = new THREE.Vector3(0, 0, 0);
const moonPos = new THREE.Vector3(384, 0, 0);

const optimalView = starfieldRef.current?.getOptimalCameraPosition(earthPos, moonPos);

if (optimalView) {
  // 应用最佳拍摄位置
  camera.position.copy(optimalView.position);
  controls.target.copy(optimalView.lookAt);
  
  console.log('最佳拍摄位置:', {
    position: optimalView.position,
    distance: optimalView.position.distanceTo(optimalView.lookAt),
    angle: calculateViewingAngle(earthPos, moonPos, optimalView.position)
  });
}
```

**算法原理**：
- 计算地月连线的垂直平面
- 选择能同时看到地月的最佳距离
- 考虑视野角度和构图比例
- 避开地月阴影区域

### adjustStarfieldBrightness()

动态调节整个星空的亮度系数。

```typescript
// 方法签名
adjustStarfieldBrightness(factor: number): void

// 使用示例
// 日间模式 - 降低星空亮度
starfieldRef.current?.adjustStarfieldBrightness(0.3);

// 夜间模式 - 提升星空亮度  
starfieldRef.current?.adjustStarfieldBrightness(1.5);

// 动态调节示例
const adjustBrightnessBasedOnSunAngle = (sunDirection: Vector3) => {
  const sunAngle = Math.acos(sunDirection.dot(new Vector3(0, 0, 1)));
  const brightnessFactor = Math.max(0.2, Math.cos(sunAngle));
  
  starfieldRef.current?.adjustStarfieldBrightness(brightnessFactor);
};
```

### getPerformanceInfo()

获取当前的性能指标和LOD状态。

```typescript
// 返回类型
interface PerformanceInfo {
  fps: number;           // 当前帧率
  lodLevel: string;      // LOD质量级别
  visibleStars: number;  // 当前可见星数
}

// 使用示例
const performanceMonitor = () => {
  const info = starfieldRef.current?.getPerformanceInfo();
  
  if (info) {
    console.log(`性能状态: FPS=${info.fps.toFixed(1)}, LOD=${info.lodLevel}, 星数=${info.visibleStars}`);
    
    // 根据性能自动调节
    if (info.fps < 30) {
      // 降低质量
      starfieldRef.current?.updateAdaptation({
        backgroundOpacity: 0.6,
        atmosphereGradient: false
      });
    }
  }
};

// 每秒检查一次性能
setInterval(performanceMonitor, 1000);
```

## 🎯 实际应用场景

### 1. 地月合照拍摄

```typescript
const setupEarthMoonPhotography = () => {
  // 设置地月位置
  const earthPos = new THREE.Vector3(0, 0, 0);
  const moonPos = calculateMoonPosition(new Date()); // 基于真实时间
  
  // 获取最佳拍摄角度
  const optimalShot = starfieldRef.current?.getOptimalCameraPosition(earthPos, moonPos);
  
  // 应用拍摄参数
  starfieldRef.current?.updateSystemState({
    earth: { position: earthPos, rotation: currentEarthRotation, scale: 1 },
    moon: { position: moonPos, rotation: currentMoonRotation, scale: 0.273, phase: currentMoonPhase },
    camera: { position: optimalShot.position, target: optimalShot.lookAt }
  });
  
  // 优化星空背景
  starfieldRef.current?.updateAdaptation({
    backgroundOpacity: 0.9,
    brightnessFactor: 1.2,
    atmosphereGradient: true
  });
};
```

### 2. 多视角切换展示

```typescript
const createViewingTour = () => {
  const viewingSequence: { preset: CameraPreset; duration: number; description: string }[] = [
    { preset: 'wide-angle', duration: 3000, description: '广角全景 - 展示地月全貌' },
    { preset: 'earth-orbit', duration: 4000, description: '地球轨道 - 近距离观察地球' },
    { preset: 'lunar-surface', duration: 4000, description: '月面视角 - 从月球看地球' },
    { preset: 'lagrange-point', duration: 5000, description: '拉格朗日点 - 稳定观察视角' }
  ];
  
  let currentStep = 0;
  
  const nextView = () => {
    if (currentStep < viewingSequence.length) {
      const step = viewingSequence[currentStep];
      
      console.log(`切换到: ${step.description}`);
      starfieldRef.current?.switchCameraPreset(step.preset);
      
      setTimeout(() => {
        currentStep++;
        nextView();
      }, step.duration);
    }
  };
  
  nextView();
};
```

### 3. 实时天体追踪

```typescript
const setupRealTimeTracking = (birthInfo: BirthInfo) => {
  const updateAstronomy = () => {
    const currentTime = new Date();
    
    // 计算实时天体位置
    const calculator = new AstronomyCalculator(birthInfo);
    const celestialData = calculator.calculateCelestialPositions(currentTime);
    
    // 获取地月位置
    const earthData = celestialData.find(body => body.name === 'earth');
    const moonData = celestialData.find(body => body.name === 'moon');
    
    if (earthData && moonData) {
      // 转换为Three.js坐标
      const earthPos = CoordinateConverter.equatorialToThreeJS({
        ra: earthData.equatorial.ra,
        dec: earthData.equatorial.dec,
        distance: 0
      });
      
      const moonPos = CoordinateConverter.equatorialToThreeJS({
        ra: moonData.equatorial.ra,
        dec: moonData.equatorial.dec,
        distance: 384 // 地月平均距离
      });
      
      // 更新系统状态
      starfieldRef.current?.updateSystemState({
        earth: { position: earthPos, rotation: new Euler(0, currentTime.getTime() * 0.000001, 0.408), scale: 1 },
        moon: { position: moonPos, rotation: new Euler(), scale: 0.273, phase: calculateMoonPhase(currentTime) }
      });
    }
  };
  
  // 每分钟更新一次
  const intervalId = setInterval(updateAstronomy, 60000);
  
  // 初始更新
  updateAstronomy();
  
  return () => clearInterval(intervalId);
};
```

## 🔍 调试和故障排除

### 常见问题解决

#### 1. 星空不显示
```typescript
// 检查WebGL支持
const checkWebGLSupport = () => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  
  if (!gl) {
    console.error('WebGL not supported');
    return false;
  }
  
  console.log('WebGL Renderer:', gl.getParameter(gl.RENDERER));
  console.log('WebGL Version:', gl.getParameter(gl.VERSION));
  return true;
};

// 检查组件引用
const debugStarfield = () => {
  if (!starfieldRef.current) {
    console.error('StarfieldBackground ref is not attached');
    return;
  }
  
  const perfInfo = starfieldRef.current.getPerformanceInfo();
  console.log('Performance Info:', perfInfo);
  
  if (perfInfo.visibleStars === 0) {
    console.warn('No stars visible - check LOD settings or camera position');
  }
};
```

#### 2. 性能问题调试
```typescript
const performanceDiagnostics = () => {
  const info = starfieldRef.current?.getPerformanceInfo();
  
  if (info) {
    console.group('Performance Diagnostics');
    console.log('FPS:', info.fps);
    console.log('LOD Level:', info.lodLevel);
    console.log('Visible Stars:', info.visibleStars);
    
    if (info.fps < 30) {
      console.warn('Low FPS detected. Suggestions:');
      console.log('- Lower backgroundOpacity to 0.6');
      console.log('- Disable atmosphereGradient');
      console.log('- Switch to mobile-optimized preset');
    }
    
    console.groupEnd();
  }
};

// 在开发模式下启用性能监控
if (process.env.NODE_ENV === 'development') {
  setInterval(performanceDiagnostics, 5000);
}
```

#### 3. 相机位置问题
```typescript
const debugCameraPosition = () => {
  if (!starfieldRef.current) return;
  
  // 获取当前系统状态
  const systemState = getCurrentSystemState(); // 你的状态获取函数
  
  console.group('Camera Debug Info');
  console.log('Earth Position:', systemState.earth.position);
  console.log('Moon Position:', systemState.moon.position);
  console.log('Camera Position:', systemState.camera.position);
  console.log('Camera Target:', systemState.camera.target);
  
  const distance = systemState.camera.position.distanceTo(systemState.camera.target);
  console.log('Camera Distance:', distance);
  
  if (distance < 10) {
    console.warn('Camera too close - may clip objects');
  } else if (distance > 5000) {
    console.warn('Camera too far - may not see details');
  }
  
  console.groupEnd();
};
```

## 📊 性能优化建议

### 设备分级配置
```typescript
const getDeviceOptimizedConfig = (): StarfieldAdaptationConfig => {
  // 检测设备性能
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isHighDPI = window.devicePixelRatio > 1.5;
  const memoryInfo = (performance as any).memory;
  
  // 基础配置
  let config = { ...DEFAULT_STARFIELD_CONFIG };
  
  // 移动端优化
  if (isMobile) {
    config = {
      ...config,
      backgroundOpacity: 0.6,
      atmosphereGradient: false,
      brightnessFactor: 0.8,
      showMilkyWay: false
    };
  }
  
  // 高分屏优化
  if (isHighDPI && isMobile) {
    config.backgroundOpacity *= 0.8; // 进一步降低透明度
  }
  
  // 内存限制优化
  if (memoryInfo && memoryInfo.usedJSHeapSize > 100 * 1024 * 1024) { // > 100MB
    config.brightnessFactor *= 0.7;
  }
  
  return config;
};
```

### LOD性能调优
```typescript
const setupPerformanceMonitoring = () => {
  let performanceHistory: number[] = [];
  
  const monitorPerformance = () => {
    const info = starfieldRef.current?.getPerformanceInfo();
    
    if (info) {
      performanceHistory.push(info.fps);
      
      // 保留最近10秒的数据
      if (performanceHistory.length > 10) {
        performanceHistory.shift();
      }
      
      // 计算平均FPS
      const avgFPS = performanceHistory.reduce((a, b) => a + b, 0) / performanceHistory.length;
      
      // 自适应调节
      if (avgFPS < 25) {
        // 性能不足，降级处理
        starfieldRef.current?.updateAdaptation({
          backgroundOpacity: 0.4,
          atmosphereGradient: false,
          rotationSpeed: 0
        });
      } else if (avgFPS > 50) {
        // 性能充足，可以提升质量
        starfieldRef.current?.updateAdaptation({
          backgroundOpacity: 0.9,
          atmosphereGradient: true,
          brightnessFactor: 1.2
        });
      }
    }
  };
  
  // 每秒监控
  setInterval(monitorPerformance, 1000);
};
```

## 📚 更多资源

### 相关文档
- [星空优化更新文档](./starfield-optimization-update.md)
- [Three.js官方文档](https://threejs.org/docs/)
- [WebGL性能最佳实践](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)

### 示例代码
- [完整集成示例](../src/examples/EarthMoonWithStarfield.tsx)
- [性能优化示例](../src/utils/StarFieldLOD.ts)
- [类型定义参考](../src/types/EarthMoonIntegration.ts)

### 技术支持
- **GitHub Issues**: 报告bug和功能请求
- **Discussion**: 技术讨论和经验分享
- **Wiki**: 更多使用技巧和案例

---

*本API文档持续更新，请定期检查最新版本以获取新功能和改进。*