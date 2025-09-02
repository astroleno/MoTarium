import * as THREE from 'three';

export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  
  // 性能配置
  private config = {
    maxStars: 10000,          // 最大恒星数量
    maxMagnitude: 6.0,        // 最暗星等限制
    lodDistances: [100, 500, 1000], // LOD距离阈值
    updateFrequency: 16,      // 更新频率(毫秒)
    useInstancedMesh: true,   // 使用实例化网格
    useFrustumCulling: true   // 使用视锥剔除
  };

  private lastUpdateTime = 0;
  private objectPools: Map<string, THREE.Object3D[]> = new Map();

  static getInstance(): PerformanceOptimizer {
    if (!this.instance) {
      this.instance = new PerformanceOptimizer();
    }
    return this.instance;
  }

  /**
   * 初始化性能优化器
   */
  initialize(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    this.renderer = renderer;
    this.scene = scene;
    
    // 配置渲染器性能参数
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 限制像素比
    renderer.antialias = this.detectMobileDevice() ? false : true; // 移动设备关闭抗锯齿
    renderer.powerPreference = 'high-performance';
    
    // 启用性能监控
    this.setupPerformanceMonitoring();
  }

  /**
   * 恒星数据分层加载策略
   */
  filterStarsByPerformance(stars: any[], camera: THREE.Camera): any[] {
    const filteredStars = stars
      .filter(star => star.mag <= this.config.maxMagnitude) // 星等过滤
      .sort((a, b) => a.mag - b.mag) // 按亮度排序
      .slice(0, this.config.maxStars); // 数量限制

    // 基于相机距离的动态过滤
    if (this.config.useFrustumCulling && camera) {
      const frustum = new THREE.Frustum();
      const matrix = new THREE.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse
      );
      frustum.setFromProjectionMatrix(matrix);

      return filteredStars.filter(star => {
        const position = new THREE.Vector3(star.x, star.y, star.z);
        return frustum.containsPoint(position);
      });
    }

    return filteredStars;
  }

  /**
   * 创建高效的恒星渲染系统
   */
  createEfficientStarField(stars: any[]): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];

    const color = new THREE.Color();

    for (const star of stars) {
      positions.push(star.x, star.y, star.z);
      
      // 基于光谱类型的颜色
      color.setHex(this.getStarColor(star.spect || 'G'));
      colors.push(color.r, color.g, color.b);
      
      // 基于星等的大小
      sizes.push(this.magnitudeToSize(star.mag));
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        pixelRatio: { value: window.devicePixelRatio }
      },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        uniform float pixelRatio;
        
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * pixelRatio * (1000.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        
        void main() {
          float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
          if (distanceToCenter > 0.5) discard;
          
          float alpha = 1.0 - (distanceToCenter * 2.0);
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexColors: true
    });

    return new THREE.Points(geometry, material);
  }

  /**
   * LOD (Level of Detail) 管理
   */
  createLODObject(highDetail: THREE.Object3D, mediumDetail: THREE.Object3D, lowDetail: THREE.Object3D): THREE.LOD {
    const lod = new THREE.LOD();
    
    lod.addLevel(highDetail, 0);
    lod.addLevel(mediumDetail, this.config.lodDistances[0]);
    lod.addLevel(lowDetail, this.config.lodDistances[1]);
    
    return lod;
  }

  /**
   * 对象池管理
   */
  getFromPool<T extends THREE.Object3D>(type: string, factory: () => T): T {
    if (!this.objectPools.has(type)) {
      this.objectPools.set(type, []);
    }
    
    const pool = this.objectPools.get(type)!;
    
    if (pool.length > 0) {
      return pool.pop() as T;
    }
    
    return factory();
  }

  /**
   * 将对象返回池中
   */
  returnToPool(type: string, object: THREE.Object3D): void {
    const pool = this.objectPools.get(type);
    if (pool && pool.length < 100) { // 限制池大小
      object.visible = false;
      pool.push(object);
    }
  }

  /**
   * 自适应性能调整
   */
  adaptivePerformanceAdjustment(): void {
    if (!this.renderer) return;

    const fps = this.getCurrentFPS();
    
    if (fps < 30) {
      // 性能不足，降低质量
      this.config.maxStars = Math.max(1000, this.config.maxStars * 0.8);
      this.config.maxMagnitude = Math.max(4.0, this.config.maxMagnitude - 0.5);
    } else if (fps > 55) {
      // 性能充足，提高质量
      this.config.maxStars = Math.min(50000, this.config.maxStars * 1.1);
      this.config.maxMagnitude = Math.min(6.5, this.config.maxMagnitude + 0.1);
    }
  }

  /**
   * 检测移动设备
   */
  private detectMobileDevice(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  /**
   * 获取恒星颜色
   */
  private getStarColor(spectralClass: string): number {
    const colorMap: { [key: string]: number } = {
      'O': 0x9BB2FF,  // 蓝色
      'B': 0xAABFFF,  // 蓝白色
      'A': 0xCAD8FF,  // 白色
      'F': 0xF8F7FF,  // 黄白色
      'G': 0xFFE6A0,  // 黄色 (太阳类型)
      'K': 0xFFAA00,  // 橙色
      'M': 0xFF6600   // 红色
    };
    
    return colorMap[spectralClass.charAt(0)] || 0xFFFFFF;
  }

  /**
   * 星等到大小转换
   */
  private magnitudeToSize(magnitude: number): number {
    return Math.max(0.5, 5 * Math.pow(2.512, -magnitude));
  }

  /**
   * 设置性能监控
   */
  private setupPerformanceMonitoring(): void {
    let frameCount = 0;
    let lastTime = performance.now();
    
    const updateFPS = () => {
      frameCount++;
      const currentTime = performance.now();
      
      if (currentTime - lastTime >= 1000) {
        const fps = frameCount * 1000 / (currentTime - lastTime);
        this.lastFPS = fps;
        
        // 每秒执行一次自适应调整
        this.adaptivePerformanceAdjustment();
        
        frameCount = 0;
        lastTime = currentTime;
      }
      
      requestAnimationFrame(updateFPS);
    };
    
    updateFPS();
  }

  private lastFPS = 60;
  private getCurrentFPS(): number {
    return this.lastFPS;
  }

  /**
   * 内存清理
   */
  dispose(): void {
    this.objectPools.clear();
  }
}