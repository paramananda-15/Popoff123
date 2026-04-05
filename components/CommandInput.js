import { useState, useEffect, useRef } from 'react';

export default function CommandInput({ onCommand, isModelLoading = false }) {
  const [command, setCommand] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const inputRef = useRef(null);

  const placeholders = [
    'track ball',
    'heatmap on',
    'export csv',
    'track person',
    'start tracking',
    'reset video'
  ];

  // Typing effect for placeholder
  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex(prev => (prev + 1) % placeholders.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (command.trim()) {
      setIsSending(true);
      onCommand(command.trim().toLowerCase());
      setCommand('');
      setTimeout(() => setIsSending(false), 500);
    }
  };

  const quickCommands = [
    { label: 'TRACK BALL', cmd: 'track ball', icon: '⚽' },
    { label: 'TRACK PLAYER', cmd: 'track person', icon: '🏃' },
    { label: 'HEATMAP', cmd: 'heatmap', icon: '🔥' },
    { label: 'EXPORT', cmd: 'export', icon: '📤' },
    { label: 'CSV', cmd: 'csv', icon: '📊' },
    { label: 'START', cmd: 'start', icon: '▶' },
    { label: 'STOP', cmd: 'stop', icon: '⏹' },
    { label: 'RESET', cmd: 'reset', icon: '🔄' },
  ];

  return (
    <div className="w-full max-w-xl mx-auto">
      {isModelLoading && (
        <div className="flex items-center justify-center gap-3 mb-4 py-3 px-4 bg-slate-900/60 border border-slate-600/50 rounded-xl">
          <div className="cyber-spinner w-6 h-6" />
          <span className="text-slate-300 text-sm font-medium">Loading AI model…</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="relative">
        <div className="relative rounded-full border border-slate-600/60 bg-slate-900/50 overflow-hidden focus-within:border-sky-500/40 focus-within:ring-1 focus-within:ring-sky-500/20 transition-shadow">
          <div className="relative flex items-center">
            <span className="pl-4 pr-2 text-slate-500 text-sm font-mono" aria-hidden>{'>'}</span>
            
            <input
              ref={inputRef}
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder={placeholders[placeholderIndex]}
              className="flex-1 px-2 py-3 bg-transparent text-slate-100 text-sm placeholder:text-slate-500 focus:outline-none border-none"
            />
            
            <button 
              type="submit" 
              className={`
                p-3 mr-1 rounded-full transition-all duration-200
                ${command.trim() 
                  ? 'bg-gradient-to-r from-teal-500 to-sky-600 text-white shadow-md' 
                  : 'bg-transparent text-slate-600'
                }
              `}
              disabled={!command.trim()}
            >
              <svg 
                className={`w-5 h-5 send-icon ${isSending ? 'sending' : ''}`} 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
          </div>
        </div>
      </form>

      {/* Quick command chips */}
      <div className="flex flex-wrap gap-2 mt-4 justify-center">
        {quickCommands.map((qc) => (
          <button
            key={qc.cmd}
            type="button"
            onClick={() => {
              setIsSending(true);
              onCommand(qc.cmd);
              setTimeout(() => setIsSending(false), 500);
            }}
            className="text-[11px] font-medium px-3 py-1.5 rounded-full border border-slate-600/60 bg-slate-900/40 text-slate-300 hover:border-sky-500/35 hover:bg-slate-800/60 transition-colors flex items-center gap-1.5"
          >
            <span aria-hidden>{qc.icon}</span>
            <span>{qc.label}</span>
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500 text-center mt-4">
        Type a command or use quick actions
      </p>
    </div>
  );
}