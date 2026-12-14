// ApiSnippetOperations lanza "<status>: <cuerpo>". Esto lo convierte en un mensaje para el usuario.
export const errorMessage = (error: unknown): string => {
    const text = error instanceof Error ? error.message : String(error);
    const separator = text.indexOf(": ");
    const status = text.slice(0, separator);
    const body = text.slice(separator + 2);

    if (status === "401") return "Tu sesión venció. Volvé a iniciar sesión.";
    if (status === "403") return "No tenés permiso para hacer esto.";
    try {
        const data = JSON.parse(body);
        if (data.errors) {
            return data.errors
                .map((e: {message: string; line: number; column: number}) =>
                    `Línea ${e.line}, columna ${e.column}: ${e.message}`)
                .join(" | ");
        }
        if (data.message) return data.message;
    } catch {
        // El cuerpo no es JSON: se muestra el mensaje genérico.
    }
    return "No se pudo completar la operación.";
};