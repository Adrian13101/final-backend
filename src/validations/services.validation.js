import { z } from "zod";
import { fieldError, objectIdParam, requiredText } from "./common.js";

export const SORT_FIELDS = ["price", "duration"];
export const MAX_LIMIT = 100;

const durationMessage = "duration debe ser un entero positivo (minutos)";
const priceMessage = "price debe ser un número mayor o igual a 0";

const serviceShape = {
  name: requiredText("name"),
  description: requiredText("description"),
  duration: z.number(fieldError("duration", durationMessage)).int(durationMessage).positive(durationMessage),
  price: z.number(fieldError("price", priceMessage)).min(0, priceMessage),
  category: requiredText("category"),
  available: z.boolean(fieldError("available", "available debe ser true o false")),
};

// ---------- Parámetros de ruta ----------
export const serviceIdParamsSchema = z.object({ sid: objectIdParam("sid") });

// ---------- POST /api/services ----------
// Todos los campos son obligatorios. Los campos desconocidos (id, etc.) se descartan:
// el id lo genera siempre MongoDB.
export const createServiceSchema = z.object(serviceShape, { error: "El body debe ser un objeto JSON" });

// ---------- PUT /api/services/:sid ----------
// Modificación parcial: cualquier campo es opcional, pero tiene que haber al menos uno.
// Es estricto: si llega un campo que no se puede modificar (por ejemplo `id`) se responde 400.
export const updateServiceSchema = z
  .strictObject(serviceShape, {
    error: (issue) =>
      issue.code === "unrecognized_keys"
        ? `No se pueden modificar estos campos: ${issue.keys.join(", ")}`
        : "El body debe ser un objeto JSON",
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: "el body no puede estar vacío" });

// ---------- GET /api/services (query params) ----------
// Los query params llegan siempre como texto: se validan y se convierten acá.
const intParam = (message) => z.string({ error: message }).regex(/^\d+$/, message).transform(Number);
const numberParam = (message) => z.string({ error: message }).regex(/^\d+(\.\d+)?$/, message).transform(Number);
const textParam = (message) => z.string({ error: message }).trim().min(1, message);

const pageMessage = "page debe ser un entero mayor o igual a 1";
const limitMessage = `limit debe ser un entero entre 1 y ${MAX_LIMIT}`;
const minPriceMessage = "minPrice debe ser un número mayor o igual a 0";
const maxPriceMessage = "maxPrice debe ser un número mayor o igual a 0";

export const listServicesQuerySchema = z
  .object({
    // paginación
    page: intParam(pageMessage).pipe(z.number().min(1, pageMessage)).optional(),
    limit: intParam(limitMessage).pipe(z.number().min(1, limitMessage).max(MAX_LIMIT, limitMessage)).optional(),
    // ordenamiento
    sortBy: z.enum(SORT_FIELDS, { error: `sortBy debe ser uno de: ${SORT_FIELDS.join(", ")}` }).optional(),
    order: z.enum(["asc", "desc"], { error: "order debe ser asc o desc" }).optional(),
    // filtros
    category: textParam("category debe ser un texto").optional(),
    available: z
      .enum(["true", "false"], { error: "available debe ser true o false" })
      .transform((v) => v === "true")
      .optional(),
    // filtros complementarios (no son obligatorios en la consigna)
    search: textParam("search debe ser un texto").optional(),
    minPrice: numberParam(minPriceMessage).optional(),
    maxPrice: numberParam(maxPriceMessage).optional(),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: "minPrice no puede ser mayor que maxPrice",
  });
