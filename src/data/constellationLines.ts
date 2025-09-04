/**
 * 黄道十二宫星座连线数据
 * 基于国际天文联合会(IAU)标准星座边界和传统连线方式
 */

export interface StarConnection {
  from: { ra: number; dec: number; name?: string };
  to: { ra: number; dec: number; name?: string };
}

export interface ConstellationData {
  name: string;
  nameZh: string;
  symbol: string;
  lines: StarConnection[];
  color: number;
}

/**
 * 黄道十二宫星座连线数据
 * 使用J2000.0历元的标准恒星坐标
 * 赤经(RA)以小时为单位，赤纬(Dec)以度为单位
 */
export const ZODIAC_CONSTELLATIONS: ConstellationData[] = [
  {
    name: 'Aries',
    nameZh: '白羊座',
    symbol: '♈',
    color: 0xff6b6b,
    lines: [
      // 主要连线：α Ari - β Ari - γ Ari
      { from: { ra: 2.119, dec: 23.463, name: 'Hamal' }, to: { ra: 1.911, dec: 20.808, name: 'Sheratan' } },
      { from: { ra: 1.911, dec: 20.808, name: 'Sheratan' }, to: { ra: 1.884, dec: 19.294, name: 'Mesarthim' } }
    ]
  },
  {
    name: 'Taurus',
    nameZh: '金牛座',
    symbol: '♉',
    color: 0x4ecdc4,
    lines: [
      // 毕宿五和昴宿星团连线
      { from: { ra: 4.598, dec: 16.509, name: 'Aldebaran' }, to: { ra: 4.626, dec: 15.628 } },
      { from: { ra: 4.626, dec: 15.628 }, to: { ra: 5.438, dec: 28.608, name: 'Elnath' } },
      // 昴宿七星主要连线
      { from: { ra: 3.790, dec: 24.105 }, to: { ra: 3.732, dec: 24.013 } },
      { from: { ra: 3.732, dec: 24.013 }, to: { ra: 3.716, dec: 24.367 } },
      { from: { ra: 3.716, dec: 24.367 }, to: { ra: 3.647, dec: 23.883 } }
    ]
  },
  {
    name: 'Gemini',
    nameZh: '双子座',
    symbol: '♊',
    color: 0x45b7d1,
    lines: [
      // 双子星 Castor 和 Pollux 及周围星连线
      { from: { ra: 7.577, dec: 31.888, name: 'Castor' }, to: { ra: 7.755, dec: 28.026, name: 'Pollux' } },
      { from: { ra: 7.577, dec: 31.888, name: 'Castor' }, to: { ra: 6.628, dec: 25.131 } },
      { from: { ra: 7.755, dec: 28.026, name: 'Pollux' }, to: { ra: 6.983, dec: 33.961 } },
      { from: { ra: 6.983, dec: 33.961 }, to: { ra: 6.248, dec: 22.514 } },
      { from: { ra: 6.248, dec: 22.514 }, to: { ra: 6.628, dec: 25.131 } }
    ]
  },
  {
    name: 'Cancer',
    nameZh: '巨蟹座',
    symbol: '♋',
    color: 0xfeca57,
    lines: [
      // 鬼宿星团周围的连线
      { from: { ra: 8.275, dec: 9.186 }, to: { ra: 8.721, dec: 18.154 } },
      { from: { ra: 8.721, dec: 18.154 }, to: { ra: 8.906, dec: 11.858 } },
      { from: { ra: 8.906, dec: 11.858 }, to: { ra: 9.184, dec: 21.468 } },
      { from: { ra: 9.184, dec: 21.468 }, to: { ra: 8.275, dec: 9.186 } }
    ]
  },
  {
    name: 'Leo',
    nameZh: '狮子座',
    symbol: '♌',
    color: 0xff9ff3,
    lines: [
      // 狮子的主要轮廓
      { from: { ra: 10.139, dec: 11.967, name: 'Regulus' }, to: { ra: 9.879, dec: 23.417 } },
      { from: { ra: 9.879, dec: 23.417 }, to: { ra: 10.333, dec: 19.842 } },
      { from: { ra: 10.333, dec: 19.842 }, to: { ra: 11.237, dec: 15.430 } },
      { from: { ra: 11.237, dec: 15.430 }, to: { ra: 11.817, dec: 14.572, name: 'Denebola' } },
      // 狮子头部
      { from: { ra: 10.139, dec: 11.967, name: 'Regulus' }, to: { ra: 10.897, dec: 16.763 } },
      { from: { ra: 10.897, dec: 16.763 }, to: { ra: 11.237, dec: 15.430 } }
    ]
  },
  {
    name: 'Virgo',
    nameZh: '室女座',
    symbol: '♍',
    color: 0x54a0ff,
    lines: [
      // 处女座的Y字形结构
      { from: { ra: 13.419, dec: -11.161, name: 'Spica' }, to: { ra: 12.694, dec: -1.450 } },
      { from: { ra: 12.694, dec: -1.450 }, to: { ra: 12.927, dec: 3.398 } },
      { from: { ra: 12.694, dec: -1.450 }, to: { ra: 13.037, dec: 10.959 } },
      { from: { ra: 13.037, dec: 10.959 }, to: { ra: 14.028, dec: 1.544 } },
      { from: { ra: 14.028, dec: 1.544 }, to: { ra: 14.770, dec: -5.659 } }
    ]
  },
  {
    name: 'Libra',
    nameZh: '天秤座',
    symbol: '♎',
    color: 0x5f27cd,
    lines: [
      // 天秤的平衡结构
      { from: { ra: 14.849, dec: -16.042 }, to: { ra: 15.283, dec: -9.383 } },
      { from: { ra: 15.283, dec: -9.383 }, to: { ra: 15.592, dec: -14.789 } },
      { from: { ra: 15.283, dec: -9.383 }, to: { ra: 15.017, dec: -25.282 } }
    ]
  },
  {
    name: 'Scorpius',
    nameZh: '天蝎座',
    symbol: '♏',
    color: 0xff6348,
    lines: [
      // 天蝎的S形身体和尾巴
      { from: { ra: 16.490, dec: -26.432, name: 'Antares' }, to: { ra: 16.836, dec: -34.293 } },
      { from: { ra: 16.836, dec: -34.293 }, to: { ra: 17.560, dec: -37.104 } },
      { from: { ra: 17.560, dec: -37.104 }, to: { ra: 17.623, dec: -39.030 } },
      { from: { ra: 17.623, dec: -39.030 }, to: { ra: 17.794, dec: -40.127 } },
      // 天蝎头部
      { from: { ra: 16.490, dec: -26.432, name: 'Antares' }, to: { ra: 15.981, dec: -26.114 } },
      { from: { ra: 15.981, dec: -26.114 }, to: { ra: 16.012, dec: -19.806 } }
    ]
  },
  {
    name: 'Sagittarius',
    nameZh: '人马座',
    symbol: '♐',
    color: 0xc44569,
    lines: [
      // 射手座的茶壶形状
      { from: { ra: 18.402, dec: -29.828 }, to: { ra: 18.921, dec: -26.297 } },
      { from: { ra: 18.921, dec: -26.297 }, to: { ra: 19.062, dec: -27.672 } },
      { from: { ra: 19.062, dec: -27.672 }, to: { ra: 19.166, dec: -40.616 } },
      { from: { ra: 19.166, dec: -40.616 }, to: { ra: 18.466, dec: -34.385 } },
      { from: { ra: 18.466, dec: -34.385 }, to: { ra: 18.402, dec: -29.828 } },
      // 茶壶嘴
      { from: { ra: 18.921, dec: -26.297 }, to: { ra: 19.373, dec: -24.883 } }
    ]
  },
  {
    name: 'Capricornus',
    nameZh: '摩羯座',
    symbol: '♑',
    color: 0x00d2d3,
    lines: [
      // 摩羯座的三角形结构
      { from: { ra: 20.768, dec: -26.919 }, to: { ra: 21.099, dec: -16.662 } },
      { from: { ra: 21.099, dec: -16.662 }, to: { ra: 21.784, dec: -16.127 } },
      { from: { ra: 21.784, dec: -16.127 }, to: { ra: 20.768, dec: -26.919 } },
      { from: { ra: 21.099, dec: -16.662 }, to: { ra: 21.619, dec: -19.466 } }
    ]
  },
  {
    name: 'Aquarius',
    nameZh: '水瓶座',
    symbol: '♒',
    color: 0x0abde3,
    lines: [
      // 水瓶座的波浪状水流
      { from: { ra: 22.096, dec: -0.320 }, to: { ra: 21.526, dec: -5.571 } },
      { from: { ra: 21.526, dec: -5.571 }, to: { ra: 22.109, dec: -13.870 } },
      { from: { ra: 22.109, dec: -13.870 }, to: { ra: 22.877, dec: -15.821 } },
      { from: { ra: 22.877, dec: -15.821 }, to: { ra: 23.158, dec: -6.049 } },
      // 水瓶主体
      { from: { ra: 22.096, dec: -0.320 }, to: { ra: 22.481, dec: 1.378 } },
      { from: { ra: 22.481, dec: 1.378 }, to: { ra: 23.158, dec: -6.049 } }
    ]
  },
  {
    name: 'Pisces',
    nameZh: '双鱼座',
    symbol: '♓',
    color: 0x778beb,
    lines: [
      // 双鱼座的两条鱼和连接线
      // 西鱼
      { from: { ra: 1.197, dec: 7.890 }, to: { ra: 1.137, dec: 5.489 } },
      { from: { ra: 1.137, dec: 5.489 }, to: { ra: 0.838, dec: 2.764 } },
      { from: { ra: 0.838, dec: 2.764 }, to: { ra: 1.229, dec: 3.282 } },
      // 东鱼
      { from: { ra: 23.286, dec: 6.863 }, to: { ra: 23.665, dec: 1.256 } },
      { from: { ra: 23.665, dec: 1.256 }, to: { ra: 0.139, dec: -1.151 } },
      // 连接线
      { from: { ra: 1.137, dec: 5.489 }, to: { ra: 23.665, dec: 1.256 } }
    ]
  }
];

/**
 * 根据星座名称获取星座数据
 */
export function getConstellationData(name: string): ConstellationData | undefined {
  return ZODIAC_CONSTELLATIONS.find(
    constellation => constellation.name.toLowerCase() === name.toLowerCase()
  );
}

/**
 * 获取所有星座名称列表
 */
export function getConstellationNames(): string[] {
  return ZODIAC_CONSTELLATIONS.map(constellation => constellation.name);
}

/**
 * 根据黄经范围获取对应的星座
 */
export function getConstellationByLongitude(longitude: number): ConstellationData {
  const normalizedLon = ((longitude % 360) + 360) % 360;
  const constellationIndex = Math.floor(normalizedLon / 30);
  return ZODIAC_CONSTELLATIONS[constellationIndex];
}