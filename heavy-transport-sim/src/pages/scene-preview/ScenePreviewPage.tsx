import { useState, useCallback } from 'react'
import { SceneCanvas } from '../../scene'

const CATEGORIES = [
  { id: undefined, label: '全部' },
  { id: 'cargo', label: '货物' },
  { id: 'vehicle', label: '车辆' },
  { id: 'obstacle', label: '障碍' },
  { id: 'route', label: '路线' },
  { id: 'tool', label: '工具' },
]

export default function ScenePreviewPage() {
  const [stepId, setStepId] = useState(1)
  const [category, setCategory] = useState<string | undefined>(undefined)

  const handleSwitchStep = useCallback((newStep: number) => {
    setStepId(newStep)
  }, [])

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>场景预览</h1>
      <p style={{ color: '#666', fontSize: '14px' }}>
        三维模型查看器 — 支持观察/漫游切换、分类筛选、模型点选查看详情。
      </p>
      <div
        style={{
          marginBottom: '12px',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: '13px', color: '#888' }}>分类：</span>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id ?? 'all'}
            onClick={() => setCategory(cat.id)}
            style={{
              padding: '6px 16px',
              border: `1px solid ${category === cat.id ? '#3d85c6' : '#ccc'}`,
              borderRadius: '4px',
              background: category === cat.id ? '#3d85c6' : '#fff',
              color: category === cat.id ? '#fff' : '#333',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>
      <div
        style={{
          marginBottom: '12px',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '13px', color: '#888' }}>步骤：</span>
        {[1, 2, 3, 4, 5].map((step) => (
          <button
            key={step}
            data-testid={`step-${step}`}
            onClick={() => handleSwitchStep(step)}
            style={{
              padding: '6px 16px',
              border: `1px solid ${stepId === step ? '#3d85c6' : '#ccc'}`,
              borderRadius: '4px',
              background: stepId === step ? '#3d85c6' : '#fff',
              color: stepId === step ? '#fff' : '#333',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            步骤 {step}
          </button>
        ))}
      </div>
      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          overflow: 'hidden',
        }}
      >
        <SceneCanvas
          key={`step-${stepId}-${category ?? 'all'}`}
          sceneKey={`step-${stepId}-${category ?? 'all'}`}
          categoryFilter={category}
        />
      </div>
    </div>
  )
}
