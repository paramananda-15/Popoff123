import { useRef, useState } from 'react';

const FORMATS = ['.mp4', '.avi', '.mov', '.mkv', '.webm'];
const INPUT_ID = 'st-match-video-upload';

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function VideoUploader({
  selectedFile,
  onFileSelect,
  onRemoveFile,
  onStartAnalysis,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const pickFile = (file) => {
    if (file && file.type.startsWith('video/')) {
      onFileSelect(file);
    } else if (file) {
      alert('Please upload a valid video file');
    }
  };

  const handleFileChange = (e) => {
    pickFile(e.target.files[0]);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    pickFile(e.dataTransfer.files[0]);
  };

  const hasFile = Boolean(selectedFile);

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className={`
        rounded-2xl border-2 border-dashed px-6 py-10 transition-colors md:px-10 md:py-12
        ${isDragging
          ? 'border-emerald-400/70 bg-[#0d1628]'
          : 'border-emerald-500/50 bg-[#0c121f]/90'}
      `}
    >
      <input
        ref={fileInputRef}
        id={INPUT_ID}
        name="match-video"
        type="file"
        accept="video/*"
        onChange={handleFileChange}
        className="sr-only"
      />

      {!hasFile ? (
        <div className="flex flex-col items-center text-center">
          <div
            className="mb-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#151d2e] text-4xl shadow-inner ring-1 ring-white/5"
            aria-hidden
          >
            ⚽
          </div>
          <h2 className="text-xl font-bold text-white md:text-2xl">Ready to Analyze</h2>
          <p className="mt-2 max-w-md text-sm text-slate-400 md:text-base">
            Click the button below to start AI analysis
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {FORMATS.map((ext) => (
              <span
                key={ext}
                className="rounded-md border border-sky-500/40 bg-[#0f1829] px-2.5 py-1 text-xs font-medium text-sky-300"
              >
                {ext}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-10 rounded-xl border border-slate-600 bg-[#151d2e] px-6 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:bg-[#1a2438]"
          >
            Choose video file
          </button>
          <p className="mt-3 text-xs text-slate-500">Or drag and drop a clip into this area</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div
            className="mb-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#151d2e] text-4xl shadow-inner ring-1 ring-white/5"
            aria-hidden
          >
            ⚽
          </div>
          <h2 className="text-xl font-bold text-white md:text-2xl">Ready to Analyze</h2>
          <p className="mt-2 text-sm text-slate-400">Click the button below to start AI analysis</p>

          <div className="mt-8 flex w-full max-w-lg flex-wrap justify-center gap-2">
            {FORMATS.map((ext) => (
              <span
                key={ext}
                className="rounded-md border border-sky-500/40 bg-[#0f1829] px-2.5 py-1 text-xs font-medium text-sky-300"
              >
                {ext}
              </span>
            ))}
          </div>

          <div className="mt-8 flex w-full max-w-lg items-center gap-3 rounded-xl border border-slate-700/80 bg-[#0a101c] px-4 py-3 shadow-inner">
            <span className="text-xl shrink-0" aria-hidden>
              🎬
            </span>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-medium text-white" title={selectedFile.name}>
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">{formatFileSize(selectedFile.size)}</p>
            </div>
            <button
              type="button"
              onClick={onRemoveFile}
              className="shrink-0 rounded-lg border border-red-900/60 bg-[#2a1518] px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-[#35181c]"
            >
              Remove
            </button>
          </div>

          <button
            type="button"
            onClick={onStartAnalysis}
            className="mt-8 flex w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-blue-500 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-900/20 transition hover:brightness-105 active:scale-[0.99]"
          >
            <span aria-hidden>🚀</span>
            Start Analysis
          </button>
        </div>
      )}
    </div>
  );
}
