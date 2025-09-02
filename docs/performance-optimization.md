# 性能优化策略

## 1. 渲染优化

### 1.1 恒星渲染优化
- **实例化渲染**: 使用 `InstancedMesh` 渲染大量相似恒星
- **LOD系统**: 根据相机距离动态调整星等显示阈值
- **视锥剔除**: 只渲染视野内的恒星
- **遮挡剔除**: 使用GPU遮挡查询避免渲染被遮挡的恒星

```typescript
// 示例：自适应星等阈值
const adaptiveMagnitudeThreshold = (distance: number) => {
  if (distance < 100) return 8.0;      // 近距离显示暗星
  if (distance < 500) return 6.0;      // 中距离显示中等亮度
  return 4.0;                          // 远距离只显示亮星
};
```

### 1.2 材质优化
- **材质复用**: 相同类型天体共享材质实例
- **纹理压缩**: 使用适当的纹理格式（DXT、ETC等）
- **Shader优化**: 减少片段着色器计算量

### 1.3 几何体优化
- **几何体合并**: 将静态几何体合并减少绘制调用
- **缓冲几何体**: 使用 `BufferGeometry` 替代传统几何体
- **索引缓冲**: 共享顶点数据减少内存占用

## 2. 内存优化

### 2.1 数据分页加载
```typescript
class StarDataLoader {
  private loadedRegions: Set<string> = new Set();
  
  async loadRegion(ra: number, dec: number, radius: number) {
    const regionKey = `${Math.floor(ra)}_${Math.floor(dec)}`;
    if (this.loadedRegions.has(regionKey)) return;
    
    // 只加载需要的区域数据
    const stars = await this.fetchStarData(ra, dec, radius);
    this.loadedRegions.add(regionKey);
    return stars;
  }
}
```

### 2.2 对象池管理
```typescript
class CelestialObjectPool {
  private pools: Map<string, THREE.Object3D[]> = new Map();
  
  get(type: string): THREE.Object3D {
    const pool = this.pools.get(type) || [];
    return pool.pop() || this.createObject(type);
  }
  
  release(type: string, object: THREE.Object3D) {
    const pool = this.pools.get(type) || [];
    if (pool.length < 100) pool.push(object);
  }
}
```

## 3. 计算优化

### 3.1 Web Worker 多线程计算
```typescript
// main thread
const worker = new Worker('/workers/astronomy-worker.js');
worker.postMessage({ 
  type: 'CALCULATE_POSITIONS', 
  datetime: birthInfo.datetime,
  location: { lat: birthInfo.latitude, lon: birthInfo.longitude }
});

// worker thread (astronomy-worker.js)
self.onmessage = function(e) {
  if (e.data.type === 'CALCULATE_POSITIONS') {
    const positions = calculateCelestialPositions(e.data.datetime, e.data.location);
    self.postMessage({ type: 'POSITIONS_CALCULATED', positions });
  }
};
```

### 3.2 计算结果缓存
```typescript
class PositionCache {
  private cache = new Map<string, CelestialPosition[]>();
  private maxAge = 5 * 60 * 1000; // 5分钟缓存
  
  get(key: string): CelestialPosition[] | null {
    const cached = this.cache.get(key);
    if (cached && (Date.now() - cached.timestamp) < this.maxAge) {
      return cached.data;
    }
    return null;
  }
  
  set(key: string, data: CelestialPosition[]) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}
```

## 4. 移动端优化

### 4.1 设备检测和配置调整
```typescript
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

const mobileConfig = {
  maxStars: 1000,
  antialiasing: false,
  pixelRatio: 1,
  shadowMap: false,
  postProcessing: false
};

const desktopConfig = {
  maxStars: 50000,
  antialiasing: true,
  pixelRatio: Math.min(window.devicePixelRatio, 2),
  shadowMap: true,
  postProcessing: true
};
```

