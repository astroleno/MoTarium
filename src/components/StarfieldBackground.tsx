import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AstronomyCalculator } from '../core/astronomy/calculator';
import { CoordinateConverter } from '../core/astronomy/coordinates';
import { StarFieldLOD } from '../utils/StarFieldLOD';
import { 
  StarfieldBackgroundProps, 
  StarfieldController, 
  EarthMoonSystemState,
  CameraPreset,
  CAMERA_PRESETS,
  DEFAULT_STARFIELD_CONFIG
} from '../types/EarthMoonIntegration';

export interface StarfieldBackgroundRef extends StarfieldController {}

export const StarfieldBackground = forwardRef<StarfieldBackgroundRef, StarfieldBackgroundProps>(
  ({ systemState, adaptationConfig, cameraPreset, birthInfo, displayOptions, onStarfieldReady, onCameraChange }, ref) => {
    
    const mountRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<THREE.Scene>();
    const rendererRef = useRef<THREE.WebGLRenderer>();
    const cameraRef = useRef<THREE.PerspectiveCamera>();
    const controlsRef = useRef<OrbitControls>();
    const lodSystemRef = useRef<StarFieldLOD>();
    const starFieldGroupRef = useRef<THREE.Group>();
    const atmosphereRef = useRef<THREE.Mesh>();
    
    // 合并配置
    const config = { ...DEFAULT_STARFIELD_CONFIG, ...adaptationConfig };

    // 暴露控制接口给父组件
    useImperativeHandle(ref, (): StarfieldController => ({
      updateSystemState: (newState: Partial<EarthMoonSystemState>) => {
        updateSystemState(newState);
      },
      
      switchCameraPreset: (preset: CameraPreset) => {
        applyCameraPreset(preset);
      },
      
      updateAdaptation: (newConfig) => {
        updateAdaptationConfig(newConfig);
      },
      
      getOptimalCameraPosition: (earthPos: THREE.Vector3, moonPos: THREE.Vector3) => {
        return calculateOptimalCameraPosition(earthPos, moonPos);
      },
      
      calculateHorizonMask: (observerPos: THREE.Vector3, bodyRadius: number) => {
        return calculateHorizonMask(observerPos, bodyRadius);
      },
      
      adjustStarfieldBrightness: (factor: number) => {
        adjustBrightness(factor);
      },
      
      getPerformanceInfo: () => {
        return lodSystemRef.current?.getPerformanceInfo() || {
          fps: 60,
          lodLevel: 'high',
          visibleStars: 6000
        };
      }
    }));

    // 初始化Three.js场景
    useEffect(() => {
      if (!mountRef.current) return;

      initializeScene();
      return cleanup;
    }, []);

    // 系统状态更新
    useEffect(() => {
      updateSystemState(systemState);
    }, [systemState]);

    // 相机预设切换
    useEffect(() => {
      applyCameraPreset(cameraPreset);
    }, [cameraPreset]);

    const initializeScene = () => {
      if (!mountRef.current) return;

      // 创建场景
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000008);
      sceneRef.current = scene;

      // 创建相机
      const presetConfig = CAMERA_PRESETS[cameraPreset];
      const camera = new THREE.PerspectiveCamera(
        presetConfig.fov,
        mountRef.current.clientWidth / mountRef.current.clientHeight,
        presetConfig.near,
        presetConfig.far
      );
      cameraRef.current = camera;

      // 创建渲染器
      const renderer = new THREE.WebGLRenderer({ 
        antialias: window.innerWidth > 768, // 移动端关闭抗锯齿
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      mountRef.current.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      // 创建控制器
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 50;
      controls.maxDistance = 5000;
      controlsRef.current = controls;

      // 创建多层星空
      createLayeredStarField(scene);

      // 创建大气层效果
      if (config.atmosphereGradient) {
        createAtmosphereGradient(scene);
      }

      // 初始化天体计算和显示
      initializeCelestialBodies(scene);

      // 初始化LOD系统
      if (starFieldGroupRef.current) {
        const starLayers = starFieldGroupRef.current.children as THREE.Points[];
        lodSystemRef.current = new StarFieldLOD({
          camera,
          starLayers,
          performanceTarget: 45
        });
      }

      // 应用初始相机预设
      applyCameraPreset(cameraPreset);

      // 开始渲染循环
      startRenderLoop();

      // 通知父组件场景已准备好
      onStarfieldReady?.(scene);
    };

    const createLayeredStarField = (scene: THREE.Scene) => {
      const starLayers = [];
      
      // 三层星空配置
      const layers = [
        { 
          name: 'distant', 
          distance: 4000, 
          starCount: 2000, 
          sizeMultiplier: 0.6, 
          opacity: 0.4,
          magnitudeRange: [5.0, 6.5]
        },
        { 
          name: 'medium', 
          distance: 2000, 
          starCount: 1500, 
          sizeMultiplier: 0.8, 
          opacity: 0.7,
          magnitudeRange: [3.0, 5.0]
        },
        { 
          name: 'bright', 
          distance: 1000, 
          starCount: 800, 
          sizeMultiplier: 1.2, 
          opacity: 1.0,
          magnitudeRange: [-1.0, 3.0]
        }
      ];

      layers.forEach(layer => {
        const starGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(layer.starCount * 3);
        const colors = new Float32Array(layer.starCount * 3);
        const sizes = new Float32Array(layer.starCount);
        const twinkleSeeds = new Float32Array(layer.starCount);

        for (let i = 0; i < layer.starCount; i++) {
          const i3 = i * 3;
          
          // 球面均匀分布
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(Math.random() * 2 - 1);
          const radius = layer.distance + (Math.random() - 0.5) * layer.distance * 0.1;
          
          positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i3 + 2] = radius * Math.cos(phi);

          // 星等和大小
          const [minMag, maxMag] = layer.magnitudeRange;
          const magnitude = minMag + Math.random() * (maxMag - minMag);
          const baseSize = Math.max(0.3, 5.0 - magnitude * 0.8);
          sizes[i] = baseSize * layer.sizeMultiplier;
          twinkleSeeds[i] = Math.random() * Math.PI * 2;

          // 恒星颜色
          const color = getStarColor(Math.random());
          const brightness = Math.max(0.2, (1.0 - magnitude * 0.15)) * layer.opacity * config.brightnessFactor;
          color.multiplyScalar(brightness);
          
          colors[i3] = color.r;
          colors[i3 + 1] = color.g;
          colors[i3 + 2] = color.b;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        starGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        starGeometry.setAttribute('twinkleSeed', new THREE.BufferAttribute(twinkleSeeds, 1));

        const starMaterial = createStarShaderMaterial();
        const starLayer = new THREE.Points(starGeometry, starMaterial);
        starLayer.name = `starLayer_${layer.name}`;
        starLayers.push(starLayer);
      });

      const starGroup = new THREE.Group();
      starGroup.name = 'starField';
      starLayers.forEach(layer => starGroup.add(layer));
      starFieldGroupRef.current = starGroup;
      scene.add(starGroup);
    };

    const createStarShaderMaterial = (): THREE.ShaderMaterial => {
      return new THREE.ShaderMaterial({
        uniforms: {
          time: { value: 0.0 },
          opacity: { value: config.backgroundOpacity }
        },
        vertexShader: `
          attribute float size;
          attribute vec3 color;
          attribute float twinkleSeed;
          varying vec3 vColor;
          varying float vTwinkleSeed;
          
          void main() {
            vColor = color;
            vTwinkleSeed = twinkleSeed;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = size * (500.0 / -mvPosition.z);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform float time;
          uniform float opacity;
          varying vec3 vColor;
          varying float vTwinkleSeed;
          
          void main() {
            vec2 center = gl_PointCoord - vec2(0.5);
            float dist = length(center);
            if (dist > 0.5) discard;
            
            float twinkle = 0.8 + 0.2 * sin(time * 2.0 + vTwinkleSeed * 6.28);
            float alpha = (1.0 - dist * 2.0) * twinkle * opacity;
            
            gl_FragColor = vec4(vColor, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
    };

    const createAtmosphereGradient = (scene: THREE.Scene) => {
      const geometry = new THREE.SphereGeometry(800, 32, 32);
      const material = new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.6 - dot(vNormal, vec3(0, 0, 1.0)), 1.5);
            gl_FragColor = vec4(0.2, 0.4, 0.8, intensity * 0.2);
          }
        `,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true
      });
      
      const atmosphere = new THREE.Mesh(geometry, material);
      atmosphere.name = 'atmosphere';
      atmosphereRef.current = atmosphere;
      scene.add(atmosphere);
    };

    const initializeCelestialBodies = (scene: THREE.Scene) => {
      if (!displayOptions.showPlanets) return;

      // 基于birthInfo计算天体位置
      const calculator = new AstronomyCalculator(birthInfo);
      const celestialPositions = calculator.calculateCelestialPositions(birthInfo.datetime);
      
      // 渲染主要天体
      celestialPositions.forEach(position => {
        if (['sun', 'moon', 'venus', 'mars', 'jupiter'].includes(position.name)) {
          const celestialBody = createCelestialBody(position);
          scene.add(celestialBody);
        }
      });
    };

    const createCelestialBody = (position: any): THREE.Object3D => {
      const coords = CoordinateConverter.equatorialToThreeJS({
        ra: position.equatorial.ra,
        dec: position.equatorial.dec,
        distance: 800 // 固定距离用于显示
      });

      const sizes = { sun: 8, moon: 6, venus: 3, mars: 3, jupiter: 5 };
      const colors = { sun: 0xffaa00, moon: 0xcccccc, venus: 0xffcc33, mars: 0xff4444, jupiter: 0xddaa77 };
      
      const size = sizes[position.name as keyof typeof sizes] || 2;
      const color = colors[position.name as keyof typeof colors] || 0xffffff;

      const geometry = new THREE.SphereGeometry(size, 16, 16);
      const material = new THREE.MeshBasicMaterial({ 
        color,
        emissive: color,
        emissiveIntensity: position.name === 'sun' ? 0.5 : 0.1
      });

      const celestialBody = new THREE.Mesh(geometry, material);
      celestialBody.position.copy(coords);
      celestialBody.name = position.name;

      return celestialBody;
    };

    const getStarColor = (starType: number): THREE.Color => {
      const color = new THREE.Color();
      
      if (starType > 0.95) {
        color.setRGB(0.6, 0.7, 1.0); // 蓝白色
      } else if (starType > 0.85) {
        color.setRGB(0.7, 0.8, 1.0); // 蓝白色
      } else if (starType > 0.65) {
        color.setRGB(0.9, 0.9, 1.0); // 白色
      } else if (starType > 0.45) {
        color.setRGB(1.0, 1.0, 0.9); // 黄白色
      } else if (starType > 0.25) {
        color.setRGB(1.0, 0.95, 0.7); // 黄色
      } else if (starType > 0.1) {
        color.setRGB(1.0, 0.8, 0.5); // 橙色
      } else {
        color.setRGB(1.0, 0.6, 0.4); // 红色
      }
      
      return color;
    };

    const startRenderLoop = () => {
      let time = 0;
      
      const animate = () => {
        requestAnimationFrame(animate);
        time += 0.016;
        
        if (controlsRef.current) {
          controlsRef.current.update();
        }
        
        // 更新LOD系统
        if (lodSystemRef.current) {
          lodSystemRef.current.update();
        }
        
        // 更新星星闪烁
        if (starFieldGroupRef.current) {
          starFieldGroupRef.current.children.forEach((starLayer) => {
            const material = (starLayer as THREE.Points).material as THREE.ShaderMaterial;
            if (material.uniforms?.time) {
              material.uniforms.time.value = time;
            }
          });
        }
        
        // 星空旋转
        if (config.rotationSpeed > 0 && starFieldGroupRef.current) {
          starFieldGroupRef.current.rotation.y += config.rotationSpeed;
        }
        
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
      };
      
      animate();
    };

    // 接口实现函数
    const updateSystemState = (newState: Partial<EarthMoonSystemState>) => {
      if (!cameraRef.current) return;
      
      // 根据地月状态调整相机
      if (newState.camera) {
        cameraRef.current.position.copy(newState.camera.position);
        if (controlsRef.current) {
          controlsRef.current.target.copy(newState.camera.target);
        }
      }
    };

    const applyCameraPreset = (preset: CameraPreset) => {
      if (!cameraRef.current || !controlsRef.current) return;
      
      const presetConfig = CAMERA_PRESETS[preset];
      const earthPos = systemState.earth.position || new THREE.Vector3(0, 0, 0);
      
      // 根据预设配置调整相机
      cameraRef.current.position.copy(presetConfig.relativePosition.clone().add(earthPos));
      cameraRef.current.fov = presetConfig.fov;
      cameraRef.current.updateProjectionMatrix();
      
      // 设置观察目标
      let target = earthPos;
      if (presetConfig.lookAtTarget === 'moon') {
        target = systemState.moon.position || earthPos;
      } else if (presetConfig.lookAtTarget === 'center') {
        target = earthPos.clone().lerp(systemState.moon.position || earthPos, 0.5);
      }
      
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
      
      onCameraChange?.(cameraRef.current);
    };

    const updateAdaptationConfig = (newConfig: Partial<typeof config>) => {
      Object.assign(config, newConfig);
      
      // 更新星空透明度
      if (starFieldGroupRef.current && newConfig.backgroundOpacity !== undefined) {
        starFieldGroupRef.current.children.forEach((starLayer) => {
          const material = (starLayer as THREE.Points).material as THREE.ShaderMaterial;
          if (material.uniforms?.opacity) {
            material.uniforms.opacity.value = newConfig.backgroundOpacity;
          }
        });
      }
    };

    const calculateOptimalCameraPosition = (earthPos: THREE.Vector3, moonPos: THREE.Vector3) => {
      const midpoint = earthPos.clone().lerp(moonPos, 0.5);
      const direction = moonPos.clone().sub(earthPos).normalize();
      const distance = earthPos.distanceTo(moonPos);
      const perpendicular = direction.clone().cross(new THREE.Vector3(0, 1, 0));
      
      return {
        position: midpoint.clone().add(perpendicular.multiplyScalar(distance * 1.5)),
        lookAt: midpoint,
        up: new THREE.Vector3(0, 1, 0)
      };
    };

    const calculateHorizonMask = (observerPos: THREE.Vector3, bodyRadius: number): THREE.Vector4 => {
      const normal = observerPos.clone().normalize();
      const distance = bodyRadius;
      return new THREE.Vector4(normal.x, normal.y, normal.z, -distance);
    };

    const adjustBrightness = (factor: number) => {
      if (starFieldGroupRef.current) {
        starFieldGroupRef.current.children.forEach((starLayer) => {
          const material = (starLayer as THREE.Points).material as THREE.ShaderMaterial;
          const geometry = (starLayer as THREE.Points).geometry as THREE.BufferGeometry;
          const colors = geometry.attributes.color.array as Float32Array;
          
          // 调整颜色亮度
          for (let i = 0; i < colors.length; i += 3) {
            colors[i] *= factor;     // R
            colors[i + 1] *= factor; // G  
            colors[i + 2] *= factor; // B
          }
          
          geometry.attributes.color.needsUpdate = true;
        });
      }
    };

    const cleanup = () => {
      if (lodSystemRef.current) {
        lodSystemRef.current.dispose();
      }
      
      if (controlsRef.current) {
        controlsRef.current.dispose();
      }
      
      if (rendererRef.current) {
        rendererRef.current.dispose();
        if (mountRef.current && rendererRef.current.domElement) {
          mountRef.current.removeChild(rendererRef.current.domElement);
        }
      }
    };

    return (
      <div 
        ref={mountRef} 
        style={{ 
          width: '100%', 
          height: '100%', 
          position: 'absolute',
          top: 0,
          left: 0,
          zIndex: -1 // 作为背景层
        }} 
      />
    );
  }
);

StarfieldBackground.displayName = 'StarfieldBackground';