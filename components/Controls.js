import { useRef } from 'react';

export default function Controls({ 
  videoRef, 
  isTracking, 
  isModelLoading, 
  onStartTracking, 
  onStopTracking, 
  onExport, 
  onExportCSV,
  onReset,
  showHeatmap,
  onToggleHeatmap,
  viewMode,
  onToggleView
}) {
  // Ripple effect handler
  const createRipple = (e) => {
    const button = e.currentTarget;
    const ripple = document.createElement('span');
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.className = 'ripple';
    
    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  };

  const ButtonWrapper = ({ children, onClick, className = '', active = false, disabled = false }) => (
    <button
      onClick={(e) => {
        createRipple(e);
        onClick && onClick(e);
      }}
      disabled={disabled}
      className={`
        relative overflow-hidden px-4 py-2.5 rounded-full font-medium text-sm
        transition-colors duration-200
        ${active 
          ? 'bg-teal-600/90 text-white shadow-md shadow-teal-900/30' 
          : 'bg-transparent text-slate-300 hover:text-white hover:bg-slate-700/50'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        ${className}
      `}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap justify-center items-center gap-1 rounded-full border border-slate-600/50 bg-slate-900/50 p-1">
        {!isTracking ? (
          <ButtonWrapper 
            onClick={onStartTracking} 
            disabled={isModelLoading}
            className="!bg-gradient-to-r !from-teal-500 !to-sky-600 !text-white px-6 shadow-lg shadow-sky-900/20 hover:opacity-95"
          >
            {isModelLoading ? (
              <span className="flex items-center gap-2">
                <div className="cyber-spinner w-5 h-5" />
                Loading model…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span aria-hidden>🚀</span>
                Start tracking
              </span>
            )}
          </ButtonWrapper>
        ) : (
          <ButtonWrapper 
            onClick={onStopTracking}
            className="!bg-red-600/90 !text-white px-6 hover:!bg-red-600"
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.5 4.5a1 1 0 011-1h9a1 1 0 011 1v11a1 1 0 01-1 1h-9a1 1 0 01-1-1v-11z" clipRule="evenodd" />
              </svg>
              Stop
            </span>
          </ButtonWrapper>
        )}

        <div className="pill-separator mx-1" />
        
        <ButtonWrapper onClick={onExport}>
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            JSON
          </span>
        </ButtonWrapper>

        <div className="w-px h-6 self-center bg-slate-600/40 mx-0.5" />
        
        <ButtonWrapper onClick={onExportCSV}>
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            CSV
          </span>
        </ButtonWrapper>

        <div className="w-px h-6 self-center bg-slate-600/40 mx-0.5" />
        
        <ButtonWrapper onClick={onReset}>
          <span className="flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset
          </span>
        </ButtonWrapper>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <ButtonWrapper onClick={onToggleHeatmap} active={showHeatmap}>
          <span className="flex items-center gap-1.5">
            Heatmap {showHeatmap ? 'on' : 'off'}
          </span>
        </ButtonWrapper>

        <ButtonWrapper onClick={onToggleView}>
          <span className="flex items-center gap-1.5">
            {viewMode === 'side' ? 'Eagle view' : 'Side view'}
          </span>
        </ButtonWrapper>
      </div>
    </div>
  );
}