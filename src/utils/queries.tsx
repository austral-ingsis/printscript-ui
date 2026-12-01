import {useMutation, UseMutationResult, useQuery, useQueryClient} from 'react-query';
import {CreateSnippet, PaginatedSnippets, Snippet, UpdateSnippet} from './snippet.ts';
import {SnippetOperations} from "./snippetOperations.ts";
import {PaginatedUsers} from "./users.ts";
import {SnippetServiceOperations} from "./snippetServiceOperations.ts";
import {TestCase, TestResult} from "../types/TestCase.ts";
import {FileType} from "../types/FileType.ts";
import {Rule} from "../types/Rule.ts";
import {useAuth0} from "@auth0/auth0-react";


export const useSnippetsOperations = () => {
  const {getAccessTokenSilently} = useAuth0()

  const snippetOperations: SnippetOperations = new SnippetServiceOperations(getAccessTokenSilently)

  return snippetOperations
}

export const useGetSnippets = (page: number = 0, pageSize: number = 10, snippetName?: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<PaginatedSnippets, Error>(['listSnippets', page,pageSize,snippetName], () => snippetOperations.listSnippetDescriptors(page, pageSize,snippetName), {
    // lint and the tests run async after create/save: keep polling until nothing listed is pending or running
    refetchInterval: (data) =>
        data?.snippets.some(s => s.compliance === 'pending' || s.testStatus === 'running') ? 2000 : false,
  });
};

export const useGetSnippetById = (id: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Snippet | undefined, Error>(['snippet', id], () => snippetOperations.getSnippetById(id), {
    enabled: !!id, // This query will not execute until the id is provided
    // linting runs asynchronously after every save: keep asking until its result (and its violations) is there
    refetchInterval: (data) => data?.compliance === 'pending' ? 3000 : false,
  });
};

export const useCreateSnippet = ({onSuccess}: {onSuccess: () => void}): UseMutationResult<Snippet, Error, CreateSnippet> => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Snippet, Error, CreateSnippet>(createSnippet => snippetOperations.createSnippet(createSnippet), {onSuccess});
};

export const useUpdateSnippetById = ({onSuccess}: {onSuccess: () => void}): UseMutationResult<Snippet, Error, {
  id: string;
  updateSnippet: UpdateSnippet
}> => {
  const snippetOperations = useSnippetsOperations()
  const queryClient = useQueryClient()

  return useMutation<Snippet, Error, { id: string; updateSnippet: UpdateSnippet }>(
      ({id, updateSnippet}) => snippetOperations.updateSnippetById(id, updateSnippet),{
        onSuccess: (_, {id}) => {
          // saving re-lints the snippet, so the list's compliance is stale
          queryClient.invalidateQueries('listSnippets')
          // and the backend runs its tests again, so the results the test modal holds are stale too
          queryClient.invalidateQueries(['testResults', id])
          return onSuccess()
        },
    }
  );
};

export const useGetUsers = (name: string = "", page: number = 0, pageSize: number = 10) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<PaginatedUsers, Error>(['users',name,page,pageSize], () => snippetOperations.getUserFriends(name,page, pageSize));
};

export const useShareSnippet = () => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Snippet, Error, { snippetId: string; userId: string }>(
      ({snippetId, userId}) => snippetOperations.shareSnippet(snippetId, userId)
  );
};


export const useGetTestCases = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<TestCase[] | undefined, Error>(['testCases', snippetId], () => snippetOperations.getTestCases(snippetId), {});
};


export const usePostTestCase = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()
  const queryClient = useQueryClient()

  return useMutation<TestCase, Error, Partial<TestCase>>(
      (tc) => snippetOperations.postTestCase(snippetId, tc),
      {
        onSuccess: () => {
          // a new or edited test has no result yet, which changes what the list says about the snippet
          queryClient.invalidateQueries('listSnippets')
          queryClient.invalidateQueries(['testResults', snippetId])
          return queryClient.invalidateQueries(['testCases', snippetId])
        }
      }
  );
};


export const useRemoveTestCase = (snippetId: string, {onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()
  const queryClient = useQueryClient()

  return useMutation<string, Error, string>(
      ['removeTestCase'],
      (id) => snippetOperations.removeTestCase(snippetId, id),
      {
        onSuccess: () => {
          queryClient.invalidateQueries('listSnippets')
          queryClient.invalidateQueries(['testResults', snippetId])
          return onSuccess()
        },
      }
  );
};

export type TestCaseResult = "success" | "fail"

export const useTestSnippet = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()
  const queryClient = useQueryClient()

  return useMutation<TestCaseResult, Error, Partial<TestCase>>(
      (tc) => snippetOperations.testSnippet(snippetId, tc),
      {
        // a run covers all the tests of the snippet: show what the backend kept, here and in the list
        onSettled: () => {
          queryClient.invalidateQueries('listSnippets')
          return queryClient.invalidateQueries(['testResults', snippetId])
        }
      }
  )
}

// The last result of each test of the snippet. The backend keeps them, so they are there when the modal is reopened
// and also after the automatic run that follows every save.
export const useGetTestResults = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<TestResult[], Error>(['testResults', snippetId], () => snippetOperations.getTestResults(snippetId), {
    // a run is asynchronous: keep asking while some test is still running
    refetchInterval: (data) => data?.some(r => r.status === 'RUNNING') ? 2000 : false,
  })
}



export const useGetFormatRules = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Rule[], Error>('formatRules', () => snippetOperations.getFormatRules());
}

export const useModifyFormatRules = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Rule[], Error, Rule[]>(
      rule => snippetOperations.modifyFormatRule(rule),
      {onSuccess}
  );
}


export const useGetLintingRules = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Rule[], Error>('lintingRules', () => snippetOperations.getLintingRules());
}


export const useModifyLintingRules = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Rule[], Error, Rule[]>(
      rule => snippetOperations.modifyLintingRule(rule),
      {onSuccess}
  );
}

export const useFormatSnippet = () => {
  const snippetOperations = useSnippetsOperations()
  const queryClient = useQueryClient()

  return useMutation<string, Error, {snippetId: string; content: string}>(
      ({snippetId, content}) => snippetOperations.formatSnippet(snippetId, content),
      {
        onSuccess: (_, {snippetId}) => {
          // formatting first saves the unsaved edits, which runs the tests again
          queryClient.invalidateQueries(['testResults', snippetId])
          return queryClient.invalidateQueries('listSnippets')
        }
      }
  );
}

export const useDeleteSnippet = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, string>(
      id => snippetOperations.deleteSnippet(id),
      {
        onSuccess,
      }
  );
}


export const useGetFileTypes = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<FileType[], Error>('fileTypes', () => snippetOperations.getFileTypes());
}