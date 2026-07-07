import { createBrowserRouter, Navigate } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import StudentPage from '../pages/student/StudentPage'
import TeacherPage from '../pages/teacher/TeacherPage'
import LoginPage from '../pages/login/LoginPage'
import NotFoundPage from '../pages/not-found/NotFoundPage'
import ForbiddenPage from '../pages/forbidden/ForbiddenPage'
import SessionExpiredPage from '../pages/session-expired/SessionExpiredPage'
import ExperimentPage from '../pages/experiment/ExperimentPage'
import ScenePreviewPage from '../pages/scene-preview/ScenePreviewPage'
import TaskIntroductionPage from '../pages/task-introduction/TaskIntroductionPage'
import Cargo360Viewer from '../pages/cargo-viewer/Cargo360Viewer'
import LearningCenterPage from '../pages/learning/LearningCenterPage'
import VehicleCombinationPage from '../pages/vehicle-combinations/VehicleCombinationPage'
import TractorComparisonPage from '../pages/tractors/TractorComparisonPage'
import TrailerSelectionPage from '../pages/trailer-selection/TrailerSelectionPage'
import ConfigurationRulePage from '../pages/configuration-rules/ConfigurationRulePage'
import ConfigurationTimelinePage from '../pages/teacher/ConfigurationTimelinePage'
import RouteSurveyPage from '../pages/route-survey/RouteSurveyPage'
import TrailerAxleColumnAssemblyPage from '../pages/trailer-assembly/TrailerAxleColumnAssemblyPage'
import HydraulicThreePointSelectionPage from '../pages/hydraulic-support/HydraulicThreePointSelectionPage'
import HydraulicValveCircuitPage from '../pages/hydraulic-valves/HydraulicValveCircuitPage'
import AxleLoadRulePage from '../pages/axle-load/AxleLoadRulePage'
import CargoPlacementPage from '../pages/cargo-placement/CargoPlacementPage'
import CenterOfGravityPage from '../pages/center-of-gravity/CenterOfGravityPage'
import LoadFeedbackPage from '../pages/load-feedback/LoadFeedbackPage'
import PlacementTolerancePage from '../pages/placement-tolerance/PlacementTolerancePage'
import LoadingRecoveryPage from '../pages/loading-recovery/LoadingRecoveryPage'
import LoadingScorePage from '../pages/loading-score/LoadingScorePage'
import LashingToolPage from '../pages/lashing-tools/LashingToolPage'
import LashingPreparationSequencePage from '../pages/lashing-sequence/LashingPreparationSequencePage'
import LashingPointSelectionPage from '../pages/lashing-points/LashingPointSelectionPage'
import WireRopeConnectionPage from '../pages/wire-rope-connection/WireRopeConnectionPage'
import LashingRuleCheckPage from '../pages/lashing-rules/LashingRuleCheckPage'
import LashingFinishPage from '../pages/lashing-finish/LashingFinishPage'
import TransportPrecheckPage from '../pages/transport-precheck/TransportPrecheckPage'
import TransportSummaryPage from '../pages/transport-summary/TransportSummaryPage'
import TransportAnimationPage from '../pages/transport-animation/TransportAnimationPage'
import TransportResultPage from '../pages/transport-result/TransportResultPage'
import WrongRouteFailureAnimationPage from '../pages/transport-failure-animation/WrongRouteFailureAnimationPage'
import TransportFailureResultPage from '../pages/transport-failure-result/TransportFailureResultPage'
import ExperimentCompletionPage from '../pages/experiment-completion/ExperimentCompletionPage'
import ExperimentReplayPage from '../pages/experiment-replay/ExperimentReplayPage'
import NewAttemptPage from '../pages/new-attempt/NewAttemptPage'
import StudentResultPage from '../pages/student-result/StudentResultPage'
import TeacherAnalysisPage from '../pages/teacher-analysis/TeacherAnalysisPage'
import AuthGuard from './AuthGuard'
import RoleGuard from './RoleGuard'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/student" replace />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'session-expired',
        element: <SessionExpiredPage />,
      },
      {
        path: '403',
        element: <ForbiddenPage />,
      },
      {
        path: 'student',
        element: (
          <AuthGuard>
            <RoleGuard>
              <StudentPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/task-introduction',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TaskIntroductionPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/cargo',
        element: (
          <AuthGuard>
            <RoleGuard>
              <Cargo360Viewer />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/learning',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LearningCenterPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/vehicle-combinations',
        element: (
          <AuthGuard>
            <RoleGuard>
              <VehicleCombinationPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/tractors',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TractorComparisonPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/trailer-selection',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TrailerSelectionPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/configuration-rules',
        element: (
          <AuthGuard>
            <RoleGuard>
              <ConfigurationRulePage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/route-survey',
        element: (
          <AuthGuard>
            <RoleGuard>
              <RouteSurveyPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/trailer-assembly',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TrailerAxleColumnAssemblyPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/hydraulic-support',
        element: (
          <AuthGuard>
            <RoleGuard>
              <HydraulicThreePointSelectionPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/hydraulic-valves',
        element: (
          <AuthGuard>
            <RoleGuard>
              <HydraulicValveCircuitPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/axle-load-check',
        element: (
          <AuthGuard>
            <RoleGuard>
              <AxleLoadRulePage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/cargo-placement',
        element: (
          <AuthGuard>
            <RoleGuard>
              <CargoPlacementPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/center-of-gravity',
        element: (
          <AuthGuard>
            <RoleGuard>
              <CenterOfGravityPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/load-feedback',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LoadFeedbackPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/placement-tolerance',
        element: (
          <AuthGuard>
            <RoleGuard>
              <PlacementTolerancePage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/loading-recovery',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LoadingRecoveryPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/loading-score',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LoadingScorePage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/lashing-tools',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LashingToolPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/lashing-sequence',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LashingPreparationSequencePage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/lashing-points',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LashingPointSelectionPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/wire-rope-connection',
        element: (
          <AuthGuard>
            <RoleGuard>
              <WireRopeConnectionPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/lashing-rules',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LashingRuleCheckPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/lashing-finish',
        element: (
          <AuthGuard>
            <RoleGuard>
              <LashingFinishPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/transport-summary',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TransportSummaryPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/scene-preview',
        element: (
          <AuthGuard>
            <RoleGuard>
              <ScenePreviewPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/experiment',
        element: (
          <AuthGuard>
            <RoleGuard>
              <ExperimentPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/experiments/:attemptId/completed',
        element: (
          <AuthGuard>
            <RoleGuard>
              <ExperimentCompletionPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/experiments/:attemptId/replay',
        element: (
          <AuthGuard>
            <RoleGuard>
              <ExperimentReplayPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/experiments/:parentAttemptId/new-attempt',
        element: (
          <AuthGuard>
            <RoleGuard>
              <NewAttemptPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/result/:attemptId',
        element: (
          <AuthGuard>
            <RoleGuard>
              <StudentResultPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/transport-precheck',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TransportPrecheckPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/transport-animation',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TransportAnimationPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/transport-result',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TransportResultPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/transport-failure-animation',
        element: (
          <AuthGuard>
            <RoleGuard>
              <WrongRouteFailureAnimationPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'student/transport-failure-result',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TransportFailureResultPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'teacher',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TeacherPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'teacher/configuration-timeline',
        element: (
          <AuthGuard>
            <RoleGuard>
              <ConfigurationTimelinePage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: 'teacher/analysis',
        element: (
          <AuthGuard>
            <RoleGuard>
              <TeacherAnalysisPage />
            </RoleGuard>
          </AuthGuard>
        ),
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])
