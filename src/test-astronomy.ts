import { AstronomyCalculator } from './core/astronomy/calculator';

// 测试天体计算器
export const testAstronomyCalculator = () => {
  try {
    console.log('🔭 Testing astronomy calculator...');
    
    // 创建计算器实例（北京的经纬度）
    const calculator = new AstronomyCalculator(39.9042, 116.4074);
    
    // 测试日期：2024年春分
    const testDate = new Date('2024-03-20T12:00:00Z');
    
    console.log('📅 Test date:', testDate.toISOString());
    
    // 计算天体位置
    const positions = calculator.calculateCelestialPositions(testDate);
    
    console.log('🌟 Calculated celestial positions:');
    positions.forEach(position => {
      console.log(`${position.name}:`, {
        ecliptic: { elon: position.ecliptic.elon, elat: position.ecliptic.elat },
        equatorial: { ra: position.equatorial.ra, dec: position.equatorial.dec },
        constellation: position.constellation,
        mansion: position.mansion
      });
    });
    
    return positions;
    
  } catch (error) {
    console.error('❌ Astronomy calculator test failed:', error);
    throw error;
  }
};