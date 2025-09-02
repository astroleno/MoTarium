import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BirthInfo, AstronomyCalculator } from '../core/astronomy/calculator';
import { CoordinateConverter } from '../core/astronomy/coordinates';

interface StarrySceneProps {
  birthInfo: BirthInfo;
  showConstellations: boolean;
  showMansions: boolean;
  showPlanets: boolean;
  viewMode: 'ecliptic' | 'equatorial';
}

export const StarryScene: React.FC<StarrySceneProps> = ({
  birthInfo,
  showConstellations,
  showMansions,
  showPlanets,
  viewMode
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const celestialBodiesRef = useRef<THREE.Object3D[]>([]);
  const labelsRef = useRef<THREE.Object3D[]>([]);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const axesRef = useRef<THREE.AxesHelper | null>(null);

  // 控制状态
  const [showSunMoon, setShowSunMoon] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;

    console.log('🌟 Creating optimized starry sky scene...');

    try {
      // 计算天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('✅ Celestial positions calculated:', celestialPositions);

      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000511);
      sceneRef.current = scene;

      // 创建相机
      const camera = new THREE.PerspectiveCamera(
        60,
        window.innerWidth / window.innerHeight,
        0.1,
        2000
      );
      camera.position.set(0, 0, 80);

      // 创建渲染器
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      mountRef.current.appendChild(renderer.domElement);

      // 添加控制器
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.1;
      controls.minDistance = 10;
      controls.maxDistance = 300;
      controls.autoRotate = false;
      controlsRef.current = controls;

      // 创建大而明亮的星空背景
      const createStarField = () => {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 5000;
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);

        for (let i = 0; i < starCount; i++) {
          const i3 = i * 3;
          
          // 球面分布
          const radius = 400 + Math.random() * 300;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          
          positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i3 + 2] = radius * Math.cos(phi);

          // 明亮的星星颜色
          const color = new THREE.Color();
          const temp = Math.random();
          const brightness = 0.8 + Math.random() * 0.2; // 更亮
          
          if (temp > 0.9) {
            color.setRGB(0.7 * brightness, 0.8 * brightness, 1.0 * brightness); // 蓝白色
          } else if (temp > 0.7) {
            color.setRGB(1.0 * brightness, 0.8 * brightness, 0.5 * brightness); // 橙色
          } else {
            color.setRGB(1.0 * brightness, 1.0 * brightness, 0.95 * brightness); // 白色
          }
          
          colors[i3] = color.r;
          colors[i3 + 1] = color.g;
          colors[i3 + 2] = color.b;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // 更大更亮的星星材质
        const starMaterial = new THREE.PointsMaterial({
          size: 3.0, // 增大星星尺寸
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          opacity: 1.0 // 完全不透明
        });

        return new THREE.Points(starGeometry, starMaterial);
      };

      const stars = createStarField();
      scene.add(stars);

      // 添加天体
      const addCelestialBodies = () => {
        celestialBodiesRef.current = [];
        labelsRef.current = [];

        celestialPositions.forEach((position) => {
          // 根据设置过滤太阳月亮
          if (!showSunMoon && (position.name === 'sun' || position.name === 'moon')) return;
          // 根据设置过滤行星
          if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

          try {
            // 转换坐标，使用固定近距离
            const coords = viewMode === 'ecliptic' 
              ? CoordinateConverter.eclipticToThreeJS({
                  longitude: position.ecliptic.elon,
                  latitude: position.ecliptic.elat,
                  distance: 60 // 固定距离便于观察
                })
              : CoordinateConverter.equatorialToThreeJS({
                  ra: position.equatorial.ra,
                  dec: position.equatorial.dec,
                  distance: 60
                });

            // 创建大而明亮的天体
            let geometry: THREE.BufferGeometry;
            let material: THREE.Material;
            let size = 1.5; // 基础大小

            switch (position.name.toLowerCase()) {
              case 'sun':
                size = 5.0;
                geometry = new THREE.SphereGeometry(size, 20, 20);
                material = new THREE.MeshBasicMaterial({ 
                  color: 0xffdd00
                });
                break;

              case 'moon':
                size = 3.0;
                geometry = new THREE.SphereGeometry(size, 16, 16);
                material = new THREE.MeshBasicMaterial({ 
                  color: 0xcccccc
                });
                break;

              case 'mars':
                size = 2.0;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0xff3333 });
                break;

              case 'venus':
                size = 2.5;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0xffcc33 });
                break;

              case 'jupiter':
                size = 4.0;
                geometry = new THREE.SphereGeometry(size, 16, 16);
                material = new THREE.MeshBasicMaterial({ color: 0xddaa66 });
                break;

              case 'saturn':
                size = 3.5;
                geometry = new THREE.SphereGeometry(size, 16, 16);
                material = new THREE.MeshBasicMaterial({ color: 0xffdd99 });
                break;

              default:
                size = 1.8;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ 
                  color: 0x66aaff
                });
                break;
            }

            const celestialBody = new THREE.Mesh(geometry, material);
            celestialBody.position.set(coords.x, coords.y, coords.z);
            
            scene.add(celestialBody);
            celestialBodiesRef.current.push(celestialBody);

            // 创建标签
            if (showLabels) {
              const createLabel = (text: string) => {
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d')!;
                canvas.width = 256;
                canvas.height = 64;
                
                // 背景
                context.fillStyle = 'rgba(0, 0, 0, 0.8)';
                context.fillRect(0, 0, 256, 64);
                
                // 边框
                context.strokeStyle = '#ffffff';
                context.lineWidth = 2;
                context.strokeRect(2, 2, 252, 60);
                
                // 文字
                context.fillStyle = '#ffffff';
                context.font = 'bold 20px Arial';
                context.textAlign = 'center';
                context.textBaseline = 'middle';
                context.fillText(text.toUpperCase(), 128, 32);
                
                const texture = new THREE.CanvasTexture(canvas);
                const material = new THREE.MeshBasicMaterial({
                  map: texture,
                  transparent: true,
                  side: THREE.DoubleSide
                });
                const geometry = new THREE.PlaneGeometry(12, 3);
                const label = new THREE.Mesh(geometry, material);
                label.position.copy(celestialBody.position);
                label.position.y += size + 4;
                
                return label;
              };

              const label = createLabel(position.name);
              scene.add(label);
              labelsRef.current.push(label);
            }

            console.log(`✨ Added ${position.name} at position:`, coords, 'size:', size);

          } catch (coordError) {
            console.warn(`⚠️ Failed to add ${position.name}:`, coordError);
          }
        });
      };

      addCelestialBodies();

      // 添加参考网格和坐标轴
      const addReferences = () => {
        // 网格
        const grid = new THREE.GridHelper(200, 20, 0x444444, 0x222222);
        grid.position.y = -80;
        grid.visible = showGrid;
        scene.add(grid);
        gridRef.current = grid;
        
        // 坐标轴
        const axes = new THREE.AxesHelper(30);
        axes.visible = showGrid;
        scene.add(axes);
        axesRef.current = axes;
      };

      addReferences();

      // 渲染循环
      let time = 0;
      const animate = () => {
        requestAnimationFrame(animate);
        time += 0.01;
        
        controls.update();
        
        // 背景星星缓慢旋转
        if (autoRotate) {
          stars.rotation.y += 0.0005;
        }
        
        renderer.render(scene, camera);
      };
      
      animate();

      // 窗口大小调整
      const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener('resize', handleResize);

      console.log('🎭 Optimized starry sky scene created successfully!');

      // 清理函数
      return () => {
        window.removeEventListener('resize', handleResize);
        if (controls) controls.dispose();
        if (mountRef.current && renderer.domElement) {
          mountRef.current.removeChild(renderer.domElement);
        }
        renderer.dispose();
        scene.clear();
      };

    } catch (error) {
      console.error('❌ Optimized scene creation failed:', error);
    }

  }, [birthInfo, viewMode]); // 移除其他依赖，单独处理

  // 单独处理显示设置的变化
  useEffect(() => {
    if (!sceneRef.current) return;

    // 重新添加天体
    // 清除现有的天体和标签
    celestialBodiesRef.current.forEach(body => sceneRef.current!.remove(body));
    labelsRef.current.forEach(label => sceneRef.current!.remove(label));
    
    // 重新计算和添加
    const calculator = new AstronomyCalculator(birthInfo);
    const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
    
    celestialBodiesRef.current = [];
    labelsRef.current = [];

    celestialPositions.forEach((position) => {
      if (!showSunMoon && (position.name === 'sun' || position.name === 'moon')) return;
      if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

      try {
        const coords = viewMode === 'ecliptic' 
          ? CoordinateConverter.eclipticToThreeJS({
              longitude: position.ecliptic.elon,
              latitude: position.ecliptic.elat,
              distance: 60
            })
          : CoordinateConverter.equatorialToThreeJS({
              ra: position.equatorial.ra,
              dec: position.equatorial.dec,
              distance: 60
            });

        let size = 1.5;
        let geometry: THREE.BufferGeometry;
        let material: THREE.Material;

        switch (position.name.toLowerCase()) {
          case 'sun':
            size = 5.0;
            geometry = new THREE.SphereGeometry(size, 20, 20);
            material = new THREE.MeshBasicMaterial({ color: 0xffdd00 });
            break;
          case 'moon':
            size = 3.0;
            geometry = new THREE.SphereGeometry(size, 16, 16);
            material = new THREE.MeshBasicMaterial({ color: 0xcccccc });
            break;
          case 'mars':
            size = 2.0;
            geometry = new THREE.SphereGeometry(size, 12, 12);
            material = new THREE.MeshBasicMaterial({ color: 0xff3333 });
            break;
          case 'venus':
            size = 2.5;
            geometry = new THREE.SphereGeometry(size, 12, 12);
            material = new THREE.MeshBasicMaterial({ color: 0xffcc33 });
            break;
          case 'jupiter':
            size = 4.0;
            geometry = new THREE.SphereGeometry(size, 16, 16);
            material = new THREE.MeshBasicMaterial({ color: 0xddaa66 });
            break;
          default:
            size = 1.8;
            geometry = new THREE.SphereGeometry(size, 12, 12);
            material = new THREE.MeshBasicMaterial({ color: 0x66aaff });
            break;
        }

        const celestialBody = new THREE.Mesh(geometry, material);
        celestialBody.position.set(coords.x, coords.y, coords.z);
        
        sceneRef.current!.add(celestialBody);
        celestialBodiesRef.current.push(celestialBody);

        // 添加标签
        if (showLabels) {
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d')!;
          canvas.width = 256;
          canvas.height = 64;
          
          context.fillStyle = 'rgba(0, 0, 0, 0.8)';
          context.fillRect(0, 0, 256, 64);
          context.strokeStyle = '#ffffff';
          context.lineWidth = 2;
          context.strokeRect(2, 2, 252, 60);
          context.fillStyle = '#ffffff';
          context.font = 'bold 20px Arial';
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillText(position.name.toUpperCase(), 128, 32);
          
          const texture = new THREE.CanvasTexture(canvas);
          const labelMaterial = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide
          });
          const labelGeometry = new THREE.PlaneGeometry(12, 3);
          const label = new THREE.Mesh(labelGeometry, labelMaterial);
          label.position.copy(celestialBody.position);
          label.position.y += size + 4;
          
          sceneRef.current!.add(label);
          labelsRef.current.push(label);
        }
      } catch (error) {
        console.warn(`⚠️ Failed to add ${position.name}:`, error);
      }
    });

  }, [showSunMoon, showPlanets, showLabels]);

  // 处理网格显示
  useEffect(() => {
    if (gridRef.current) gridRef.current.visible = showGrid;
    if (axesRef.current) axesRef.current.visible = showGrid;
  }, [showGrid]);

  // 处理自动旋转
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div 
        ref={mountRef} 
        style={{ 
          width: '100%', 
          height: '100%', 
          background: '#000511'
        }} 
      />
      
      {/* 控制面板 */}
      <div style={{
        position: 'fixed',
        top: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '15px',
        borderRadius: '10px',
        fontSize: '14px',
        zIndex: 1000,
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.3)'
      }}>
        <div style={{ marginBottom: '10px', fontWeight: 'bold' }}>🌟 星空控制</div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={showSunMoon} 
              onChange={(e) => setShowSunMoon(e.target.checked)}
            />
            🌞🌙 太阳月亮
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={showLabels} 
              onChange={(e) => setShowLabels(e.target.checked)}
            />
            🏷️ 天体标签
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={showGrid} 
              onChange={(e) => setShowGrid(e.target.checked)}
            />
            📐 网格坐标
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={autoRotate} 
              onChange={(e) => setAutoRotate(e.target.checked)}
            />
            🔄 自动旋转
          </label>
        </div>
      </div>
    </div>
  );
};