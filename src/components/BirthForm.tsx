import React, { useState } from 'react'
import './BirthForm.css'

interface FormBirthInfo {
  date: string
  time: string
  latitude: number
  longitude: number
  timezone: string
}

interface BirthFormProps {
  onSubmit: (info: FormBirthInfo) => void
}

const BirthForm: React.FC<BirthFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState<FormBirthInfo>({
    date: '2000-01-01',
    time: '12:00',
    latitude: 39.9042, // 北京
    longitude: 116.4074,
    timezone: 'Asia/Shanghai'
  })

  const [errors, setErrors] = useState<Partial<Record<keyof FormBirthInfo, string>>>({})

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormBirthInfo, string>> = {}

    if (!formData.date) {
      newErrors.date = '请选择出生日期'
    }

    if (!formData.time) {
      newErrors.time = '请选择出生时间'
    }

    if (isNaN(formData.latitude) || formData.latitude < -90 || formData.latitude > 90) {
      newErrors.latitude = '纬度必须在-90到90之间'
    }

    if (isNaN(formData.longitude) || formData.longitude < -180 || formData.longitude > 180) {
      newErrors.longitude = '经度必须在-180到180之间'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (validateForm()) {
      onSubmit(formData)
    }
  }

  const handleInputChange = (field: keyof FormBirthInfo, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    
    // 清除该字段的错误
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }))
    }
  }

  const presetLocations = [
    { name: '北京', lat: 39.9042, lng: 116.4074 },
    { name: '上海', lat: 31.2304, lng: 121.4737 },
    { name: '广州', lat: 23.1291, lng: 113.2644 },
    { name: '深圳', lat: 22.5431, lng: 114.0579 },
    { name: '杭州', lat: 30.2741, lng: 120.1551 },
    { name: '成都', lat: 30.5728, lng: 104.0668 },
  ]

  const handleLocationPreset = (lat: number, lng: number) => {
    setFormData(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng
    }))
  }

  return (
    <div className="birth-form-overlay">
      <div className="birth-form-container">
        <div className="form-header">
          <h1 className="form-title">
            <span className="star-icon">✨</span>
            MoTarium 星空时刻
          </h1>
          <p className="form-subtitle">输入您的出生信息，探索专属的星空</p>
        </div>

        <form onSubmit={handleSubmit} className="birth-form">
          <div className="form-group">
            <label htmlFor="date">出生日期</label>
            <input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => handleInputChange('date', e.target.value)}
              className={errors.date ? 'error' : ''}
            />
            {errors.date && <span className="error-text">{errors.date}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="time">出生时间</label>
            <input
              id="time"
              type="time"
              value={formData.time}
              onChange={(e) => handleInputChange('time', e.target.value)}
              className={errors.time ? 'error' : ''}
            />
            {errors.time && <span className="error-text">{errors.time}</span>}
          </div>

          <div className="location-section">
            <h3>出生地点</h3>
            
            <div className="preset-locations">
              <label>快速选择城市：</label>
              <div className="location-buttons">
                {presetLocations.map((location) => (
                  <button
                    key={location.name}
                    type="button"
                    className="location-preset-btn"
                    onClick={() => handleLocationPreset(location.lat, location.lng)}
                  >
                    {location.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="coordinates-grid">
              <div className="form-group">
                <label htmlFor="latitude">纬度</label>
                <input
                  id="latitude"
                  type="number"
                  step="0.0001"
                  min="-90"
                  max="90"
                  value={formData.latitude}
                  onChange={(e) => handleInputChange('latitude', parseFloat(e.target.value) || 0)}
                  className={errors.latitude ? 'error' : ''}
                />
                {errors.latitude && <span className="error-text">{errors.latitude}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="longitude">经度</label>
                <input
                  id="longitude"
                  type="number"
                  step="0.0001"
                  min="-180"
                  max="180"
                  value={formData.longitude}
                  onChange={(e) => handleInputChange('longitude', parseFloat(e.target.value) || 0)}
                  className={errors.longitude ? 'error' : ''}
                />
                {errors.longitude && <span className="error-text">{errors.longitude}</span>}
              </div>
            </div>
          </div>

          <button type="submit" className="submit-button">
            <span className="button-icon">🌟</span>
            生成我的星空
          </button>
        </form>

        <div className="form-footer">
          <p>🔮 将根据您的出生时间和地点，展示当时的星座、行星和28星宿位置</p>
        </div>
      </div>
    </div>
  )
}

export default BirthForm