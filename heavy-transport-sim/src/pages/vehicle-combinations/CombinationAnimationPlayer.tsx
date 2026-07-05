import { useEffect, useRef, useCallback } from 'react'
import type {
  VehicleCombination,
  VehicleCombinationType,
} from '../../domain/vehicleCombinations'
import { useCombinationSelectionStore } from '../../stores/combinationSelection'

interface Props {
  combination: VehicleCombination
}

export default function CombinationAnimationPlayer({ combination }: Props) {
  const {
    animationStatus,
    currentStepIndex,
    play,
    pause,
    resume,
    reset,
    advanceStep,
  } = useCombinationSelectionStore()

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const steps = combination.demoConfig.animationSteps
  const isComplete = currentStepIndex >= steps.length
  const currentStep = !isComplete ? steps[currentStepIndex] : null
  const motionState = getMotionState(
    combination.type,
    animationStatus,
    currentStepIndex,
  )

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => {
    clearTimer()
    return clearTimer
  }, [combination.id, clearTimer])

  useEffect(() => {
    if (animationStatus !== 'playing' || isComplete) {
      clearTimer()
      return
    }
    const step = steps[currentStepIndex]
    if (!step) return
    timerRef.current = setTimeout(() => {
      advanceStep()
    }, step.durationMs)
    return clearTimer
  }, [
    animationStatus,
    currentStepIndex,
    isComplete,
    steps,
    advanceStep,
    clearTimer,
  ])

  const handlePlay = () => {
    if (animationStatus === 'idle' || animationStatus === 'completed') {
      play()
    }
  }

  const handlePause = () => {
    if (animationStatus === 'playing') {
      pause()
    }
  }

  const handleResume = () => {
    if (animationStatus === 'paused') {
      resume()
    }
  }

  const handleReset = () => {
    clearTimer()
    reset()
  }

  return (
    <div data-testid={`animation-player-${combination.id}`}>
      <div
        data-testid="animation-viewport"
        style={{
          width: '100%',
          height: '300px',
          background: '#f0f4f8',
          borderRadius: '8px',
          border: '1px solid #d0d7de',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <VehicleAnimationScene
          combinationType={combination.type}
          motionState={motionState}
          currentStepTitle={currentStep?.title ?? ''}
        />
        <ComponentLegend
          combination={combination}
          currentStepTitle={currentStep?.title ?? ''}
        />

        {animationStatus === 'idle' && (
          <div data-testid="animation-idle" style={{ color: '#666' }}>
            点击「播放演示」开始动画
          </div>
        )}

        {currentStep && animationStatus !== 'idle' && (
          <div
            data-testid="animation-step-info"
            style={{ textAlign: 'center' }}
          >
            <div
              data-testid="step-title"
              style={{
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#1976d2',
                marginBottom: '4px',
              }}
            >
              步骤 {currentStepIndex + 1}/{steps.length}：{currentStep.title}
            </div>
            <div
              data-testid="step-description"
              style={{ fontSize: '14px', color: '#555' }}
            >
              {currentStep.description}
            </div>
          </div>
        )}

        {animationStatus === 'completed' && (
          <div
            data-testid="animation-completed"
            style={{
              color: '#2e7d32',
              fontWeight: 'bold',
              fontSize: '16px',
            }}
          >
            演示完成
          </div>
        )}
      </div>

      <div
        data-testid="animation-progress"
        style={{
          marginTop: '8px',
          height: '4px',
          background: '#e0e0e0',
          borderRadius: '2px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${steps.length > 0 ? (Math.min(currentStepIndex, steps.length) / steps.length) * 100 : 0}%`,
            background: animationStatus === 'completed' ? '#2e7d32' : '#1976d2',
            transition: 'width 0.3s',
          }}
        />
      </div>

      <div
        data-testid="animation-controls"
        style={{
          marginTop: '12px',
          display: 'flex',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        {(animationStatus === 'idle' || animationStatus === 'completed') && (
          <button
            data-testid="btn-play"
            onClick={handlePlay}
            style={btnStyle('#1976d2')}
          >
            播放演示
          </button>
        )}
        {animationStatus === 'playing' && (
          <button
            data-testid="btn-pause"
            onClick={handlePause}
            style={btnStyle('#f57c00')}
          >
            暂停
          </button>
        )}
        {animationStatus === 'paused' && (
          <button
            data-testid="btn-resume"
            onClick={handleResume}
            style={btnStyle('#2e7d32')}
          >
            继续
          </button>
        )}
        {animationStatus !== 'idle' && (
          <button
            data-testid="btn-reset"
            onClick={handleReset}
            style={btnStyle('#757575')}
          >
            复位演示
          </button>
        )}
      </div>
    </div>
  )
}

function ComponentLegend({
  combination,
  currentStepTitle,
}: {
  combination: VehicleCombination
  currentStepTitle: string
}) {
  return (
    <div data-testid="component-layout" style={legendStyle}>
      {combination.demoConfig.componentLayout.map((comp) => {
        const isActive =
          currentStepTitle.includes(comp.label) ||
          comp.role === 'cargo' ||
          comp.role === 'tractor'
        return (
          <div
            key={comp.id}
            data-testid={`component-${comp.id}`}
            style={{
              ...legendItemStyle,
              borderColor: isActive ? '#1976d2' : '#bdbdbd',
              background: isActive ? '#e3f2fd' : '#fff',
              color: isActive ? '#0d47a1' : '#555',
              fontWeight: isActive ? 'bold' : 'normal',
            }}
          >
            {comp.label}
          </div>
        )
      })}
    </div>
  )
}

type MotionState =
  | 'idle'
  | 'approach'
  | 'connect'
  | 'load'
  | 'depart'
  | 'module-align'
  | 'module-connect'
  | 'hydraulic-sync'
  | 'completed'

interface SceneProps {
  combinationType: VehicleCombinationType
  motionState: MotionState
  currentStepTitle: string
}

function getMotionState(
  type: VehicleCombinationType,
  status: string,
  stepIndex: number,
): MotionState {
  if (status === 'idle') return 'idle'
  if (status === 'completed') return 'completed'

  if (type === 'self_propelled_axle') {
    return (['module-align', 'module-connect', 'hydraulic-sync', 'depart'][
      stepIndex
    ] ?? 'completed') as MotionState
  }

  return (['approach', 'connect', 'load', 'depart'][stepIndex] ??
    'completed') as MotionState
}

function VehicleAnimationScene({
  combinationType,
  motionState,
  currentStepTitle,
}: SceneProps) {
  return (
    <div
      data-testid="vehicle-animation-scene"
      data-combination-type={combinationType}
      style={sceneStyle}
    >
      <div style={yardGridStyle} />
      <div style={roadStyle} />
      <div style={directionArrowStyle}>行驶方向</div>
      {combinationType === 'full_trailer' && (
        <FullTrailerScene motionState={motionState} />
      )}
      {combinationType === 'semi_trailer' && (
        <SemiTrailerScene motionState={motionState} />
      )}
      {combinationType === 'self_propelled_axle' && (
        <SelfPropelledScene motionState={motionState} />
      )}
      <div style={motionBadgeStyle}>
        {motionLabel(motionState, currentStepTitle)}
      </div>
    </div>
  )
}

function FullTrailerScene({ motionState }: { motionState: MotionState }) {
  const isConnected = ['connect', 'load', 'depart', 'completed'].includes(
    motionState,
  )
  const hasCargo = ['load', 'depart', 'completed'].includes(motionState)
  const convoyOffset =
    motionState === 'depart' || motionState === 'completed' ? 64 : 0

  return (
    <>
      <Tractor
        motionState={motionState}
        left={motionState === 'idle' ? 118 : 230 + convoyOffset}
      />
      <Drawbar
        motionState={isConnected ? 'connect' : motionState}
        left={isConnected ? 354 + convoyOffset : 390}
        active={isConnected}
      />
      <Trailer
        motionState={motionState}
        left={390 + convoyOffset}
        label="全挂车"
      />
      <CargoBlock
        motionState={motionState}
        left={446 + convoyOffset}
        top={hasCargo ? 80 : 24}
        active={hasCargo}
      />
      <PointMarker
        left={350 + convoyOffset}
        label="牵引杆连接点"
        active={isConnected}
      />
    </>
  )
}

function SemiTrailerScene({ motionState }: { motionState: MotionState }) {
  const isConnected = ['connect', 'load', 'depart', 'completed'].includes(
    motionState,
  )
  const hasCargo = ['load', 'depart', 'completed'].includes(motionState)
  const convoyOffset =
    motionState === 'depart' || motionState === 'completed' ? 58 : 0

  return (
    <>
      <Tractor
        motionState={motionState}
        left={motionState === 'idle' ? 128 : 286 + convoyOffset}
      />
      <div
        data-testid="vehicle-visual-saddle"
        data-motion-state={isConnected ? 'connect' : motionState}
        style={{
          ...saddleStyle,
          left: 392 + convoyOffset,
          boxShadow: isConnected ? activeGlow : 'none',
        }}
      >
        鞍座
      </div>
      <Trailer
        motionState={motionState}
        left={430 + convoyOffset}
        label="半挂车"
        frontLow={isConnected}
      />
      <CargoBlock
        motionState={motionState}
        left={492 + convoyOffset}
        top={hasCargo ? 80 : 24}
        active={hasCargo}
      />
      <PointMarker
        left={392 + convoyOffset}
        label="鞍座承重点"
        active={isConnected}
      />
    </>
  )
}

function SelfPropelledScene({ motionState }: { motionState: MotionState }) {
  const aligned = motionState !== 'idle'
  const connected = [
    'module-connect',
    'hydraulic-sync',
    'depart',
    'completed',
  ].includes(motionState)
  const cargoLoaded = ['hydraulic-sync', 'depart', 'completed'].includes(
    motionState,
  )
  const convoyOffset =
    motionState === 'depart' || motionState === 'completed' ? 54 : 0

  return (
    <>
      <ModuleUnit
        id="front"
        left={(aligned ? 258 : 160) + convoyOffset}
        label="前模块"
        active={aligned}
        motionState={motionState}
      />
      <ModuleUnit
        id="rear"
        left={(aligned ? 398 : 536) + convoyOffset}
        label="后模块"
        active={aligned}
        motionState={motionState}
      />
      <div
        data-testid="vehicle-visual-module-joint"
        data-motion-state={connected ? 'module-connect' : motionState}
        style={{
          ...moduleJointStyle,
          left: 376 + convoyOffset,
          opacity: connected ? 1 : 0.3,
          boxShadow: connected ? activeGlow : 'none',
        }}
      >
        模块拼接
      </div>
      <CargoBlock
        motionState={motionState}
        left={342 + convoyOffset}
        top={cargoLoaded ? 72 : 22}
        active={cargoLoaded}
        wide
      />
      <HydraulicDots
        active={motionState === 'hydraulic-sync'}
        offset={convoyOffset}
      />
    </>
  )
}

function Tractor({
  motionState,
  left,
}: {
  motionState: MotionState
  left: number
}) {
  return (
    <div
      data-testid="vehicle-visual-tractor"
      data-motion-state={motionState}
      style={{
        ...vehicleBaseStyle,
        left,
        width: 104,
        height: 52,
        background: 'linear-gradient(135deg, #2f80ed, #185aa8)',
      }}
    >
      <div style={cabWindowStyle} />
      <div style={vehicleLabelStyle}>牵引车</div>
      <Wheel
        left={16}
        spinning={motionState === 'approach' || motionState === 'depart'}
      />
      <Wheel
        left={72}
        spinning={motionState === 'approach' || motionState === 'depart'}
      />
    </div>
  )
}

function Trailer({
  motionState,
  left,
  label,
  frontLow = false,
}: {
  motionState: MotionState
  left: number
  label: string
  frontLow?: boolean
}) {
  return (
    <div
      data-testid="vehicle-visual-trailer"
      data-motion-state={motionState}
      style={{
        ...vehicleBaseStyle,
        left,
        top: frontLow ? 118 : 112,
        width: 176,
        height: 44,
        background: '#64748b',
        borderTop: '6px solid #94a3b8',
      }}
    >
      <div style={vehicleLabelStyle}>{label}</div>
      <Wheel left={22} spinning={motionState === 'depart'} />
      <Wheel left={62} spinning={motionState === 'depart'} />
      <Wheel left={120} spinning={motionState === 'depart'} />
    </div>
  )
}

function Drawbar({
  motionState,
  left,
  active,
}: {
  motionState: MotionState
  left: number
  active: boolean
}) {
  return (
    <div
      data-testid="vehicle-visual-drawbar"
      data-motion-state={motionState}
      style={{
        ...drawbarStyle,
        left,
        opacity: active ? 1 : 0.4,
        transform: active ? 'scaleX(1)' : 'scaleX(0.45)',
        boxShadow: active ? activeGlow : 'none',
      }}
    />
  )
}

function ModuleUnit({
  id,
  left,
  label,
  active,
  motionState,
}: {
  id: string
  left: number
  label: string
  active: boolean
  motionState: MotionState
}) {
  return (
    <div
      data-testid={`vehicle-visual-module-${id}`}
      data-motion-state={motionState}
      style={{
        ...vehicleBaseStyle,
        left,
        width: 124,
        height: 48,
        background: active ? '#0f766e' : '#78909c',
        boxShadow: active ? activeGlow : 'none',
      }}
    >
      <div style={vehicleLabelStyle}>{label}</div>
      <Wheel
        left={18}
        spinning={motionState === 'module-align' || motionState === 'depart'}
      />
      <Wheel
        left={48}
        spinning={motionState === 'module-align' || motionState === 'depart'}
      />
      <Wheel
        left={78}
        spinning={motionState === 'module-align' || motionState === 'depart'}
      />
    </div>
  )
}

function CargoBlock({
  motionState,
  left,
  top,
  active,
  wide = false,
}: {
  motionState: MotionState
  left: number
  top: number
  active: boolean
  wide?: boolean
}) {
  return (
    <div
      data-testid="vehicle-visual-cargo"
      data-motion-state={motionState}
      style={{
        ...cargoStyle,
        left,
        top,
        width: wide ? 178 : 112,
        opacity: active ? 1 : 0.78,
        boxShadow: active ? '0 10px 22px rgba(180, 83, 9, 0.28)' : 'none',
      }}
    >
      货物
      <span style={centerMarkStyle}>重心</span>
    </div>
  )
}

function Wheel({ left, spinning }: { left: number; spinning: boolean }) {
  return (
    <span
      style={{
        ...wheelStyle,
        left,
        transform: spinning ? 'rotate(45deg)' : 'rotate(0deg)',
      }}
    />
  )
}

function PointMarker({
  left,
  label,
  active,
}: {
  left: number
  label: string
  active: boolean
}) {
  return (
    <div
      style={{
        ...pointMarkerStyle,
        left,
        opacity: active ? 1 : 0.45,
        boxShadow: active ? activeGlow : 'none',
      }}
    >
      {label}
    </div>
  )
}

function HydraulicDots({
  active,
  offset,
}: {
  active: boolean
  offset: number
}) {
  return (
    <>
      {[304, 388, 472].map((left, index) => (
        <div
          key={left}
          style={{
            ...hydraulicDotStyle,
            left: left + offset,
            boxShadow: active ? activeGlow : 'none',
            background: active
              ? ['#22c55e', '#38bdf8', '#f59e0b'][index]
              : '#94a3b8',
          }}
        />
      ))}
    </>
  )
}

function motionLabel(state: MotionState, title: string) {
  if (state === 'idle') return '等待播放'
  if (state === 'completed') return '完成状态'
  return title
}

function btnStyle(color: string): React.CSSProperties {
  return {
    padding: '8px 20px',
    border: 'none',
    borderRadius: '4px',
    background: color,
    color: '#fff',
    cursor: 'pointer',
    fontSize: '14px',
  }
}

const activeGlow =
  '0 0 0 4px rgba(25, 118, 210, 0.16), 0 0 18px rgba(25, 118, 210, 0.36)'

const sceneStyle: React.CSSProperties = {
  width: 'min(820px, 100%)',
  height: '178px',
  position: 'relative',
  marginBottom: '14px',
  borderRadius: '8px',
  background: 'linear-gradient(180deg, #f8fbff 0%, #edf4f8 100%)',
  border: '1px solid #d8e2ea',
  overflow: 'hidden',
}

const yardGridStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  backgroundImage:
    'linear-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(15, 23, 42, 0.05) 1px, transparent 1px)',
  backgroundSize: '32px 32px',
}

const roadStyle: React.CSSProperties = {
  position: 'absolute',
  left: 42,
  right: 42,
  bottom: 28,
  height: 28,
  borderRadius: 999,
  background: '#cbd5e1',
  borderTop: '2px dashed rgba(71, 85, 105, 0.45)',
}

const directionArrowStyle: React.CSSProperties = {
  position: 'absolute',
  right: 22,
  bottom: 62,
  fontSize: '12px',
  color: '#475569',
}

const vehicleBaseStyle: React.CSSProperties = {
  position: 'absolute',
  top: 106,
  borderRadius: '8px 10px 5px 5px',
  color: '#fff',
  transition:
    'left 0.75s ease, top 0.55s ease, box-shadow 0.3s ease, background 0.3s ease',
  zIndex: 3,
}

const vehicleLabelStyle: React.CSSProperties = {
  position: 'absolute',
  left: 10,
  top: 8,
  fontSize: '12px',
  fontWeight: 700,
}

const cabWindowStyle: React.CSSProperties = {
  position: 'absolute',
  right: 12,
  top: 8,
  width: 28,
  height: 16,
  borderRadius: '4px',
  background: '#bfdbfe',
}

const wheelStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: -9,
  width: 18,
  height: 18,
  borderRadius: '50%',
  background: '#0f172a',
  border: '4px solid #475569',
  transition: 'transform 0.45s ease',
}

const drawbarStyle: React.CSSProperties = {
  position: 'absolute',
  top: 128,
  width: 64,
  height: 8,
  borderRadius: 999,
  background: '#2563eb',
  transformOrigin: 'left center',
  transition:
    'left 0.75s ease, transform 0.45s ease, opacity 0.3s ease, box-shadow 0.3s ease',
  zIndex: 4,
}

const saddleStyle: React.CSSProperties = {
  position: 'absolute',
  top: 99,
  width: 52,
  height: 24,
  borderRadius: '7px 7px 12px 12px',
  background: '#1d4ed8',
  color: '#fff',
  fontSize: '12px',
  fontWeight: 700,
  textAlign: 'center',
  lineHeight: '24px',
  transition: 'left 0.75s ease, box-shadow 0.3s ease',
  zIndex: 5,
}

const moduleJointStyle: React.CSSProperties = {
  position: 'absolute',
  top: 118,
  width: 74,
  height: 20,
  borderRadius: 999,
  background: '#14b8a6',
  color: '#083344',
  fontSize: '11px',
  fontWeight: 700,
  textAlign: 'center',
  lineHeight: '20px',
  transition: 'left 0.75s ease, opacity 0.3s ease, box-shadow 0.3s ease',
  zIndex: 4,
}

const cargoStyle: React.CSSProperties = {
  position: 'absolute',
  height: 42,
  borderRadius: '6px',
  background: 'linear-gradient(135deg, #f59e0b, #b45309)',
  color: '#fff',
  fontWeight: 700,
  textAlign: 'center',
  lineHeight: '24px',
  transition:
    'left 0.75s ease, top 0.65s ease, opacity 0.3s ease, box-shadow 0.3s ease',
  zIndex: 6,
}

const centerMarkStyle: React.CSSProperties = {
  display: 'block',
  margin: '0 auto',
  width: 36,
  borderRadius: 999,
  background: 'rgba(255, 255, 255, 0.9)',
  color: '#92400e',
  fontSize: '10px',
  lineHeight: '14px',
}

const pointMarkerStyle: React.CSSProperties = {
  position: 'absolute',
  top: 54,
  padding: '4px 8px',
  borderRadius: 999,
  background: '#e0f2fe',
  color: '#075985',
  border: '1px solid #7dd3fc',
  fontSize: '11px',
  transition: 'left 0.75s ease, opacity 0.3s ease, box-shadow 0.3s ease',
}

const hydraulicDotStyle: React.CSSProperties = {
  position: 'absolute',
  top: 74,
  width: 18,
  height: 18,
  borderRadius: '50%',
  border: '2px solid #fff',
  transition: 'left 0.75s ease, background 0.3s ease, box-shadow 0.3s ease',
  zIndex: 7,
}

const motionBadgeStyle: React.CSSProperties = {
  position: 'absolute',
  left: 16,
  top: 14,
  padding: '5px 10px',
  borderRadius: 999,
  background: 'rgba(15, 23, 42, 0.78)',
  color: '#fff',
  fontSize: '12px',
  zIndex: 8,
}

const legendStyle: React.CSSProperties = {
  display: 'flex',
  gap: '8px',
  marginBottom: '12px',
  flexWrap: 'wrap',
  justifyContent: 'center',
}

const legendItemStyle: React.CSSProperties = {
  padding: '6px 12px',
  borderRadius: '999px',
  border: '1px solid #bdbdbd',
  fontSize: '12px',
  transition: 'all 0.3s',
}
