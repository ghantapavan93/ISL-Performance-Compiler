import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Shell from "./components/Shell";
import StoryOverlay from "./components/StoryOverlay";
import ErrorBoundary from "./components/ErrorBoundary";
import { StoryProvider } from "./state/story";

// Route-level code splitting — keeps the initial bundle lean; each screen
// (and its heavy deps: charts, etc.) loads on demand.
const Landing = lazy(() => import("./pages/Landing"));
const CommandCenter = lazy(() => import("./pages/CommandCenter"));
const HuddleBrief = lazy(() => import("./pages/HuddleBrief"));
const DailyStatTracker = lazy(() => import("./pages/DailyStatTracker"));
const NewHireRamp = lazy(() => import("./pages/NewHireRamp"));
const SDRCockpit = lazy(() => import("./pages/SDRCockpit"));
const RetentionDesk = lazy(() => import("./pages/RetentionDesk"));
const Copilot = lazy(() => import("./pages/Copilot"));
const FutureVision = lazy(() => import("./pages/FutureVision"));
const MyCoaching = lazy(() => import("./pages/MyCoaching"));
const DataFlow = lazy(() => import("./pages/DataFlow"));
const ClientCapsule = lazy(() => import("./pages/ClientCapsule"));
const PromiseLedger = lazy(() => import("./pages/PromiseLedger"));
const ProducerDiagnostic = lazy(() => import("./pages/ProducerDiagnostic"));
const EvidenceBoard = lazy(() => import("./pages/EvidenceBoard"));
const SprintBuilder = lazy(() => import("./pages/SprintBuilder"));
const VerificationWindow = lazy(() => import("./pages/VerificationWindow"));
const OutcomeReview = lazy(() => import("./pages/OutcomeReview"));
const PlaybookCompiler = lazy(() => import("./pages/PlaybookCompiler"));
const RolloutControl = lazy(() => import("./pages/RolloutControl"));
const OpsConsole = lazy(() => import("./pages/OpsConsole"));

function Loading() {
  return (
    <div className="grid place-items-center py-32">
      <div className="flex items-center gap-2.5 text-mist">
        <span className="size-2 animate-pulse rounded-full bg-gold" />
        <span className="text-[13px]">Loading…</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoryProvider>
        <Suspense fallback={<Loading />}>
          <AppRoutes />
        </Suspense>
        <StoryOverlay />
      </StoryProvider>
    </ErrorBoundary>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<Shell />}>
        <Route path="/command-center" element={<CommandCenter />} />
        <Route path="/huddle" element={<HuddleBrief />} />
        <Route path="/stats" element={<DailyStatTracker />} />
        <Route path="/ramp" element={<NewHireRamp />} />
        <Route path="/leads" element={<SDRCockpit />} />
        <Route path="/retention" element={<RetentionDesk />} />
        <Route path="/copilot" element={<Copilot />} />
        <Route path="/vision" element={<FutureVision />} />
        <Route path="/me" element={<MyCoaching />} />
        <Route path="/architecture" element={<DataFlow />} />
        <Route path="/clients/:id" element={<ClientCapsule />} />
        <Route path="/promises" element={<PromiseLedger />} />
        <Route path="/producers/:id" element={<ProducerDiagnostic />} />
        <Route path="/evidence/:id" element={<EvidenceBoard />} />
        <Route path="/sprints/:id" element={<SprintBuilder />} />
        <Route path="/verification/:id" element={<VerificationWindow />} />
        <Route path="/outcomes/:id" element={<OutcomeReview />} />
        <Route path="/playbooks" element={<PlaybookCompiler />} />
        <Route path="/rollout" element={<RolloutControl />} />
        <Route path="/ops" element={<OpsConsole />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
