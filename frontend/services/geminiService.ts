// frontend/services/geminiService.ts
import { GoogleGenAI, HarmBlockThreshold, HarmCategory } from "@google/genai";
import { Complexity, TestResult } from '../types';

// Access the API key using Vite's special import.meta.env object
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey || apiKey === "PLACEHOLDER_API_KEY") {
  throw new Error("VITE_GEMINI_API_KEY is not set correctly in your .env.local file.");
}

// Correctly instantiate the main class
const ai = new GoogleGenAI({ apiKey });
const modelName = 'gemini-2.0-flash'; // Using the model you specified

// Safety settings to prevent the API from refusing to generate code
const safetySettings = [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

export const parseTestCases = (testCasesStr: string) => {
    return testCasesStr.split('\n').filter(line => line.trim() !== '').map(line => {
        const parts = line.split('|||');
        return {
            input: parts[0]?.trim(),
            output: parts[1]?.trim()
        };
    });
};

export const generateCode = async (problemDescription: string, history: string[]): Promise<string> => {
    const historyContext = history.length > 0 ? `
---
Here are the previous attempts and why they failed. Learn from them and do not repeat these mistakes.
${history.join('\n---\n')}
---
` : '';

    const prompt = `
Problem Description:
${problemDescription}
${historyContext}
Based on the problem description and avoiding past mistakes, generate a Python function that solves the problem.
Your response MUST be only the Python code, without any markdown formatting, comments, or explanations.
`;
    
    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: { temperature: 1.0 }
    });
    
    return response.text.replace(/```python|```/g, '').trim();
};

export const verifyCode = async (code: string, testCases: string): Promise<{ allPassed: boolean, results: TestResult[], feedback: string }> => {
    const parsedTests = parseTestCases(testCases);
    const prompt = `
Python Code:
\`\`\`python
${code}
\`\`\`
Test Cases:
${parsedTests.map(t => `- Input: ${t.input}, Expected Output: ${t.output}`).join('\n')}
Evaluate the code against each test case. For each test case, what is the actual output? Does it pass? Respond with a JSON object. The 'actual' field should be the code's output as a string, and the 'passed' field must be a boolean.`;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: { responseMimeType: "application/json" }
    });

    try {
        const jsonResponse = JSON.parse(response.text);
        const results: TestResult[] = (jsonResponse.results || []).map((r: any) => ({
            testCase: r.testCase || 'Unknown',
            expected: r.expected || 'Unknown',
            actual: r.actual || 'No output',
            passed: r.passed === true
        }));
        const allPassed = results.every(r => r.passed);
        let feedback = "All tests passed!";
        if (!allPassed) {
            feedback = "Some tests failed:\n" + results.filter(r => !r.passed).map(r => `- Test: ${r.testCase}, Expected: ${r.expected}, Got: ${r.actual}`).join('\n');
        }
        return { allPassed, results, feedback };
    } catch(e) {
        console.error("Failed to parse verification JSON", e, response.text);
        throw new Error("Could not verify the code due to an invalid AI response format.");
    }
};

export const analyzeComplexity = async (code: string): Promise<Complexity> => {
    const prompt = `
Analyze the time and space complexity of the following Python code. Provide a brief explanation for your analysis.
\`\`\`python
${code}
\`\`\`
Respond with a JSON object.`;

    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: { responseMimeType: "application/json" }
    });

    try {
        return JSON.parse(response.text) as Complexity;
    } catch (e) {
        console.error("Failed to parse complexity JSON", e, response.text);
        throw new Error("Could not analyze complexity due to an invalid AI response format.");
    }
};

export const translateCode = async (code: string, targetLanguage: string): Promise<string> => {
    const prompt = `
Translate the following Python code into ${targetLanguage}. Provide only the raw ${targetLanguage} code, without any markdown formatting or explanations.
Python Code:
\`\`\`python
${code}
\`\`\`
`;
    const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: { 
            systemInstruction: `You are an expert programmer skilled in multiple languages. Your task is to translate code from Python to ${targetLanguage} accurately.`,
            temperature: 0.2 
        }
    });

    return response.text.replace(/```cpp|```c\+\+|```/g, '').trim();
};