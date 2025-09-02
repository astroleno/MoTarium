import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BirthInfo, AstronomyCalculator } from '../core/astronomy/calculator';
import { testAstronomyCalculator } from '../test-astronomy';

interface StarrySceneProps {
  birthInfo: BirthInfo;
  showConstellations: boolean;
  showMansions: boolean;
  showPlanets: boolean;
  viewMode: 'ecliptic' | 'equatorial';
}

export const StarryScene: React.FC<StarrySceneProps> = ({ birthInfo }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    try {
      // 测试天体计算器
      console.log('🔭 Testing astronomy calculator in StarryScene...');
      testAstronomyCalculator();
      
      // 创建实际的计算器
      const calculator = new AstronomyCalculator(birthInfo.latitude, birthInfo.longitude);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('🌟 Real celestial positions for birth time:', celestialPositions);
      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000011);
      sceneRef.current = scene;

      // 创建相机
      const camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
      );
      camera.position.set(0, 0, 50);

      // 创建渲染器
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      rendererRef.current = renderer;

      // 添加到DOM
      mountRef.current.appendChild(renderer.domElement);

      // 添加控制器
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;

      // 创建一些基本的星星
      const starGeometry = new THREE.BufferGeometry();
      const starCount = 1000;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);

      for (let i = 0; i < starCount * 3; i += 3) {
        // 随机生成星星位置（球面分布）
        const radius = 100;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        
        positions[i] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i + 2] = radius * Math.cos(phi);

        // 随机星星颜色
        const color = new THREE.Color();
        color.setHSL(Math.random() * 0.1 + 0.55, 0.7, Math.random() * 0.5 + 0.5);
        colors[i] = color.r;
        colors[i + 1] = color.g;
        colors[i + 2] = color.b;
      }

      starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const starMaterial = new THREE.PointsMaterial({
        size: 2,
        vertexColors: true,
        transparent: true,
        opacity: 0.8
      });

      const stars = new THREE.Points(starGeometry, starMaterial);
      scene.add(stars);

      // 添加一个简单的太阳
      const sunGeometry = new THREE.SphereGeometry(2, 16, 16);
      const sunMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xffff00,
        transparent: true,
        opacity: 0.9
      });
      const sun = new THREE.Mesh(sunGeometry, sunMaterial);
      sun.position.set(20, 0, 0);
      scene.add(sun);

      // 添加出生时间文字
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      canvas.width = 512;
      canvas.height = 256;
      context.fillStyle = '#ffffff';
      context.font = '24px Arial';
      context.textAlign = 'center';
      context.fillText(`出生时刻: ${birthInfo.datetime.toLocaleString()}`, 256, 100);
      context.fillText(`地点: ${birthInfo.latitude.toFixed(2)}°, ${birthInfo.longitude.toFixed(2)}°`, 256, 150);

      const texture = new THREE.CanvasTexture(canvas);
      const textMaterial = new THREE.MeshBasicMaterial({ 
        map: texture, 
        transparent: true,
        side: THREE.DoubleSide
      });
      const textGeometry = new THREE.PlaneGeometry(30, 15);
      const textMesh = new THREE.Mesh(textGeometry, textMaterial);
      textMesh.position.set(0, -30, 0);
      scene.add(textMesh);

      // 渲染循环
      const animate = () => {
        requestAnimationFrame(animate);
        
        controls.update();
        
        // 让星星缓慢旋转
        if (stars) {
          stars.rotation.y += 0.001;
        }
        
        // 让太阳发光效果
        if (sun) {
          sun.material.opacity = 0.7 + 0.3 * Math.sin(Date.now() * 0.005);
        }
        
        renderer.render(scene, camera);
      };
      
      animate();

      // 窗口大小调整
      const handleResize = () => {
        if (!camera || !renderer) return;
        
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener('resize', handleResize);

      // 清理函数
      return () => {
        window.removeEventListener('resize', handleResize);
        if (controls) controls.dispose();
        if (renderer) {
          mountRef.current?.removeChild(renderer.domElement);
          renderer.dispose();
        }
        if (scene) {
          scene.clear();
        }
      };

    } catch (error) {
      console.error('Three.js scene creation failed:', error);
    }

  }, [birthInfo]);

  return (
    <div 
      ref={mountRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        position: 'relative',
        overflow: 'hidden'
      }} 
    />
  );
};