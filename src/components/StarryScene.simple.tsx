import React from 'react';
import { BirthInfo } from '../core/astronomy/calculator';

interface StarrySceneProps {
  birthInfo: BirthInfo;
  showConstellations: boolean;
  showMansions: boolean;
  showPlanets: boolean;
  viewMode: 'ecliptic' | 'equatorial';
}

export const StarryScene: React.FC<StarrySceneProps> = ({
  birthInfo,
  showConstellations,
  showMansions,
  showPlanets,
  viewMode
}) => {
  return (
    <div style={{
      width: '100%',
      height: '100%',
      background: 'linear-gradient(to bottom, #000011, #000033)',
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      textAlign: 'center'
    }}>
      <div>
        <h2>🌟 MoTarium 星空场景</h2>
        <p>出生时间: {birthInfo.datetime.toLocaleString()}</p>
        <p>观测地点: {birthInfo.latitude.toFixed(2)}°, {birthInfo.longitude.toFixed(2)}°</p>
        
        <div style={{ marginTop: '20px', fontSize: '14px' }}>
          <p>✨ 显示星座: {showConstellations ? '是' : '否'}</p>
          <p>🏮 显示星宿: {showMansions ? '是' : '否'}</p>
          <p>🪐 显示行星: {showPlanets ? '是' : '否'}</p>
          <p>🗺️ 坐标系: {viewMode === 'ecliptic' ? '黄道坐标' : '赤道坐标'}</p>
        </div>
        
        <div style={{ 
          marginTop: '30px', 
          padding: '20px',
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '10px'
        }}>
          <p>🚧 Three.js 3D星空场景开发中...</p>
          <p>基础框架已完成，正在集成天体计算引擎</p>
        </div>
      </div>
    </div>
  );
};