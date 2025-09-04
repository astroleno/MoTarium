/**
 * 行星距离验证工具
 * 用于验证天体位置计算的准确性
 */

export interface PlanetDistance {
  name: string;
  realDistanceAU: number;
  scaledDistance: number;
  expectedDistanceAU: number;
  positionCorrect: boolean;
}

export class PlanetDistanceValidator {
  // 标准行星距离数据 (AU)
  private static readonly STANDARD_DISTANCES = {
    sun: 0,
    mercury: { min: 0.31, avg: 0.39, max: 0.47 },
    venus: { min: 0.72, avg: 0.72, max: 0.73 },
    earth: 1.0,
    mars: { min: 1.38, avg: 1.52, max: 1.67 },
    jupiter: { min: 4.95, avg: 5.20, max: 5.46 },
    saturn: { min: 9.05, avg: 9.54, max: 10.12 },
    uranus: { min: 18.28, avg: 19.22, max: 20.10 },
    neptune: { min: 29.77, avg: 30.11, max: 30.44 },
    moon: 0.00257 // 月球平均距离
  };

  /**
   * 验证行星距离的合理性
   */
  static validatePlanetDistance(
    planetName: string, 
    calculatedDistanceAU: number
  ): { isValid: boolean; reason: string; suggestion?: string } {
    const name = planetName.toLowerCase();
    
    if (!this.STANDARD_DISTANCES[name as keyof typeof this.STANDARD_DISTANCES]) {
      return {
        isValid: false,
        reason: `未知的天体名称: ${planetName}`
      };
    }

    const standard = this.STANDARD_DISTANCES[name as keyof typeof this.STANDARD_DISTANCES];
    
    // 太阳和月球的特殊处理
    if (name === 'sun') {
      return {
        isValid: calculatedDistanceAU < 0.1,
        reason: calculatedDistanceAU >= 0.1 ? '太阳距离应该接近0' : '太阳距离正确'
      };
    }

    if (name === 'moon') {
      const moonDistance = 0.00257; // 月球标准距离
      const tolerance = 0.001; // 允许误差
      const isValid = Math.abs(calculatedDistanceAU - moonDistance) <= tolerance;
      
      return {
        isValid,
        reason: isValid ? '月球距离正确' : `月球距离异常: 计算值 ${calculatedDistanceAU.toFixed(6)} AU，标准值 ${moonDistance} AU`,
        suggestion: !isValid ? '检查月球轨道计算算法' : undefined
      };
    }

    // 行星距离验证
    if (typeof standard === 'object') {
      const { min, max, avg } = standard;
      
      if (calculatedDistanceAU >= min && calculatedDistanceAU <= max) {
        return {
          isValid: true,
          reason: `${planetName} 距离正常 (${calculatedDistanceAU.toFixed(2)} AU，范围: ${min}-${max} AU)`
        };
      } else {
        const deviation = calculatedDistanceAU > avg 
          ? `超出平均值 ${((calculatedDistanceAU - avg) / avg * 100).toFixed(1)}%`
          : `低于平均值 ${((avg - calculatedDistanceAU) / avg * 100).toFixed(1)}%`;
        
        return {
          isValid: false,
          reason: `${planetName} 距离异常: ${calculatedDistanceAU.toFixed(2)} AU，${deviation}`,
          suggestion: `预期范围: ${min}-${max} AU (平均 ${avg} AU)`
        };
      }
    }

    return {
      isValid: true,
      reason: '距离验证通过'
    };
  }

  /**
   * 验证天体位置的天文学正确性
   */
  static validateAstronomicalPosition(
    planetName: string,
    ra: number,        // 赤经 (小时)
    dec: number,       // 赤纬 (度)
    distance: number,  // 距离 (AU)
    observationDate: Date
  ): { isValid: boolean; issues: string[]; recommendations: string[] } {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // 1. 赤经范围检查 (0-24小时)
    if (ra < 0 || ra > 24) {
      issues.push(`赤经超出范围: ${ra.toFixed(2)}h (应在 0-24h)`);
      recommendations.push('检查赤经计算公式');
    }

    // 2. 赤纬范围检查 (-90° 到 +90°)
    if (dec < -90 || dec > 90) {
      issues.push(`赤纬超出范围: ${dec.toFixed(2)}° (应在 -90° 到 +90°)`);
      recommendations.push('检查赤纬计算公式');
    }

    // 3. 距离合理性检查
    const distanceValidation = this.validatePlanetDistance(planetName, distance);
    if (!distanceValidation.isValid) {
      issues.push(distanceValidation.reason);
      if (distanceValidation.suggestion) {
        recommendations.push(distanceValidation.suggestion);
      }
    }

    // 4. 内行星位置限制检查
    if (['mercury', 'venus'].includes(planetName.toLowerCase())) {
      // 内行星与太阳的角距离不应超过某些限制
      const maxElongation = planetName.toLowerCase() === 'mercury' ? 28 : 47; // 度
      recommendations.push(`内行星 ${planetName} 与太阳的最大角距离应小于 ${maxElongation}°`);
    }

    // 5. 时间相关的位置合理性
    const year = observationDate.getFullYear();
    if (year < 1900 || year > 2100) {
      issues.push(`观测时间超出推荐范围: ${year} (推荐 1900-2100)`);
      recommendations.push('对于远古或未来时间，天体位置精度可能降低');
    }

    return {
      isValid: issues.length === 0,
      issues,
      recommendations
    };
  }

