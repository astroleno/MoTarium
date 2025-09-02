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
  const starsRef = useRef<THREE.Points | null>(null);
  const starMaterialRef = useRef<THREE.PointsMaterial | null>(null);

  // 控制状态
  const [showSunMoon, setShowSunMoon] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  
  // 星星控制参数
  const [starSizeMin, setStarSizeMin] = useState(2.0);
  const [starSizeMax, setStarSizeMax] = useState(8.0);
  const [starBrightnessMin, setStarBrightnessMin] = useState(0.3);
  const [starBrightnessMax, setStarBrightnessMax] = useState(1.0);
  const [glowHaloSize, setGlowHaloSize] = useState(1.5);
  
  // 行星控制参数
  const [planetDistance, setPlanetDistance] = useState(25);
  const [planetSizeMultiplier, setPlanetSizeMultiplier] = useState(2.0);

  // 创建圆形星星纹理
  const createStarTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d')!;
    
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

  // 更新星星材质
  const updateStarMaterial = () => {
    if (starMaterialRef.current) {
      starMaterialRef.current.size = starSizeMax;
      starMaterialRef.current.needsUpdate = true;
    }
  };

  // 更新星星颜色和大小
  const updateStarField = () => {
    if (!starsRef.current) return;
    
    const geometry = starsRef.current.geometry as THREE.BufferGeometry;
    const colors = geometry.getAttribute('color') as THREE.BufferAttribute;
    const sizes = geometry.getAttribute('size') as THREE.BufferAttribute;
    
    if (!colors || !sizes) return;
    
    const starCount = colors.count;
    
    for (let i = 0; i < starCount; i++) {
      // 重新计算大小
      const magnitude = Math.random() * 7.5 - 1.5;
      const baseSize = Math.max(starSizeMin, starSizeMax - magnitude * 0.8);
      sizes.setX(i, baseSize);
      
      // 重新计算亮度
      const brightness = starBrightnessMin + (starBrightnessMax - starBrightnessMin) * Math.random();
      
      // 保持原有颜色类型，只调整亮度
      const r = colors.getX(i) * brightness;
      const g = colors.getY(i) * brightness;
      const b = colors.getZ(i) * brightness;
      
      colors.setXYZ(i, r, g, b);
    }
    
    colors.needsUpdate = true;
    sizes.needsUpdate = true;
  };

  useEffect(() => {
    if (!mountRef.current) return;

    console.log('🌟 Creating interactive starry sky scene...');

    try {
      // 计算天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('✅ Celestial positions calculated:', celestialPositions);

      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000008);
      sceneRef.current = scene;

      // 创建相机
      const camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        2000
      );
      camera.position.set(0, 0, 60);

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
      controls.maxDistance = 300;
      controls.autoRotate = false;
      controlsRef.current = controls;

      // 创建可调节的星空背景
      const createInteractiveStarField = () => {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 10000;
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);

        for (let i = 0; i < starCount; i++) {
          const i3 = i * 3;
          
          // 球面分布
          const radius = 600 + Math.random() * 400;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          
          positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i3 + 2] = radius * Math.cos(phi);

          // 星等分布
          const magnitude = Math.random() * 7.5 - 1.5;
          const baseSize = Math.max(starSizeMin, starSizeMax - magnitude * 0.8);
          sizes[i] = baseSize;

          // 恒星类型颜色
          const starType = Math.random();
          const color = new THREE.Color();
          const brightness = starBrightnessMin + (starBrightnessMax - starBrightnessMin) * Math.random();
          
          if (starType > 0.95) {
            color.setRGB(0.6 * brightness, 0.7 * brightness, 1.0 * brightness);
          } else if (starType > 0.85) {
            color.setRGB(0.7 * brightness, 0.8 * brightness, 1.0 * brightness);
          } else if (starType > 0.65) {
            color.setRGB(0.9 * brightness, 0.9 * brightness, 1.0 * brightness);
          } else if (starType > 0.45) {
            color.setRGB(1.0 * brightness, 1.0 * brightness, 0.9 * brightness);
          } else if (starType > 0.25) {
            color.setRGB(1.0 * brightness, 0.95 * brightness, 0.7 * brightness);
          } else if (starType > 0.1) {
            color.setRGB(1.0 * brightness, 0.8 * brightness, 0.5 * brightness);
          } else {
            color.setRGB(1.0 * brightness, 0.6 * brightness, 0.4 * brightness);
          }
          
          colors[i3] = color.r;
          colors[i3 + 1] = color.g;
          colors[i3 + 2] = color.b;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        starGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const starMaterial = new THREE.PointsMaterial({
          size: starSizeMax,
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          opacity: 1.0,
          map: createStarTexture(),
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        
        starMaterialRef.current = starMaterial;
        return new THREE.Points(starGeometry, starMaterial);
      };

      const stars = createInteractiveStarField();
      scene.add(stars);
      starsRef.current = stars;

      // 添加超大超亮的天体（解决不可见问题）
      const addSuperVisibleCelestialBodies = () => {
        celestialBodiesRef.current = [];
        labelsRef.current = [];

        celestialPositions.forEach((position) => {
          if (!showSunMoon && (position.name === 'sun' || position.name === 'moon')) return;
          if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

          try {
            // 使用非常近的距离确保可见
            const coords = viewMode === 'ecliptic' 
              ? CoordinateConverter.eclipticToThreeJS({
                  longitude: position.ecliptic.elon,
                  latitude: position.ecliptic.elat,
                  distance: planetDistance
                })
              : CoordinateConverter.equatorialToThreeJS({
                  ra: position.equatorial.ra,
                  dec: position.equatorial.dec,
                  distance: planetDistance
                });

            // 创建超大的发光天体
            let baseSize = 1.0;
            let color = 0x88aaff;

            switch (position.name.toLowerCase()) {
              case 'sun':
                baseSize = 6.0;
                color = 0xffdd00;
                break;
              case 'moon':
                baseSize = 4.0;
                color = 0xdddddd;
                break;
              case 'mercury':
                baseSize = 2.0;
                color = 0xcccccc;
                break;
              case 'venus':
                baseSize = 3.0;
                color = 0xffcc44;
                break;
              case 'mars':
                baseSize = 2.5;
                color = 0xff4444;
                break;
              case 'jupiter':
                baseSize = 5.0;
                color = 0xddaa77;
                break;
              case 'saturn':
                baseSize = 4.5;
                color = 0xffffaa;
                break;
              case 'uranus':
                baseSize = 3.0;
                color = 0x44aaff;
                break;
              case 'neptune':
                baseSize = 3.0;
                color = 0x4466ff;
                break;
            }

            const size = baseSize * planetSizeMultiplier;

            // 创建主体 - 使用发光材质
            const geometry = new THREE.SphereGeometry(size, 20, 20);
            const material = new THREE.MeshBasicMaterial({ 
              color: color,
              transparent: false
            });

            const celestialBody = new THREE.Mesh(geometry, material);
            celestialBody.position.set(coords.x, coords.y, coords.z);
            
            // 添加多层发光光环确保可见性
            for (let i = 1; i <= 3; i++) {
              const glowSize = size * (1 + i * glowHaloSize * 0.3);
              const glowGeometry = new THREE.SphereGeometry(glowSize, 16, 16);
              const glowMaterial = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.3 / i
              });
              const glow = new THREE.Mesh(glowGeometry, glowMaterial);
              celestialBody.add(glow);
            }
            
            scene.add(celestialBody);
            celestialBodiesRef.current.push(celestialBody);

            // 创建超大标签
            if (showLabels) {
              const createSuperLabel = (text: string) => {
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d')!;
                canvas.width = 512;
                canvas.height = 128;
                
                // 明亮背景
                context.fillStyle = 'rgba(0, 0, 0, 0.9)';
                context.fillRect(0, 0, 512, 128);
                
                // 发光边框
                context.strokeStyle = '#ffff00';
                context.lineWidth = 4;
                context.strokeRect(4, 4, 504, 120);
                
                // 超大文字
                context.fillStyle = '#ffffff';
                context.font = 'bold 36px Arial';
                context.textAlign = 'center';
                context.textBaseline = 'middle';
                context.fillText(text.toUpperCase(), 256, 64);
                
                const texture = new THREE.CanvasTexture(canvas);
                const material = new THREE.MeshBasicMaterial({
                  map: texture,
                  transparent: true,
                  side: THREE.DoubleSide,
                  depthWrite: false
                });
                const geometry = new THREE.PlaneGeometry(25, 6);
                const label = new THREE.Mesh(geometry, material);
                label.position.copy(celestialBody.position);
                label.position.y += size + 8;
                
                return label;
              };

              const label = createSuperLabel(position.name);
              scene.add(label);
              labelsRef.current.push(label);
            }

            console.log(`🌟 SUPER VISIBLE ${position.name} at position (${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)}) size: ${size.toFixed(1)}`);

          } catch (coordError) {
            console.warn(`⚠️ Failed to add ${position.name}:`, coordError);
          }
        });
      };

      addSuperVisibleCelestialBodies();

      // 添加参考网格和坐标轴
      const addReferences = () => {
        const grid = new THREE.GridHelper(200, 20, 0x444444, 0x222222);
        grid.position.y = -80;
        grid.visible = showGrid;
        scene.add(grid);
        gridRef.current = grid;
        
        const axes = new THREE.AxesHelper(50);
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
        
        if (autoRotate && starsRef.current) {
          starsRef.current.rotation.y += 0.0005;
        }
        
        // 天体发光动画
        celestialBodiesRef.current.forEach((body, index) => {
          body.children.forEach((glow, glowIndex) => {
            if (glow.material && 'opacity' in glow.material) {
              glow.material.opacity = (0.1 + 0.05 * Math.sin(time * 2 + index + glowIndex)) / (glowIndex + 1);
            }
          });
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

      console.log('🎭 Interactive starry sky scene created successfully!');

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
      console.error('❌ Interactive scene creation failed:', error);
    }

  }, [birthInfo, viewMode]);

  // 更新星星参数
  useEffect(() => {
    updateStarField();
    updateStarMaterial();
  }, [starSizeMin, starSizeMax, starBrightnessMin, starBrightnessMax]);

  // 更新天体参数
  useEffect(() => {
    if (!sceneRef.current) return;
    
    // 重新添加天体
    celestialBodiesRef.current.forEach(body => sceneRef.current!.remove(body));
    labelsRef.current.forEach(label => sceneRef.current!.remove(label));
    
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
              distance: planetDistance
            })
          : CoordinateConverter.equatorialToThreeJS({
              ra: position.equatorial.ra,
              dec: position.equatorial.dec,
              distance: planetDistance
            });

        let baseSize = 1.0;
        let color = 0x88aaff;

        switch (position.name.toLowerCase()) {
          case 'sun': baseSize = 6.0; color = 0xffdd00; break;
          case 'moon': baseSize = 4.0; color = 0xdddddd; break;
          case 'mercury': baseSize = 2.0; color = 0xcccccc; break;
          case 'venus': baseSize = 3.0; color = 0xffcc44; break;
          case 'mars': baseSize = 2.5; color = 0xff4444; break;
          case 'jupiter': baseSize = 5.0; color = 0xddaa77; break;
          case 'saturn': baseSize = 4.5; color = 0xffffaa; break;
          case 'uranus': baseSize = 3.0; color = 0x44aaff; break;
          case 'neptune': baseSize = 3.0; color = 0x4466ff; break;
        }

        const size = baseSize * planetSizeMultiplier;
        const geometry = new THREE.SphereGeometry(size, 20, 20);
        const material = new THREE.MeshBasicMaterial({ color: color });

        const celestialBody = new THREE.Mesh(geometry, material);
        celestialBody.position.set(coords.x, coords.y, coords.z);
        
        for (let i = 1; i <= 3; i++) {
          const glowSize = size * (1 + i * glowHaloSize * 0.3);
          const glowGeometry = new THREE.SphereGeometry(glowSize, 16, 16);
          const glowMaterial = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3 / i
          });
          const glow = new THREE.Mesh(glowGeometry, glowMaterial);
          celestialBody.add(glow);
        }
        
        sceneRef.current!.add(celestialBody);
        celestialBodiesRef.current.push(celestialBody);

        if (showLabels) {
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d')!;
          canvas.width = 512;
          canvas.height = 128;
          
          context.fillStyle = 'rgba(0, 0, 0, 0.9)';
          context.fillRect(0, 0, 512, 128);
          context.strokeStyle = '#ffff00';
          context.lineWidth = 4;
          context.strokeRect(4, 4, 504, 120);
          context.fillStyle = '#ffffff';
          context.font = 'bold 36px Arial';
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillText(position.name.toUpperCase(), 256, 64);
          
          const texture = new THREE.CanvasTexture(canvas);
          const labelMaterial = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false
          });
          const labelGeometry = new THREE.PlaneGeometry(25, 6);
          const label = new THREE.Mesh(labelGeometry, labelMaterial);
          label.position.copy(celestialBody.position);
          label.position.y += size + 8;
          
          sceneRef.current!.add(label);
          labelsRef.current.push(label);
        }
      } catch (error) {
        console.warn(`⚠️ Failed to update ${position.name}:`, error);
      }
    });

  }, [showSunMoon, showPlanets, showLabels, planetDistance, planetSizeMultiplier, glowHaloSize]);

  // 处理其他控制
  useEffect(() => {
    if (gridRef.current) gridRef.current.visible = showGrid;
    if (axesRef.current) axesRef.current.visible = showGrid;
  }, [showGrid]);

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
          background: '#000008'
        }} 
      />
      
      {/* 交互控制面板 */}
      <div style={{
        position: 'fixed',
        top: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.9)',
        color: 'white',
        padding: '20px',
        borderRadius: '15px',
        fontSize: '13px',
        zIndex: 1000,
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 10px 40px rgba(0,0,0,0.7)',
        maxWidth: '300px',
        maxHeight: '80vh',
        overflowY: 'auto'
      }}>
        <div style={{ marginBottom: '15px', fontWeight: 'bold', fontSize: '16px', color: '#ffdd44' }}>
          🌟 星空交互控制台
        </div>
        
        {/* 基本开关 */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ marginBottom: '8px', color: '#cccccc' }}>基础控制</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={showSunMoon} 
                onChange={(e) => setShowSunMoon(e.target.checked)}
                style={{ transform: 'scale(1.2)' }}
              />
              🌞🌙 太阳月亮
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={showLabels} 
                onChange={(e) => setShowLabels(e.target.checked)}
                style={{ transform: 'scale(1.2)' }}
              />
              🏷️ 天体标签
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={showGrid} 
                onChange={(e) => setShowGrid(e.target.checked)}
                style={{ transform: 'scale(1.2)' }}
              />
              📐 网格坐标
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={autoRotate} 
                onChange={(e) => setAutoRotate(e.target.checked)}
                style={{ transform: 'scale(1.2)' }}
              />
              🔄 自动旋转
            </label>
          </div>
        </div>

        {/* 星星控制 */}
        <div style={{ marginBottom: '20px', borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '15px' }}>
          <div style={{ marginBottom: '10px', color: '#cccccc' }}>⭐ 星星参数</div>
          
          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>最小大小: {starSizeMin.toFixed(1)}</label>
            <input 
              type="range" 
              min="0.5" 
              max="10" 
              step="0.5" 
              value={starSizeMin} 
              onChange={(e) => setStarSizeMin(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>最大大小: {starSizeMax.toFixed(1)}</label>
            <input 
              type="range" 
              min="2" 
              max="20" 
              step="0.5" 
              value={starSizeMax} 
              onChange={(e) => setStarSizeMax(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>最小亮度: {starBrightnessMin.toFixed(2)}</label>
            <input 
              type="range" 
              min="0.1" 
              max="1" 
              step="0.05" 
              value={starBrightnessMin} 
              onChange={(e) => setStarBrightnessMin(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>最大亮度: {starBrightnessMax.toFixed(2)}</label>
            <input 
              type="range" 
              min="0.5" 
              max="2" 
              step="0.05" 
              value={starBrightnessMax} 
              onChange={(e) => setStarBrightnessMax(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        {/* 行星控制 */}
        <div style={{ marginBottom: '15px', borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '15px' }}>
          <div style={{ marginBottom: '10px', color: '#cccccc' }}>🪐 行星参数</div>
          
          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>距离: {planetDistance}</label>
            <input 
              type="range" 
              min="10" 
              max="80" 
              step="5" 
              value={planetDistance} 
              onChange={(e) => setPlanetDistance(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>大小倍数: {planetSizeMultiplier.toFixed(1)}</label>
            <input 
              type="range" 
              min="0.5" 
              max="5" 
              step="0.1" 
              value={planetSizeMultiplier} 
              onChange={(e) => setPlanetSizeMultiplier(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>光晕大小: {glowHaloSize.toFixed(1)}</label>
            <input 
              type="range" 
              min="0.5" 
              max="3" 
              step="0.1" 
              value={glowHaloSize} 
              onChange={(e) => setGlowHaloSize(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        </div>
        
        <div style={{ 
          paddingTop: '10px', 
          borderTop: '1px solid rgba(255,255,255,0.2)',
          fontSize: '11px',
          color: 'rgba(255,255,255,0.6)'
        }}>
          💡 鼠标拖拽旋转，滚轮缩放
        </div>
      </div>
    </div>
  );
};