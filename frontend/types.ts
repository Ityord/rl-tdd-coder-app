
export interface TestCaseInput {
  id: string;
  input: string;
  output: string;
}

export enum Status {
  Idle = 'Idle',
  Running = 'Running',
  Success = 'Success',
  Error = 'Error',
}

export interface Complexity {
  timeComplexity: string;
  spaceComplexity: string;
  explanation: string;
}

export interface TestResult {
    testCase: string;
    expected: string;
    actual: string;
    passed: boolean;
}
