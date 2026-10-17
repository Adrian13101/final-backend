import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import ServiceManager from "../managers/ServiceManager.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();
const manager = new ServiceManager(path.join(__dirname, "..", "data", "services.json"));

// ---------- Validaciones ----------
const isPositiveInt = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

function validateService(body, { partial = false } = {}) {
  const errors = [];
  const data = body ?? {};

  const rules = {
    name: [(v) => typeof v === "string" && v.trim() !== "", "name debe ser un string no vacío"],
    description: [(v) => typeof v === "string" && v.trim() !== "", "description debe ser un string no vacío"],
    duration: [(v) => Number.isInteger(v) && v > 0, "duration debe ser un entero positivo (minutos)"],
    price: [(v) => typeof v === "number" && v >= 0, "price debe ser un número mayor o igual a 0"],
    category: [(v) => typeof v === "string" && v.trim() !== "", "category debe ser un string no vacío"],
    available: [(v) => typeof v === "boolean", "available debe ser true o false"],
  };

  for (const [field, [isValid, message]] of Object.entries(rules)) {
    const value = data[field];
    if (value === undefined) {
      if (!partial) errors.push(`${field} es obligatorio`);
    } else if (!isValid(value)) {
      errors.push(message);
    }
  }

  if (partial && Object.keys(data).length === 0) {
    errors.push("el body no puede estar vacío");
  }
  return errors;
}

// Solo deja pasar los campos permitidos (ignora id y cualquier otro campo)
const pick = ({ name, description, duration, price, category, available } = {}) =>
  Object.fromEntries(
    Object.entries({ name, description, duration, price, category, available }).filter(
      ([, v]) => v !== undefined
    )
  );

// Valida el :sid en todas las rutas que lo usan
router.param("sid", (req, res, next, sid) => {
  if (!isPositiveInt(sid)) {
    return res.status(400).json({ status: "error", message: "El sid debe ser un entero positivo" });
  }
  next();
});

// ---------- Endpoints ----------

// GET /api/services?category=peluquería&available=true
router.get("/", async (req, res, next) => {
  try {
    const { category, available } = req.query;
    const filters = {};

    if (category !== undefined) {
      if (typeof category !== "string" || category.trim() === "") {
        return res.status(400).json({ status: "error", message: "category debe ser un texto" });
      }
      filters.category = category.trim();
    }

    if (available !== undefined) {
      if (available !== "true" && available !== "false") {
        return res.status(400).json({ status: "error", message: "available debe ser true o false" });
      }
      filters.available = available === "true";
    }

    const services = await manager.getServices(filters);
    res.status(200).json({ status: "success", payload: services });
  } catch (error) {
    next(error);
  }
});

// GET /api/services/:sid
router.get("/:sid", async (req, res, next) => {
  try {
    const service = await manager.getServiceById(req.params.sid);
    if (!service) {
      return res.status(404).json({ status: "error", message: "Servicio no encontrado" });
    }
    res.status(200).json({ status: "success", payload: service });
  } catch (error) {
    next(error);
  }
});

// POST /api/services
router.post("/", async (req, res, next) => {
  try {
    const errors = validateService(req.body);
    if (errors.length) {
      return res.status(400).json({ status: "error", message: "Datos inválidos", errors });
    }
    const created = await manager.addService(pick(req.body));
    res.status(201).json({ status: "success", payload: created });
  } catch (error) {
    next(error);
  }
});

// PUT /api/services/:sid
router.put("/:sid", async (req, res, next) => {
  try {
    const errors = validateService(req.body, { partial: true });
    if (errors.length) {
      return res.status(400).json({ status: "error", message: "Datos inválidos", errors });
    }
    const updated = await manager.updateService(req.params.sid, pick(req.body));
    if (!updated) {
      return res.status(404).json({ status: "error", message: "Servicio no encontrado" });
    }
    res.status(200).json({ status: "success", payload: updated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/services/:sid
router.delete("/:sid", async (req, res, next) => {
  try {
    const deleted = await manager.deleteService(req.params.sid);
    if (!deleted) {
      return res.status(404).json({ status: "error", message: "Servicio no encontrado" });
    }
    res.status(200).json({ status: "success", message: "Servicio eliminado", payload: deleted });
  } catch (error) {
    next(error);
  }
});

export default router;
