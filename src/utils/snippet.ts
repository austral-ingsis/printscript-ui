import {Pagination} from "./pagination.ts";
import {FileType} from "../types/FileType.ts";

export type ComplianceEnum =
    'pending' |
    'failed' |
    'not-compliant' |
    'compliant'


// What the last runs of all the tests of a snippet say: 'none' it has no tests, 'failed' some did not pass,
// 'running' some are still running, 'pending' some were never run, 'passed' all of them passed
export type TestStatusEnum = 'none' | 'pending' | 'running' | 'passed' | 'failed'

export type CreateSnippet = {
  name: string;
  content: string;
  language: string;
  extension: string;
}

export type CreateSnippetWithLang = CreateSnippet & { language: string }

export type UpdateSnippet = {
  content: string
}

export type Snippet = CreateSnippet & {
  id: string
} & SnippetStatus

// A linting rule the snippet does not pass, and where (line and column start at 1)
export type LintViolation = {
  rule: string;
  line: number;
  column: number;
}

type SnippetStatus = {
  compliance: ComplianceEnum;
  author: string;
  // only the snippet detail carries them; the list and the creation answer just say compliant or not
  violations?: LintViolation[];
  // only the list carries it
  testStatus?: TestStatusEnum;
}
export type PaginatedSnippets = Pagination & {
  snippets: Snippet[]
}

export const getFileLanguage = (fileTypes: FileType[], fileExt?: string) => {
  return fileExt && fileTypes?.find(x => x.extension == fileExt)
}