import * as THREE from 'three';

export class CelestialMaterials {
  // 恒星材质缓存
  private static starMaterials: Map<string, THREE.PointsMaterial> = new Map();
  
  /**
   * 创建恒星点材质（自发光，不受光照影响）
   */
  static createStarMaterial(color: number = 0xffffff, size: number = 2): THREE.PointsMaterial {
    const key = `star_${color}_${size}`;
    
    if (!this.starMaterials.has(key)) {
      const material = new THREE.PointsMaterial({
        color: color,
        size: size,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending, // 叠加混合产生发光效果
        depthWrite: false
      });
      
      this.starMaterials.set(key, material);
    }
    
    return this.starMaterials.get(key)!;
  }

  /**
   * 创建行星发光材质
   */
  static createPlanetMaterial(color: number, emissiveIntensity: number = 0.5): THREE.MeshBasicMaterial {
    return new THREE.MeshBasicMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: emissiveIntensity,
      transparent: true,
      opacity: 0.9
    });
  }

  /**
   * 创建太阳特殊材质（强发光效果）
   */
  static createSunMaterial(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0.0 },
        color: { value: new THREE.Color(0xffaa00) }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 color;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
          // 简单的发光效果
          float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          vec3 glow = color * intensity;
          
          // 添加时间变化的闪烁效果
          float flicker = 0.9 + 0.1 * sin(time * 3.0);
          
          gl_FragColor = vec4(glow * flicker, 1.0);
        }
      `,
      blending: THREE.AdditiveBlending,
      transparent: true
    });
  }

  /**
   * 创建星座连线材质
   */
  static createConstellationMaterial(color: number = 0x4488ff): THREE.LineBasicMaterial {
    return new THREE.LineBasicMaterial({
      color: color,
      opacity: 0.3,
      transparent: true,
      linewidth: 1
    });
  }

  /**
   * 创建星宿连线材质（中国传统色彩）
   */
  static createMansionMaterial(mansion: string): THREE.LineBasicMaterial {
    const colors = {
      // 东方青龙七宿
      '角': 0x00ff88, '亢': 0x00ff88, '氐': 0x00ff88, '房': 0x00ff88,
      '心': 0x00ff88, '尾': 0x00ff88, '箕': 0x00ff88,
      
      // 北方玄武七宿
      '斗': 0x000088, '牛': 0x000088, '女': 0x000088, '虚': 0x000088,
      '危': 0x000088, '室': 0x000088, '壁': 0x000088,
      
      // 西方白虎七宿
      '奎': 0xffffff, '娄': 0xffffff, '胃': 0xffffff, '昴': 0xffffff,
      '毕': 0xffffff, '觜': 0xffffff, '参': 0xffffff,
      
      // 南方朱雀七宿
      '井': 0xff4444, '鬼': 0xff4444, '柳': 0xff4444, '星': 0xff4444,
      '张': 0xff4444, '翼': 0xff4444, '轸': 0xff4444
    };

    return new THREE.LineBasicMaterial({
      color: colors[mansion] || 0x888888,
      opacity: 0.4,
      transparent: true,
      linewidth: 2
    });
  }

  /**
   * 创建天体标签材质
   */
  static createLabelTexture(text: string, color: string = '#ffffff'): THREE.Texture {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    
    // 设置画布大小
    canvas.width = 256;
    canvas.height = 64;
    
    // 设置字体样式
    context.font = '24px Arial';
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    
    // 绘制文字
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    
    const texture = new THREE.Texture(canvas);
    texture.needsUpdate = true;
    
    return texture;
  }

  /**
   * 创建光晕效果材质
   */
  static createGlowMaterial(color: number): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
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
          intensity = pow(dot(normalize(viewVector), actual_normal), 6.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying float intensity;
        
        void main() {
          vec3 glow = glowColor * intensity;
          gl_FragColor = vec4(glow, 1.0);
        }
      `,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      transparent: true
    });
  }

  /**
   * 更新材质动画（用于太阳等动态效果）
   */
  static updateAnimatedMaterials(time: number): void {
    // 更新所有动画材质的时间uniform
    // 这里可以遍历所有需要动画的材质并更新时间
  }
}