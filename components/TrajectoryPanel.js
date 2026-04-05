export default function TrajectoryPanel({ trackedObjects, trajectoryPoints, currentTrackId, onSelectTrack }) {
  // Group unique track IDs from trackedObjects
  const uniqueTracks = [...new Map(trackedObjects.map(obj => [obj.id, obj])).values()];
  
  const getPointsCount = (trackId) => {
    return trajectoryPoints.filter(p => p.trackId === trackId).length;
  };

  // Calculate max points for progress bar scaling
  const maxPoints = Math.max(...uniqueTracks.map(t => getPointsCount(t.id)), 1);

  return (
    <div className="relative">
      {/* Header with glow effect */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2 h-2 rounded-full bg-teal-400" />
        <h3 className="font-semibold text-base text-white tracking-tight">
          Tracked objects
        </h3>
        <div className="flex-1 h-px bg-slate-600/50" />
      </div>

      {/* Track list */}
      <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
        {uniqueTracks.length === 0 ? (
          <div className="text-center py-8">
            <div className="inline-block p-4 rounded-full bg-slate-800/80 mb-3">
              <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <p className="text-slate-400 text-sm font-medium">No objects yet</p>
            <p className="text-slate-500 text-xs mt-1">Start tracking to detect players and ball</p>
          </div>
        ) : (
          uniqueTracks.map((track, index) => {
            const pointsCount = getPointsCount(track.id);
            const progressPercent = (pointsCount / maxPoints) * 100;
            const isActive = currentTrackId === track.id;
            
            return (
              <button
                key={track.id}
                onClick={() => onSelectTrack(track.id)}
                className={`
                  track-item w-full text-left p-3 rounded-lg transition-colors duration-200 relative overflow-hidden
                  ${isActive 
                    ? 'bg-teal-950/40 border border-teal-500/35' 
                    : 'bg-slate-900/40 border border-slate-700/50 hover:border-slate-600'
                  }
                `}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Active indicator */}
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-teal-400 rounded-l" />
                )}

                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-3">
                    {/* Object type icon */}
                    <div className={`
                      w-8 h-8 rounded-lg flex items-center justify-center text-base
                      ${track.class === 'person' ? 'bg-sky-900/50' : 'bg-teal-900/40'}
                    `}>
                      {track.class === 'person' ? '🏃' : track.class === 'sports ball' ? '⚽' : '📦'}
                    </div>
                    
                    <div>
                      <span className={`
                        text-sm font-semibold
                        ${isActive ? 'text-teal-200' : 'text-slate-300'}
                      `}>
                        #{track.id}
                      </span>
                      <span className="text-slate-500 text-xs ml-2 capitalize">
                        {track.class}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">
                      {pointsCount}
                    </span>
                    <span className="text-xs text-slate-500">pts</span>
                  </div>
                </div>

                {/* Neon progress bar */}
                <div className="h-1 rounded-full bg-slate-800 mt-2 overflow-hidden">
                  <div 
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-500 transition-[width] duration-300"
                    style={{ width: `${Math.max(progressPercent, 5)}%` }}
                  />
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Track count indicator */}
      {uniqueTracks.length > 0 && (
        <div className="mt-4 pt-4 border-t border-slate-700/60 flex justify-between items-center">
          <span className="text-xs text-slate-500">Active tracks</span>
          <span className="text-sm text-sky-400 font-semibold">{uniqueTracks.length}</span>
        </div>
      )}
    </div>
  );
}