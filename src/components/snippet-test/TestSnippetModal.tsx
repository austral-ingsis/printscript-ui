import {Box,  Divider, IconButton, Tab, Tabs, Typography} from "@mui/material";
import {ModalWrapper} from "../common/ModalWrapper.tsx";
import {SyntheticEvent, useState} from "react";
import {AddRounded} from "@mui/icons-material";
import {useGetTestCases, useGetTestResults, usePostTestCase, useRemoveTestCase} from "../../utils/queries.tsx";
import {TabPanel} from "./TabPanel.tsx";
import {queryClient} from "../../App.tsx";
import {TestResultDot} from "./TestDot.tsx";

type TestSnippetModalProps = {
    open: boolean
    onClose: () => void
    snippetId: string
}

export const TestSnippetModal = ({open, onClose, snippetId}: TestSnippetModalProps) => {
    const [value, setValue] = useState(0);

    const {data: testCases} = useGetTestCases(snippetId);
    const {data: results} = useGetTestResults(snippetId);
    const resultOf = (testId: string) => results?.find(r => r.testId === testId)
    const {mutateAsync: postTestCase} = usePostTestCase(snippetId);
    const {mutateAsync: removeTestCase} = useRemoveTestCase(snippetId, {
        onSuccess: () => queryClient.invalidateQueries(['testCases', snippetId])
    });

    const handleChange = (_: SyntheticEvent, newValue: number) => {
        setValue(newValue);
    };

    return (
        <ModalWrapper open={open} onClose={onClose}>
            <Typography variant={"h5"}>Test snippet</Typography>
            <Divider/>
            <Box mt={2} display="flex">
                <Tabs
                    orientation="vertical"
                    variant="scrollable"
                    value={value}
                    onChange={handleChange}
                    aria-label="Vertical tabs example"
                    sx={{borderRight: 1, borderColor: 'divider'}}
                >
                    {testCases?.map((testCase) => (
                        <Tab key={testCase.id} label={testCase.name} iconPosition="start"
                             icon={<TestResultDot result={resultOf(testCase.id)}/>}/>
                    ))}
                    <IconButton disableRipple onClick={() => setValue((testCases?.length ?? 0) + 1)}>
                        <AddRounded />
                    </IconButton>
                </Tabs>
                {testCases?.map((testCase, index) => (
                    <TabPanel key={testCase.id} snippetId={snippetId} index={index} value={value} test={testCase}
                              result={resultOf(testCase.id)}
                              setTestCase={(tc) => postTestCase(tc)}
                              removeTestCase={(i) => removeTestCase(i)}
                    />
                ))}
                <TabPanel snippetId={snippetId} index={(testCases?.length ?? 0) + 1} value={value}
                          setTestCase={(tc) => postTestCase(tc)}
                />
            </Box>
        </ModalWrapper>
    )
}
