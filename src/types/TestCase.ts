export type TestCase = {
    id: string;
    name: string;
    input?: string[];
    output?: string[];
};

// What the backend kept of the last run of a test; RUNNING until its result arrives
export type TestResultStatus = 'RUNNING' | 'OK' | 'FAILED' | 'ERROR'

export type TestResult = {
    testId: string;
    status: TestResultStatus;
    error: string | null;
};