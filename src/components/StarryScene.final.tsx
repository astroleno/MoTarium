import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BirthInfo, AstronomyCalculator } from '../core/astronomy/calculator';
import { CoordinateConverter } from '../core/astronomy/coordinates';
import { StarFieldLOD } from '../utils/StarFieldLOD';
import { EnhancedPlanets } from './EnhancedPlanets';
import { PlanetDistanceValidator } from '../utils/PlanetDistanceValidator';
import { ZODIAC_CONSTELLATIONS, ConstellationData } from '../data/constellationLines';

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
  const lodSystemRef = useRef<StarFieldLOD | null>(null);
  const enhancedPlanetsRef = useRef<EnhancedPlanets | null>(null);
  const constellationLinesRef = useRef<THREE.Group | null>(null);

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
      
      // 验证天体位置的正确性
      if (process.env.NODE_ENV === 'development') {
        console.group('🔭 天体位置计算完成');
        console.log(`✅ 计算了 ${celestialPositions.length} 个天体的位置`);
        
        // 运行验证
        PlanetDistanceValidator.logValidationResults(celestialPositions, birthInfo.datetime);
        console.groupEnd();
      } else {
        console.log('✅ Celestial positions calculated:', celestialPositions);
      }

      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000011);
      sceneRef.current = scene;

      // 创建相机 - 调整为适合新的距离系统
      const camera = new THREE.PerspectiveCamera(
        60, // 稍微减小视野角度，获得更好的透视效果
        window.innerWidth / window.innerHeight,
        0.1,
        3000 // 增加远裁剪面以容纳更远的行星
      );
      // 相机初始位置设在太阳系"上方"，便于观察整体布局
      camera.position.set(0, 100, 200);

      // 创建渲染器
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      mountRef.current.appendChild(renderer.domElement);

      // 添加控制器
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 20;   // 允许更近距离观察
      controls.maxDistance = 1000; // 允许更远距离以观察整个太阳系
      controls.autoRotate = false;
      
      // 设置控制器的目标点为太阳系中心
      controls.target.set(0.05, 0, 0); // 稍微偏移到太阳位置
      controlsRef.current = controls;

      // 创建多层星空背景（远中近三层增强深度感）
      const createLayeredStarField = () => {
        const starLayers = [];
        
        // 定义三层星空的参数
        const layers = [
          { 
            name: 'background', 
            distance: 2000, 
            starCount: 3000, 
            sizeMultiplier: 0.8, 
            opacity: 0.6,
            magnitudeRange: [4.0, 6.5] // 远景暗星
          },
          { 
            name: 'midground', 
            distance: 1000, 
            starCount: 2000, 
            sizeMultiplier: 1.0, 
            opacity: 0.8,
            magnitudeRange: [2.0, 4.0] // 中景中等亮度
          },
          { 
            name: 'foreground', 
            distance: 500, 
            starCount: 1000, 
            sizeMultiplier: 1.5, 
            opacity: 1.0,
            magnitudeRange: [-1.5, 2.0] // 近景亮星
          }
        ];

        layers.forEach(layer => {
          const starGeometry = new THREE.BufferGeometry();
          const positions = new Float32Array(layer.starCount * 3);
          const colors = new Float32Array(layer.starCount * 3);
          const sizes = new Float32Array(layer.starCount);
          const twinkleSeeds = new Float32Array(layer.starCount); // 闪烁种子

          for (let i = 0; i < layer.starCount; i++) {
            const i3 = i * 3;
            
            // 球面均匀分布
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(Math.random() * 2 - 1);
            const radius = layer.distance + (Math.random() - 0.5) * 100;
            
            positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = radius * Math.cos(phi);

            // 在指定星等范围内随机分布
            const [minMag, maxMag] = layer.magnitudeRange;
            const magnitude = minMag + Math.random() * (maxMag - minMag);
            
            // 计算星星大小
            const baseSize = Math.max(0.3, 4.0 - magnitude * 0.6);
            sizes[i] = baseSize * layer.sizeMultiplier;

            // 设置闪烁种子
            twinkleSeeds[i] = Math.random() * Math.PI * 2;

            // 根据恒星类型和星等分配颜色
            const starType = Math.random();
            const color = new THREE.Color();
            
            if (starType > 0.95) {
              color.setRGB(0.6, 0.7, 1.0); // O型星 - 蓝白色
            } else if (starType > 0.85) {
              color.setRGB(0.7, 0.8, 1.0); // B型星
            } else if (starType > 0.65) {
              color.setRGB(0.9, 0.9, 1.0); // A型星 - 白色
            } else if (starType > 0.45) {
              color.setRGB(1.0, 1.0, 0.9); // F型星 - 黄白色
            } else if (starType > 0.25) {
              color.setRGB(1.0, 0.95, 0.7); // G型星 - 黄色
            } else if (starType > 0.1) {
              color.setRGB(1.0, 0.8, 0.5); // K型星 - 橙色
            } else {
              color.setRGB(1.0, 0.6, 0.4); // M型星 - 红色
            }

            // 根据星等和层级调节亮度
            const brightness = Math.max(0.2, (1.0 - magnitude * 0.1)) * layer.opacity;
            color.multiplyScalar(brightness);
            
            colors[i3] = color.r;
            colors[i3 + 1] = color.g;
            colors[i3 + 2] = color.b;
          }

          starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
          starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          starGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
          starGeometry.setAttribute('twinkleSeed', new THREE.BufferAttribute(twinkleSeeds, 1));

          // 创建带闪烁效果的着色器材质
          const starMaterial = new THREE.ShaderMaterial({
            uniforms: {
              time: { value: 0.0 },
              pixelRatio: { value: window.devicePixelRatio },
              starTexture: { value: createStarTexture() }
            },
            vertexShader: `
              attribute float size;
              attribute vec3 color;
              attribute float twinkleSeed;
              varying vec3 vColor;
              varying float vTwinkleSeed;
              uniform float pixelRatio;
              
              void main() {
                vColor = color;
                vTwinkleSeed = twinkleSeed;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * pixelRatio * (300.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
              }
            `,
            fragmentShader: `
              uniform float time;
              uniform sampler2D starTexture;
              varying vec3 vColor;
              varying float vTwinkleSeed;
              
              void main() {
                vec2 center = gl_PointCoord - vec2(0.5);
                float dist = length(center);
                if (dist > 0.5) discard;
                
                // 闪烁效果：基于时间和种子的正弦波
                float twinkle = 0.7 + 0.3 * sin(time * 1.5 + vTwinkleSeed * 6.28);
                
                // 圆形渐变
                float alpha = (1.0 - dist * 2.0) * twinkle;
                
                // 采样星星纹理
                vec4 texColor = texture2D(starTexture, gl_PointCoord);
                
                gl_FragColor = vec4(vColor * texColor.rgb, alpha * texColor.a);
              }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            vertexColors: true
          });

          const starLayer = new THREE.Points(starGeometry, starMaterial);
          starLayer.name = `starLayer_${layer.name}`;
          starLayers.push(starLayer);
        });

        return starLayers;
      };

      const starLayers = createLayeredStarField();
      const starGroup = new THREE.Group();
      starGroup.name = 'starField';
      starLayers.forEach(layer => starGroup.add(layer));
      scene.add(starGroup);

      // 初始化LOD系统
      lodSystemRef.current = new StarFieldLOD({
        camera,
        starLayers,
        performanceTarget: 45 // 目标FPS
      });

      // 初始化增强行星系统
      enhancedPlanetsRef.current = new EnhancedPlanets(scene);
      scene.userData.camera = camera; // 为着色器提供相机引用

      // 添加增强的天体 - 使用新的行星渲染系统
      const addCelestialBodies = () => {
        celestialBodiesRef.current = [];
        labelsRef.current = [];

        celestialPositions.forEach((position) => {
          // 根据设置过滤太阳月亮
          if (!showSunMoon && (position.name === 'sun' || position.name === 'moon')) return;
          // 根据设置过滤行星
          if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

          try {
            // 使用真实的天体距离，但进行合理的缩放
            const realDistance = (position.equatorial as any).dist || (position.ecliptic as any).dist || 1;
            
            // 智能距离缩放系统
            const getScaledDistance = (name: string, actualDistance: number): number => {
              // 太阳系内行星的典型距离 (AU)
              const typicalDistances = {
                sun: 0,      // 太阳在中心
                moon: 0.00257, // 月球 ~384,400 km ≈ 0.00257 AU
                mercury: 0.39,
                venus: 0.72,
                mars: 1.52,
                jupiter: 5.2,
                saturn: 9.54,
                uranus: 19.2,
                neptune: 30.1
              };
              
              const expectedDistance = typicalDistances[name.toLowerCase()] || actualDistance;
              
              // 使用对数缩放来压缩大距离
              if (name.toLowerCase() === 'sun') return 50;  // 太阳放在中心附近
              if (name.toLowerCase() === 'moon') return 80; // 月球稍远一些
              
              // 内行星 (水金火) 使用线性缩放
              if (expectedDistance < 2) {
                return 100 + expectedDistance * 100; // 100-300 范围
              }
              
              // 外行星使用对数缩放避免过远
              return 300 + Math.log(expectedDistance) * 100; // 300-600+ 范围
            };
            
            const scaledDistance = getScaledDistance(position.name, realDistance);
            
            const coords = viewMode === 'ecliptic' 
              ? CoordinateConverter.eclipticToThreeJS({
                  longitude: position.ecliptic.elon,
                  latitude: position.ecliptic.elat,
                  distance: scaledDistance / 1000 // 转换为合适的场景单位
                })
              : CoordinateConverter.equatorialToThreeJS({
                  ra: position.equatorial.ra,
                  dec: position.equatorial.dec,
                  distance: scaledDistance / 1000
                });

            // 获取行星大小配置
            const planetSizes = {
              sun: 4.0,
              moon: 2.5,
              mercury: 1.0,
              venus: 1.5,
              mars: 1.2,
              jupiter: 3.0,
              saturn: 2.5,
              uranus: 1.8,
              neptune: 1.8
            };

            const size = planetSizes[position.name as keyof typeof planetSizes] || 1.0;

            // 使用增强的行星渲染系统
            if (enhancedPlanetsRef.current) {
              const enhancedPlanet = enhancedPlanetsRef.current.createEnhancedPlanet(
                position.name, 
                size, 
                coords
              );
              
              scene.add(enhancedPlanet);
              celestialBodiesRef.current.push(enhancedPlanet);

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
                  label.position.copy(coords);
                  label.position.y += size + 5;
                  
                  return label;
                };

                const label = createLabel(position.name);
                scene.add(label);
                labelsRef.current.push(label);
              }
            }

            console.log(`✨ Added ${position.name} at position (${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}, ${coords.z.toFixed(1)}) size: ${size}, real distance: ${realDistance.toFixed(3)} AU, scaled: ${scaledDistance.toFixed(1)}`);

          } catch (coordError) {
            console.warn(`⚠️ Failed to add ${position.name}:`, coordError);
          }
        });
      };

      addCelestialBodies();

      // 添加星座连线系统
      const createConstellationLines = () => {
        if (!showConstellations) return;

        const constellationGroup = new THREE.Group();
        constellationGroup.name = 'constellationLines';

        ZODIAC_CONSTELLATIONS.forEach((constellation: ConstellationData) => {
          const lineGeometry = new THREE.BufferGeometry();
          const linePositions: number[] = [];
          const lineColors: number[] = [];

          constellation.lines.forEach(line => {
            // 转换起点位置
            const fromPos = CoordinateConverter.equatorialToThreeJS({
              ra: line.from.ra,
              dec: line.from.dec,
              distance: 800 // 恒星距离设为固定值
            }, 1);

            // 转换终点位置
            const toPos = CoordinateConverter.equatorialToThreeJS({
              ra: line.to.ra,
              dec: line.to.dec,
              distance: 800 // 恒星距离设为固定值
            }, 1);

            // 添加线段的两个端点
            linePositions.push(fromPos.x, fromPos.y, fromPos.z);
            linePositions.push(toPos.x, toPos.y, toPos.z);

            // 设置线段颜色 - 每个端点都需要一个颜色
            const color = new THREE.Color(constellation.color);
            lineColors.push(color.r, color.g, color.b);
            lineColors.push(color.r, color.g, color.b);
          });

          if (linePositions.length > 0) {
            lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
            lineGeometry.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

            const lineMaterial = new THREE.LineBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0.6,
              linewidth: 1
            });

            const constellationLine = new THREE.LineSegments(lineGeometry, lineMaterial);
            constellationLine.name = `constellation_${constellation.name}`;
            constellationGroup.add(constellationLine);

            // 添加星座标签
            const labelCanvas = document.createElement('canvas');
            labelCanvas.width = 256;
            labelCanvas.height = 64;
            const labelContext = labelCanvas.getContext('2d')!;
            
            // 设置字体和样式
            labelContext.fillStyle = '#' + constellation.color.toString(16).padStart(6, '0');
            labelContext.font = 'bold 24px Arial';
            labelContext.textAlign = 'center';
            labelContext.textBaseline = 'middle';
            
            // 绘制星座符号和名称
            const text = `${constellation.symbol} ${constellation.nameZh}`;
            labelContext.fillText(text, 128, 32);
            
            const labelTexture = new THREE.CanvasTexture(labelCanvas);
            const labelMaterial = new THREE.MeshBasicMaterial({
              map: labelTexture,
              transparent: true,
              opacity: 0.8
            });
            
            const labelGeometry = new THREE.PlaneGeometry(20, 5);
            const labelMesh = new THREE.Mesh(labelGeometry, labelMaterial);
            
            // 计算星座中心位置作为标签位置
            if (constellation.lines.length > 0) {
              const centerRa = constellation.lines.reduce((sum, line) => sum + line.from.ra, 0) / constellation.lines.length;
              const centerDec = constellation.lines.reduce((sum, line) => sum + line.from.dec, 0) / constellation.lines.length;
              
              const centerPos = CoordinateConverter.equatorialToThreeJS({
                ra: centerRa,
                dec: centerDec,
                distance: 850 // 标签略远于连线
              }, 1);
              
              labelMesh.position.copy(centerPos);
              labelMesh.lookAt(0, 0, 0); // 让标签面向原点
              labelMesh.name = `constellation_label_${constellation.name}`;
              constellationGroup.add(labelMesh);
            }
          }
        });

        scene.add(constellationGroup);
        constellationLinesRef.current = constellationGroup;
      };

      createConstellationLines();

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
      const starFieldRef = scene.getObjectByName('starField') as THREE.Group;
      
      const animate = () => {
        requestAnimationFrame(animate);
        time += 0.016; // 约60FPS
        
        controls.update();
        
        // 更新LOD系统
        if (lodSystemRef.current) {
          lodSystemRef.current.update();
        }
        
        // 更新星星闪烁动画
        if (starFieldRef) {
          starFieldRef.children.forEach((starLayer) => {
            const material = (starLayer as THREE.Points).material as THREE.ShaderMaterial;
            if (material.uniforms?.time) {
              material.uniforms.time.value = time;
            }
          });
        }
        
        // 背景星星缓慢旋转
        if (autoRotate && starFieldRef) {
          starFieldRef.rotation.y += 0.0005;
        }
        
        // 更新增强行星系统的动画
        if (enhancedPlanetsRef.current) {
          enhancedPlanetsRef.current.updatePlanets(time);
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

      console.log('🎭 Final starry sky scene created successfully!');

      // 清理函数
      return () => {
        window.removeEventListener('resize', handleResize);
        if (controls) controls.dispose();
        if (enhancedPlanetsRef.current) {
          enhancedPlanetsRef.current.dispose();
        }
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

  // 处理星座连线显示
  useEffect(() => {
    if (constellationLinesRef.current) {
      constellationLinesRef.current.visible = showConstellations;
    }
  }, [showConstellations]);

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
              checked={showConstellations} 
              readOnly
              style={{ transform: 'scale(1.2)' }}
            />
            ⭐ 星座连线 {showConstellations ? '(已启用)' : '(已禁用)'}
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
          <div style={{ marginBottom: '8px' }}>💡 操作说明:</div>
          <div>• 鼠标拖拽: 旋转视角</div>
          <div>• 滚轮: 缩放距离 (20-1000)</div>
          <div>• 行星按真实距离比例分布</div>
        </div>
        
        {/* 距离信息说明 */}
        <div style={{
          marginTop: '15px', 
          paddingTop: '15px', 
          borderTop: '1px solid rgba(255,255,255,0.2)',
          fontSize: '11px',
          color: 'rgba(255,255,255,0.6)',
          lineHeight: '1.3'
        }}>
          <div style={{ color: '#4CAF50', marginBottom: '5px' }}>🔭 距离说明:</div>
          <div>• 太阳: 中心 (~50)</div>
          <div>• 月球: 近地 (~80)</div>
          <div>• 内行星: 100-300</div>
          <div>• 外行星: 300-600+</div>
          <div style={{ fontSize: '10px', marginTop: '5px', fontStyle: 'italic' }}>
            * 使用对数缩放保持可观测性
          </div>
        </div>
      </div>
    </div>
  );
};