import React, { useState } from 'react';
import { Complexity } from '../types';
import CodeBlock from './CodeBlock';

type Tabs = 'solution' | 'complexity' | 'log';
type Language = 'python' | 'cpp';

interface OutputPanelProps {
  solutionCode: string;
  translatedCode: string;
  complexity: Complexity | null;
  finalLog: string[];
}

const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => {
    const activeClasses = 'bg-primary-accent text-white shadow-md';
    const inactiveClasses = 'bg-background hover:bg-background/70 text-secondary-text';
    return (
        <button onClick={onClick} className={`px-4 py-2 text-sm font-semibold rounded-md transition-all duration-200 ${active ? activeClasses : inactiveClasses}`}>
            {children}
        </button>
    );
};


const OutputPanel: React.FC<OutputPanelProps> = ({ solutionCode, translatedCode, complexity, finalLog }) => {
  const [activeTab, setActiveTab] = useState<Tabs>('solution');
  const [language, setLanguage] = useState<Language>('python');

  const renderContent = () => {
    switch (activeTab) {
      case 'solution':
        return (
          <div className="flex flex-col h-full">
            <div className="flex gap-2 mb-4">
                <TabButton active={language === 'python'} onClick={() => setLanguage('python')}>Python</TabButton>
                <TabButton active={language === 'cpp'} onClick={() => setLanguage('cpp')}>C++</TabButton>
            </div>
            {solutionCode ? (
                <div className="flex-grow min-h-0">
                    <CodeBlock 
                        code={language === 'python' ? solutionCode : (translatedCode || "Translating...")} 
                        language={language} 
                    />
                </div>
            ) : (
                <div className="flex items-center justify-center h-full text-secondary-text bg-background rounded-lg">
                    Solution will appear here upon success...
                </div>
            )}
          </div>
        );
      case 'complexity':
        return complexity ? (
            <div className="flex flex-col gap-4 p-4 bg-background rounded-lg animate-fade-in">
                <div>
                    <h4 className="text-secondary-text font-semibold">Time Complexity</h4>
                    <p className="text-2xl font-bold text-success font-mono">{complexity.timeComplexity}</p>
                </div>
                <div>
                    <h4 className="text-secondary-text font-semibold">Space Complexity</h4>
                    <p className="text-2xl font-bold text-success font-mono">{complexity.spaceComplexity}</p>
                </div>
                <div className="mt-2">
                    <h4 className="text-secondary-text font-semibold">Explanation</h4>
                    <p className="text-primary-text leading-relaxed">{complexity.explanation}</p>
                </div>
            </div>
        ) : (
             <div className="flex items-center justify-center h-full text-secondary-text bg-background rounded-lg">
                Complexity analysis will appear here...
            </div>
        );
      case 'log':
        return (
            <div className="h-full p-4 bg-background rounded-md overflow-y-auto font-mono text-sm text-secondary-text whitespace-pre-wrap scrollbar-thin scrollbar-thumb-primary-accent/50 scrollbar-track-background">
                {finalLog.length > 0 ? finalLog.map((msg, index) => (
                    <p key={index} className="leading-relaxed">{msg}</p>
                )) : (
                    <div className="flex items-center justify-center h-full text-secondary-text">
                        Final run log will appear here...
                    </div>
                )}
            </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6 bg-surface rounded-lg h-full shadow-lg">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-primary-text">3. Output</h2>
        <div className="flex gap-2 p-1 bg-surface rounded-lg">
            <TabButton active={activeTab === 'solution'} onClick={() => setActiveTab('solution')}>Solution Code</TabButton>
            <TabButton active={activeTab === 'complexity'} onClick={() => setActiveTab('complexity')}>Complexity</TabButton>
            <TabButton active={activeTab === 'log'} onClick={() => setActiveTab('log')}>Final Log</TabButton>
        </div>
      </div>
      <div className="flex-grow min-h-0">{renderContent()}</div>
    </div>
  );
};

export default OutputPanel;
