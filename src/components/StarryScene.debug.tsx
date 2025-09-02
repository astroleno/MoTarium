import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BirthInfo, AstronomyCalculator } from '../core/astronomy/calculator';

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
  const [planetDistance, setPlanetDistance] = useState(15);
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

  // 简单的坐标转换（绕过复杂的转换器）
  const simpleCoordinateConvert = (elon: number, elat: number, distance: number) => {
    // 将黄道坐标直接转换为笛卡尔坐标
    const lonRad = (elon * Math.PI) / 180;
    const latRad = (elat * Math.PI) / 180;
    
    const x = distance * Math.cos(latRad) * Math.cos(lonRad);
    const y = distance * Math.sin(latRad);
    const z = distance * Math.cos(latRad) * Math.sin(lonRad);
    
    return { x, y, z };
  };

  // 十二星座的基础连线数据（简化版本）
  const createConstellationLines = () => {
    const constellationGroup = new THREE.Group();
    const radius = 800; // 星座连线半径
    
    // 十二星座的黄道位置（每30度一个星座）
    const constellations = [
      { name: 'Aries', start: 0, end: 30, color: 0xff6666 },
      { name: 'Taurus', start: 30, end: 60, color: 0x66ff66 },
      { name: 'Gemini', start: 60, end: 90, color: 0x6666ff },
      { name: 'Cancer', start: 90, end: 120, color: 0xffff66 },
      { name: 'Leo', start: 120, end: 150, color: 0xff66ff },
      { name: 'Virgo', start: 150, end: 180, color: 0x66ffff },
      { name: 'Libra', start: 180, end: 210, color: 0xffa366 },
      { name: 'Scorpio', start: 210, end: 240, color: 0xa366ff },
      { name: 'Sagittarius', start: 240, end: 270, color: 0x66ffa3 },
      { name: 'Capricorn', start: 270, end: 300, color: 0xffa366 },
      { name: 'Aquarius', start: 300, end: 330, color: 0x66a3ff },
      { name: 'Pisces', start: 330, end: 360, color: 0xa3ff66 }
    ];

    constellations.forEach(constellation => {
      // 创建星座边界线
      const geometry = new THREE.BufferGeometry();
      const positions = [];
      
      // 创建星座的矩形边界
      const startRad = (constellation.start * Math.PI) / 180;
      const endRad = (constellation.end * Math.PI) / 180;
      const innerRadius = radius - 50;
      const outerRadius = radius + 50;
      
      // 四个角的点
      positions.push(
        innerRadius * Math.cos(startRad), 0, innerRadius * Math.sin(startRad), // 内起点
        outerRadius * Math.cos(startRad), 0, outerRadius * Math.sin(startRad), // 外起点
        outerRadius * Math.cos(endRad), 0, outerRadius * Math.sin(endRad),     // 外终点
        innerRadius * Math.cos(endRad), 0, innerRadius * Math.sin(endRad),     // 内终点
        innerRadius * Math.cos(startRad), 0, innerRadius * Math.sin(startRad)  // 回到起点
      );
      
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      
      const material = new THREE.LineBasicMaterial({ 
        color: constellation.color,
        transparent: true,
        opacity: 0.6
      });
      
      const line = new THREE.Line(geometry, material);
      constellationGroup.add(line);
    });
    
    return constellationGroup;
  };

  useEffect(() => {
    if (!mountRef.current) return;

    console.log('🔧 Creating DEBUG starry sky scene...');

    try {
      // 计算天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('✅ Celestial positions calculated:', celestialPositions);

      // 打印每个天体的原始坐标
      celestialPositions.forEach(pos => {
        console.log(`🔍 ${pos.name} raw coords:`, {
          ecliptic: { elon: pos.ecliptic.elon, elat: pos.ecliptic.elat },
          equatorial: { ra: pos.equatorial.ra, dec: pos.equatorial.dec }
        });
      });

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

      // 创建星空背景（简化版本，更容易调试）
      const createSimpleStarField = () => {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 5000;
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);

        for (let i = 0; i < starCount; i++) {
          const i3 = i * 3;
          
          // 球面分布
          const radius = 500 + Math.random() * 300;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          
          positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i3 + 2] = radius * Math.cos(phi);

          // 简单的大小和颜色
          const magnitude = Math.random() * 6;
          const size = Math.max(starSizeMin, starSizeMax - magnitude);
          sizes[i] = size;

          // 光晕只对最亮的1/20星体起作用
          const brightness = starBrightnessMin + (starBrightnessMax - starBrightnessMin) * Math.random();
          const isBright = magnitude < 1.2; // 最亮的1/20左右（星等<1.2）
          const glowMultiplier = isBright ? (1 + glowHaloSize * 0.5) : 1;
          colors[i3] = brightness * glowMultiplier;
          colors[i3 + 1] = brightness * glowMultiplier;
          colors[i3 + 2] = brightness * 1.1 * glowMultiplier;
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

        return new THREE.Points(starGeometry, starMaterial);
      };

      const stars = createSimpleStarField();
      scene.add(stars);
      starsRef.current = stars;

      // 创建十二星座连线
      if (showConstellations) {
        const constellationLines = createConstellationLines();
        scene.add(constellationLines);
      }

      // 添加简单可见的天体
      const addSimpleCelestialBodies = () => {
        celestialBodiesRef.current = [];
        labelsRef.current = [];

        celestialPositions.forEach((position, index) => {
          if (!showSunMoon && (position.name === 'sun' || position.name === 'moon')) return;
          if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

          try {
            // 使用简单的坐标转换
            let coords;
            
            if (position.ecliptic && position.ecliptic.elon !== undefined && position.ecliptic.elat !== undefined) {
              // 使用真实的天体位置，不添加随机偏移
              coords = simpleCoordinateConvert(position.ecliptic.elon, position.ecliptic.elat, planetDistance);
              console.log(`🌍 ${position.name} real position: elon=${position.ecliptic.elon.toFixed(1)}°, elat=${position.ecliptic.elat.toFixed(1)}°, coords=(${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)})`);
            } else {
              // 如果没有有效坐标，使用后备位置
              const angle = (index / celestialPositions.length) * Math.PI * 2;
              coords = {
                x: planetDistance * Math.cos(angle),
                y: Math.sin(angle) * 10,
                z: planetDistance * Math.sin(angle)
              };
              console.log(`⚠️  ${position.name} using fallback position: coords=(${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)})`);
            }

            // 确保坐标有效
            if (isNaN(coords.x) || isNaN(coords.y) || isNaN(coords.z)) {
              const angle = (index / celestialPositions.length) * Math.PI * 2;
              coords = {
                x: planetDistance * Math.cos(angle),
                y: Math.sin(angle) * 5,
                z: planetDistance * Math.sin(angle)
              };
            }

            let baseSize = 1.0;
            let color = 0x88aaff;

            switch (position.name.toLowerCase()) {
              case 'sun': baseSize = 0.8; color = 0xffdd00; break;
              case 'moon': baseSize = 0.6; color = 0xdddddd; break;
              case 'mercury': baseSize = 0.3; color = 0xcccccc; break;
              case 'venus': baseSize = 0.4; color = 0xffcc44; break;
              case 'mars': baseSize = 0.35; color = 0xff4444; break;
              case 'jupiter': baseSize = 0.7; color = 0xddaa77; break;
              case 'saturn': baseSize = 0.65; color = 0xffffaa; break;
              case 'uranus': baseSize = 0.4; color = 0x44aaff; break;
              case 'neptune': baseSize = 0.4; color = 0x4466ff; break;
            }

            const size = baseSize * planetSizeMultiplier;

            // 创建发光天体
            const geometry = new THREE.SphereGeometry(size, 20, 20);
            const material = new THREE.MeshBasicMaterial({ 
              color: color,
              transparent: false
            });

            const celestialBody = new THREE.Mesh(geometry, material);
            celestialBody.position.set(coords.x, coords.y, coords.z);
            
            // 添加发光光环
            const glowSize = size * (1 + glowHaloSize * 0.5);
            const glowGeometry = new THREE.SphereGeometry(glowSize, 16, 16);
            const glowMaterial = new THREE.MeshBasicMaterial({
              color: color,
              transparent: true,
              opacity: 0.3
            });
            const glow = new THREE.Mesh(glowGeometry, glowMaterial);
            celestialBody.add(glow);
            
            scene.add(celestialBody);
            celestialBodiesRef.current.push(celestialBody);

            // 创建标签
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
              
              scene.add(label);
              labelsRef.current.push(label);
            }

            console.log(`✅ DEBUG ${position.name} at position (${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)}) size: ${size.toFixed(1)}`);

          } catch (coordError) {
            console.warn(`⚠️ Failed to add ${position.name}:`, coordError);
          }
        });
      };

      addSimpleCelestialBodies();

      // 添加参考网格和坐标轴
      const grid = new THREE.GridHelper(100, 10, 0x444444, 0x222222);
      grid.position.y = -50;
      grid.visible = showGrid;
      scene.add(grid);
      gridRef.current = grid;
      
      const axes = new THREE.AxesHelper(30);
      axes.visible = showGrid;
      scene.add(axes);
      axesRef.current = axes;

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
        celestialBodiesRef.current.forEach((body) => {
          const glow = body.children[0];
          if (glow && glow.material && 'opacity' in glow.material) {
            glow.material.opacity = 0.2 + 0.1 * Math.sin(time * 2);
          }
        });
        
        renderer.render(scene, camera);
      };
      
      animate();

      const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener('resize', handleResize);

      console.log('🔧 DEBUG starry sky scene created successfully!');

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
      console.error('❌ DEBUG scene creation failed:', error);
    }

  }, [birthInfo, viewMode]);

  // 更新星星参数 - 修复滑条问题
  useEffect(() => {
    if (!starsRef.current) return;
    
    console.log(`🔧 Updating stars: size ${starSizeMin}-${starSizeMax}, brightness ${starBrightnessMin}-${starBrightnessMax}`);
    
    const geometry = starsRef.current.geometry as THREE.BufferGeometry;
    const colors = geometry.getAttribute('color') as THREE.BufferAttribute;
    const sizes = geometry.getAttribute('size') as THREE.BufferAttribute;
    const material = starsRef.current.material as THREE.PointsMaterial;
    
    if (colors && sizes) {
      const starCount = colors.count;
      
      for (let i = 0; i < starCount; i++) {
        // 重新计算大小
        const magnitude = Math.random() * 6;
        const size = Math.max(starSizeMin, starSizeMax - magnitude);
        sizes.setX(i, size);
        
        // 重新计算亮度，光晕只对最亮的1/20星体起作用
        const brightness = starBrightnessMin + (starBrightnessMax - starBrightnessMin) * Math.random();
        const isBright = magnitude < 1.2; // 最亮的1/20左右（星等<1.2）
        const glowMultiplier = isBright ? (1 + glowHaloSize * 0.5) : 1;
        colors.setXYZ(i, brightness * glowMultiplier, brightness * glowMultiplier, brightness * 1.1 * glowMultiplier);
      }
      
      colors.needsUpdate = true;
      sizes.needsUpdate = true;
      material.size = starSizeMax;
      material.needsUpdate = true;
    }
  }, [starSizeMin, starSizeMax, starBrightnessMin, starBrightnessMax]);

  // 更新天体参数
  useEffect(() => {
    if (!sceneRef.current) return;
    
    console.log(`🔧 Updating planets: distance ${planetDistance}, size multiplier ${planetSizeMultiplier}, glow ${glowHaloSize}`);
    
    // 重新添加天体
    celestialBodiesRef.current.forEach(body => sceneRef.current!.remove(body));
    labelsRef.current.forEach(label => sceneRef.current!.remove(label));
    
    const calculator = new AstronomyCalculator(birthInfo);
    const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
    
    celestialBodiesRef.current = [];
    labelsRef.current = [];

    celestialPositions.forEach((position, index) => {
      if (!showSunMoon && (position.name === 'sun' || position.name === 'moon')) return;
      if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

      try {
        let coords;
        
        if (position.ecliptic && position.ecliptic.elon !== undefined && position.ecliptic.elat !== undefined) {
          // 使用真实的天体位置（与创建时保持一致）
          coords = simpleCoordinateConvert(position.ecliptic.elon, position.ecliptic.elat, planetDistance);
        } else {
          // 如果没有有效坐标，使用后备位置
          const angle = (index / celestialPositions.length) * Math.PI * 2;
          coords = {
            x: planetDistance * Math.cos(angle),
            y: Math.sin(angle) * 10,
            z: planetDistance * Math.sin(angle)
          };
        }

        if (isNaN(coords.x) || isNaN(coords.y) || isNaN(coords.z)) {
          const angle = (index / celestialPositions.length) * Math.PI * 2;
          coords = {
            x: planetDistance * Math.cos(angle),
            y: Math.sin(angle) * 5,
            z: planetDistance * Math.sin(angle)
          };
        }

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
        
        const glowSize = size * (1 + glowHaloSize * 0.5);
        const glowGeometry = new THREE.SphereGeometry(glowSize, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: 0.3
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        celestialBody.add(glow);
        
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
        
        console.log(`🔄 Updated ${position.name} at (${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)}) size: ${size.toFixed(1)}`);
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
      
      {/* 调试控制面板 */}
      <div style={{
        position: 'fixed',
        top: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.95)',
        color: 'white',
        padding: '20px',
        borderRadius: '15px',
        fontSize: '13px',
        zIndex: 1000,
        backdropFilter: 'blur(20px)',
        border: '2px solid #ff4444',
        boxShadow: '0 10px 40px rgba(255,68,68,0.3)',
        maxWidth: '320px',
        maxHeight: '85vh',
        overflowY: 'auto'
      }}>
        <div style={{ marginBottom: '15px', fontWeight: 'bold', fontSize: '16px', color: '#ff4444' }}>
          🔧 调试控制台 v2.0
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
        <div style={{ marginBottom: '20px', borderTop: '1px solid rgba(255,68,68,0.5)', paddingTop: '15px' }}>
          <div style={{ marginBottom: '10px', color: '#ff4444', fontWeight: 'bold' }}>⭐ 星星参数 (实时更新)</div>
          
          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
              最小大小: <strong style={{color: '#ffdd44'}}>{starSizeMin.toFixed(1)}</strong>
            </label>
            <input 
              type="range" 
              min="0.5" 
              max="15" 
              step="0.5" 
              value={starSizeMin} 
              onChange={(e) => {
                const val = Number(e.target.value);
                console.log('🎛️ Star size min changed to:', val);
                setStarSizeMin(val);
              }}
              style={{ width: '100%', accentColor: '#ff4444' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
              最大大小: <strong style={{color: '#ffdd44'}}>{starSizeMax.toFixed(1)}</strong>
            </label>
            <input 
              type="range" 
              min="5" 
              max="30" 
              step="0.5" 
              value={starSizeMax} 
              onChange={(e) => {
                const val = Number(e.target.value);
                console.log('🎛️ Star size max changed to:', val);
                setStarSizeMax(val);
              }}
              style={{ width: '100%', accentColor: '#ff4444' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
              最小亮度: <strong style={{color: '#ffdd44'}}>{starBrightnessMin.toFixed(2)}</strong>
            </label>
            <input 
              type="range" 
              min="0.1" 
              max="1" 
              step="0.05" 
              value={starBrightnessMin} 
              onChange={(e) => {
                const val = Number(e.target.value);
                console.log('🎛️ Star brightness min changed to:', val);
                setStarBrightnessMin(val);
              }}
              style={{ width: '100%', accentColor: '#ff4444' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
              最大亮度: <strong style={{color: '#ffdd44'}}>{starBrightnessMax.toFixed(2)}</strong>
            </label>
            <input 
              type="range" 
              min="0.5" 
              max="3" 
              step="0.05" 
              value={starBrightnessMax} 
              onChange={(e) => {
                const val = Number(e.target.value);
                console.log('🎛️ Star brightness max changed to:', val);
                setStarBrightnessMax(val);
              }}
              style={{ width: '100%', accentColor: '#ff4444' }}
            />
          </div>
        </div>

        {/* 行星控制 */}
        <div style={{ marginBottom: '15px', borderTop: '1px solid rgba(255,68,68,0.5)', paddingTop: '15px' }}>
          <div style={{ marginBottom: '10px', color: '#ff4444', fontWeight: 'bold' }}>🪐 行星参数 (修复坐标)</div>
          
          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
              距离: <strong style={{color: '#ffdd44'}}>{planetDistance}</strong>
            </label>
            <input 
              type="range" 
              min="5" 
              max="50" 
              step="1" 
              value={planetDistance} 
              onChange={(e) => {
                const val = Number(e.target.value);
                console.log('🎛️ Planet distance changed to:', val);
                setPlanetDistance(val);
              }}
              style={{ width: '100%', accentColor: '#ff4444' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
              大小倍数: <strong style={{color: '#ffdd44'}}>{planetSizeMultiplier.toFixed(1)}</strong>
            </label>
            <input 
              type="range" 
              min="0.5" 
              max="8" 
              step="0.1" 
              value={planetSizeMultiplier} 
              onChange={(e) => {
                const val = Number(e.target.value);
                console.log('🎛️ Planet size multiplier changed to:', val);
                setPlanetSizeMultiplier(val);
              }}
              style={{ width: '100%', accentColor: '#ff4444' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
              光晕大小: <strong style={{color: '#ffdd44'}}>{glowHaloSize.toFixed(1)}</strong>
            </label>
            <input 
              type="range" 
              min="0.2" 
              max="5" 
              step="0.1" 
              value={glowHaloSize} 
              onChange={(e) => {
                const val = Number(e.target.value);
                console.log('🎛️ Glow halo size changed to:', val);
                setGlowHaloSize(val);
              }}
              style={{ width: '100%', accentColor: '#ff4444' }}
            />
          </div>
        </div>
        
        <div style={{ 
          paddingTop: '10px', 
          borderTop: '1px solid rgba(255,68,68,0.5)',
          fontSize: '11px',
          color: 'rgba(255,255,255,0.7)'
        }}>
          🔧 调试版本 - 修复坐标转换 + 滑条响应
        </div>
      </div>
    </div>
  );
};