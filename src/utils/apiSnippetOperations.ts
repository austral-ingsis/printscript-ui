import {FakeSnippetOperations} from "./mock/fakeSnippetOperations.ts";
import {ComplianceEnum, CreateSnippet, PaginatedSnippets, Snippet, UpdateSnippet} from "./snippet.ts";
import {PaginatedUsers} from "./users.ts";
import {FileType} from "../types/FileType.ts";
import {TestCase} from "../types/TestCase.ts";
import {TestCaseResult} from "./queries.tsx";
import {Rule} from "../types/Rule.ts";


const API_URL = import.meta.env.VITE_API_URL;
// Lo que devuelve GET /languages.
type ApiLanguage = {
    language: string;
    versions: string[];
    defaultVersion: string;
};

// El backend no informa la extensión de cada lenguaje, y la UI la usa para reconocer los archivos.
const EXTENSIONS: Record<string, string> = {printscript: "ps"};
const extensionOf = (language: string) => EXTENSIONS[language] ?? language;

// Lo que devuelve y recibe /rules en snippet-service.
type ApiRule = {
    name: string;
    enabled: boolean;
    value: string | number | null;
};

type RuleKind = "lint" | "format";

// La pantalla de reglas no tiene dónde elegir el lenguaje: por ahora configura PrintScript.
const RULES_LANGUAGE = "printscript";

// Lo que devuelve snippet-service.
type ApiSnippet = {
    id: string;
    name: string;
    description?: string;
    language: string;
    version: string;
    ownerId: string;
    lintStatus: string;
    content?: string;
};

type ApiPage = {
    content: ApiSnippet[];
    page: number;
    size: number;
    totalElements: number;
};
// Lo que devuelve GET /users de snippet-service.
type ApiUser = {
    id: string;
    email: string;
};

type ApiTestCase = {
    id: string;
    name: string;
    inputs: string[];
    expectedOutputs: string[];
};

// La UI los llama input/output; la API, inputs/expectedOutputs.
const toTestCase = (test: ApiTestCase): TestCase => ({
    id: test.id,
    name: test.name,
    input: test.inputs,
    output: test.expectedOutputs,
});

const COMPLIANCE: Record<string, ComplianceEnum> = {
    VALID: "compliant",
    INVALID: "not-compliant",
    PENDING: "pending",
    FAILED: "failed",
};

// Traduce un snippet de nuestra API a la forma que espera la UI.
const toSnippet = (snippet: ApiSnippet): Snippet => ({
    id: snippet.id,
    name: snippet.name,
    content: snippet.content ?? "",
    language: snippet.language,
    extension: extensionOf(snippet.language),
    compliance: COMPLIANCE[snippet.lintStatus] ?? "pending",
    author: snippet.ownerId,
});

// El CRUD va contra snippet-service; el resto sigue en la fake hasta hacer el paso 4.
export class ApiSnippetOperations extends FakeSnippetOperations {
    constructor(private readonly getToken: () => Promise<string>) {
        super();
    }

