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

    console.log('🌟 Creating real starry sky scene...');

    try {
      // 计算天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('✅ Celestial positions calculated:', celestialPositions);

      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000011);

      // 创建相机
      const camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
      );
      camera.position.set(0, 0, 100);

      // 创建渲染器
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      mountRef.current.appendChild(renderer.domElement);

      // 添加控制器
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 10;
      controls.maxDistance = 500;

      // 创建星空背景
      const createStarField = () => {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 2000;
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);

        for (let i = 0; i < starCount * 3; i += 3) {
          // 球面分布的星星
          const radius = 200;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          
          positions[i] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i + 2] = radius * Math.cos(phi);

          // 不同颜色的星星
          const color = new THREE.Color();
          const temp = Math.random();
          if (temp > 0.8) {
            color.setHSL(0.6, 0.8, 0.9); // 蓝白色
          } else if (temp > 0.6) {
            color.setHSL(0.05, 0.8, 0.9); // 橙色
          } else {
            color.setHSL(0.15, 0.3, 0.95); // 白色
          }
          
          colors[i] = color.r;
          colors[i + 1] = color.g;
          colors[i + 2] = color.b;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const starMaterial = new THREE.PointsMaterial({
          size: 1.5,
          vertexColors: true,
          transparent: true,
          opacity: 0.8
        });

        return new THREE.Points(starGeometry, starMaterial);
      };

      const stars = createStarField();
      scene.add(stars);

      // 添加真实的天体
      const celestialBodies: THREE.Object3D[] = [];

      celestialPositions.forEach((position) => {
        if (!showPlanets && position.name !== 'sun' && position.name !== 'moon') return;

        try {
          // 转换坐标到Three.js空间
          const coords = viewMode === 'ecliptic' 
            ? CoordinateConverter.eclipticToThreeJS({
                longitude: position.ecliptic.elon,
                latitude: position.ecliptic.elat,
                distance: 80 // 固定距离用于可视化
              })
            : CoordinateConverter.equatorialToThreeJS({
                ra: position.equatorial.ra,
                dec: position.equatorial.dec,
                distance: 80
              });

          // 创建天体几何体和材质
          let geometry: THREE.BufferGeometry;
          let material: THREE.Material;
          let size = 1;

          switch (position.name.toLowerCase()) {
            case 'sun':
              size = 4;
              geometry = new THREE.SphereGeometry(size, 16, 16);
              material = new THREE.MeshBasicMaterial({ 
                color: 0xffff00,
                transparent: true,
                opacity: 0.9
              });
              break;

            case 'moon':
              size = 2;
              geometry = new THREE.SphereGeometry(size, 12, 12);
              material = new THREE.MeshBasicMaterial({ 
                color: 0xdddddd,
                transparent: true,
                opacity: 0.8
              });
              break;

            case 'mars':
              size = 1.5;
              geometry = new THREE.SphereGeometry(size, 8, 8);
              material = new THREE.MeshBasicMaterial({ color: 0xff6666 });
              break;

            case 'venus':
              size = 1.8;
              geometry = new THREE.SphereGeometry(size, 8, 8);
              material = new THREE.MeshBasicMaterial({ color: 0xffc649 });
              break;

            case 'jupiter':
              size = 3;
              geometry = new THREE.SphereGeometry(size, 12, 12);
              material = new THREE.MeshBasicMaterial({ color: 0xd8ca9d });
              break;

            default:
              // 其他行星
              size = 1.2;
              geometry = new THREE.SphereGeometry(size, 8, 8);
              material = new THREE.MeshBasicMaterial({ 
                color: 0x88aaff,
                transparent: true,
                opacity: 0.7
              });
              break;
          }

          const celestialBody = new THREE.Mesh(geometry, material);
          celestialBody.position.set(coords.x, coords.y, coords.z);
          
          // 添加发光效果
          if (position.name === 'sun') {
            const glowGeometry = new THREE.SphereGeometry(size * 1.5, 16, 16);
            const glowMaterial = new THREE.MeshBasicMaterial({
              color: 0xffff99,
              transparent: true,
              opacity: 0.3
            });
            const glow = new THREE.Mesh(glowGeometry, glowMaterial);
            celestialBody.add(glow);
          }

          scene.add(celestialBody);
          celestialBodies.push(celestialBody);

          // 添加标签
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d')!;
          canvas.width = 128;
          canvas.height = 32;
          context.fillStyle = '#ffffff';
          context.font = '16px Arial';
          context.textAlign = 'center';
          context.fillText(position.name.toUpperCase(), 64, 20);

          const texture = new THREE.CanvasTexture(canvas);
          const labelMaterial = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide
          });
          const labelGeometry = new THREE.PlaneGeometry(8, 2);
          const label = new THREE.Mesh(labelGeometry, labelMaterial);
          label.position.copy(celestialBody.position);
          label.position.y += size + 3;
          
          scene.add(label);

          console.log(`✨ Added ${position.name} at position:`, coords);

        } catch (coordError) {
          console.warn(`⚠️ Failed to add ${position.name}:`, coordError);
        }
      });

      // 添加出生信息显示
      const createInfoPanel = () => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d')!;
        canvas.width = 512;
        canvas.height = 128;
        
        context.fillStyle = '#ffffff';
        context.font = '20px Arial';
        context.textAlign = 'center';
        context.fillText(`出生时刻: ${birthInfo.datetime.toLocaleString()}`, 256, 40);
        context.fillText(`观测地点: ${birthInfo.latitude.toFixed(2)}°, ${birthInfo.longitude.toFixed(2)}°`, 256, 70);
        context.fillText(`坐标系: ${viewMode === 'ecliptic' ? '黄道坐标系' : '赤道坐标系'}`, 256, 100);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          side: THREE.DoubleSide
        });
        const geometry = new THREE.PlaneGeometry(40, 10);
        const infoPanel = new THREE.Mesh(geometry, material);
        infoPanel.position.set(0, -60, 0);
        
        return infoPanel;
      };

      const infoPanel = createInfoPanel();
      scene.add(infoPanel);

      // 渲染循环
      let time = 0;
      const animate = () => {
        requestAnimationFrame(animate);
        time += 0.01;
        
        controls.update();
        
        // 星空缓慢旋转
        stars.rotation.y += 0.0005;
        
        // 太阳发光动画
        celestialBodies.forEach((body) => {
          const glow = body.children[0];
          if (glow) {
            glow.material.opacity = 0.2 + 0.1 * Math.sin(time * 2);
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

      console.log('🎭 Real starry sky scene created successfully!');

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
      console.error('❌ Real starry sky scene creation failed:', error);
      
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
          ">
            <h2>⚠️ 星空场景创建失败</h2>
            <p>错误: ${error instanceof Error ? error.message : String(error)}</p>
            <p>已回退到简化模式</p>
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
        background: '#000011'
      }} 
    />
  );
};