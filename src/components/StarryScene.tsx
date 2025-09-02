import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { AstronomyCalculator, BirthInfo, CelestialPosition } from '../core/astronomy/calculator';
import { CoordinateConverter } from '../core/astronomy/coordinates';
import { CelestialMaterials } from '../core/three/materials';
import { PerformanceOptimizer } from '../utils/performance';

interface StarrySceneProps {
  birthInfo: BirthInfo;
  showConstellations: boolean;
  showMansions: boolean;
  showPlanets: boolean;
  viewMode: 'ecliptic' | 'equatorial';
  onCelestialBodyClick?: (position: CelestialPosition) => void;
}

export const StarryScene: React.FC<StarrySceneProps> = ({
  birthInfo,
  showConstellations,
  showMansions,
  showPlanets,
  viewMode,
  onCelestialBodyClick
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene>();
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const cameraRef = useRef<THREE.PerspectiveCamera>();
  const controlsRef = useRef<OrbitControls>();
  const calculatorRef = useRef<AstronomyCalculator>();
  
  const [celestialPositions, setCelestialPositions] = useState<CelestialPosition[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 初始化Three.js场景
  useEffect(() => {
    if (!mountRef.current) return;

    // 创建场景
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000011);
    sceneRef.current = scene;

    // 创建相机
    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      10000
    );
    camera.position.set(0, 0, 500);
    cameraRef.current = camera;

    // 创建渲染器
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true 
    });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 创建控制器
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 10;
    controls.maxDistance = 2000;
    controlsRef.current = controls;

    // 初始化性能优化器
    const optimizer = PerformanceOptimizer.getInstance();
    optimizer.initialize(renderer, scene);

    // 创建天体计算器
    calculatorRef.current = new AstronomyCalculator(birthInfo);

    // 添加基础场景元素
    setupBasicScene(scene);

    // 开始动画循环
    const animate = () => {
      requestAnimationFrame(animate);
      
      controls.update();
      
      // 更新动画材质
      CelestialMaterials.updateAnimatedMaterials(Date.now() * 0.001);
      
      renderer.render(scene, camera);
    };
    animate();

    // 处理窗口大小调整
    const handleResize = () => {
      if (!mountRef.current || !camera || !renderer) return;
      
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };
    
    window.addEventListener('resize', handleResize);

    // 清理函数
    return () => {
      window.removeEventListener('resize', handleResize);
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
      optimizer.dispose();
    };
  }, []);

  // 计算天体位置
  useEffect(() => {
    const calculatePositions = async () => {
      if (!calculatorRef.current) return;
      
      setIsLoading(true);
      
      try {
        const positions = calculatorRef.current.calculateCelestialPositions(birthInfo.datetime);
        setCelestialPositions(positions);
      } catch (error) {
        console.error('计算天体位置失败:', error);
      }
      
      setIsLoading(false);
    };

    calculatePositions();
  }, [birthInfo]);

  // 更新场景显示
  useEffect(() => {
    if (!sceneRef.current || !celestialPositions.length) return;

    updateSceneElements();
  }, [celestialPositions, showConstellations, showMansions, showPlanets, viewMode]);

  const setupBasicScene = (scene: THREE.Scene) => {
    // 添加天球赤道
    const celestialEquator = CoordinateConverter.createCelestialEquator(1000);
    celestialEquator.name = 'celestialEquator';
    scene.add(celestialEquator);

    // 添加黄道平面
    const eclipticPlane = CoordinateConverter.createEclipticPlane(1000);
    eclipticPlane.name = 'eclipticPlane';
    scene.add(eclipticPlane);

    // 添加恒星背景
    loadAndRenderStars(scene);
  };

  const loadAndRenderStars = async (scene: THREE.Scene) => {
    try {
      // 这里应该加载HYG星表数据
      // 简化示例，创建一些随机恒星
      const starPositions: number[] = [];
      const starColors: number[] = [];
      const starSizes: number[] = [];

      for (let i = 0; i < 5000; i++) {
        // 在天球表面均匀分布
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const radius = 1500;

        starPositions.push(
          radius * Math.sin(phi) * Math.cos(theta),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.sin(theta)
        );

        // 随机颜色和大小
        const color = new THREE.Color().setHSL(Math.random() * 0.2 + 0.1, 0.5, 0.8);
        starColors.push(color.r, color.g, color.b);
        starSizes.push(Math.random() * 3 + 0.5);
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
      geometry.setAttribute('size', new THREE.Float32BufferAttribute(starSizes, 1));

      const material = CelestialMaterials.createStarMaterial();
      const stars = new THREE.Points(geometry, material);
      stars.name = 'stars';
      scene.add(stars);
    } catch (error) {
      console.error('加载恒星数据失败:', error);
    }
  };

  const updateSceneElements = () => {
    const scene = sceneRef.current;
    if (!scene) return;

    // 清除旧的天体对象
    const oldPlanets = scene.getObjectByName('planets');
    if (oldPlanets) scene.remove(oldPlanets);

    if (showPlanets) {
      renderCelestialBodies(scene);
    }

    // 更新其他显示元素...
  };

  const renderCelestialBodies = (scene: THREE.Scene) => {
    const planetsGroup = new THREE.Group();
    planetsGroup.name = 'planets';

    celestialPositions.forEach(position => {
      // 转换坐标
      const coords = viewMode === 'ecliptic' 
        ? CoordinateConverter.eclipticToThreeJS({
            longitude: position.ecliptic.lon,
            latitude: position.ecliptic.lat,
            distance: position.equatorial.dist || 1
          })
        : CoordinateConverter.equatorialToThreeJS({
            ra: position.equatorial.ra,
            dec: position.equatorial.dec,
            distance: position.equatorial.dist || 1
          });

      // 创建天体几何体
      const geometry = new THREE.SphereGeometry(getPlanetSize(position.name), 16, 16);
      const material = position.name === 'sun' 
        ? CelestialMaterials.createSunMaterial()
        : CelestialMaterials.createPlanetMaterial(getPlanetColor(position.name));

      const planet = new THREE.Mesh(geometry, material);
      planet.position.copy(coords);
      planet.userData = { position };
      
      // 添加点击事件
      planet.addEventListener('click', () => {
        onCelestialBodyClick?.(position);
      });

      planetsGroup.add(planet);
    });

    scene.add(planetsGroup);
  };

  const getPlanetSize = (name: string): number => {
    const sizes: { [key: string]: number } = {
      sun: 20,
      moon: 5,
      mercury: 2,
      venus: 3,
      mars: 2.5,
      jupiter: 8,
      saturn: 7,
      uranus: 4,
      neptune: 4
    };
    return sizes[name] || 2;
  };

  const getPlanetColor = (name: string): number => {
    const colors: { [key: string]: number } = {
      sun: 0xffff00,
      moon: 0xcccccc,
      mercury: 0x8c7853,
      venus: 0xffffff,
      mars: 0xff6600,
      jupiter: 0xd8ca9d,
      saturn: 0xfad5a5,
      uranus: 0x4fd0e7,
      neptune: 0x4b70dd
    };
    return colors[name] || 0xffffff;
  };

  return (
    <div 
      ref={mountRef} 
      style={{ 
        width: '100%', 
        height: '100vh',
        position: 'relative'
      }}
    >
      {isLoading && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: 'white',
          fontSize: '18px',
          zIndex: 1000
        }}>
          正在计算天体位置...
        </div>
      )}
    </div>
  );
};