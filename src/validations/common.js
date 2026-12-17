import { z } from "zod";

// Mensaje de error de un campo: si falta dice "es obligatorio", si llega con otro tipo dice `invalidMessage`.
export const fieldError = (name, invalidMessage) => ({
  error: (issue) => (issue.input === undefined ? `${name} es obligatorio` : invalidMessage),
});

// Texto obligatorio, sin contar espacios en blanco
export const requiredText = (name) => {
  const message = `${name} debe ser un string no vacío`;
  return z.string(fieldError(name, message)).trim().min(1, message);
};

// Id de MongoDB (ObjectId): 24 caracteres hexadecimales. `name` es el parámetro de la URL (sid, bid, mid).
// Ojo: validar el formato no garantiza que el documento exista; eso lo comprueba el service (404).
export const objectIdParam = (name) =>
  z
    .string(fieldError(name, `${name} debe ser un id válido`))
    .regex(/^[0-9a-fA-F]{24}$/, `${name} debe ser un id válido (ObjectId de 24 caracteres hexadecimales)`);

export const emailField = (name) =>
  z
    .string(fieldError(name, `${name} debe ser un email válido`))
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, `${name} debe ser un email válido`);

// Funciones de validación reutilizables por los esquemas de Zod.
export const isValidDate = (v) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};

export const isValidTime = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
