// frontend/App.tsx

import React, { useState, useCallback } from 'react';
import InputPanel from './components/InputPanel';
import LogPanel from './components/LogPanel';
import OutputPanel from './components/OutputPanel';
import * as geminiService from './services/geminiService';
import { Status, Complexity, TestCaseInput } from './types';

const MAX_EPISODES = 5;

// --- New Helper Function to Score Complexity ---
const complexityToScore = (complexity: string): number => {
    const order = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)', 'O(n!)'];
    const index = order.indexOf(complexity);
    return index !== -1 ? index : order.length; // If not found, treat as worst
};

const App: React.FC = () => {
    // Input State
    const [problemDescription, setProblemDescription] = useState('');
    const [testCases, setTestCases] = useState<TestCaseInput[]>([
        { id: crypto.randomUUID(), input: '', output: '' },
    ]);

    // Process State
    const [status, setStatus] = useState<Status>(Status.Idle);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [logMessages, setLogMessages] = useState<string[]>(['Welcome to RL-TDD Coder! Provide a problem and test cases to begin.']);

    // Output State
    const [solutionCode, setSolutionCode] = useState<string>('');
    const [translatedCode, setTranslatedCode] = useState<string>('');
    const [complexity, setComplexity] = useState<Complexity | null>(null);
    const [finalLog, setFinalLog] = useState<string[]>([]);

    const handleTestCaseChange = (id: string, field: 'input' | 'output', value: string) => {
        setTestCases(currentTestCases =>
            currentTestCases.map(tc =>
                tc.id === id ? { ...tc, [field]: value } : tc
            )
        );
    };

    const addTestCase = () => {
        setTestCases(currentTestCases => [
            ...currentTestCases,
            { id: crypto.randomUUID(), input: '', output: '' }
        ]);
    };

    const removeTestCase = (id: string) => {
        setTestCases(currentTestCases => currentTestCases.filter(tc => tc.id !== id));
    };

    const handleSubmit = useCallback(async () => {
        const isAnyTestCaseEmpty = testCases.some(tc => !tc.input.trim() || !tc.output.trim());
        if (!problemDescription.trim() || isAnyTestCaseEmpty) {
            setLogMessages(prev => [...prev, "❌ Error: Problem description and all test case fields are required."]);
            return;
        }

        const testCasesString = testCases
            .map(tc => `${tc.input.trim()}|||${tc.output.trim()}`)
            .join('\n');

        setIsLoading(true);
        setStatus(Status.Running);

        const runLogs: string[] = [`🚀 Starting RL-TDD process... Max episodes: ${MAX_EPISODES}`];
        setLogMessages([...runLogs]);

        const addRunLog = (message: string) => {
            runLogs.push(message);
            setLogMessages([...runLogs]);
        };

        setSolutionCode('');
        setTranslatedCode('');
        setComplexity(null);
        setFinalLog([]);

        const successfulSolutions: string[] = [];
        const attemptHistory: string[] = [];

        for (let episode = 1; episode <= MAX_EPISODES; episode++) {
            try {
                addRunLog(`--- Episode ${episode}/${MAX_EPISODES} ---`);
                addRunLog('🧠 Generating new code solution...');

                const generatedCode = await geminiService.generateCode(problemDescription, attemptHistory);
                addRunLog('✅ Code generated. Now verifying...');

                const { allPassed, results, feedback } = await geminiService.verifyCode(generatedCode, testCasesString);

                const testLog = results.map(r => `  - Test: ${r.testCase} -> ${r.passed ? 'PASSED' : 'FAILED'}`);
                addRunLog("📝 Verification Results:\n" + testLog.join('\n'));

                if (allPassed) {
                    addRunLog(`🎉 Success in Episode ${episode}! All test cases passed. Storing solution.`);
                    successfulSolutions.push(generatedCode);
                } else {
                    addRunLog(`❌ Episode ${episode} failed. Retrying...`);
                    const failureReason = `Attempt ${episode} failed with code:\n${generatedCode}\nReason: ${feedback}`;
                    attemptHistory.push(failureReason);
                }

            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
                addRunLog(`🔥 CRITICAL ERROR in episode ${episode}: ${errorMessage}`);
                setStatus(Status.Error);
                setIsLoading(false);
                return;
            }
        }

        // --- Logic to find the best solution AFTER the loop is finished ---
        if (successfulSolutions.length > 0) {
            addRunLog(`\n🏁 Process finished. Found ${successfulSolutions.length} successful solution(s).`);
            addRunLog('🔍 Analyzing all successful solutions to find the best one...');
            
            let bestSolution = { code: '', complexity: null as Complexity | null, score: Infinity, length: Infinity };

            for (const code of successfulSolutions) {
                const analysis = await geminiService.analyzeComplexity(code);
                const score = complexityToScore(analysis.timeComplexity);
                const length = code.length;

                addRunLog(`  - Solution analyzed: Time Complexity=${analysis.timeComplexity}, Length=${length}`);

                if (score < bestSolution.score || (score === bestSolution.score && length < bestSolution.length)) {
                    bestSolution = { code, complexity: analysis, score, length };
                }
            }
            
            addRunLog(`🏆 Best solution selected with Time Complexity: ${bestSolution.complexity?.timeComplexity}`);
            setStatus(Status.Success);
            setSolutionCode(bestSolution.code);
            setComplexity(bestSolution.complexity);

            addRunLog('🔄 Translating to C++...');
            const cppCode = await geminiService.translateCode(bestSolution.code, 'C++');
            setTranslatedCode(cppCode);
            addRunLog('✅ C++ translation complete.');

        } else {
            addRunLog(`\n🛑 Failed to find a solution after ${MAX_EPISODES} episodes.`);
            setStatus(Status.Error);
        }

        setFinalLog(runLogs);
        setIsLoading(false);
    }, [problemDescription, testCases]);

    return (
        <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-4xl font-extrabold text-primary-text tracking-wider">
                    RL-TDD <span className="text-primary-accent">Coder</span>
                </h1>
                <p className="text-secondary-text mt-2 max-w-2xl mx-auto">
                    AI-driven code generation using simulated Reinforcement Learning and Test-Driven Development.
                </p>
            </header>
            <main className="grid grid-cols-1 lg:grid-cols-5 gap-6 h-[calc(100vh-160px)]">
                <div className="lg:col-span-2">
                    <InputPanel
                        problemDescription={problemDescription}
                        setProblemDescription={setProblemDescription}
                        testCases={testCases}
                        handleTestCaseChange={handleTestCaseChange}
                        addTestCase={addTestCase}
                        removeTestCase={removeTestCase}
                        handleSubmit={handleSubmit}
                        isLoading={isLoading}
                    />
                </div>
                <div className="lg:col-span-3 grid grid-rows-2 gap-6">
                    <div className="row-span-1">
                        <LogPanel status={status} logMessages={logMessages} />
                    </div>
                    <div className="row-span-1">
                        <OutputPanel
                            solutionCode={solutionCode}
                            translatedCode={translatedCode}
                            complexity={complexity}
                            finalLog={finalLog}
                        />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;