import { useGLTF } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'

interface GLBModelProps {
  modelPath: string
  scale?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
}

export default function GLBModel({
  modelPath,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: GLBModelProps) {
  const { scene } = useGLTF(modelPath)
  const ref = useRef<THREE.Group>(null)

  useEffect(() => {
    if (ref.current) {
      ref.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })
    }
  }, [scene])

  return (
    <group ref={ref} position={position} rotation={rotation}>
      <primitive object={scene.clone()} scale={scale} />
    </group>
  )
}

useGLTF.preload('/models/day34/asset_ar001_cargo_main_v001.glb')
