import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { BirthInfo, AstronomyCalculator } from '../core/astronomy/calculator';

interface StarrySceneProps {
  birthInfo: BirthInfo;
  showConstellations: boolean;
  showMansions: boolean;
  showPlanets: boolean;
  viewMode: 'ecliptic' | 'equatorial';
}

export const StarryScene: React.FC<StarrySceneProps> = ({ birthInfo }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    console.log('🎬 Starting basic Three.js test...');

    // 测试天体计算器
    console.log('🔭 Testing astronomy calculator...');
    console.log('📍 Birth info:', birthInfo);
    console.log('🌍 Latitude:', birthInfo.latitude, 'Longitude:', birthInfo.longitude);
    
    try {
      // 验证参数
      if (typeof birthInfo.latitude !== 'number' || isNaN(birthInfo.latitude)) {
        throw new Error(`Invalid latitude: ${birthInfo.latitude}`);
      }
      if (typeof birthInfo.longitude !== 'number' || isNaN(birthInfo.longitude)) {
        throw new Error(`Invalid longitude: ${birthInfo.longitude}`);
      }
      
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      console.log('✅ Astronomy calculator working! Positions:', celestialPositions);
    } catch (astroError) {
      console.error('❌ Astronomy calculator failed:', astroError);
    }

    try {
      // 最基础的Three.js测试
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x001122);

      const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
      
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      
      // 确保renderer被添加到DOM
      if (mountRef.current) {
        mountRef.current.appendChild(renderer.domElement);
        console.log('✅ Renderer added to DOM');
      }

      // 添加一个简单的几何体来测试
      const geometry = new THREE.BoxGeometry();
      const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
      const cube = new THREE.Mesh(geometry, material);
      scene.add(cube);

      camera.position.z = 5;

      console.log('📦 Added test cube to scene');

      // 简单的动画循环
      const animate = function () {
        requestAnimationFrame(animate);

        cube.rotation.x += 0.01;
        cube.rotation.y += 0.01;

        renderer.render(scene, camera);
      };

      animate();
      console.log('🎭 Animation loop started');

      // 添加出生时间信息到场景中
      console.log('📅 Birth info:', {
        time: birthInfo.datetime.toLocaleString(),
        location: `${birthInfo.latitude.toFixed(2)}°, ${birthInfo.longitude.toFixed(2)}°`
      });

      // 清理函数
      return () => {
        console.log('🧹 Cleaning up Three.js scene');
        if (mountRef.current && renderer.domElement) {
          mountRef.current.removeChild(renderer.domElement);
        }
        renderer.dispose();
        geometry.dispose();
        material.dispose();
      };

    } catch (error) {
      console.error('❌ Three.js test failed:', error);
      
      // 如果Three.js失败，显示错误信息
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
            <h2>⚠️ Three.js 初始化失败</h2>
            <p>错误: ${error instanceof Error ? error.message : String(error)}</p>
            <p>请检查浏览器控制台获取详细信息</p>
          </div>
        `;
      }
    }

  }, [birthInfo]);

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