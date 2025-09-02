import { Astronomy, Body, Observer, EclipticCoordinates, EquatorialCoordinates } from 'astronomy-engine';

export interface BirthInfo {
  datetime: Date;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface CelestialPosition {
  name: string;
  ecliptic: EclipticCoordinates;
  equatorial: EquatorialCoordinates;
  constellation?: string;
  mansion?: string;
}

export class AstronomyCalculator {
  private observer: Observer;

  constructor(birthInfo: BirthInfo) {
    this.observer = new Observer(
      birthInfo.latitude,
      birthInfo.longitude,
      0 // elevation at sea level
    );
  }

  /**
   * 计算所有主要天体在指定时间的位置
   */
  calculateCelestialPositions(datetime: Date): CelestialPosition[] {
    const positions: CelestialPosition[] = [];
    
    // 主要行星
    const planets = [
      Body.Sun, Body.Moon, Body.Mercury, Body.Venus, 
      Body.Mars, Body.Jupiter, Body.Saturn, Body.Uranus, Body.Neptune
    ];

    for (const planet of planets) {
      const ecliptic = Astronomy.EclipticLongitude(planet, datetime);
      const equatorial = Astronomy.Equator(planet, datetime, this.observer, true, true);
      
      positions.push({
        name: Body[planet].toLowerCase(),
        ecliptic: {
          lat: ecliptic.lat,
          lon: ecliptic.lon
        },
        equatorial: {
          ra: equatorial.ra,
          dec: equatorial.dec,
          dist: equatorial.dist
        },
        constellation: this.getConstellation(ecliptic.lon),
        mansion: this.getMansion(equatorial.ra, equatorial.dec)
      });
    }

    return positions;
  }

  /**
   * 根据黄经确定星座
   */
  private getConstellation(longitude: number): string {
    const constellations = [
      'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
      'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
    ];
    
    const index = Math.floor((longitude % 360) / 30);
    return constellations[index];
  }

  /**
   * 根据赤经赤纬确定二十八星宿
   */
  private getMansion(ra: number, dec: number): string {
    // 简化实现，实际需要更复杂的算法
    // 这里返回基于赤经的近似映射
    const mansions = [
      '角', '亢', '氐', '房', '心', '尾', '箕',  // 东方青龙
      '斗', '牛', '女', '虚', '危', '室', '壁',  // 北方玄武
      '奎', '娄', '胃', '昴', '毕', '觜', '参',  // 西方白虎
      '井', '鬼', '柳', '星', '张', '翼', '轸'   // 南方朱雀
    ];
    
    const index = Math.floor((ra / 15) * 28 / 24) % 28;
    return mansions[index];
  }

  /**
   * 计算小行星位置（基础实现）
   */
  calculateAsteroidPositions(datetime: Date): CelestialPosition[] {
    // 这里需要集成ephemeris库或自定义轨道计算
    // 暂时返回空数组，后续实现
    return [];
  }
}