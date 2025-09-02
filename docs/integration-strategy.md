# 项目集成策略

## 1. 现有Three.js项目集成方案

### 1.1 模块化集成
如果您已有Three.js项目，可以将MoTarium作为独立模块集成：

```typescript
// 在现有项目中集成
import { StarryScene } from 'motarium/components/StarryScene';
import { AstronomyCalculator } from 'motarium/core/astronomy/calculator';

// 方式1: 作为React组件集成
const ExistingApp = () => {
  return (
    <div>
      <YourExistingComponents />
      <StarryScene 
        birthInfo={birthData}
        showPlanets={true}
        viewMode="ecliptic"
      />
    </div>
  );
};

// 方式2: 作为Three.js场景对象集成
class ExistingThreeJSApp {
  private starryModule: StarryModule;
  
  initializeStarryModule() {
    this.starryModule = new StarryModule(this.scene, this.camera);
    this.starryModule.setBirthInfo(birthData);
  }
  
  update() {
    this.starryModule.update();
    // 其他更新逻辑
  }
}
```

### 1.2 场景层次管理
```typescript
class SceneManager {
  private layers = {
    BACKGROUND: 0,    // 恒星背景
    CELESTIAL: 1,     // 行星和天体
    CONSTELLATION: 2, // 星座连线
    UI: 3            // 用户界面元素
  };
  
  setupLayers() {
    this.camera.layers.enable(this.layers.BACKGROUND);
    this.camera.layers.enable(this.layers.CELESTIAL);
    
    // 根据用户选择启用/禁用层
    if (showConstellations) {
      this.camera.layers.enable(this.layers.CONSTELLATION);
    }
  }
}
```

## 2. 微前端架构集成

### 2.1 作为微前端模块
```typescript
// micro-frontend-config.js
export default {
  name: 'motarium',
  entry: 'https://cdn.yoursite.com/motarium/index.js',
  container: '#starry-container',
  activeRule: '/astronomy',
  props: {
    birthInfo: () => getBirthInfoFromMainApp(),
    theme: () => getCurrentTheme()
  }
};

// 主应用中集成
import { registerMicroApps } from 'qiankun';

registerMicroApps([
  {
    name: 'motarium',
    entry: '//localhost:3001',
    container: '#starry-container',
    activeRule: '/astronomy',
  }
]);
```

### 2.2 iframe集成（简单方案）
```html
<!-- 简单的iframe集成 -->
<iframe 
  src="https://motarium.yoursite.com" 
  width="100%" 
  height="600px"
  frameborder="0">
</iframe>

<script>
// 与iframe通信
window.addEventListener('message', (event) => {
  if (event.data.type === 'CELESTIAL_POSITION_CALCULATED') {
    // 处理天体位置数据
    handleCelestialData(event.data.positions);
  }
});

// 向iframe发送数据
document.querySelector('iframe').contentWindow.postMessage({
  type: 'UPDATE_BIRTH_INFO',
  birthInfo: newBirthInfo
}, '*');
</script>
```

## 3. API集成方案

### 3.1 REST API设计
```typescript
// API服务器端点
POST /api/calculate-positions
{
  "datetime": "2023-12-01T10:00:00Z",
  "latitude": 39.9042,
  "longitude": 116.4074,
  "timezone": "Asia/Shanghai"
}

// 响应
{
  "positions": [
    {
      "name": "sun",
      "ecliptic": { "lon": 238.5, "lat": 0.0 },
      "equatorial": { "ra": 15.9, "dec": -23.1, "dist": 0.984 },
      "constellation": "Sagittarius",
      "mansion": "箕"
    }
  ],
  "timestamp": "2023-12-01T10:00:00Z",
  "accuracy": "medium"
}

// 前端调用
class AstronomyAPI {
  async calculatePositions(birthInfo: BirthInfo): Promise<CelestialPosition[]> {
    const response = await fetch('/api/calculate-positions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(birthInfo)
    });
    
    const data = await response.json();
    return data.positions;
  }
}
```

### 3.2 WebSocket实时更新
```typescript
class RealtimeAstronomy {
  private ws: WebSocket;
  
  connect() {
    this.ws = new WebSocket('wss://api.motarium.com/realtime');
    
    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'POSITION_UPDATE') {
        this.updateCelestialPositions(data.positions);
      }
    };
  }
  
  subscribeToUpdates(birthInfo: BirthInfo) {
    this.ws.send(JSON.stringify({
      type: 'SUBSCRIBE',
      birthInfo,
      updateInterval: 60000 // 每分钟更新
    }));
  }
}
```

## 4. 数据集成方案

