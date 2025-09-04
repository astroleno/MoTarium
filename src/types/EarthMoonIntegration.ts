import * as THREE from 'three';

// 地月系统的位置和状态信息
export interface EarthMoonSystemState {
  earth: {
    position: THREE.Vector3;
    rotation: THREE.Euler;
    scale: number;
  };
  moon: {
    position: THREE.Vector3;
    rotation: THREE.Euler;
    scale: number;
    phase: number; // 月相，0-1表示新月到满月
  };
  camera: {
    position: THREE.Vector3;
    target: THREE.Vector3;
    fov?: number;
  };
  lighting: {
    sunDirection: THREE.Vector3;
    ambientIntensity: number;
    directionalIntensity: number;
  };
}

// 星空背景适配配置
export interface StarfieldAdaptationConfig {
  // 背景星空的透明度调节
  backgroundOpacity: number;
  
  // 是否启用大气层渐变效果
  atmosphereGradient: boolean;
  
  // 地平线高度（用于遮挡地下的星星）
  horizonLevel: number;
  
  // 星空的自动旋转速度
  rotationSpeed: number;
  
  // 亮度调节因子
  brightnessFactor: number;
  
  // 是否显示银河系背景
  showMilkyWay: boolean;
}

// 相机视角预设
export type CameraPreset = 
  | 'earth-orbit'      // 地球轨道视角
  | 'moon-orbit'       // 月球轨道视角  
  | 'earth-surface'    // 地面视角
  | 'lunar-surface'    // 月面视角
  | 'lagrange-point'   // 拉格朗日点视角
  | 'wide-angle';      // 广角全景视角

// 星空背景组件的接口
export interface StarfieldBackgroundProps {
  // 地月系统状态
  systemState: EarthMoonSystemState;
  
  // 适配配置
  adaptationConfig: StarfieldAdaptationConfig;
  
  // 相机预设
  cameraPreset: CameraPreset;
  
  // 出生信息（用于天体位置计算）
  birthInfo: {
    datetime: Date;
    latitude: number;
    longitude: number;
  };
  
  // 显示选项
  displayOptions: {
    showConstellations: boolean;
    showPlanets: boolean;
    showMansions: boolean;
  };
  
  // 事件回调
  onStarfieldReady?: (starfieldScene: THREE.Scene) => void;
  onCameraChange?: (camera: THREE.Camera) => void;
}

// 星空背景控制接口
export interface StarfieldController {
  // 更新地月系统状态
  updateSystemState(state: Partial<EarthMoonSystemState>): void;
  
  // 切换相机预设
  switchCameraPreset(preset: CameraPreset): void;
  
  // 调节背景适配
  updateAdaptation(config: Partial<StarfieldAdaptationConfig>): void;
  
  // 获取最佳相机位置（用于地月合照）
  getOptimalCameraPosition(earthPos: THREE.Vector3, moonPos: THREE.Vector3): {
    position: THREE.Vector3;
    lookAt: THREE.Vector3;
    up?: THREE.Vector3;
  };
  
  // 计算地平线遮挡
  calculateHorizonMask(observerPosition: THREE.Vector3, bodyRadius: number): THREE.Vector4; // x,y,z,w表示遮挡平面
  
  // 动态调节星空亮度
  adjustStarfieldBrightness(factor: number): void;
  
  // 获取性能信息
  getPerformanceInfo(): {
    fps: number;
    lodLevel: string;
    visibleStars: number;
  };
}

// 预设的相机配置
export const CAMERA_PRESETS: Record<CameraPreset, {
  description: string;
  relativePosition: THREE.Vector3; // 相对于地月系统中心的位置
  lookAtTarget: 'earth' | 'moon' | 'center';
  fov: number;
  near: number;
  far: number;
}> = {
  'earth-orbit': {
    description: '地球轨道视角',
    relativePosition: new THREE.Vector3(0, 0, 800),
    lookAtTarget: 'earth',
    fov: 60,
    near: 1,
    far: 10000
  },
  'moon-orbit': {
    description: '月球轨道视角',
    relativePosition: new THREE.Vector3(0, 0, 200),
    lookAtTarget: 'moon',
    fov: 45,
    near: 0.1,
    far: 5000
  },
  'earth-surface': {
    description: '地面仰望视角',
    relativePosition: new THREE.Vector3(0, 0, 100),
    lookAtTarget: 'center',
    fov: 80,
    near: 0.1,
    far: 10000
  },
  'lunar-surface': {
    description: '月面俯瞰视角',
    relativePosition: new THREE.Vector3(0, 0, 50),
    lookAtTarget: 'earth',
    fov: 70,
    near: 0.1,
    far: 5000
  },
  'lagrange-point': {
    description: '拉格朗日点远距离视角',
    relativePosition: new THREE.Vector3(0, 0, 2000),
    lookAtTarget: 'center',
    fov: 40,
    near: 10,
    far: 20000
  },
  'wide-angle': {
    description: '广角全景视角',
    relativePosition: new THREE.Vector3(0, 0, 1500),
    lookAtTarget: 'center',
    fov: 90,
    near: 1,
    far: 15000
  }
};

// 默认的星空适配配置
export const DEFAULT_STARFIELD_CONFIG: StarfieldAdaptationConfig = {
  backgroundOpacity: 0.8,
  atmosphereGradient: true,
  horizonLevel: 0,
  rotationSpeed: 0.0001,
  brightnessFactor: 1.0,
  showMilkyWay: true
};