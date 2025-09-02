import React, { useRef, useEffect } from 'react';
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

  useEffect(() => {
    if (!mountRef.current) return;

    console.log('🌟 Creating fixed starry sky scene...');

    try {
      // 计算天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('✅ Celestial positions calculated:', celestialPositions);

      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000511);

      // 创建相机 - 修复视角
      const camera = new THREE.PerspectiveCamera(
        60,
        window.innerWidth / window.innerHeight,
        0.1,
        2000
      );
      camera.position.set(0, 0, 50); // 拉近相机

      // 创建渲染器
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      mountRef.current.appendChild(renderer.domElement);

      // 添加控制器 - 修复自动旋转问题
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.1;
      controls.minDistance = 5;
      controls.maxDistance = 200;
      controls.autoRotate = false; // 禁用自动旋转
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.enablePan = true;

      // 创建改进的星空背景
      const createStarField = () => {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 3000;
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);

        for (let i = 0; i < starCount; i++) {
          const i3 = i * 3;
          
          // 球面分布
          const radius = 300 + Math.random() * 200;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          
          positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i3 + 2] = radius * Math.cos(phi);

          // 不同颜色和大小的星星
          const color = new THREE.Color();
          const temp = Math.random();
          const brightness = 0.5 + Math.random() * 0.5;
          
          if (temp > 0.9) {
            color.setRGB(0.8 * brightness, 0.8 * brightness, 1.0 * brightness); // 蓝白色
            sizes[i] = 2.0 + Math.random() * 1.0;
          } else if (temp > 0.7) {
            color.setRGB(1.0 * brightness, 0.7 * brightness, 0.4 * brightness); // 橙色
            sizes[i] = 1.5 + Math.random() * 0.5;
          } else {
            color.setRGB(1.0 * brightness, 1.0 * brightness, 0.9 * brightness); // 白色
            sizes[i] = 1.0 + Math.random() * 0.5;
          }
          
          colors[i3] = color.r;
          colors[i3 + 1] = color.g;
          colors[i3 + 2] = color.b;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        starGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        // 修复点材质 - 让星星看起来是圆形的
        const starMaterial = new THREE.PointsMaterial({
          size: 1.0,
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          opacity: 0.9,
          map: createStarTexture(), // 添加圆形纹理
          blending: THREE.AdditiveBlending
        });

        return new THREE.Points(starGeometry, starMaterial);
      };

      // 创建圆形星星纹理
      const createStarTexture = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const context = canvas.getContext('2d')!;
        
        const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.2, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.4, 'rgba(255,255,255,0.8)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        
        context.fillStyle = gradient;
        context.fillRect(0, 0, 32, 32);
        
        return new THREE.CanvasTexture(canvas);
      };

      const stars = createStarField();
      scene.add(stars);

      // 添加真实的天体 - 修改距离和大小
      const celestialBodies: THREE.Object3D[] = [];

      celestialPositions.forEach((position) => {
        if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

        try {
          // 转换坐标，使用更近的距离
          const coords = viewMode === 'ecliptic' 
            ? CoordinateConverter.eclipticToThreeJS({
                longitude: position.ecliptic.elon,
                latitude: position.ecliptic.elat,
                distance: 30 // 减少距离，让天体更可见
              })
            : CoordinateConverter.equatorialToThreeJS({
                ra: position.equatorial.ra,
                dec: position.equatorial.dec,
                distance: 30
              });

          // 放大天体大小
          let geometry: THREE.BufferGeometry;
          let material: THREE.Material;
          let size = 0.5;

          switch (position.name.toLowerCase()) {
            case 'sun':
              size = 3.0; // 增大太阳
              geometry = new THREE.SphereGeometry(size, 16, 16);
              material = new THREE.MeshBasicMaterial({ 
                color: 0xffdd44,
                transparent: false
              });
              break;

            case 'moon':
              size = 1.5; // 增大月亮
              geometry = new THREE.SphereGeometry(size, 12, 12);
              material = new THREE.MeshBasicMaterial({ 
                color: 0xcccccc
              });
              break;

            case 'mars':
              size = 1.0;
              geometry = new THREE.SphereGeometry(size, 8, 8);
              material = new THREE.MeshBasicMaterial({ color: 0xff4444 });
              break;

            case 'venus':
              size = 1.2;
              geometry = new THREE.SphereGeometry(size, 8, 8);
              material = new THREE.MeshBasicMaterial({ color: 0xffcc44 });
              break;

            case 'jupiter':
              size = 2.0; // 增大木星
              geometry = new THREE.SphereGeometry(size, 12, 12);
              material = new THREE.MeshBasicMaterial({ color: 0xddbb88 });
              break;

            default:
              size = 0.8;
              geometry = new THREE.SphereGeometry(size, 8, 8);
              material = new THREE.MeshBasicMaterial({ 
                color: 0x6699ff
              });
              break;
          }

          const celestialBody = new THREE.Mesh(geometry, material);
          celestialBody.position.set(coords.x, coords.y, coords.z);
          
          // 为太阳添加发光效果
          if (position.name === 'sun') {
            const glowGeometry = new THREE.SphereGeometry(size * 1.3, 16, 16);
            const glowMaterial = new THREE.MeshBasicMaterial({
              color: 0xffff88,
              transparent: true,
              opacity: 0.4
            });
            const glow = new THREE.Mesh(glowGeometry, glowMaterial);
            celestialBody.add(glow);
          }

          scene.add(celestialBody);
          celestialBodies.push(celestialBody);

          // 添加清晰的标签
          const createLabel = (text: string) => {
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d')!;
            canvas.width = 128;
            canvas.height = 32;
            
            context.fillStyle = 'rgba(0, 0, 0, 0.7)';
            context.fillRect(0, 0, 128, 32);
            
            context.fillStyle = '#ffffff';
            context.font = 'bold 14px Arial';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(text.toUpperCase(), 64, 16);
            
            const texture = new THREE.CanvasTexture(canvas);
            const material = new THREE.MeshBasicMaterial({
              map: texture,
              transparent: true,
              side: THREE.DoubleSide
            });
            const geometry = new THREE.PlaneGeometry(6, 1.5);
            const label = new THREE.Mesh(geometry, material);
            label.position.copy(celestialBody.position);
            label.position.y += size + 2;
            
            return label;
          };

          const label = createLabel(position.name);
          scene.add(label);

          console.log(`✨ Added ${position.name} at position:`, coords, 'size:', size);

        } catch (coordError) {
          console.warn(`⚠️ Failed to add ${position.name}:`, coordError);
        }
      });

      // 添加指南针和网格
      const addReference = () => {
        // 坐标轴
        const axesHelper = new THREE.AxesHelper(20);
        scene.add(axesHelper);
        
        // 网格
        const gridHelper = new THREE.GridHelper(100, 20, 0x333333, 0x333333);
        gridHelper.position.y = -40;
        scene.add(gridHelper);
      };

      addReference();

      // 渲染循环 - 移除自动旋转
      let time = 0;
      const animate = () => {
        requestAnimationFrame(animate);
        time += 0.01;
        
        controls.update();
        
        // 只有背景星星缓慢旋转
        stars.rotation.y += 0.0002;
        
        // 太阳发光动画
        celestialBodies.forEach((body) => {
          const glow = body.children[0];
          if (glow) {
            glow.material.opacity = 0.3 + 0.1 * Math.sin(time * 2);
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

      console.log('🎭 Fixed starry sky scene created successfully!');

      // 清理函数
      return () => {
        window.removeEventListener('resize', handleResize);
        controls.dispose();
        if (mountRef.current && renderer.domElement) {
          mountRef.current.removeChild(renderer.domElement);
        }
        renderer.dispose();
        scene.clear();
      };

    } catch (error) {
      console.error('❌ Fixed starry sky scene creation failed:', error);
      
      if (mountRef.current) {
        mountRef.current.innerHTML = `
          <div style="
            position: absolute; 
            top: 50%; 
            left: 50%; 
            transform: translate(-50%, -50%);
            color: white; 
            text-align: center;
            font-family: Arial, sans-serif;
            background: rgba(0,0,0,0.8);
            padding: 20px;
            border-radius: 10px;
          ">
            <h2>⚠️ 星空场景创建失败</h2>
            <p>错误: ${error instanceof Error ? error.message : String(error)}</p>
            <p>请检查浏览器控制台获取详细信息</p>
          </div>
        `;
      }
    }

  }, [birthInfo, showConstellations, showMansions, showPlanets, viewMode]);

  return (
    <div 
      ref={mountRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        position: 'relative',
        background: '#000511'
      }} 
    />
  );
};