import { useEffect, useState, useRef } from 'react';

// Animated number component with count-up effect
function AnimatedNumber({ value, suffix = '', decimals = 0, color = 'cyan' }) {
  const [displayValue, setDisplayValue] = useState(0);
  const prevValue = useRef(0);
  
  useEffect(() => {
    const numValue = parseFloat(value) || 0;
    const startValue = prevValue.current;
    const diff = numValue - startValue;
    const duration = 500;
    const startTime = performance.now();
    
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = startValue + diff * easeOut;
      setDisplayValue(current);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        prevValue.current = numValue;
      }
    };
    
    requestAnimationFrame(animate);
  }, [value]);
  
  const colorClasses = {
    cyan: 'from-cyan-400 to-cyan-200',
    purple: 'from-purple-400 to-purple-200',
    pink: 'from-pink-400 to-pink-200',
    green: 'from-green-400 to-green-200',
    orange: 'from-orange-400 to-orange-200',
    yellow: 'from-yellow-400 to-yellow-200',
    red: 'from-red-400 to-red-200'
  };
  
  return (
    <span className={`stat-number bg-gradient-to-r ${colorClasses[color]} bg-clip-text text-transparent`}>
      {decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue)}{suffix}
    </span>
  );
}

// Mini sparkline component (simulated)
function Sparkline() {
  return (
    <div className="sparkline">
      {[...Array(7)].map((_, i) => (
        <div 
          key={i} 
          className="sparkline-bar"
          style={{ height: `${30 + Math.random() * 70}%`, animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  );
}

export default function StatsPanel({ trackId, trajectoryPoints, fps = 30, kickParams = null }) {
  const [stats, setStats] = useState({
    distance: 0,
    distancePx: 0,
    speed: 0,
    points: 0,
    duration: 0,
    dri: 0,
    spe: 0,
    str: 0
  });
  const [pixelsPerMeter, setPixelsPerMeter] = useState(10);

  useEffect(() => {
    if (!trackId || !trajectoryPoints.length) {
      setStats({ distance: 0, distancePx: 0, speed: 0, points: 0, duration: 0, dri: 0, spe: 0, str: 0 });
      return;
    }

    const trackPoints = trajectoryPoints.filter(p => p.trackId === trackId);
    if (trackPoints.length < 2) {
      setStats({ distance: 0, distancePx: 0, speed: 0, points: trackPoints.length, duration: 0, dri: 0, spe: 0, str: 0 });
      return;
    }

    let totalPixels = 0;
    let maxSpeedMs = 0;
    for (let i = 1; i < trackPoints.length; i++) {
      const dx = trackPoints[i].x - trackPoints[i-1].x;
      const dy = trackPoints[i].y - trackPoints[i-1].y;
      const distPx = Math.hypot(dx, dy);
      totalPixels += distPx;
      const dt = (trackPoints[i].timestamp - trackPoints[i-1].timestamp) / 1000;
      if (dt > 0) {
        const speedMs = (distPx / pixelsPerMeter) / dt;
        maxSpeedMs = Math.max(maxSpeedMs, speedMs);
      }
    }
    const totalMeters = totalPixels / pixelsPerMeter;
    const durationSec = (trackPoints[trackPoints.length-1].timestamp - trackPoints[0].timestamp) / 1000;
    const avgSpeedMs = durationSec > 0 ? totalMeters / durationSec : 0;
    
    const spe = avgSpeedMs * 3.6;
    const dri = spe;
    let str = maxSpeedMs * 3.6;
    if (str > 120) str = 120;
    
    let speed = 0;
    const recent = trackPoints.slice(-5);
    if (recent.length >= 2) {
      let pixelDist = 0;
      let timeDiff = 0;
      for (let i = 1; i < recent.length; i++) {
        const dx = recent[i].x - recent[i-1].x;
        const dy = recent[i].y - recent[i-1].y;
        pixelDist += Math.hypot(dx, dy);
        timeDiff += (recent[i].timestamp - recent[i-1].timestamp) / 1000;
      }
      if (timeDiff > 0) {
        const pixelsPerSec = pixelDist / timeDiff;
        const metersPerSec = pixelsPerSec / pixelsPerMeter;
        speed = Math.round(metersPerSec * 3.6);
      }
    }
    
    setStats({
      distance: totalMeters.toFixed(2),
      distancePx: Math.round(totalPixels),
      speed: speed,
      points: trackPoints.length,
      duration: durationSec.toFixed(1),
      dri: dri.toFixed(1),
      spe: spe.toFixed(1),
      str: str.toFixed(1)
    });
  }, [trackId, trajectoryPoints, pixelsPerMeter]);

  return (
    <div className="relative">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2 h-2 rounded-full bg-sky-400" />
        <h3 className="font-semibold text-base text-white tracking-tight">
          Live stats
        </h3>
        {trackId && (
          <span className="px-2 py-0.5 bg-slate-800 rounded-md text-xs text-sky-400 font-medium">
            #{trackId}
          </span>
        )}
        <div className="flex-1 h-px bg-slate-600/50" />
      </div>

      {/* Main stats grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Distance */}
        <div className="rounded-xl border border-slate-700/50 bg-slate-900/35 p-4 text-center relative overflow-hidden">
          <div className="absolute top-2 right-2 opacity-40">
            <Sparkline />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            <AnimatedNumber value={stats.distance} suffix="m" decimals={2} color="cyan" />
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1 uppercase tracking-wide">Distance</div>
        </div>

        <div className="rounded-xl border border-slate-700/50 bg-slate-900/35 p-4 text-center relative overflow-hidden">
          <div className="absolute top-2 right-2 opacity-40">
            <Sparkline />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            <AnimatedNumber value={stats.speed} suffix=" km/h" color="green" />
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1 uppercase tracking-wide">Current speed</div>
        </div>

        <div className="rounded-xl border border-slate-700/50 bg-slate-900/35 p-4 text-center">
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            <AnimatedNumber value={stats.points} color="purple" />
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1 uppercase tracking-wide">Data points</div>
        </div>

        <div className="rounded-xl border border-slate-700/50 bg-slate-900/35 p-4 text-center">
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            <AnimatedNumber value={stats.duration} suffix="s" decimals={1} color="orange" />
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1 uppercase tracking-wide">Duration</div>
        </div>
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-700/40">
        <div className="text-center">
          <div className="text-lg font-bold tabular-nums">
            <AnimatedNumber value={stats.spe} suffix="" decimals={1} color="yellow" />
          </div>
          <div className="text-[10px] text-slate-500 font-medium">SPE (avg)</div>
        </div>
        <div className="text-center border-x border-slate-700/50">
          <div className="text-lg font-bold tabular-nums">
            <AnimatedNumber value={stats.dri} decimals={1} color="yellow" />
          </div>
          <div className="text-[10px] text-slate-500 font-medium">DRI</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold tabular-nums">
            <AnimatedNumber value={stats.str} decimals={1} color="yellow" />
          </div>
          <div className="text-[10px] text-slate-500 font-medium">STR (max)</div>
        </div>
      </div>

      {/* Kick params (if available) */}
      {kickParams && (
        <div className="mt-4 p-3 rounded-xl bg-red-950/25 border border-red-500/25">
          <div className="text-xs text-red-300/90 font-medium mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse" />
            Kick analysis
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <div className="text-lg font-bold tabular-nums">
                <AnimatedNumber value={kickParams.power} suffix="" color="red" />
              </div>
              <div className="text-[10px] text-slate-500">Power km/h</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold tabular-nums">
                <AnimatedNumber value={kickParams.angle} suffix="°" color="red" />
              </div>
              <div className="text-[10px] text-slate-500">Angle</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold tabular-nums">
                <AnimatedNumber value={((kickParams.vy * kickParams.vy) / (2 * 9.8)).toFixed(1)} suffix="m" decimals={1} color="red" />
              </div>
              <div className="text-[10px] text-slate-500">Max height</div>
            </div>
          </div>
        </div>
      )}

      {/* FPS indicator */}
      <div className="mt-4 flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-700/40">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
          <span className="text-xs text-slate-500 font-medium">Processing</span>
        </div>
        <div className="text-lg font-bold text-emerald-400 tabular-nums">
          <AnimatedNumber value={fps} color="green" /> <span className="text-xs text-slate-500 font-normal">FPS</span>
        </div>
      </div>

      {/* Calibration slider */}
      <div className="mt-4 p-3 rounded-xl bg-slate-900/30 border border-slate-700/40">
        <div className="flex justify-between items-center mb-2">
          <label className="text-xs text-slate-500 font-medium">Calibration</label>
          <span className="text-xs text-sky-400 font-medium">{pixelsPerMeter} px = 1m</span>
        </div>
        <input 
          type="range" 
          min="1" 
          max="50" 
          step="1" 
          value={pixelsPerMeter} 
          onChange={(e) => setPixelsPerMeter(Number(e.target.value))} 
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer
            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
            [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-r 
            [&::-webkit-slider-thumb]:from-teal-400 [&::-webkit-slider-thumb]:to-sky-500
            [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer"
        />
      </div>
    </div>
  );
}