    private async send(path: string, init: RequestInit = {}): Promise<Response> {
        const token = await this.getToken();
        const response = await fetch(`${API_URL}${path}`, {
            ...init,
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
            },
        });
        if (!response.ok) {
            throw new Error(`${response.status}: ${await response.text()}`);
        }
        return response;
    }

    private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
        // Hay respuestas sin cuerpo (204 al borrar, 202 al guardar reglas): no son JSON.
        const text = await (await this.send(path, init)).text();
        return (text ? JSON.parse(text) : undefined) as T;
    }

    async listSnippetDescriptors(page: number, pageSize: number, snippetName?: string): Promise<PaginatedSnippets> {
        const params = new URLSearchParams({page: String(page), size: String(pageSize)});
        if (snippetName) params.set("name", snippetName);
        const result = await this.request<ApiPage>(`/snippets?${params}`);
        return {
            page: result.page,
            page_size: result.size,
            count: result.totalElements,
            snippets: result.content.map(toSnippet),
        };
    }

    async createSnippet(createSnippet: CreateSnippet): Promise<Snippet> {
        const languages = await this.request<ApiLanguage[]>("/languages");
        const language = languages.find((l) => l.language === createSnippet.language);
        const created = await this.request<ApiSnippet>("/snippets", {
            method: "POST",
            body: JSON.stringify({
                name: createSnippet.name,
                description: "",
                language: createSnippet.language,
                // La UI no tiene dónde elegir la versión: se usa la que el lenguaje marca por defecto.
                version: language?.defaultVersion,
                content: createSnippet.content,
            }),
        });
        return toSnippet(created);
    }

    async getSnippetById(id: string): Promise<Snippet | undefined> {
        return toSnippet(await this.request<ApiSnippet>(`/snippets/${id}`));
    }

    // La UI solo manda el contenido; el PUT pide todo, así que se completa con lo que ya tiene.
    async updateSnippetById(id: string, updateSnippet: UpdateSnippet): Promise<Snippet> {
        const current = await this.request<ApiSnippet>(`/snippets/${id}`);
        const updated = await this.request<ApiSnippet>(`/snippets/${id}`, {
            method: "PUT",
            body: JSON.stringify({
                name: current.name,
                description: current.description,
                language: current.language,
                version: current.version,
                content: updateSnippet.content,
            }),
        });
        return toSnippet(updated);
    }

    async deleteSnippet(id: string): Promise<string> {
        await this.request<void>(`/snippets/${id}`, {method: "DELETE"});
        return `Snippet ${id} borrado`;
    }
    // El backend no pagina usuarios (Auth0 devuelve como mucho 10): viene todo en una página.
    async getUserFriends(name: string = "", page: number = 1, pageSize: number = 10): Promise<PaginatedUsers> {
        const users = await this.request<ApiUser[]>(`/users?${new URLSearchParams({search: name})}`);
        return {
            page,
            page_size: pageSize,
            count: users.length,
            users: users.map((user) => ({id: user.id, name: user.email})),
        };
    }

    async shareSnippet(snippetId: string, userId: string): Promise<Snippet> {
        const shared = await this.request<ApiSnippet>(`/snippets/${snippetId}/share`, {
            method: "POST",
            body: JSON.stringify({userId}),
        });
        return toSnippet(shared);
    }

    async getTestCases(snippetId: string): Promise<TestCase[]> {
        const tests = await this.request<ApiTestCase[]>(`/snippets/${snippetId}/tests`);
        return tests.map(toTestCase);
    }

    // Con id es una edición; sin id, un test nuevo.
    async postTestCase(snippetId: string, testCase: Partial<TestCase>): Promise<TestCase> {
        const base = `/snippets/${snippetId}/tests`;
        const saved = await this.request<ApiTestCase>(testCase.id ? `${base}/${testCase.id}` : base, {
            method: testCase.id ? "PUT" : "POST",
            body: JSON.stringify({
                name: testCase.name,
                inputs: testCase.input ?? [],
                expectedOutputs: testCase.output ?? [],
            }),
        });
        return toTestCase(saved);
    }

    async removeTestCase(snippetId: string, id: string): Promise<string> {
        await this.request<void>(`/snippets/${snippetId}/tests/${id}`, {method: "DELETE"});
        return id;
    }

    async testSnippet(snippetId: string, testCase: Partial<TestCase>): Promise<TestCaseResult> {
        const result = await this.request<{passed: boolean}>(
            `/snippets/${snippetId}/tests/${testCase.id}/run`, {method: "POST"});
        return result.passed ? "success" : "fail";
    }

    // El backend formatea lo guardado, no el texto del editor: por eso se exige guardar antes.
    async formatSnippet(snippetId: string, content: string): Promise<string> {
        const saved = await this.request<ApiSnippet>(`/snippets/${snippetId}`);
        if (saved.content !== content) {
            const message = "Guardá los cambios antes de formatear.";
            throw new Error(`409: ${JSON.stringify({message})}`);
        }
        const response = await this.send(`/snippets/${snippetId}/download?formatted=true`);
        return response.text();
    }

    getFormatRules(): Promise<Rule[]> {
        return this.getRules("format");
    }

    getLintingRules(): Promise<Rule[]> {
        return this.getRules("lint");
    }

    modifyFormatRule(newRules: Rule[]): Promise<Rule[]> {
        return this.saveRules("format", newRules);
    }

    modifyLintingRule(newRules: Rule[]): Promise<Rule[]> {
        return this.saveRules("lint", newRules);
    }

    private async getRules(kind: RuleKind): Promise<Rule[]> {
        const rules = await this.request<ApiRule[]>(`/rules/${kind}?language=${RULES_LANGUAGE}`);
        return rules.map(({name, enabled, value}) => ({id: name, name, isActive: enabled, value}));
    }

    private async saveRules(kind: RuleKind, rules: Rule[]): Promise<Rule[]> {
        const body = rules.map(({name, isActive, value}) => ({name, enabled: isActive, value}));
        await this.request<void>(`/rules/${kind}?language=${RULES_LANGUAGE}`, {
            method: "PUT",
            body: JSON.stringify(body),
        });
        return rules;
    }

    async getFileTypes(): Promise<FileType[]> {
        const languages = await this.request<ApiLanguage[]>("/languages");
        return languages.map(({language}) => ({language, extension: extensionOf(language)}));
    }
}