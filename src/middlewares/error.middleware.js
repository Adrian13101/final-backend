import mongoose from "mongoose";
import { AppError } from "../utils/errors.js";

// 404 para rutas inexistentes
export const notFoundHandler = (req, res) => {
  res.status(404).json({ status: "error", message: "Ruta no encontrada" });
};

// Único lugar donde los errores se convierten en respuesta HTTP
export const errorHandler = (err, req, res, next) => {
  // Errores controlados (400, 404...) lanzados por las validaciones y los services
  if (err instanceof AppError) {
    const body = { status: "error", message: err.message };
    if (err.errors) body.errors = err.errors;
    return res.status(err.statusCode).json(body);
  }
  // JSON mal formado en el body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ status: "error", message: "JSON inválido" });
  }
  // Red de seguridad: validaciones de Mongoose que no hayan sido atajadas antes
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      status: "error",
      message: "Datos inválidos",
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }
  console.error(err);
  res.status(500).json({ status: "error", message: "Error interno del servidor" });
};
