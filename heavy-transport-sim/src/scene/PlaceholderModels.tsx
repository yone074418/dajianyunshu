import SelectableModel from './SelectableModel'
import HighlightMesh from './HighlightMesh'
import GLBModel from './GLBModel'
import type { SceneObjectMeta } from './sceneObjectMeta'

interface PlaceholderModelsProps {
  objects: SceneObjectMeta[]
  hoveredObjectId: string | null
  selectedObjectId: string | null
  onPointerOver: (id: string) => void
  onPointerOut: () => void
  onClick: (id: string) => void
}

export default function PlaceholderModels({
  objects,
  hoveredObjectId,
  selectedObjectId,
  onPointerOver,
  onPointerOut,
  onClick,
}: PlaceholderModelsProps) {
  return (
    <group>
      {objects.map((meta) => {
        const isHovered = hoveredObjectId === meta.id
        const isSelected = selectedObjectId === meta.id

        if (meta.modelPath) {
          return (
            <SelectableModel
              key={meta.id}
              meta={meta}
              onPointerOver={onPointerOver}
              onPointerOut={onPointerOut}
              onClick={onClick}
            >
              <GLBModel
                modelPath={meta.modelPath}
                scale={meta.scale ?? 1}
                position={meta.position ?? [0, 0, 0]}
              />
              {isSelected && (
                <HighlightMesh
                  isHovered={isHovered}
                  isSelected={isSelected}
                  baseColor="#ffffff"
                  hoverColor="#ffffff"
                  selectedColor="#4a90d9"
                >
                  <sphereGeometry args={[0.1, 16, 16]} />
                </HighlightMesh>
              )}
            </SelectableModel>
          )
        }

        const x = (objects.indexOf(meta) - 1) * 4
        return (
          <SelectableModel
            key={meta.id}
            meta={meta}
            onPointerOver={onPointerOver}
            onPointerOut={onPointerOut}
            onClick={onClick}
          >
            {meta.category === 'cargo' && (
              <HighlightMesh
                isHovered={isHovered}
                isSelected={isSelected}
                baseColor="#4a90d9"
                hoverColor="#6ab0f9"
                selectedColor="#2d70b3"
              >
                <boxGeometry args={[2, 1.2, 1.5]} />
              </HighlightMesh>
            )}
            {meta.category === 'vehicle' && (
              <HighlightMesh
                isHovered={isHovered}
                isSelected={isSelected}
                baseColor="#5b8c3e"
                hoverColor="#7bae5e"
                selectedColor="#3d6b2a"
              >
                <boxGeometry args={[3, 1, 1.2]} />
              </HighlightMesh>
            )}
            {meta.category === 'obstacle' && (
              <group position={[x, 0, 0]}>
                <HighlightMesh
                  isHovered={isHovered}
                  isSelected={isSelected}
                  baseColor="#c0392b"
                  hoverColor="#e74c3c"
                  selectedColor="#962d22"
                >
                  <boxGeometry args={[0.3, 3, 0.3]} />
                </HighlightMesh>
                <mesh position={[0, 1.8, 0]}>
                  <boxGeometry args={[2.5, 0.2, 0.2]} />
                  <meshStandardMaterial
                    color={
                      isSelected ? '#962d22' : isHovered ? '#e74c3c' : '#c0392b'
                    }
                    emissive={isSelected || isHovered ? '#c0392b' : '#000'}
                    emissiveIntensity={isSelected ? 0.3 : isHovered ? 0.15 : 0}
                  />
                </mesh>
              </group>
            )}
          </SelectableModel>
        )
      })}
    </group>
  )
}