  /**
   * 批量验证所有天体位置
   */
  static batchValidate(
    celestialPositions: Array<{
      name: string;
      equatorial: { ra: number; dec: number; dist?: number };
      ecliptic: { elon: number; elat: number; dist?: number };
    }>,
    observationDate: Date
  ): {
    summary: { total: number; valid: number; invalid: number };
    details: Array<{ name: string; validation: any }>;
    overallRecommendations: string[];
  } {
    const results = celestialPositions.map(position => {
      const distance = position.equatorial.dist || position.ecliptic.dist || 0;
      const validation = this.validateAstronomicalPosition(
        position.name,
        position.equatorial.ra,
        position.equatorial.dec,
        distance,
        observationDate
      );
      
      return {
        name: position.name,
        validation
      };
    });

    const validCount = results.filter(r => r.validation.isValid).length;
    const invalidCount = results.length - validCount;

    // 汇总建议
    const overallRecommendations: string[] = [];
    
    if (invalidCount > results.length * 0.3) {
      overallRecommendations.push('超过30%的天体位置异常，建议检查天体计算库配置');
    }
    
    if (results.some(r => r.validation.issues.some(issue => issue.includes('距离异常')))) {
      overallRecommendations.push('检查距离计算单位是否正确 (应为AU)');
    }
    
    if (results.some(r => r.validation.issues.some(issue => issue.includes('赤经') || issue.includes('赤纬')))) {
      overallRecommendations.push('检查坐标转换算法的正确性');
    }

    return {
      summary: {
        total: results.length,
        valid: validCount,
        invalid: invalidCount
      },
      details: results,
      overallRecommendations
    };
  }

  /**
   * 生成验证报告
   */
  static generateValidationReport(
    celestialPositions: any[],
    observationDate: Date
  ): string {
    const validation = this.batchValidate(celestialPositions, observationDate);
    
    let report = `🔭 天体位置验证报告\n`;
    report += `===============================\n`;
    report += `观测时间: ${observationDate.toISOString()}\n`;
    report += `总天体数: ${validation.summary.total}\n`;
    report += `有效位置: ${validation.summary.valid} (${((validation.summary.valid / validation.summary.total) * 100).toFixed(1)}%)\n`;
    report += `异常位置: ${validation.summary.invalid}\n\n`;

    // 详细信息
    validation.details.forEach(detail => {
      const { name, validation: v } = detail;
      report += `${name.toUpperCase()}:\n`;
      
      if (v.isValid) {
        report += `  ✅ 位置正常\n`;
      } else {
        report += `  ❌ 发现问题:\n`;
        v.issues.forEach((issue: string) => {
          report += `    • ${issue}\n`;
        });
        
        if (v.recommendations.length > 0) {
          report += `  💡 建议:\n`;
          v.recommendations.forEach((rec: string) => {
            report += `    • ${rec}\n`;
          });
        }
      }
      report += `\n`;
    });

    // 总体建议
    if (validation.overallRecommendations.length > 0) {
      report += `📋 总体建议:\n`;
      validation.overallRecommendations.forEach(rec => {
        report += `  • ${rec}\n`;
      });
    }

    return report;
  }

  /**
   * 控制台输出彩色验证结果
   */
  static logValidationResults(celestialPositions: any[], observationDate: Date): void {
    const validation = this.batchValidate(celestialPositions, observationDate);
    
    console.group('🔭 天体位置验证');
    console.log(`📊 统计: ${validation.summary.valid}/${validation.summary.total} 个天体位置正常`);
    
    validation.details.forEach(detail => {
      if (detail.validation.isValid) {
        console.log(`✅ ${detail.name}: 位置正常`);
      } else {
        console.group(`❌ ${detail.name}: 发现问题`);
        detail.validation.issues.forEach((issue: string) => {
          console.warn(`  • ${issue}`);
        });
        detail.validation.recommendations.forEach((rec: string) => {
          console.info(`  💡 ${rec}`);
        });
        console.groupEnd();
      }
    });
    
    if (validation.overallRecommendations.length > 0) {
      console.group('📋 总体建议');
      validation.overallRecommendations.forEach(rec => {
        console.info(rec);
      });
      console.groupEnd();
    }
    
    console.groupEnd();
  }
}