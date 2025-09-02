# Claude Code 使用记录

## 项目信息
- **项目名称**: MoTarium（星空展示工具）
- **项目描述**: 基于Three.js的交互式星空展示，可视化出生时刻的12星座、9行星、小行星、28星宿位置
- **开发时间**: 2025年9月开始
- **技术栈**: React + TypeScript + Three.js + astronomy-engine

## Claude 使用配置

### 常用命令
```bash
# 开发相关
npm run dev          # 启动开发服务器
npm run build        # 构建项目
npm run lint         # 代码检查
npm run typecheck    # TypeScript类型检查
npm test            # 运行测试

# 项目特定
npm run test:astronomy  # 天体计算测试
npm run build:data     # 构建星体数据
```

### 代码规范
- 使用TypeScript严格模式
- 遵循Prettier格式化规则
- 组件使用PascalCase命名
- 工具函数使用camelCase命名
- 常量使用SCREAMING_SNAKE_CASE

### 关键目录结构
```
src/
├── components/     # React组件
├── core/          # 核心功能模块
│   ├── astronomy/ # 天体计算
│   ├── three/     # Three.js相关
│   └── types/     # 类型定义
├── data/          # 静态数据文件
├── utils/         # 工具函数
└── hooks/         # React Hooks
```

### 性能优化要求
- 星体数量 > 10000 时启用LOD系统
- 使用Web Worker进行天体计算
- 实现对象池管理Three.js对象
- 移动端自适应降低星体密度

### 集成约束
- 不能影响现有Three.js场景的光照系统
- 所有星体材质使用MeshBasicMaterial或自定义Shader
- 避免全局状态污染，使用模块化设计
- 支持动态加载/卸载星空场景

## 开发注意事项

### 天体计算精度
- MVP阶段：使用astronomy-engine基础精度（角分级别）
- 生产阶段：集成Swiss Ephemeris高精度计算（角秒级别）
- 历史时间：支持公元前4000年到公元后6000年

### 坐标系转换
- 输入：地理坐标（经纬度）+ UTC时间
- 内部：天球坐标（赤经赤纬、黄经黄纬）
- 输出：Three.js世界坐标（x,y,z）

### 文化特色实现
- 28星宿：基于定星标注，提供四象分色
- 12星座：西方占星学标准30°等分
- 行星符号：使用Unicode天文符号字体

## 调试和测试

### 关键测试用例
```typescript
// 测试太阳位置计算（春分点验证）
const vernalEquinox = new Date('2024-03-20T09:06:00Z');
const sunPos = calculateSunPosition(vernalEquinox);
// 期望：黄经 ≈ 0°, 赤经 ≈ 0h

// 测试坐标转换
const celestial = { ra: 0, dec: 0 }; // 春分点
const cartesian = celestialToCartesian(celestial);
// 期望：x ≈ 1, y ≈ 0, z ≈ 0
```

### 性能监控指标
- 帧率保持 > 30 FPS
- 星体加载时间 < 2秒
- 内存使用 < 200MB
- 初始化时间 < 5秒

## 版本记录

### v0.1.0 - MVP版本 (规划中)
- [ ] 基础星空场景
- [ ] 太阳/月亮/行星位置计算
- [ ] 12星座划分显示
- [ ] 基础用户交互

### v0.2.0 - 增强版本 (规划中)
- [ ] 28星宿完整实现
- [ ] 小行星支持
- [ ] 多视角切换
- [ ] 时间滑动器

### v1.0.0 - 生产版本 (规划中)
- [ ] 高精度计算
- [ ] 移动端优化
- [ ] 完整测试覆盖
- [ ] 部署优化

## 相关资源

### 技术文档
- [Three.js官方文档](https://threejs.org/docs/)
- [astronomy-engine文档](https://github.com/cosinekitty/astronomy)
- [HYG恒星数据库](https://github.com/astronexus/HYG-Database)

### 天文数据源
- [IAU星座边界数据](https://www.iau.org/public/themes/constellations/)
- [28星宿资料](https://en.wikipedia.org/wiki/Twenty-Eight_Mansions)
- [JPL行星历表](https://ssd.jpl.nasa.gov/horizons/)

### 设计参考
- [Stellarium](https://stellarium.org/) - 开源天文软件
- [Star Walk](https://starwalk.space/) - 移动端星空应用
- [NASA Eyes](https://eyes.nasa.gov/) - NASA可视化工具

---

*该文档记录Claude Code在MoTarium项目中的使用情况，便于后续开发参考。*