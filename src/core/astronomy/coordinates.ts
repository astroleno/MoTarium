import * as THREE from 'three';

export interface SphericalCoordinates {
  ra: number;    // 赤经 (小时)
  dec: number;   // 赤纬 (度)
  distance: number; // 距离
}

export interface EclipticCoordinates {
  longitude: number; // 黄经 (度)
  latitude: number;  // 黄纬 (度)
  distance: number;  // 距离
}

export class CoordinateConverter {
  private static readonly ECLIPTIC_OBLIQUITY = 23.43928; // 黄赤交角 (度)

  /**
   * 将赤道坐标转换为Three.js世界坐标
   * 采用右手坐标系：X指向春分点，Y指向天北极，Z指向夏至点
   */
  static equatorialToThreeJS(coords: SphericalCoordinates, scale: number = 1000): THREE.Vector3 {
    const raRad = (coords.ra * 15) * Math.PI / 180; // 赤经转弧度
    const decRad = coords.dec * Math.PI / 180;       // 赤纬转弧度
    const distance = coords.distance * scale;

    const x = distance * Math.cos(decRad) * Math.cos(raRad);
    const y = distance * Math.sin(decRad);
    const z = -distance * Math.cos(decRad) * Math.sin(raRad); // 负号保证正确的方位

    return new THREE.Vector3(x, y, z);
  }

  /**
   * 将黄道坐标转换为Three.js世界坐标
   */
  static eclipticToThreeJS(coords: EclipticCoordinates, scale: number = 1000): THREE.Vector3 {
    const lonRad = coords.longitude * Math.PI / 180;
    const latRad = coords.latitude * Math.PI / 180;
    const obliquityRad = this.ECLIPTIC_OBLIQUITY * Math.PI / 180;
    const distance = coords.distance * scale;

    // 先转换到赤道坐标，再转换到Three.js坐标
    const x = distance * Math.cos(latRad) * Math.cos(lonRad);
    const y = distance * Math.cos(latRad) * Math.sin(lonRad) * Math.cos(obliquityRad) +
              distance * Math.sin(latRad) * Math.sin(obliquityRad);
    const z = -distance * Math.cos(latRad) * Math.sin(lonRad) * Math.sin(obliquityRad) +
              distance * Math.sin(latRad) * Math.cos(obliquityRad);

    return new THREE.Vector3(x, y, z);
  }

  /**
   * 创建黄道平面
   */
  static createEclipticPlane(radius: number = 1000): THREE.Mesh {
    const geometry = new THREE.RingGeometry(radius * 0.8, radius * 1.2, 64);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      opacity: 0.1,
      transparent: true,
      side: THREE.DoubleSide
    });

    const ecliptic = new THREE.Mesh(geometry, material);
    
    // 围绕X轴旋转黄赤交角
    ecliptic.rotateX(-this.ECLIPTIC_OBLIQUITY * Math.PI / 180);
    
    return ecliptic;
  }

  /**
   * 创建天球赤道
   */
  static createCelestialEquator(radius: number = 1000): THREE.Line {
    const points: THREE.Vector3[] = [];
    const segments = 64;

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(
        radius * Math.cos(angle),
        0,
        -radius * Math.sin(angle)
      ));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: 0x4488ff,
      opacity: 0.5,
      transparent: true
    });

    return new THREE.Line(geometry, material);
  }

  /**
   * 将星等转换为视觉大小
   */
  static magnitudeToSize(magnitude: number, baseSize: number = 2): number {
    // 星等越小越亮，视觉大小越大
    return Math.max(0.1, baseSize * Math.pow(2.512, -magnitude));
  }

  /**
   * 将星等转换为不透明度
   */
  static magnitudeToOpacity(magnitude: number, maxMagnitude: number = 6): number {
    if (magnitude > maxMagnitude) return 0;
    return Math.max(0.1, 1 - (magnitude / maxMagnitude));
  }
}