### 4.1 静态数据集成
```typescript
// 数据加载器
class DataLoader {
  private cache: Map<string, any> = new Map();
  
  async loadStarData(region?: { ra: number, dec: number, radius: number }) {
    const cacheKey = region ? `stars_${region.ra}_${region.dec}` : 'stars_all';
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }
    
    const url = region 
      ? `/data/stars/${region.ra}/${region.dec}/${region.radius}.json`
      : '/data/hyg_catalog.json';
      
    const response = await fetch(url);
    const data = await response.json();
    
    this.cache.set(cacheKey, data);
    return data;
  }
  
  async loadConstellationData() {
    // 加载星座连线数据
  }
  
  async loadMansionData() {
    // 加载二十八星宿数据
  }
}
```

### 4.2 CDN集成
```typescript
// CDN资源配置
const CDN_CONFIG = {
  starData: 'https://cdn.motarium.com/data/stars/',
  textures: 'https://cdn.motarium.com/textures/',
  models: 'https://cdn.motarium.com/models/'
};

class CDNLoader {
  async loadWithFallback(primary: string, fallback: string) {
    try {
      return await fetch(primary);
    } catch (error) {
      console.warn(`CDN加载失败，使用备用源: ${fallback}`);
      return await fetch(fallback);
    }
  }
}
```

## 5. 状态管理集成

### 5.1 Redux集成
```typescript
// Redux store集成
import { configureStore } from '@reduxjs/toolkit';
import astronomySlice from './astronomySlice';

const store = configureStore({
  reducer: {
    astronomy: astronomySlice.reducer,
    // 其他reducer
  }
});

// astronomySlice.ts
const astronomySlice = createSlice({
  name: 'astronomy',
  initialState: {
    birthInfo: null,
    celestialPositions: [],
    viewMode: 'ecliptic',
    loading: false
  },
  reducers: {
    setBirthInfo: (state, action) => {
      state.birthInfo = action.payload;
    },
    setCelestialPositions: (state, action) => {
      state.celestialPositions = action.payload;
    }
  }
});
```

### 5.2 Context集成
```typescript
// React Context集成
const AstronomyContext = createContext<{
  birthInfo: BirthInfo | null;
  positions: CelestialPosition[];
  updateBirthInfo: (info: BirthInfo) => void;
}>({
  birthInfo: null,
  positions: [],
  updateBirthInfo: () => {}
});

export const AstronomyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [birthInfo, setBirthInfo] = useState<BirthInfo | null>(null);
  const [positions, setPositions] = useState<CelestialPosition[]>([]);
  
  const updateBirthInfo = useCallback(async (info: BirthInfo) => {
    setBirthInfo(info);
    const calculator = new AstronomyCalculator(info);
    const newPositions = calculator.calculateCelestialPositions(info.datetime);
    setPositions(newPositions);
  }, []);
  
  return (
    <AstronomyContext.Provider value={{ birthInfo, positions, updateBirthInfo }}>
      {children}
    </AstronomyContext.Provider>
  );
};
```

## 6. 构建和部署集成

### 6.1 Webpack配置
```javascript
// webpack.config.js
module.exports = {
  entry: './src/index.ts',
  output: {
    filename: 'motarium.min.js',
    library: 'MoTarium',
    libraryTarget: 'umd'
  },
  externals: {
    'three': 'THREE',
    'react': 'React',
    'react-dom': 'ReactDOM'
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js']
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/
      }
    ]
  }
};
```

### 6.2 Vite构建配置
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'MoTarium',
      fileName: (format) => `motarium.${format}.js`
    },
    rollupOptions: {
      external: ['three', 'react', 'react-dom'],
      output: {
        globals: {
          'three': 'THREE',
          'react': 'React',
          'react-dom': 'ReactDOM'
        }
      }
    }
  }
});
```

## 7. 测试集成策略

### 7.1 单元测试
```typescript
// 天体计算测试
describe('AstronomyCalculator', () => {
  const birthInfo: BirthInfo = {
    datetime: new Date('2023-12-01T12:00:00Z'),
    latitude: 39.9042,
    longitude: 116.4074,
    timezone: 'Asia/Shanghai'
  };
  
  test('应该正确计算太阳位置', () => {
    const calculator = new AstronomyCalculator(birthInfo);
    const positions = calculator.calculateCelestialPositions(birthInfo.datetime);
    const sunPosition = positions.find(p => p.name === 'sun');
    
    expect(sunPosition).toBeDefined();
    expect(sunPosition?.ecliptic.lon).toBeCloseTo(238.5, 1);
  });
});
```

### 7.2 集成测试
```typescript
// Three.js渲染测试
describe('StarryScene Integration', () => {
  let container: HTMLDivElement;
  
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });
  
  test('应该正确渲染星空场景', async () => {
    render(<StarryScene birthInfo={testBirthInfo} />, container);
    
    // 等待场景加载完成
    await waitFor(() => {
      const canvas = container.querySelector('canvas');
      expect(canvas).toBeInTheDocument();
    });
    
    // 验证场景元素
    expect(container.querySelectorAll('.celestial-object')).toHaveLength(9);
  });
});
```

这个集成策略提供了多种方式将MoTarium集成到现有项目中，从简单的组件集成到复杂的微前端架构，满足不同项目的需求。