import { useState } from 'react';
import VideoUploader from '@/components/VideoUploader';
import TrackerCanvas from '@/components/TrackerCanvas';
import Controls from '@/components/Controls';
import TrajectoryPanel from '@/components/TrajectoryPanel';
import StatsPanel from '@/components/StatsPanel';
import CommandInput from '@/components/CommandInput';
import useTracker from '@/hooks/useTracker';

export default function Home() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [viewMode, setViewMode] = useState('side');
  const [commandFeedback, setCommandFeedback] = useState('');
  
  const {
    videoRef,
    canvasRef,
    isModelLoading,
    trackedObjects,
    trajectoryPoints,
    currentTrackId,
    setCurrentTrackId,
    startTracking,
    stopTracking,
    exportTrajectory,
    clearTrajectory,
    fps,
    kickParams,
    predictedTrajectory
  } = useTracker(videoUrl);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  const handleStartAnalysis = () => {
    if (!selectedFile) return;
    const url = URL.createObjectURL(selectedFile);
    setVideoUrl(url);
    setSelectedFile(null);
    setIsTracking(false);
    clearTrajectory();
  };

  const resetToUpload = () => {
    if (isTracking) {
      stopTracking();
      setIsTracking(false);
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    setSelectedFile(null);
    clearTrajectory();
  };

  const exportCSV = () => {
    if (!currentTrackId) {
      setCommandFeedback('⚠ No track selected');
      return;
    }
    const trackPoints = trajectoryPoints.filter(p => p.trackId === currentTrackId);
    if (trackPoints.length === 0) {
      setCommandFeedback('⚠ No trajectory data');
      return;
    }
    
    let totalPixels = 0;
    for (let i = 1; i < trackPoints.length; i++) {
      totalPixels += Math.hypot(trackPoints[i].x - trackPoints[i-1].x, trackPoints[i].y - trackPoints[i-1].y);
    }
    const distanceM = totalPixels / 10;
    const duration = (trackPoints[trackPoints.length-1].timestamp - trackPoints[0].timestamp) / 1000;
    const avgSpeed = (distanceM / duration) * 3.6;
    
    const csvRows = [
      ['Metric', 'Value'],
      ['Distance (m)', distanceM.toFixed(2)],
      ['Duration (s)', duration.toFixed(2)],
      ['Average Speed (km/h)', avgSpeed.toFixed(1)],
      ['Trajectory Points', trackPoints.length],
      ['Kick Power (km/h)', kickParams?.power || 'N/A'],
      ['Kick Angle (deg)', kickParams?.angle || 'N/A'],
      ['Max Height (m)', kickParams ? ((kickParams.vy * kickParams.vy) / (2 * 9.8)).toFixed(1) : 'N/A'],
      ['FPS', fps]
    ];
    const csv = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tracking_stats_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setCommandFeedback('✓ CSV exported');
    setTimeout(() => setCommandFeedback(''), 2000);
  };

  const handleCommand = (command) => {
    console.log('Command:', command);
    if (command.includes('track ball') || command.includes('select ball')) {
      const ballTrack = trackedObjects.find(obj => obj.class === 'sports ball');
      if (ballTrack) setCurrentTrackId(ballTrack.id);
      setCommandFeedback(ballTrack ? '✓ Tracking ball' : '✗ Ball not found');
    } 
    else if (command.includes('track person') || command.includes('track player')) {
      const personTrack = trackedObjects.find(obj => obj.class === 'person');
      if (personTrack) setCurrentTrackId(personTrack.id);
      setCommandFeedback(personTrack ? '✓ Tracking person' : '✗ Person not found');
    }
    else if (command.includes('heatmap on')) {
      setShowHeatmap(true);
      setCommandFeedback('✓ Heatmap enabled');
    }
    else if (command.includes('heatmap off')) {
      setShowHeatmap(false);
      setCommandFeedback('✓ Heatmap disabled');
    }
    else if (command.includes('heatmap')) {
      setShowHeatmap(prev => !prev);
      setCommandFeedback(`✓ Heatmap ${!showHeatmap ? 'on' : 'off'}`);
    }
    else if (command.includes('export')) {
      exportTrajectory();
      setCommandFeedback('✓ Trajectory JSON exported');
    }
    else if (command.includes('csv')) {
      exportCSV();
    }
    else if (command.includes('start')) {
      if (!isTracking) {
        setIsTracking(true);
        startTracking();
        setCommandFeedback('✓ Tracking started');
      } else {
        setCommandFeedback('⚠ Tracking already running');
      }
    }
    else if (command.includes('stop')) {
      if (isTracking) {
        setIsTracking(false);
        stopTracking();
        setCommandFeedback('✓ Tracking stopped');
      } else {
        setCommandFeedback('⚠ No active tracking');
      }
    }
    else if (command.includes('reset')) {
      clearTrajectory();
      if (videoRef.current) videoRef.current.currentTime = 0;
      setCommandFeedback('✓ Reset complete');
    }
    else {
      setCommandFeedback('✗ Unknown command. Try: track ball, heatmap on, export');
    }
    setTimeout(() => setCommandFeedback(''), 3000);
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col bg-[#0a0f1a] text-slate-100">
      <div
        className={`relative mx-auto w-full flex-1 px-4 py-12 sm:px-6 sm:py-16 ${videoUrl ? 'max-w-5xl' : 'max-w-2xl'}`}
      >
        {videoUrl && (
          <header className="mb-8 flex justify-end">
            <button
              type="button"
              onClick={resetToUpload}
              className="rounded-full border border-slate-600 bg-[#121a28] px-4 py-2 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
            >
              New video
            </button>
          </header>
        )}

        {!videoUrl ? (
          <>
            <div className="animate-fadeInUp mb-10 text-center sm:mb-12">
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl">
                <span className="text-white">AI-Powered </span>
                <span className="bg-gradient-to-r from-green-400 to-cyan-400 bg-clip-text text-transparent">
                  Football{' '}
                </span>
                <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                  Analytics
                </span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
                Upload a match video and get instant player tracking, trajectory visualization, speed analysis, and heat maps — powered in your browser with{' '}
                <span className="text-slate-300">TensorFlow.js</span> +{' '}
                <span className="text-slate-300">COCO-SSD</span>.
              </p>
            </div>

            <div className="animate-fadeInUp mx-auto w-full max-w-lg">
              <VideoUploader
                selectedFile={selectedFile}
                onFileSelect={handleFileSelect}
                onRemoveFile={handleRemoveFile}
                onStartAnalysis={handleStartAnalysis}
              />
            </div>
          </>
        ) : (
          <div className="max-w-full space-y-8 animate-fadeInUp">
            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                <span className="text-white">AI-Powered </span>
                <span className="bg-gradient-to-r from-green-400 to-cyan-400 bg-clip-text text-transparent">
                  Football{' '}
                </span>
                <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                  Analytics
                </span>
              </h1>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
                Playback, tracking, and stats in one workspace.
              </p>
            </div>

            <TrackerCanvas
              videoRef={videoRef}
              canvasRef={canvasRef}
              videoUrl={videoUrl}
              trackedObjects={trackedObjects}
              trajectoryPoints={trajectoryPoints}
              currentTrackId={currentTrackId}
              showHeatmap={showHeatmap}
              predictedTrajectory={predictedTrajectory}
              viewMode={viewMode}
              isTracking={isTracking}
            />

            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 shadow-lg shadow-black/20 backdrop-blur-sm md:p-6">
              <Controls
                videoRef={videoRef}
                isTracking={isTracking}
                isModelLoading={isModelLoading}
                onStartTracking={() => {
                  setIsTracking(true);
                  startTracking();
                }}
                onStopTracking={() => {
                  setIsTracking(false);
                  stopTracking();
                }}
                onExport={exportTrajectory}
                onExportCSV={exportCSV}
                onReset={() => {
                  clearTrajectory();
                  if (videoRef.current) videoRef.current.currentTime = 0;
                }}
                showHeatmap={showHeatmap}
                onToggleHeatmap={() => setShowHeatmap(!showHeatmap)}
                viewMode={viewMode}
                onToggleView={() => setViewMode(prev => prev === 'side' ? 'eagle' : 'side')}
              />
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 shadow-lg shadow-black/20 backdrop-blur-sm md:p-6">
              <CommandInput onCommand={handleCommand} isModelLoading={isModelLoading} />
            </div>

            {commandFeedback && (
              <div className="flex justify-center">
                <div className="feedback-message text-sm text-emerald-300 border-emerald-500/40">
                  {commandFeedback}
                </div>
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 shadow-lg shadow-black/20 backdrop-blur-sm md:p-6">
                <TrajectoryPanel
                  trackedObjects={trackedObjects}
                  trajectoryPoints={trajectoryPoints}
                  currentTrackId={currentTrackId}
                  onSelectTrack={setCurrentTrackId}
                />
              </div>
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 shadow-lg shadow-black/20 backdrop-blur-sm md:p-6">
                <StatsPanel
                  trackId={currentTrackId}
                  trajectoryPoints={trajectoryPoints}
                  fps={fps}
                  kickParams={kickParams}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="relative mt-auto border-t border-slate-800/40 bg-[#0a0f1a] px-4 py-6 text-center text-[11px] text-slate-500">
        TensorFlow.js · COCO-SSD · browser-native tracking
      </footer>
    </div>
  );
}
