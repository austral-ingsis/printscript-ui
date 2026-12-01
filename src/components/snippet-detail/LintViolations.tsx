import {Alert, AlertTitle, Box} from "@mui/material";
import {LintViolation} from "../../utils/snippet.ts";

type LintViolationsProps = {
  violations?: LintViolation[]
  // the editor has changes that are not saved yet, so the positions may not match what is on screen
  hasUnsavedChanges?: boolean
}

// The linting rules the saved snippet does not pass; renders nothing when there are none.
export const LintViolations = ({violations = [], hasUnsavedChanges = false}: LintViolationsProps) => {
  if (violations.length === 0) return null

  return (
      <Alert severity="warning" sx={{mb: 2}}>
        <AlertTitle>
          {violations.length === 1 ? "Linting rule not passed" : `${violations.length} linting rules not passed`}
        </AlertTitle>
        <Box component="ul" sx={{m: 0, pl: 2}}>
          {violations.map((violation, index) => (
              <li key={`${violation.line}:${violation.column}:${index}`}>
                Line {violation.line}, column {violation.column}: {violation.rule}
              </li>
          ))}
        </Box>
        {hasUnsavedChanges && <Box mt={1}>These refer to the saved version; save your changes to check them again.</Box>}
      </Alert>
  )
}
