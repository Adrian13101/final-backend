import { ValidationError } from "../utils/errors.js";

// Valida `data` con un esquema de Zod. Si es válido devuelve los datos ya limpios
// (campos desconocidos descartados, textos sin espacios sobrantes, números convertidos).
// Si no, lanza un ValidationError (400) con la lista de problemas.
// Lo usan los middlewares de validación (API REST) y los handlers de Socket.io.
export function parseWith(schema, data, message = "Datos inválidos") {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    const errors = [...new Set(result.error.issues.map((issue) => issue.message))];
    throw new ValidationError(message, errors);
  }
  return result.data;
}
