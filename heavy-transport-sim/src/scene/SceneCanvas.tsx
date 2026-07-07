import { Suspense, useState, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import SceneLighting from './SceneLighting'
import Ground from './Ground'
import LoadingUI from './LoadingUI'
import SceneErrorBoundary from './SceneErrorBoundary'
import SceneCameraControls from './SceneCameraControls'
import FirstPersonCamera from './FirstPersonCamera'
import PlaceholderModels from './PlaceholderModels'
import SceneInfoPanel from './SceneInfoPanel'
import SceneModeToggle from './SceneModeToggle'
import SceneWalkthroughHelp from './SceneWalkthroughHelp'
import GroundCollider from './GroundCollider'
import TriggerZone from './TriggerZone'
import TriggerEventPanel from './TriggerEventPanel'
import { SCENE_CAMERA_DEFAULTS } from './cameraDefaults'
import { SCENE_PHYSICS_CONFIG } from './physicsConfig'
import { SCENE_OBJECTS } from './sceneObjectMeta'
import { useSceneInteraction } from './useSceneInteraction'
import { useTriggerEvents } from './useTriggerEvents'
import { useSceneViewMode } from './useSceneViewMode'
import { useSceneCleanup } from './useSceneCleanup'

interface SceneCanvasProps {
  style?: React.CSSProperties
  sceneKey?: string | number
  categoryFilter?: string
}

export default function SceneCanvas({
  style,
  sceneKey,
  categoryFilter,
}: SceneCanvasProps) {
  const [retryKey, setRetryKey] = useState(0)
  const mode = useSceneViewMode((s) => s.mode)
  const {
    hoveredObjectId,
    selectedObjectId,
    handlePointerOver,
    handlePointerOut,
    handleClick,
    resetAll,
  } = useSceneInteraction()
  const { events, recordEvent, clearEvents } = useTriggerEvents()

  const cleanup = useCallback(() => {
    resetAll()
    clearEvents()
  }, [resetAll, clearEvents])

  useSceneCleanup(sceneKey ?? 'default', cleanup)

  const handleRetry = useCallback(() => {
    setRetryKey((k) => k + 1)
  }, [])

  const filteredObjects = categoryFilter
    ? SCENE_OBJECTS.filter((o) => o.category === categoryFilter)
    : SCENE_OBJECTS

  const selectedMeta =
    SCENE_OBJECTS.find((o) => o.id === selectedObjectId) ?? null
  const hoveredMeta =
    SCENE_OBJECTS.find((o) => o.id === hoveredObjectId) ?? null
  const panelMeta = selectedMeta ?? hoveredMeta

  return (
    <div style={{ position: 'relative' }}>
      <SceneErrorBoundary onRetry={handleRetry}>
        <Canvas
          key={`${sceneKey ?? 'default'}-${retryKey}`}
          data-testid="scene-canvas"
          style={{ width: '100%', height: '600px', ...style }}
          camera={{
            position: SCENE_CAMERA_DEFAULTS.position,
            fov: SCENE_CAMERA_DEFAULTS.fov,
            near: SCENE_CAMERA_DEFAULTS.near,
            far: SCENE_CAMERA_DEFAULTS.far,
          }}
          gl={{ antialias: true }}
          onCreated={({ gl }) => {
            gl.setClearColor('#e8e8e8')
          }}
        >
          <Suspense fallback={<LoadingUI />}>
            <Physics
              gravity={SCENE_PHYSICS_CONFIG.gravity}
              timeStep={SCENE_PHYSICS_CONFIG.timeStep}
            >
              <SceneLighting />
              <Ground />
              <GroundCollider />
              {mode === 'observe' ? (
                <SceneCameraControls />
              ) : (
                <FirstPersonCamera />
              )}
              <PlaceholderModels
                objects={filteredObjects}
                hoveredObjectId={hoveredObjectId}
                selectedObjectId={selectedObjectId}
                onPointerOver={handlePointerOver}
                onPointerOut={handlePointerOut}
                onClick={handleClick}
              />
              <TriggerZone
                id="trigger-area"
                name="交互区域"
                position={[0, 1, 0]}
                halfExtents={[50, 5, 30]}
                onTriggerEvent={recordEvent}
              />
            </Physics>
          </Suspense>
        </Canvas>
        <SceneInfoPanel
          meta={panelMeta}
          isHovered={!!hoveredMeta && !selectedMeta}
        />
        <TriggerEventPanel events={events} />
        <SceneModeToggle />
        <SceneWalkthroughHelp />
      </SceneErrorBoundary>
    </div>
  )
}
