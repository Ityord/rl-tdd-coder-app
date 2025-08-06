
import React from 'react';
import { TestCaseInput } from '../types';
import RemoveIcon from './icons/RemoveIcon';

interface InputPanelProps {
  problemDescription: string;
  setProblemDescription: (value: string) => void;
  testCases: TestCaseInput[];
  handleTestCaseChange: (id: string, field: 'input' | 'output', value: string) => void;
  addTestCase: () => void;
  removeTestCase: (id: string) => void;
  handleSubmit: () => void;
  isLoading: boolean;
}

const InputPanel: React.FC<InputPanelProps> = ({
  problemDescription,
  setProblemDescription,
  testCases,
  handleTestCaseChange,
  addTestCase,
  removeTestCase,
  handleSubmit,
  isLoading,
}) => {

  const isSubmitDisabled = 
    isLoading || 
    !problemDescription.trim() || 
    testCases.length === 0 ||
    testCases.some(tc => !tc.input.trim() || !tc.output.trim());

  return (
    <div className="flex flex-col gap-6 p-6 bg-surface rounded-lg h-full shadow-lg">
      <h2 className="text-xl font-bold text-primary-text">1. Input</h2>
      <div className="flex flex-col gap-2 flex-grow min-h-0">
        <label htmlFor="problem-description" className="text-secondary-text font-semibold">
          Problem Description
        </label>
        <textarea
          id="problem-description"
          value={problemDescription}
          onChange={(e) => setProblemDescription(e.target.value)}
          placeholder="Paste your problem description from LeetCode, AtCoder, etc."
          className="w-full h-1/3 p-3 bg-background border border-secondary-text/20 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary-accent transition-shadow"
          disabled={isLoading}
        />
        <h3 className="text-secondary-text mt-4 font-semibold">
          Test Cases
        </h3>
        <div className="flex-grow overflow-y-auto space-y-4 p-1 scrollbar-thin scrollbar-thumb-primary-accent/50 scrollbar-track-background">
            {testCases.map((testCase, index) => (
                <div key={testCase.id} className="flex items-center gap-3 p-3 bg-background/50 rounded-md animate-fade-in">
                    <span className="text-secondary-text font-mono">{index + 1}.</span>
                    <div className="flex-grow grid grid-cols-2 gap-3">
                        <textarea
                          value={testCase.input}
                          onChange={(e) => handleTestCaseChange(testCase.id, 'input', e.target.value)}
                          placeholder={`Input e.g. twoSum([2,7,11,15], 9)`}
                          className="w-full p-2 bg-background border border-secondary-text/20 rounded-md resize-none focus:outline-none focus:ring-1 focus:ring-primary-accent font-mono text-sm transition-shadow h-16"
                          rows={2}
                          disabled={isLoading}
                        />
                        <textarea
                          value={testCase.output}
                          onChange={(e) => handleTestCaseChange(testCase.id, 'output', e.target.value)}
                          placeholder={`Output e.g. [0, 1]`}
                          className="w-full p-2 bg-background border border-secondary-text/20 rounded-md resize-none focus:outline-none focus:ring-1 focus:ring-primary-accent font-mono text-sm transition-shadow h-16"
                          rows={2}
                          disabled={isLoading}
                        />
                    </div>
                    <button 
                        onClick={() => removeTestCase(testCase.id)}
                        disabled={isLoading || testCases.length <= 1}
                        className="p-2 text-secondary-text hover:text-error transition-colors disabled:text-secondary-text/30 disabled:cursor-not-allowed"
                        aria-label="Remove test case"
                    >
                       <RemoveIcon className="w-5 h-5" />
                    </button>
                </div>
            ))}
             <button
                onClick={addTestCase}
                disabled={isLoading}
                className="w-full mt-2 py-2 px-4 border-2 border-dashed border-secondary-text/50 text-secondary-text font-semibold rounded-md hover:bg-primary-accent/10 hover:border-primary-accent/80 transition-all duration-200 disabled:opacity-50"
            >
                + Add Test Case
            </button>
        </div>
      </div>
      <button
        onClick={handleSubmit}
        disabled={isSubmitDisabled}
        className="w-full py-3 px-6 bg-primary-accent text-white font-bold rounded-md hover:bg-fuchsia-500 transition-all duration-300 disabled:bg-primary-accent/50 disabled:cursor-not-allowed transform hover:scale-105 disabled:transform-none"
      >
        {isLoading ? 'Generating...' : 'Generate Solution'}
      </button>
    </div>
  );
};

export default InputPanel;
