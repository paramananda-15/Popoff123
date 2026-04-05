import { useEffect, useRef } from 'react';
import { smoothTrajectory } from '@/utils/trajectory';
import { getDominantHue, classifyTeam } from '@/utils/colorClassifier';

export default function TrackerCanvas({ 
  videoRef, 
  canvasRef, 
  videoUrl, 
  trackedObjects, 
  trajectoryPoints, 
  currentTrackId, 
  showHeatmap = false,
  predictedTrajectory = [],
  viewMode = 'side',
  isTracking = false
}) {
  const containerRef = useRef(null);
  const animationRef = useRef(null);
  const showHeatmapRef = useRef(showHeatmap);
  const teamCache = useRef({});

  useEffect(() => {
    showHeatmapRef.current = showHeatmap;
  }, [showHeatmap]);

  useEffect(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const resizeCanvas = () => {
      const container = containerRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    };

    const transformPoint = (x, y) => {
      if (viewMode === 'eagle') return { x: y, y: x };
      return { x, y };
    };

    const drawHeatmap = (points) => {
      if (points.length === 0) return;
      for (let i = 0; i < points.length; i++) {
        const point = points[i];
        if (isNaN(point.x) || isNaN(point.y)) continue;
        const { x, y } = transformPoint(point.x, point.y);
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(255, 80, 0, 0.7)`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(255, 50, 0, 0.9)`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = `#ffcc00`;
        ctx.fill();
      }
    };

    const drawFrame = () => {
      if (!ctx || !video.videoWidth) {
        animationRef.current = requestAnimationFrame(drawFrame);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Trajectory points for current track
      let trajectory = trajectoryPoints.filter(p => p.trackId === currentTrackId);
      const smoothed = smoothTrajectory(trajectory, 5);
      
      if (showHeatmapRef.current && smoothed.length > 0) {
        drawHeatmap(smoothed);
      }

      // Draw trajectory line (transformed for eagle view)
      if (smoothed.length > 1) {
        const transformed = smoothed.map(p => transformPoint(p.x, p.y));
        const gradient = ctx.createLinearGradient(
          transformed[0].x, transformed[0].y,
          transformed[transformed.length-1].x, transformed[transformed.length-1].y
        );
        gradient.addColorStop(0, '#00ff88');
        gradient.addColorStop(0.5, '#ffcc00');
        gradient.addColorStop(1, '#ff3366');
        ctx.beginPath();
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 4;
        ctx.moveTo(transformed[0].x, transformed[0].y);
        for (let i = 1; i < transformed.length; i++) ctx.lineTo(transformed[i].x, transformed[i].y);
        ctx.stroke();
        
        // Arrows
        ctx.fillStyle = '#ffffff';
        for (let i = 1; i < transformed.length; i += 10) {
          const angle = Math.atan2(transformed[i].y - transformed[i-1].y, transformed[i].x - transformed[i-1].x);
          ctx.save();
          ctx.translate(transformed[i].x, transformed[i].y);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-4, 4);
          ctx.fill();
          ctx.restore();
        }
        
        // Points
        transformed.forEach((p, idx) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, idx === transformed.length-1 ? 6 : 3, 0, 2 * Math.PI);
          ctx.fillStyle = idx === transformed.length-1 ? '#ff3366' : '#00ff88';
          ctx.fill();
        });
      }

      // Collision prediction (magenta)
      if (currentTrackId && trajectoryPoints.length > 3) {
        const lastPoints = trajectoryPoints.filter(p => p.trackId === currentTrackId).slice(-3);
        if (lastPoints.length === 3) {
          const vx = (lastPoints[2].x - lastPoints[0].x) / 2;
          const vy = (lastPoints[2].y - lastPoints[0].y) / 2;
          let predX = lastPoints[2].x + vx;
          let predY = lastPoints[2].y + vy;
          const last = transformPoint(lastPoints[2].x, lastPoints[2].y);
          const pred = transformPoint(predX, predY);
          
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(pred.x, pred.y);
          ctx.strokeStyle = '#ff00ff';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          
          ctx.beginPath();
          ctx.arc(pred.x, pred.y, 12, 0, 2 * Math.PI);
          ctx.strokeStyle = '#ff00ff';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(pred.x, pred.y, 6, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(255, 0, 255, 0.8)';
          ctx.fill();
        }
      }

      // Parabolic prediction (white dashed)
      if (predictedTrajectory && predictedTrajectory.length > 1) {
        const transformedPred = predictedTrajectory.map(p => transformPoint(p.x, p.y));
        ctx.beginPath();
        ctx.setLineDash([5, 10]);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.moveTo(transformedPred[0].x, transformedPred[0].y);
        for (let i = 1; i < transformedPred.length; i++) {
          ctx.lineTo(transformedPred[i].x, transformedPred[i].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        for (let i = 0; i < transformedPred.length; i += 3) {
          ctx.beginPath();
          ctx.arc(transformedPred[i].x, transformedPred[i].y, 3, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // Draw bounding boxes (with team classification for persons)
      trackedObjects.forEach(obj => {
        const [x, y, w, h] = obj.bbox;
        const isActive = obj.id === currentTrackId;
        ctx.strokeStyle = isActive ? '#ff3366' : '#00aaff';
        ctx.lineWidth = isActive ? 3 : 2;
        ctx.strokeRect(x, y, w, h);
        
        // Team classification for persons
        let teamLabel = '';
        if (obj.class === 'person') {
          if (!teamCache.current[obj.id]) {
            // Sample from canvas (use current frame)
            try {
              const imgData = ctx.getImageData(x, y, w, h);
              const hue = getDominantHue(imgData, 0, 0, w, h);
              teamCache.current[obj.id] = classifyTeam(hue);
            } catch(e) {
              teamCache.current[obj.id] = '?';
            }
          }
          teamLabel = ` (${teamCache.current[obj.id]})`;
        }
        
        ctx.fillStyle = isActive ? '#ff3366' : '#00aaff';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`${obj.class} #${obj.id}${teamLabel}`, x, y - 5);
      });
      
      animationRef.current = requestAnimationFrame(drawFrame);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    video.addEventListener('loadedmetadata', () => {
      resizeCanvas();
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      drawFrame();
    });
    if (video.readyState >= 2) drawFrame();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [videoUrl, trackedObjects, trajectoryPoints, currentTrackId, predictedTrajectory, viewMode]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-black shadow-2xl shadow-black/50 ring-1 ring-white/5"
    >
      {isTracking && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2 px-2.5 py-1 bg-red-950/70 border border-red-500/40 rounded-lg backdrop-blur-sm">
          <div className="relative w-2 h-2 bg-red-500 rounded-full">
            <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-75" />
          </div>
          <span className="text-red-300 text-[11px] font-semibold tracking-wide">REC</span>
        </div>
      )}

      <video 
        ref={videoRef} 
        src={videoUrl} 
        className="w-full max-h-[min(56vh,520px)] object-contain bg-black" 
        controls 
        playsInline 
      />

      <canvas 
        ref={canvasRef} 
        className="trajectory-canvas" 
        style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%',
          pointerEvents: 'none'
        }} 
      />

      <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2 px-2.5 py-1 bg-black/60 border border-slate-600/50 rounded-lg backdrop-blur-sm">
        <div className={`w-1.5 h-1.5 rounded-full ${isTracking ? 'bg-emerald-400 animate-pulse' : 'bg-sky-400'}`} />
        <span className="text-slate-300 text-[11px] font-medium">
          {isTracking ? 'Tracking' : 'Ready'}
        </span>
      </div>
    </div>
  );
}