import React, { useRef, useEffect } from 'react';
import { Status } from '../types';

interface LogPanelProps {
  status: Status;
  logMessages: string[];
}

const StatusIndicator: React.FC<{ status: Status }> = ({ status }) => {
  const baseClasses = "px-3 py-1 text-sm font-bold rounded-full";
  switch (status) {
    case Status.Success:
      return <span className={`${baseClasses} bg-success/20 text-success`}>Success</span>;
    case Status.Error:
      return <span className={`${baseClasses} bg-error/20 text-error`}>Error</span>;
    case Status.Running:
      return <span className={`${baseClasses} bg-blue-500/20 text-blue-400 animate-pulse`}>Running</span>;
    case Status.Idle:
    default:
      return <span className={`${baseClasses} bg-secondary-text/20 text-secondary-text`}>Idle</span>;
  }
};

const LogPanel: React.FC<LogPanelProps> = ({ status, logMessages }) => {
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logMessages]);

  return (
    <div className="flex flex-col gap-4 p-6 bg-surface rounded-lg h-full shadow-lg">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-primary-text">2. Status & Log</h2>
        <StatusIndicator status={status} />
      </div>
      <div
        ref={logContainerRef}
        className="flex-grow p-4 bg-background rounded-md overflow-y-auto font-mono text-sm text-secondary-text whitespace-pre-wrap scrollbar-thin scrollbar-thumb-primary-accent/50 scrollbar-track-background"
      >
        {logMessages.map((msg, index) => (
          <p key={index} className="leading-relaxed animate-fade-in">{msg}</p>
        ))}
      </div>
    </div>
  );
};

export default LogPanel;
