import React, { useState } from 'react'
import BirthForm from './components/BirthForm'
import { StarryScene } from './components/StarryScene.debug'
import './App.css'

interface FormBirthInfo {
  date: string
  time: string
  latitude: number
  longitude: number
  timezone: string
}

const App: React.FC = () => {
  const [birthInfo, setBirthInfo] = useState<FormBirthInfo | null>(null)
  const [showForm, setShowForm] = useState(true)
  
  // StarryScene control states
  const [showConstellations, setShowConstellations] = useState(true)
  const [showMansions, setShowMansions] = useState(true)
  const [showPlanets, setShowPlanets] = useState(true)
  const [viewMode, setViewMode] = useState<'ecliptic' | 'equatorial'>('ecliptic')

  const handleBirthInfoSubmit = (info: FormBirthInfo) => {
    setBirthInfo(info)
    setShowForm(false)
  }

  const handleReset = () => {
    setBirthInfo(null)
    setShowForm(true)
  }

  return (
    <div className="app">
      {showForm && !birthInfo && (
        <BirthForm onSubmit={handleBirthInfoSubmit} />
      )}
      
      {birthInfo && (
        <>
          <StarryScene
            birthInfo={{
              datetime: new Date(`${birthInfo.date}T${birthInfo.time}`),
              latitude: birthInfo.latitude,
              longitude: birthInfo.longitude,
              timezone: birthInfo.timezone
            }}
            showConstellations={showConstellations}
            showMansions={showMansions}
            showPlanets={showPlanets}
            viewMode={viewMode}
          />
          
          <div className="controls">
            <button 
              className="reset-button"
              onClick={handleReset}
              title="重新设置出生信息"
            >
              ⚙️
            </button>
            
            <div className="info-panel">
              <div className="birth-info">
                <div>🌟 {birthInfo.date} {birthInfo.time}</div>
                <div>📍 {birthInfo.latitude.toFixed(2)}°, {birthInfo.longitude.toFixed(2)}°</div>
              </div>
              
              <div className="view-controls">
                <label>
                  <input 
                    type="checkbox" 
                    checked={showConstellations} 
                    onChange={(e) => setShowConstellations(e.target.checked)}
                  />
                  星座
                </label>
                <label>
                  <input 
                    type="checkbox" 
                    checked={showMansions} 
                    onChange={(e) => setShowMansions(e.target.checked)}
                  />
                  星宿
                </label>
                <label>
                  <input 
                    type="checkbox" 
                    checked={showPlanets} 
                    onChange={(e) => setShowPlanets(e.target.checked)}
                  />
                  行星
                </label>
                <select 
                  value={viewMode} 
                  onChange={(e) => setViewMode(e.target.value as 'ecliptic' | 'equatorial')}
                >
                  <option value="ecliptic">黄道坐标</option>
                  <option value="equatorial">赤道坐标</option>
                </select>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default App