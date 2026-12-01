import {useEffect, useState} from "react";
import {TestCase, TestResult} from "../../types/TestCase.ts";
import {Autocomplete, Box, Button, Chip, TextField, Typography} from "@mui/material";
import {BugReport, Delete, Save} from "@mui/icons-material";
import {useTestSnippet} from "../../utils/queries.tsx";

type TabPanelProps = {
    index: number;
    value: number;
    snippetId: string;
    test?: TestCase;
    result?: TestResult;
    setTestCase: (test: Partial<TestCase>) => Promise<TestCase | void>;
    removeTestCase?: (testIndex: string) => void;
}

export const TabPanel = ({value, index, snippetId, test: initialTest, result, setTestCase, removeTestCase}: TabPanelProps) => {
    const [testData, setTestData] = useState<Partial<TestCase> | undefined>(initialTest);

    // an edit replaces the test with a new id, so follow the prop
    useEffect(() => {
        if (initialTest) setTestData(initialTest)
    }, [initialTest])

    const {mutateAsync: testSnippet, isLoading: isTesting} = useTestSnippet(snippetId);


    return (
        <div
            role="tabpanel"
            hidden={value !== index}
            id={`vertical-tabpanel-${index}`}
            aria-labelledby={`vertical-tab-${index}`}
            style={{width: '100%', height: '100%'}}
        >
            {value === index && (
                <Box sx={{px: 3}} display="flex" flexDirection="column" gap={2}>
                    <Box display="flex" flexDirection="column" gap={1}>
                        <Typography fontWeight="bold">Name</Typography>
                        <TextField size="small" value={testData?.name}
                                   onChange={(e) => setTestData({...testData, name: e.target.value})}/>
                    </Box>
                    <Box display="flex" flexDirection="column" gap={1}>
                        <Typography fontWeight="bold">Input</Typography>
                        <Autocomplete
                            multiple
                            size="small"
                            id="tags-filled"
                            freeSolo
                            value={testData?.input ?? []}
                            onChange={(_, value) => setTestData({...testData, input: value})}
                            renderTags={(value: readonly string[], getTagProps) =>
                                value.map((option: string, index: number) => (
                                    <Chip variant="outlined" label={option} {...getTagProps({index})} />
                                ))
                            }
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                />
                            )}
                            options={[]}
                        />
                    </Box>
                    <Box display="flex" flexDirection="column" gap={1}>
                        <Typography fontWeight="bold">Output</Typography>
                        <Autocomplete
                            multiple
                            size="small"
                            id="tags-filled"
                            freeSolo
                            value={testData?.output ?? []}
                            onChange={(_, value) => setTestData({...testData, output: value})}
                            renderTags={(value: readonly string[], getTagProps) =>
                                value.map((option: string, index: number) => (
                                    <Chip variant="outlined" label={option} {...getTagProps({index})} />
                                ))
                            }
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                />
                            )}
                            options={[]}
                        />
                    </Box>
                    <Box display="flex" flexDirection="row" gap={1}>
                        {
                            (testData?.id && removeTestCase) && (
                            <Button onClick={() => removeTestCase(testData?.id ?? "")} variant={"outlined"} color={"error"}
                                    startIcon={<Delete/>}>
                                Remove
                            </Button>)
                        }
                        <Button disabled={!testData?.name} onClick={async () => {
                            const saved = await setTestCase(testData ?? {})
                            if (saved) setTestData(saved)
                        }} variant={"outlined"} startIcon={<Save/>}>
                            Save
                        </Button>
                        <Button onClick={() => testSnippet(testData ?? {})} variant={"contained"} startIcon={<BugReport/>}
                                disabled={isTesting} disableElevation>
                            Test
                        </Button>
                        {/* what the backend kept of the last run, so it is still here after closing the modal */}
                        {(isTesting || result?.status === 'RUNNING') && <Chip label="Running..."/>}
                        {!isTesting && result?.status === 'OK' && <Chip label="Pass" color="success"/>}
                        {!isTesting && result?.status === 'FAILED' && <Chip label="Fail" color="error"/>}
                        {!isTesting && result?.status === 'ERROR' && <Chip label="Error" color="error"/>}
                    </Box>
                </Box>
            )}
        </div>
    );
}