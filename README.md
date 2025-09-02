# MoTarium: Interactive Celestial Visualization Platform

## 项目概述 (Project Overview)

MoTarium 是一个基于 Three.js 的交互式星空展示工具，灵感来自"LuBirth星穹"概念。该项目旨在通过精确的天体计算和沉浸式可视化，展现用户出生时刻的星空全景。

MoTarium is an interactive celestial visualization tool built with Three.js, inspired by the "LuBirth Starry Sky" concept. The project aims to present a comprehensive celestial panorama of the sky at the moment of a user's birth.

## 主要特性 (Key Features)

- 精确计算用户出生时刻的天体位置
- 可视化展示12星座、9大行星、28星宿
- 交互式时间滑动器
- 多角度视角切换
- 自发光材质系统
- 高性能、响应式的星空渲染

- Precise calculation of celestial body positions at birth
- Visualization of 12 zodiac constellations, 9 planets, and 28 lunar mansions
- Interactive time slider
- Multi-angle perspective switching
- Self-illuminating material system
- High-performance, responsive sky rendering

## 技术栈 (Tech Stack)

- **前端框架 (Frontend):** React + TypeScript
- **3D渲染 (3D Rendering):** Three.js
- **天体计算 (Astronomical Calculations):** 
  - astronomy-engine
  - Swiss Ephemeris
- **数据源 (Data Sources):**
  - HYG星星数据库
  - 自定义28星宿数据集

- **Frontend Framework:** React + TypeScript
- **3D Rendering:** Three.js
- **Astronomical Calculations:** 
  - astronomy-engine
  - Swiss Ephemeris
- **Data Sources:**
  - HYG Star Database
  - Custom 28 Lunar Mansions Dataset

## 快速开始 (Getting Started)

### 前提条件 (Prerequisites)

- Node.js (v16+ 推荐)
- npm 或 yarn
- 现代浏览器 (Chrome, Firefox, Safari 等)

- Node.js (v16+ recommended)
- npm or yarn
- Modern browser (Chrome, Firefox, Safari, etc.)

### 安装 (Installation)

1. 克隆仓库 (Clone the repository)
```bash
git clone https://github.com/yourusername/motarium.git
cd motarium
```

2. 安装依赖 (Install dependencies)
```bash
npm install
# 或 (or)
yarn install
```

3. 启动开发服务器 (Start development server)
```bash
npm start
# 或 (or)
yarn start
```

## 项目架构 (Project Architecture)

```
motarium/
│
├── src/
│   ├── components/     # React 组件
│   ├── hooks/          # 自定义 React Hooks
│   ├── utils/          # 工具函数
│   │   ├── astronomy/  # 天文计算工具
│   │   └── rendering/  # 渲染辅助函数
│   ├── data/           # 静态数据集
│   └── services/       # 外部服务交互
│
├── public/             # 静态资源
├── tests/              # 单元测试
└── docs/               # 项目文档
```

## 开发指南 (Development Guide)

### 贡献 (Contributing)

1. Fork 仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

### 性能优化 (Performance Optimization)

- 使用 WebGL 硬件加速
- 实现视锥剔除
- 优化着色器性能
- 使用实例化渲染大量天体

### 测试 (Testing)

```bash
npm test
# 或 (or)
yarn test
```

## 许可证 (License)

本项目基于 MIT 许可证。详见 `LICENSE` 文件。

This project is licensed under the MIT License. See the `LICENSE` file for details.

## 联系方式 (Contact)

- 项目链接: [https://github.com/yourusername/motarium](https://github.com/yourusername/motarium)
- 项目作者: [Your Name]

## 致谢 (Acknowledgements)

- Three.js
- astronomy-engine
- HYG Star Database
- React 社区