import * as THREE from 'three';

export interface LODConfig {
  camera: THREE.Camera;
  starLayers: THREE.Points[];
  performanceTarget: number; // 目标FPS
}

export class StarFieldLOD {
  private config: LODConfig;
  private currentFPS: number = 60;
  private frameCount: number = 0;
  private lastTime: number = performance.now();
  
  // LOD级别配置
  private lodLevels = {
    high: { 
      visibleLayers: 3, 
      starOpacity: 1.0, 
      maxDistance: 2000,
      description: '高质量 - 显示所有星层'
    },
    medium: { 
      visibleLayers: 2, 
      starOpacity: 0.8, 
      maxDistance: 1500,
      description: '中等质量 - 显示近景和中景'
    },
    low: { 
      visibleLayers: 1, 
      starOpacity: 0.6, 
      maxDistance: 1000,
      description: '低质量 - 仅显示近景亮星'
    }
  };

  constructor(config: LODConfig) {
    this.config = config;
    this.startPerformanceMonitoring();
  }

  /**
   * 更新LOD系统
   */
  update(): void {
    this.updateFPS();
    this.adaptiveLOD();
    this.frustumCulling();
  }

  /**
   * 自适应LOD调整
   */
  private adaptiveLOD(): void {
    let targetLOD: keyof typeof this.lodLevels;

    // 根据FPS自动选择LOD级别
    if (this.currentFPS >= this.config.performanceTarget) {
      targetLOD = 'high';
    } else if (this.currentFPS >= this.config.performanceTarget * 0.7) {
      targetLOD = 'medium';
    } else {
      targetLOD = 'low';
    }

    // 根据相机距离调整
    const cameraDistance = this.config.camera.position.length();
    if (cameraDistance > 1500) {
      targetLOD = cameraDistance > 2000 ? 'low' : 'medium';
    }

    this.applyLODLevel(targetLOD);
  }

  /**
   * 应用LOD级别
   */
  private applyLODLevel(level: keyof typeof this.lodLevels): void {
    const lodConfig = this.lodLevels[level];
    
    this.config.starLayers.forEach((layer, index) => {
      // 控制可见层数
      layer.visible = index < lodConfig.visibleLayers;
      
      if (layer.visible) {
        const material = layer.material as THREE.ShaderMaterial;
        
        // 调整透明度
        if (material.uniforms) {
          material.opacity = lodConfig.starOpacity;
          material.needsUpdate = true;
        }
        
        // 根据距离调整星星大小
        const distanceScale = Math.min(1.0, lodConfig.maxDistance / this.config.camera.position.length());
        layer.scale.setScalar(distanceScale);
      }
    });

    // console.log(`LOD Level: ${level} (${lodConfig.description}), FPS: ${this.currentFPS.toFixed(1)}`);
  }

  /**
   * 视锥剔除优化
   */
  private frustumCulling(): void {
    const frustum = new THREE.Frustum();
    const matrix = new THREE.Matrix4().multiplyMatrices(
      this.config.camera.projectionMatrix,
      this.config.camera.matrixWorldInverse
    );
    frustum.setFromProjectionMatrix(matrix);

    this.config.starLayers.forEach(layer => {
      if (!layer.visible) return;
      
      // 创建包围球进行快速剔除
      if (!layer.geometry.boundingSphere) {
        layer.geometry.computeBoundingSphere();
      }
      
      const boundingSphere = layer.geometry.boundingSphere!.clone();
      boundingSphere.applyMatrix4(layer.matrixWorld);
      
      // 只有在视锥内的星层才进行详细渲染
      layer.frustumCulled = frustum.intersectsSphere(boundingSphere);
    });
  }

  /**
   * 性能监控
   */
  private startPerformanceMonitoring(): void {
    const updateFPSCounter = () => {
      this.frameCount++;
      const currentTime = performance.now();
      
      if (currentTime - this.lastTime >= 1000) {
        this.currentFPS = this.frameCount * 1000 / (currentTime - this.lastTime);
        this.frameCount = 0;
        this.lastTime = currentTime;
      }
      
      requestAnimationFrame(updateFPSCounter);
    };
    
    updateFPSCounter();
  }

  /**
   * 更新FPS计算
   */
  private updateFPS(): void {
    // FPS计算在startPerformanceMonitoring中处理
  }

  /**
   * 获取当前性能信息
   */
  getPerformanceInfo(): {
    fps: number;
    visibleLayers: number;
    cameraDistance: number;
    lodLevel: string;
  } {
    const visibleLayers = this.config.starLayers.filter(layer => layer.visible).length;
    const cameraDistance = this.config.camera.position.length();
    
    let lodLevel = 'high';
    if (this.currentFPS < this.config.performanceTarget) {
      lodLevel = this.currentFPS < this.config.performanceTarget * 0.7 ? 'low' : 'medium';
    }

    return {
      fps: this.currentFPS,
      visibleLayers,
      cameraDistance,
      lodLevel
    };
  }

  /**
   * 手动设置LOD级别
   */
  setLODLevel(level: keyof typeof this.lodLevels): void {
    this.applyLODLevel(level);
  }

  /**
   * 销毁LOD系统
   */
  dispose(): void {
    // 清理资源
  }
}