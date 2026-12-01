import {Box, Tooltip, Typography} from "@mui/material";
import {TestResult} from "../../types/TestCase.ts";
import {TestStatusEnum} from "../../utils/snippet.ts";

type DotState = 'passed' | 'failed' | 'unknown'

const COLORS: Record<DotState, string> = {
    passed: 'success.main',
    failed: 'error.main',
    unknown: 'grey.400',
}

const Dot = ({state, label, size}: { state: DotState, label: string, size: number }) => (
    <Tooltip title={label}>
        <Box component="span" role="img" aria-label={label} data-testid={`test-dot-${state}`}
             sx={{
                 display: 'inline-block',
                 flexShrink: 0,
                 width: size,
                 height: size,
                 borderRadius: '50%',
                 bgcolor: COLORS[state],
             }}/>
    </Tooltip>
)

// The dot of one test: green if its last run passed, red if it failed, grey if it is running or was never run.
export const TestResultDot = ({result}: { result?: TestResult }) => {
    if (result?.status === 'OK') return <Dot state="passed" label="Passed" size={12}/>
    if (result?.status === 'FAILED') return <Dot state="failed" label="Failed" size={12}/>
    if (result?.status === 'ERROR') return <Dot state="failed" label={result.error ?? "Could not run"} size={12}/>
    return <Dot state="unknown" label={result ? "Running..." : "Not run yet"} size={12}/>
}

const SNIPPET_DOTS: Record<Exclude<TestStatusEnum, 'none'>, { state: DotState, label: string }> = {
    passed: {state: 'passed', label: "All tests passed"},
    failed: {state: 'failed', label: "Not all tests passed"},
    running: {state: 'unknown', label: "Running tests..."},
    pending: {state: 'unknown', label: "Some tests have not been run yet"},
}

// The bigger dot of a snippet in the list: green if all its tests passed, red if not all of them did.
export const SnippetTestsDot = ({status}: { status?: TestStatusEnum }) => {
    if (!status || status === 'none') {
        return (
            <Tooltip title="This snippet has no tests">
                <Typography component="span" color="text.disabled">-</Typography>
            </Tooltip>
        )
    }
    return <Dot {...SNIPPET_DOTS[status]} size={22}/>
}