### 4.2 触摸手势优化
```typescript
class TouchControls {
  private lastTouchDistance = 0;
  
  handleTouchStart(event: TouchEvent) {
    if (event.touches.length === 2) {
      this.lastTouchDistance = this.getTouchDistance(event.touches);
    }
  }
  
  handleTouchMove(event: TouchEvent) {
    if (event.touches.length === 2) {
      const currentDistance = this.getTouchDistance(event.touches);
      const scale = currentDistance / this.lastTouchDistance;
      this.camera.zoom *= scale;
      this.lastTouchDistance = currentDistance;
    }
  }
}
```

## 5. 网络优化

### 5.1 资源压缩和分批加载
```typescript
// 分批加载恒星数据
const loadStarsInBatches = async (totalStars: number, batchSize: number = 5000) => {
  const batches = Math.ceil(totalStars / batchSize);
  
  for (let i = 0; i < batches; i++) {
    const start = i * batchSize;
    const end = Math.min(start + batchSize, totalStars);
    
    try {
      const batch = await fetch(`/api/stars?start=${start}&count=${end - start}`);
      const stars = await batch.json();
      this.addStarsToScene(stars);
      
      // 让出控制权，避免阻塞UI
      await new Promise(resolve => setTimeout(resolve, 0));
    } catch (error) {
      console.error(`加载星星批次 ${i} 失败:`, error);
    }
  }
};
```

### 5.2 CDN和缓存策略
```typescript
// Service Worker 缓存策略
self.addEventListener('fetch', event => {
  if (event.request.url.includes('/api/stars')) {
    event.respondWith(
      caches.open('stars-cache').then(cache => {
        return cache.match(event.request).then(response => {
          if (response) {
            // 返回缓存，同时后台更新
            fetch(event.request).then(fetchResponse => {
              cache.put(event.request, fetchResponse.clone());
            });
            return response;
          }
          // 缓存未命中，获取并缓存
          return fetch(event.request).then(fetchResponse => {
            cache.put(event.request, fetchResponse.clone());
            return fetchResponse;
          });
        });
      })
    );
  }
});
```

## 6. 性能监控

### 6.1 FPS监控
```typescript
class PerformanceMonitor {
  private frameCount = 0;
  private lastTime = performance.now();
  private fps = 60;
  
  update() {
    this.frameCount++;
    const currentTime = performance.now();
    
    if (currentTime - this.lastTime >= 1000) {
      this.fps = this.frameCount * 1000 / (currentTime - this.lastTime);
      this.frameCount = 0;
      this.lastTime = currentTime;
      
      // 根据FPS自动调整质量
      this.adaptQuality();
    }
  }
  
  private adaptQuality() {
    if (this.fps < 30) {
      // 降低质量
      this.reduceStarCount();
      this.disableAntialiasing();
    } else if (this.fps > 55) {
      // 提高质量
      this.increaseStarCount();
      this.enableAntialiasing();
    }
  }
}
```

### 6.2 内存使用监控
```typescript
const monitorMemory = () => {
  if ('memory' in performance) {
    const memory = (performance as any).memory;
    console.log({
      usedJSHeapSize: (memory.usedJSHeapSize / 1048576).toFixed(2) + ' MB',
      totalJSHeapSize: (memory.totalJSHeapSize / 1048576).toFixed(2) + ' MB',
      jsHeapSizeLimit: (memory.jsHeapSizeLimit / 1048576).toFixed(2) + ' MB'
    });
  }
};
```

## 7. 渲染流水线优化

### 7.1 批量渲染
```typescript
class BatchRenderer {
  private batches: Map<string, THREE.InstancedMesh> = new Map();
  
  addObject(type: string, position: THREE.Vector3, scale: number) {
    let batch = this.batches.get(type);
    if (!batch) {
      batch = this.createBatch(type);
      this.batches.set(type, batch);
    }
    
    this.addToBatch(batch, position, scale);
  }
  
  private createBatch(type: string): THREE.InstancedMesh {
    const geometry = this.getGeometry(type);
    const material = this.getMaterial(type);
    return new THREE.InstancedMesh(geometry, material, 10000);
  }
}
```

这些优化策略确保项目在各种设备上都能流畅运行，同时保持良好的视觉效果。