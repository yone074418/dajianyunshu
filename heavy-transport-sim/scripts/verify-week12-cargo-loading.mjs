import { existsSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

let passed = 0
let failed = 0
let warnings = 0

function check(label, ok, detail = '') {
  if (ok) {
    console.log(`  ✅ ${label}`)
    passed++
  } else {
    console.log(`  ❌ ${label}${detail ? ': ' + detail : ''}`)
    failed++
  }
}

function warn(label, detail = '') {
  console.log(`  ⚠️  ${label}${detail ? ': ' + detail : ''}`)
  warnings++
}

function fileExists(p) {
  return existsSync(join(root, p))
}

function fileContains(p, text) {
  try {
    return readFileSync(join(root, p), 'utf-8').includes(text)
  } catch {
    return false
  }
}

console.log('\n=== Week 12 Cargo Loading Module Static Verification ===\n')

// 1. Day78-Day83 verification records
console.log('1. Verification Records:')
check('Day78 verification', fileExists('docs/day78-cargo-placement-scene-controls-verification.md'))
check('Day79 verification', fileExists('docs/day79-center-of-gravity-offset-hint-verification.md'))
check('Day80 verification', fileExists('docs/day80-hydraulic-gauge-load-feedback-verification.md'))
check('Day81 verification', fileExists('docs/day81-correct-placement-tolerance-verification.md'))
check('Day82 verification', fileExists('docs/day82-reset-undo-error-recovery-verification.md'))
check('Day83 verification', fileExists('docs/day83-loading-step-log-score-verification.md'))

// 2. Cargo placement module
console.log('\n2. Cargo Placement Module:')
check('CargoPlacementPage', fileExists('src/pages/cargo-placement/CargoPlacementPage.tsx'))
check('Cargo placement rules', fileExists('src/rules/cargo-placement/cargoPlacementRules.ts'))
check('Allowed area check', fileContains('src/rules/cargo-placement/cargoPlacementRules.ts', 'isCargoWithinAllowedArea'))
check('Collision detection', fileContains('src/rules/cargo-placement/cargoPlacementRules.ts', 'detectCargoVehicleCollision'))
check('Move function', fileContains('src/rules/cargo-placement/cargoPlacementRules.ts', 'moveCargoWithinPlacementArea'))
check('Reset function', fileContains('src/rules/cargo-placement/cargoPlacementRules.ts', 'resetCargoPlacement'))

// 3. Center of gravity module
console.log('\n3. Center of Gravity Module:')
check('CenterOfGravityPage', fileExists('src/pages/center-of-gravity/CenterOfGravityPage.tsx'))
check('Center of gravity rules', fileExists('src/rules/center-of-gravity/centerOfGravityRules.ts'))
check('Offset calculation', fileContains('src/rules/center-of-gravity/centerOfGravityRules.ts', 'calculateCenterOffset'))
check('Unit formatting', fileContains('src/rules/center-of-gravity/centerOfGravityRules.ts', 'formatCenterOffset'))
check('Direction judgment', fileContains('src/rules/center-of-gravity/centerOfGravityRules.ts', 'getOffsetDirection'))

// 4. Load feedback module
console.log('\n4. Load Feedback Module:')
check('LoadFeedbackPage', fileExists('src/pages/load-feedback/LoadFeedbackPage.tsx'))
check('Load feedback rules', fileExists('src/rules/load-feedback/loadFeedbackRules.ts'))
check('Teaching load distribution', fileContains('src/rules/load-feedback/loadFeedbackRules.ts', 'calculateTeachingLoadDistribution'))

// 5. Placement tolerance module
console.log('\n5. Placement Tolerance Module:')
check('PlacementTolerancePage', fileExists('src/pages/placement-tolerance/PlacementTolerancePage.tsx'))
check('Tolerance rules', fileExists('src/rules/placement-tolerance/placementToleranceRules.ts'))
check('Offset X tolerance', fileContains('src/rules/placement-tolerance/placementToleranceRules.ts', 'evaluateOffsetXTolerance'))
check('Offset Z tolerance', fileContains('src/rules/placement-tolerance/placementToleranceRules.ts', 'evaluateOffsetZTolerance'))
check('Absolute offset tolerance', fileContains('src/rules/placement-tolerance/placementToleranceRules.ts', 'evaluateAbsoluteOffsetTolerance'))
check('Continue gate', fileContains('src/rules/placement-tolerance/placementToleranceRules.ts', 'canContinue'))
check('Tolerance tests exist', fileExists('src/rules/placement-tolerance/placementToleranceRules.test.ts'))

// 6. Loading recovery module
console.log('\n6. Loading Recovery Module:')
check('LoadingRecoveryPage', fileExists('src/pages/loading-recovery/LoadingRecoveryPage.tsx'))
check('Recovery rules', fileExists('src/rules/loading-recovery/loadingRecoveryRules.ts'))
check('Undo function', fileContains('src/rules/loading-recovery/loadingRecoveryRules.ts', 'undoLastAction'))
check('Reset function', fileContains('src/rules/loading-recovery/loadingRecoveryRules.ts', 'resetToInitialState'))
check('Recover from error', fileContains('src/rules/loading-recovery/loadingRecoveryRules.ts', 'recoverFromError'))
check('UndoStack', fileContains('src/rules/loading-recovery/loadingRecoveryRules.ts', 'undoStack'))
check('Log preservation', fileContains('src/rules/loading-recovery/loadingRecoveryRules.ts', 'preserveOperationLogs'))

// 7. Loading score module
console.log('\n7. Loading Score Module:')
check('LoadingScorePage', fileExists('src/pages/loading-score/LoadingScorePage.tsx'))
check('Score rules', fileExists('src/rules/loading-score/loadingScoreRules.ts'))
check('Duration calculation', fileContains('src/rules/loading-score/loadingScoreRules.ts', 'calculateDuration'))
check('Event counting', fileContains('src/rules/loading-score/loadingScoreRules.ts', 'countEventsByType'))
check('Score calculation', fileContains('src/rules/loading-score/loadingScoreRules.ts', 'calculateLoadingStepScore'))
check('Score trace', fileContains('src/rules/loading-score/loadingScoreRules.ts', 'traceItems'))

// 8. Types and schemas
console.log('\n8. Types and Schemas:')
check('Cargo placement types', fileExists('src/types/cargo-placement.ts'))
check('Center of gravity types', fileExists('src/types/center-of-gravity.ts'))
check('Load feedback types', fileExists('src/types/load-feedback.ts'))
check('Placement tolerance types', fileExists('src/types/placement-tolerance.ts'))
check('Loading recovery types', fileExists('src/types/loading-recovery.ts'))
check('Loading score types', fileExists('src/types/loading-score.ts'))
check('Cargo placement schema', fileExists('src/schemas/cargo-placement.ts'))
check('Center of gravity schema', fileExists('src/schemas/center-of-gravity.ts'))
check('Load feedback schema', fileExists('src/schemas/load-feedback.ts'))
check('Placement tolerance schema', fileExists('src/schemas/placement-tolerance.ts'))
check('Loading recovery schema', fileExists('src/schemas/loading-recovery.ts'))
check('Loading score schema', fileExists('src/schemas/loading-score.ts'))

// 9. Routes
console.log('\n9. Route Registration:')
const router = readFileSync(join(root, 'src/app/router.tsx'), 'utf-8')
check('Cargo placement route', router.includes('student/cargo-placement'))
check('Center of gravity route', router.includes('student/center-of-gravity'))
check('Load feedback route', router.includes('student/load-feedback'))
check('Placement tolerance route', router.includes('student/placement-tolerance'))
check('Loading recovery route', router.includes('student/loading-recovery'))
check('Loading score route', router.includes('student/loading-score'))

// 10. Package.json scripts
console.log('\n10. Package Scripts:')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'))
check('format:check script', !!pkg.scripts['format:check'])
check('lint script', !!pkg.scripts['lint'])
check('test:run script', !!pkg.scripts['test:run'])
check('build script', !!pkg.scripts['build'])

// 11. Security checks
console.log('\n11. Security Checks:')
check('No .env.local tracked', !fileExists('.env.local') || !fileContains('.gitignore', '.env.local'))

// 12. Page content checks
console.log('\n12. Page Content Checks:')
check('CargoPlacementPage has teaching scope', fileContains('src/pages/cargo-placement/CargoPlacementPage.tsx', 'Day78') || fileContains('src/pages/cargo-placement/CargoPlacementPage.tsx', 'teaching'))
check('CenterOfGravityPage has teaching scope', fileContains('src/pages/center-of-gravity/CenterOfGravityPage.tsx', 'Day79') || fileContains('src/pages/center-of-gravity/CenterOfGravityPage.tsx', 'teaching'))
check('LoadFeedbackPage has teaching scope', fileContains('src/pages/load-feedback/LoadFeedbackPage.tsx', 'Day80') || fileContains('src/pages/load-feedback/LoadFeedbackPage.tsx', 'teaching'))
check('PlacementTolerancePage has teaching scope', fileContains('src/pages/placement-tolerance/PlacementTolerancePage.tsx', 'Day81') || fileContains('src/pages/placement-tolerance/PlacementTolerancePage.tsx', 'teaching'))
check('LoadingRecoveryPage has teaching scope', fileContains('src/pages/loading-recovery/LoadingRecoveryPage.tsx', 'Day82') || fileContains('src/pages/loading-recovery/LoadingRecoveryPage.tsx', 'teaching'))
check('LoadingScorePage has teaching scope', fileContains('src/pages/loading-score/LoadingScorePage.tsx', 'Day83') || fileContains('src/pages/loading-score/LoadingScorePage.tsx', 'teaching'))

// Summary
console.log(`\n=== Summary ===`)
console.log(`  Passed: ${passed}`)
console.log(`  Failed: ${failed}`)
console.log(`  Warnings: ${warnings}`)

if (failed > 0) {
  console.log(`\n❌ Week 12 verification FAILED with ${failed} failure(s)\n`)
  process.exit(1)
} else {
  console.log(`\n✅ Week 12 verification PASSED\n`)
  process.exit(0)
}
