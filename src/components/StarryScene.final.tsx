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
  const [showGrid, setShowGrid] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);

  // 创建圆形星星纹理
  const createStarTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d')!;
    
    // 创建径向渐变使星星看起来是圆形发光
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.1, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.6, 'rgba(255,255,255,0.3)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    
    return new THREE.CanvasTexture(canvas);
  };

  useEffect(() => {
    if (!mountRef.current) return;

    console.log('🌟 Creating final starry sky scene...');

    try {
      // 计算天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('✅ Celestial positions calculated:', celestialPositions);

      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000011);
      sceneRef.current = scene;

      // 创建相机
      const camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        2000
      );
      camera.position.set(0, 0, 50);

      // 创建渲染器
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      mountRef.current.appendChild(renderer.domElement);

      // 添加控制器
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.1;
      controls.minDistance = 5;
      controls.maxDistance = 200;
      controls.autoRotate = false;
      controlsRef.current = controls;

      // 创建真实的星空背景（使用HYG星表数据模拟）
      const createRealisticStarField = () => {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 8000;
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);

        for (let i = 0; i < starCount; i++) {
          const i3 = i * 3;
          
          // 球面分布
          const radius = 500 + Math.random() * 200;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          
          positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i3 + 2] = radius * Math.cos(phi);

          // 模拟真实星等分布（-1.5到6.0等）
          const magnitude = Math.random() * 7.5 - 1.5;
          
          // 根据星等计算大小（越亮的星星越大）
          const size = Math.max(0.5, 4.0 - magnitude * 0.5);
          sizes[i] = size;

          // 根据恒星类型分配颜色
          const starType = Math.random();
          const color = new THREE.Color();
          
          if (starType > 0.95) {
            // O型星 - 蓝白色，非常热
            color.setRGB(0.6, 0.7, 1.0);
          } else if (starType > 0.85) {
            // B型星 - 蓝白色
            color.setRGB(0.7, 0.8, 1.0);
          } else if (starType > 0.65) {
            // A型星 - 白色
            color.setRGB(0.9, 0.9, 1.0);
          } else if (starType > 0.45) {
            // F型星 - 黄白色
            color.setRGB(1.0, 1.0, 0.9);
          } else if (starType > 0.25) {
            // G型星 - 黄色（像太阳）
            color.setRGB(1.0, 0.95, 0.7);
          } else if (starType > 0.1) {
            // K型星 - 橙色
            color.setRGB(1.0, 0.8, 0.5);
          } else {
            // M型星 - 红色
            color.setRGB(1.0, 0.6, 0.4);
          }

          // 亮度调节
          const brightness = Math.max(0.3, 1.0 - magnitude * 0.15);
          color.multiplyScalar(brightness);
          
          colors[i3] = color.r;
          colors[i3 + 1] = color.g;
          colors[i3 + 2] = color.b;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        starGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        // 使用圆形纹理的点材质
        const starMaterial = new THREE.PointsMaterial({
          size: 2.0,
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          opacity: 1.0,
          map: createStarTexture(),
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });

        return new THREE.Points(starGeometry, starMaterial);
      };

      const stars = createRealisticStarField();
      scene.add(stars);

      // 添加天体 - 使用更大更明显的尺寸
      const addCelestialBodies = () => {
        celestialBodiesRef.current = [];
        labelsRef.current = [];

        celestialPositions.forEach((position) => {
          // 根据设置过滤太阳月亮
          if (!showSunMoon && (position.name === 'sun' || position.name === 'moon')) return;
          // 根据设置过滤行星
          if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

          try {
            // 转换坐标，使用更近的固定距离
            const coords = viewMode === 'ecliptic' 
              ? CoordinateConverter.eclipticToThreeJS({
                  longitude: position.ecliptic.elon,
                  latitude: position.ecliptic.elat,
                  distance: 40 // 更近的距离
                })
              : CoordinateConverter.equatorialToThreeJS({
                  ra: position.equatorial.ra,
                  dec: position.equatorial.dec,
                  distance: 40
                });

            // 创建发光的天体（使用发光材质确保可见）
            let geometry: THREE.BufferGeometry;
            let material: THREE.Material;
            let size = 1.0;

            // 为每个天体创建独特的外观
            switch (position.name.toLowerCase()) {
              case 'sun':
                size = 4.0;
                geometry = new THREE.SphereGeometry(size, 20, 20);
                // 太阳使用自发光材质
                material = new THREE.MeshBasicMaterial({ 
                  color: 0xffdd00,
                  transparent: false
                });
                break;

              case 'moon':
                size = 2.5;
                geometry = new THREE.SphereGeometry(size, 16, 16);
                material = new THREE.MeshBasicMaterial({ 
                  color: 0xdddddd
                });
                break;

              case 'mercury':
                size = 1.0;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0xaaaaaa });
                break;

              case 'venus':
                size = 1.5;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0xffbb33 });
                break;

              case 'mars':
                size = 1.2;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0xff4444 });
                break;

              case 'jupiter':
                size = 3.0;
                geometry = new THREE.SphereGeometry(size, 16, 16);
                material = new THREE.MeshBasicMaterial({ color: 0xddaa77 });
                break;

              case 'saturn':
                size = 2.5;
                geometry = new THREE.SphereGeometry(size, 16, 16);
                material = new THREE.MeshBasicMaterial({ color: 0xffffaa });
                break;

              case 'uranus':
                size = 1.8;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0x44aaff });
                break;

              case 'neptune':
                size = 1.8;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0x4466ff });
                break;

              default:
                size = 1.0;
                geometry = new THREE.SphereGeometry(size, 12, 12);
                material = new THREE.MeshBasicMaterial({ color: 0x88aaff });
                break;
            }

            const celestialBody = new THREE.Mesh(geometry, material);
            celestialBody.position.set(coords.x, coords.y, coords.z);
            
            // 为所有天体添加发光光环（确保可见性）
            const glowSize = size * 1.5;
            const glowGeometry = new THREE.SphereGeometry(glowSize, 12, 12);
            const glowMaterial = new THREE.MeshBasicMaterial({
              color: material.color,
              transparent: true,
              opacity: 0.2
            });
            const glow = new THREE.Mesh(glowGeometry, glowMaterial);
            celestialBody.add(glow);
            
            scene.add(celestialBody);
            celestialBodiesRef.current.push(celestialBody);

            // 创建标签
            if (showLabels) {
              const createLabel = (text: string) => {
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d')!;
                canvas.width = 256;
                canvas.height = 64;
                
                // 清晰的背景和边框
                context.fillStyle = 'rgba(0, 0, 0, 0.9)';
                context.fillRect(0, 0, 256, 64);
                context.strokeStyle = '#ffffff';
                context.lineWidth = 2;
                context.strokeRect(2, 2, 252, 60);
                
                // 大而清晰的文字
                context.fillStyle = '#ffffff';
                context.font = 'bold 24px Arial';
                context.textAlign = 'center';
                context.textBaseline = 'middle';
                context.fillText(text.toUpperCase(), 128, 32);
                
                const texture = new THREE.CanvasTexture(canvas);
                const material = new THREE.MeshBasicMaterial({
                  map: texture,
                  transparent: true,
                  side: THREE.DoubleSide,
                  depthWrite: false
                });
                const geometry = new THREE.PlaneGeometry(15, 4);
                const label = new THREE.Mesh(geometry, material);
                label.position.copy(celestialBody.position);
                label.position.y += size + 5;
                
                return label;
              };

              const label = createLabel(position.name);
              scene.add(label);
              labelsRef.current.push(label);
            }

            console.log(`✨ Added ${position.name} at position (${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)}) size: ${size}`);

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
        grid.position.y = -60;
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
        
        // 天体发光动画
        celestialBodiesRef.current.forEach((body, index) => {
          const glow = body.children[0];
          if (glow) {
            glow.material.opacity = 0.15 + 0.05 * Math.sin(time * 2 + index);
          }
        });
        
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

      console.log('🎭 Final starry sky scene created successfully!');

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
      console.error('❌ Final scene creation failed:', error);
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
              distance: 40
            })
          : CoordinateConverter.equatorialToThreeJS({
              ra: position.equatorial.ra,
              dec: position.equatorial.dec,
              distance: 40
            });

        let size = 1.0;
        let geometry: THREE.BufferGeometry;
        let material: THREE.Material;
        let color = 0x88aaff;

        switch (position.name.toLowerCase()) {
          case 'sun':
            size = 4.0;
            color = 0xffdd00;
            break;
          case 'moon':
            size = 2.5;
            color = 0xdddddd;
            break;
          case 'mercury':
            size = 1.0;
            color = 0xaaaaaa;
            break;
          case 'venus':
            size = 1.5;
            color = 0xffbb33;
            break;
          case 'mars':
            size = 1.2;
            color = 0xff4444;
            break;
          case 'jupiter':
            size = 3.0;
            color = 0xddaa77;
            break;
          case 'saturn':
            size = 2.5;
            color = 0xffffaa;
            break;
          case 'uranus':
            size = 1.8;
            color = 0x44aaff;
            break;
          case 'neptune':
            size = 1.8;
            color = 0x4466ff;
            break;
        }

        geometry = new THREE.SphereGeometry(size, 16, 16);
        material = new THREE.MeshBasicMaterial({ color: color });

        const celestialBody = new THREE.Mesh(geometry, material);
        celestialBody.position.set(coords.x, coords.y, coords.z);
        
        // 发光光环
        const glowGeometry = new THREE.SphereGeometry(size * 1.5, 12, 12);
        const glowMaterial = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: 0.2
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        celestialBody.add(glow);
        
        sceneRef.current!.add(celestialBody);
        celestialBodiesRef.current.push(celestialBody);

        // 添加标签
        if (showLabels) {
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d')!;
          canvas.width = 256;
          canvas.height = 64;
          
          context.fillStyle = 'rgba(0, 0, 0, 0.9)';
          context.fillRect(0, 0, 256, 64);
          context.strokeStyle = '#ffffff';
          context.lineWidth = 2;
          context.strokeRect(2, 2, 252, 60);
          context.fillStyle = '#ffffff';
          context.font = 'bold 24px Arial';
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillText(position.name.toUpperCase(), 128, 32);
          
          const texture = new THREE.CanvasTexture(canvas);
          const labelMaterial = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false
          });
          const labelGeometry = new THREE.PlaneGeometry(15, 4);
          const label = new THREE.Mesh(labelGeometry, labelMaterial);
          label.position.copy(celestialBody.position);
          label.position.y += size + 5;
          
          sceneRef.current!.add(label);
          labelsRef.current.push(label);
        }
        
        console.log(`🔄 Updated ${position.name} at (${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)})`);
      } catch (error) {
        console.warn(`⚠️ Failed to update ${position.name}:`, error);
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
          background: '#000011'
        }} 
      />
      
      {/* 控制面板 */}
      <div style={{
        position: 'fixed',
        top: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.85)',
        color: 'white',
        padding: '18px',
        borderRadius: '12px',
        fontSize: '14px',
        zIndex: 1000,
        backdropFilter: 'blur(15px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)'
      }}>
        <div style={{ marginBottom: '12px', fontWeight: 'bold', fontSize: '16px' }}>🌟 星空控制面板</div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={showSunMoon} 
              onChange={(e) => setShowSunMoon(e.target.checked)}
              style={{ transform: 'scale(1.2)' }}
            />
            🌞🌙 太阳月亮
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={showLabels} 
              onChange={(e) => setShowLabels(e.target.checked)}
              style={{ transform: 'scale(1.2)' }}
            />
            🏷️ 天体标签
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={showGrid} 
              onChange={(e) => setShowGrid(e.target.checked)}
              style={{ transform: 'scale(1.2)' }}
            />
            📐 网格坐标
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={autoRotate} 
              onChange={(e) => setAutoRotate(e.target.checked)}
              style={{ transform: 'scale(1.2)' }}
            />
            🔄 自动旋转
          </label>
        </div>
        
        <div style={{ 
          marginTop: '15px', 
          paddingTop: '15px', 
          borderTop: '1px solid rgba(255,255,255,0.2)',
          fontSize: '12px',
          color: 'rgba(255,255,255,0.7)'
        }}>
          💡 鼠标拖拽旋转，滚轮缩放
        </div>
      </div>
    </div>
  );
};