import * as THREE from 'three';

// 增强的行星渲染系统
export class EnhancedPlanets {
  private textureLoader: THREE.TextureLoader;
  private scene: THREE.Scene;
  private planets: Map<string, THREE.Object3D> = new Map();
  
  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.textureLoader = new THREE.TextureLoader();
  }

  /**
   * 创建程序化行星纹理
   */
  private createProceduralTexture(planetType: string, size: number = 512): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    switch (planetType) {
      case 'sun':
        return this.createSunTexture(ctx, size);
      case 'moon':
        return this.createMoonTexture(ctx, size);
      case 'mercury':
        return this.createMercuryTexture(ctx, size);
      case 'venus':
        return this.createVenusTexture(ctx, size);
      case 'mars':
        return this.createMarsTexture(ctx, size);
      case 'jupiter':
        return this.createJupiterTexture(ctx, size);
      case 'saturn':
        return this.createSaturnTexture(ctx, size);
      case 'uranus':
        return this.createUranusTexture(ctx, size);
      case 'neptune':
        return this.createNeptuneTexture(ctx, size);
      default:
        return this.createDefaultTexture(ctx, size);
    }
  }

  /**
   * 太阳纹理 - 动态火焰效果
   */
  private createSunTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    // 径向渐变基底
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, '#ffff88');
    gradient.addColorStop(0.3, '#ffaa00');
    gradient.addColorStop(0.7, '#ff6600');
    gradient.addColorStop(1, '#cc3300');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    // 添加太阳黑子和光斑
    for (let i = 0; i < 20; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 5 + Math.random() * 15;
      
      // 太阳黑子
      if (Math.random() > 0.7) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(100, 50, 0, ${0.3 + Math.random() * 0.4})`;
        ctx.fill();
      }
      
      // 亮斑
      if (Math.random() > 0.8) {
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 150, ${0.2 + Math.random() * 0.3})`;
        ctx.fill();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  /**
   * 月球纹理 - 陨石坑表面
   */
  private createMoonTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    // 基础灰色
    ctx.fillStyle = '#bbbbbb';
    ctx.fillRect(0, 0, size, size);

    // 添加明暗区域（月海和高地）
    for (let i = 0; i < 8; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 30 + Math.random() * 80;
      
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(${100 + Math.random() * 50}, ${100 + Math.random() * 50}, ${100 + Math.random() * 50}, 0.6)`);
      gradient.addColorStop(1, 'transparent');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 陨石坑
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 2 + Math.random() * 12;
      
      // 坑的阴影
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(60, 60, 60, ${0.4 + Math.random() * 0.3})`;
      ctx.fill();
      
      // 坑的边缘高光
      ctx.beginPath();
      ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.8, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(200, 200, 200, ${0.2 + Math.random() * 0.2})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 火星纹理 - 红色沙漠和极地冰盖
   */
  private createMarsTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    // 基础红色
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#ffccaa'); // 极地
    gradient.addColorStop(0.2, '#dd7744');
    gradient.addColorStop(0.8, '#cc5533');
    gradient.addColorStop(1, '#ffccaa'); // 极地
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    // 添加地形特征
    for (let i = 0; i < 15; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const width = 20 + Math.random() * 100;
      const height = 10 + Math.random() * 30;
      
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.random() * Math.PI * 2);
      
      ctx.fillStyle = `rgba(${120 + Math.random() * 60}, ${40 + Math.random() * 40}, 30, ${0.3 + Math.random() * 0.4})`;
      ctx.fillRect(-width/2, -height/2, width, height);
      
      ctx.restore();
    }

    // 极地冰盖
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(size/2, 10, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size/2, size - 10, 25, 0, Math.PI * 2);
    ctx.fill();

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 木星纹理 - 气体条纹
   */
  private createJupiterTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    // 基础颜色
    ctx.fillStyle = '#ddaa77';
    ctx.fillRect(0, 0, size, size);

    // 气体条纹
    const numStripes = 12;
    for (let i = 0; i < numStripes; i++) {
      const y = (i / numStripes) * size;
      const height = size / numStripes;
      
      // 条纹颜色变化
      const colors = ['#ffcc88', '#dd9955', '#cc7733', '#aa5511'];
      const color = colors[i % colors.length];
      
      // 波浪形条纹
      const gradient = ctx.createLinearGradient(0, y, 0, y + height);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.5, `${color}dd`);
      gradient.addColorStop(1, color);
      
      ctx.fillStyle = gradient;
      
      ctx.beginPath();
      ctx.moveTo(0, y);
      
      for (let x = 0; x <= size; x += 2) {
        const waveY = y + Math.sin(x * 0.02 + i * 0.5) * 3;
        ctx.lineTo(x, waveY);
      }
      
      ctx.lineTo(size, y + height);
      ctx.lineTo(0, y + height);
      ctx.closePath();
      ctx.fill();
    }

    // 大红斑
    ctx.beginPath();
    ctx.ellipse(size * 0.3, size * 0.6, 30, 20, Math.PI * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#cc4422';
    ctx.fill();

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 土星纹理 - 淡黄色气体
   */
  private createSaturnTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    // 基础淡黄色
    ctx.fillStyle = '#ffffaa';
    ctx.fillRect(0, 0, size, size);

    // 微妙的条纹
    for (let i = 0; i < 8; i++) {
      const y = (i / 8) * size;
      const height = size / 8;
      
      ctx.fillStyle = `rgba(240, 240, 160, ${0.3 + Math.random() * 0.2})`;
      ctx.fillRect(0, y, size, height);
    }

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 金星纹理 - 厚重大气层
   */
  private createVenusTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    // 基础黄白色
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, '#ffffcc');
    gradient.addColorStop(0.7, '#ffdd88');
    gradient.addColorStop(1, '#ddaa55');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    // 云层纹理
    for (let i = 0; i < 20; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 10 + Math.random() * 30;
      
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 200, ${0.1 + Math.random() * 0.2})`;
      ctx.fill();
    }

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 水星纹理 - 灰色陨石坑表面
   */
  private createMercuryTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    // 基础灰色
    ctx.fillStyle = '#aaaaaa';
    ctx.fillRect(0, 0, size, size);

    // 大量陨石坑
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 1 + Math.random() * 8;
      
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(70, 70, 70, ${0.4 + Math.random() * 0.3})`;
      ctx.fill();
    }

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 天王星纹理 - 蓝绿色
   */
  private createUranusTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, '#66ccff');
    gradient.addColorStop(0.7, '#44aadd');
    gradient.addColorStop(1, '#3388bb');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 海王星纹理 - 深蓝色
   */
  private createNeptuneTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, '#4466ff');
    gradient.addColorStop(0.7, '#3344cc');
    gradient.addColorStop(1, '#223399');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    // 大气风暴
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 5 + Math.random() * 15;
      
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(100, 150, 255, ${0.2 + Math.random() * 0.2})`;
      ctx.fill();
    }

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * 默认纹理
   */
  private createDefaultTexture(ctx: CanvasRenderingContext2D, size: number): THREE.Texture {
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(ctx.canvas);
  }

  /**
   * 创建增强的行星材质
   */
  private createEnhancedPlanetMaterial(planetType: string): THREE.Material {
    const texture = this.createProceduralTexture(planetType);
    
    switch (planetType) {
      case 'sun':
        return new THREE.ShaderMaterial({
          uniforms: {
            time: { value: 0.0 },
            texture: { value: texture },
            glowColor: { value: new THREE.Color(0xffaa00) }
          },
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormal;
            
            void main() {
              vUv = uv;
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float time;
            uniform sampler2D texture;
            uniform vec3 glowColor;
            varying vec2 vUv;
            varying vec3 vNormal;
            
            void main() {
              vec4 texColor = texture2D(texture, vUv + sin(time * 0.5) * 0.01);
              
              // 边缘发光
              float fresnel = 1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0));
              vec3 glow = glowColor * fresnel * fresnel;
              
              // 闪烁效果
              float flicker = 0.9 + 0.1 * sin(time * 3.0);
              
              gl_FragColor = vec4(texColor.rgb + glow * 0.5, 1.0) * flicker;
            }
          `,
          transparent: false
        });
        
      default:
        return new THREE.MeshPhongMaterial({
          map: texture,
          shininess: planetType === 'venus' ? 100 : 30,
          specular: planetType === 'mars' ? 0x221100 : 0x111111,
          emissive: planetType === 'jupiter' ? 0x221100 : 0x000000,
          emissiveIntensity: 0.1
        });
    }
  }

  /**
   * 创建土星光环
   */
  private createSaturnRings(innerRadius: number, outerRadius: number): THREE.Mesh {
    const ringGeometry = new THREE.RingGeometry(innerRadius, outerRadius, 64);
    
    // 创建光环纹理
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    
    // 径向渐变
    const gradient = ctx.createRadialGradient(128, 128, 50, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(200, 180, 140, 0.8)');
    gradient.addColorStop(0.3, 'rgba(180, 160, 120, 0.6)');
    gradient.addColorStop(0.6, 'rgba(160, 140, 100, 0.4)');
    gradient.addColorStop(0.9, 'rgba(140, 120, 80, 0.2)');
    gradient.addColorStop(1, 'rgba(120, 100, 60, 0.1)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    
    // 添加环带细节
    for (let i = 0; i < 5; i++) {
      const radius = 60 + i * 15;
      ctx.beginPath();
      ctx.arc(128, 128, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(220, 200, 160, ${0.1 + i * 0.05})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    
    const ringTexture = new THREE.CanvasTexture(canvas);
    const ringMaterial = new THREE.MeshBasicMaterial({
      map: ringTexture,
      transparent: true,
      side: THREE.DoubleSide,
      opacity: 0.7
    });
    
    return new THREE.Mesh(ringGeometry, ringMaterial);
  }

  /**
   * 创建行星发光效果
   */
  private createPlanetGlow(radius: number, color: number): THREE.Mesh {
    const glowGeometry = new THREE.SphereGeometry(radius * 1.2, 32, 32);
    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(color) },
        viewVector: { value: new THREE.Vector3() }
      },
      vertexShader: `
        uniform vec3 viewVector;
        varying float intensity;
        
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          
          vec3 actual_normal = vec3(modelMatrix * vec4(normal, 0.0));
          intensity = pow(dot(normalize(viewVector), actual_normal), 3.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying float intensity;
        
        void main() {
          vec3 glow = glowColor * intensity;
          gl_FragColor = vec4(glow, intensity * 0.3);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true
    });
    
    return new THREE.Mesh(glowGeometry, glowMaterial);
  }

  /**
   * 创建单个增强行星
   */
  createEnhancedPlanet(planetType: string, size: number, position: THREE.Vector3): THREE.Group {
    const planetGroup = new THREE.Group();
    
    // 主行星体
    const geometry = new THREE.SphereGeometry(size, 64, 64);
    const material = this.createEnhancedPlanetMaterial(planetType);
    const planet = new THREE.Mesh(geometry, material);
    
    planetGroup.add(planet);
    
    // 特殊效果
    switch (planetType) {
      case 'saturn':
        // 土星光环
        const rings = this.createSaturnRings(size * 1.2, size * 2.2);
        rings.rotation.x = -Math.PI * 0.1; // 轻微倾斜
        planetGroup.add(rings);
        break;
        
      case 'sun':
        // 太阳光晕
        const sunGlow = this.createPlanetGlow(size, 0xffaa00);
        planetGroup.add(sunGlow);
        break;
        
      case 'jupiter':
        // 木星微弱光晕
        const jupiterGlow = this.createPlanetGlow(size, 0xddaa77);
        planetGroup.add(jupiterGlow);
        break;
    }
    
    // 设置位置
    planetGroup.position.copy(position);
    planetGroup.name = `enhanced_${planetType}`;
    
    // 自转动画
    planetGroup.userData = {
      rotationSpeed: this.getPlanetRotationSpeed(planetType),
      planetType: planetType
    };
    
    this.planets.set(planetType, planetGroup);
    
    return planetGroup;
  }

  /**
   * 获取行星自转速度
   */
  private getPlanetRotationSpeed(planetType: string): number {
    const speeds = {
      sun: 0.001,
      mercury: 0.004,
      venus: -0.002, // 逆向自转
      earth: 0.002,
      moon: 0.001,
      mars: 0.002,
      jupiter: 0.01, // 快速自转
      saturn: 0.009,
      uranus: -0.003, // 逆向自转
      neptune: 0.003
    };
    
    return speeds[planetType as keyof typeof speeds] || 0.002;
  }

  /**
   * 更新行星动画
   */
  updatePlanets(time: number): void {
    this.planets.forEach((planetGroup, planetType) => {
      const rotationSpeed = planetGroup.userData.rotationSpeed || 0.002;
      
      // 自转
      const planet = planetGroup.children[0] as THREE.Mesh;
      if (planet) {
        planet.rotation.y += rotationSpeed;
      }
      
      // 更新着色器时间
      if (planetType === 'sun') {
        const material = planet.material as THREE.ShaderMaterial;
        if (material.uniforms?.time) {
          material.uniforms.time.value = time;
        }
      }
      
      // 更新发光效果的视角向量
      planetGroup.children.forEach(child => {
        if (child.material && (child.material as any).uniforms?.viewVector) {
          const camera = this.scene.userData.camera as THREE.Camera;
          if (camera) {
            (child.material as any).uniforms.viewVector.value = camera.position.clone().sub(planetGroup.position).normalize();
          }
        }
      });
    });
  }

  /**
   * 清理资源
   */
  dispose(): void {
    this.planets.forEach(planetGroup => {
      planetGroup.children.forEach(child => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(mat => mat.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      
      this.scene.remove(planetGroup);
    });
    
    this.planets.clear();
  }
}