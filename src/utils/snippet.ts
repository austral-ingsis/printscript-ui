import {Pagination} from "./pagination.ts";
import {FileType} from "../types/FileType.ts";

export type ComplianceEnum =
    'pending' |
    'failed' |
    'not-compliant' |
    'compliant'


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
}
export type PaginatedSnippets = Pagination & {
  snippets: Snippet[]
}

export const getFileLanguage = (fileTypes: FileType[], fileExt?: string) => {
  return fileExt && fileTypes?.find(x => x.extension == fileExt)
}