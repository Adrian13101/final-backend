import { parseWith } from "../validations/parse.js";

// Middlewares reutilizables: reciben un esquema de Zod y validan una parte del request.
// Si algo es inválido, pasan un ValidationError (400) al middleware de errores.

// Valida y limpia req.body (descarta campos desconocidos, recorta textos, etc.)
export const validateBody = (schema) => (req, res, next) => {
  try {
    req.body = parseWith(schema, req.body, "Datos inválidos");
    next();
  } catch (error) {
    next(error);
  }
};

// Valida req.params (ids con formato ObjectId). Que el id tenga formato válido no implica que exista.
export const validateParams = (schema) => (req, res, next) => {
  try {
    parseWith(schema, req.params, "Parámetros de ruta inválidos");
    next();
  } catch (error) {
    next(error);
  }
};

// Valida req.query y deja los valores ya convertidos (números, booleanos) en req.validatedQuery.
// req.query queda intacto (texto original), que es lo que necesitan los links de paginación.
export const validateQuery = (schema) => (req, res, next) => {
  try {
    req.validatedQuery = parseWith(schema, req.query, "Parámetros de consulta inválidos");
    next();
  } catch (error) {
    next(error);
  }
};
