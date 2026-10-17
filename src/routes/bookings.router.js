import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import BookingManager from "../managers/BookingManager.js";
import ServiceManager from "../managers/ServiceManager.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
const router = Router();
const bookingManager = new BookingManager(path.join(dataDir, "bookings.json"));
const serviceManager = new ServiceManager(path.join(dataDir, "services.json"));

const STATUSES = ["pending", "confirmed", "cancelled"];

// ---------- Validaciones ----------
const isPositiveInt = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

const isValidDate = (v) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};

const isValidTime = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

function validateBooking(body, { partial = false } = {}) {
  const errors = [];
  const data = body ?? {};

  const rules = {
    serviceId: [(v) => Number.isInteger(v) && v > 0, "serviceId debe ser un entero positivo"],
    customerName: [(v) => typeof v === "string" && v.trim() !== "", "customerName debe ser un string no vacío"],
    customerEmail: [
      (v) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "customerEmail debe ser un email válido",
    ],
    date: [isValidDate, "date debe tener formato YYYY-MM-DD y ser una fecha válida"],
    time: [isValidTime, "time debe tener formato HH:MM (24 hs)"],
    status: [(v) => STATUSES.includes(v), `status debe ser uno de: ${STATUSES.join(", ")}`],
  };

  for (const [field, [isValid, message]] of Object.entries(rules)) {
    const value = data[field];
    if (value === undefined) {
      // status es opcional en el POST (por defecto "pending")
      if (!partial && field !== "status") errors.push(`${field} es obligatorio`);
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
const pick = ({ serviceId, customerName, customerEmail, date, time, status } = {}) =>
  Object.fromEntries(
    Object.entries({ serviceId, customerName, customerEmail, date, time, status }).filter(
      ([, v]) => v !== undefined
    )
  );

// Reglas que dependen de otros datos: el servicio debe existir y estar disponible,
// y el horario no puede estar ocupado. Devuelve { code, message } o null si todo está bien.
async function checkBusinessRules(booking, excludeId) {
  const service = await serviceManager.getServiceById(booking.serviceId);
  if (!service) {
    return { code: 400, message: "El servicio indicado no existe" };
  }
  if (booking.status === "cancelled") return null;

  if (!service.available) {
    return { code: 400, message: "El servicio indicado no está disponible" };
  }
  const conflict = await bookingManager.findConflict(booking, excludeId);
  if (conflict) {
    return { code: 409, message: "Ya existe una reserva para ese servicio en esa fecha y hora" };
  }
  return null;
}

// Valida el :bid en todas las rutas que lo usan
router.param("bid", (req, res, next, bid) => {
  if (!isPositiveInt(bid)) {
    return res.status(400).json({ status: "error", message: "El bid debe ser un entero positivo" });
  }
  next();
});

// ---------- Endpoints ----------

// GET /api/bookings?serviceId=1&status=confirmed&date=2026-11-02
router.get("/", async (req, res, next) => {
  try {
    const { serviceId, status, date } = req.query;
    const filters = {};

    if (serviceId !== undefined) {
      if (!isPositiveInt(serviceId)) {
        return res.status(400).json({ status: "error", message: "serviceId debe ser un entero positivo" });
      }
      filters.serviceId = Number(serviceId);
    }
    if (status !== undefined) {
      if (!STATUSES.includes(status)) {
        return res
          .status(400)
          .json({ status: "error", message: `status debe ser uno de: ${STATUSES.join(", ")}` });
      }
      filters.status = status;
    }
    if (date !== undefined) {
      if (!isValidDate(date)) {
        return res.status(400).json({ status: "error", message: "date debe tener formato YYYY-MM-DD" });
      }
      filters.date = date;
    }

    const bookings = await bookingManager.getBookings(filters);
    res.status(200).json({ status: "success", payload: bookings });
  } catch (error) {
    next(error);
  }
});

// GET /api/bookings/:bid
router.get("/:bid", async (req, res, next) => {
  try {
    const booking = await bookingManager.getBookingById(req.params.bid);
    if (!booking) {
      return res.status(404).json({ status: "error", message: "Reserva no encontrada" });
    }
    res.status(200).json({ status: "success", payload: booking });
  } catch (error) {
    next(error);
  }
});

// POST /api/bookings
router.post("/", async (req, res, next) => {
  try {
    const errors = validateBooking(req.body);
    if (errors.length) {
      return res.status(400).json({ status: "error", message: "Datos inválidos", errors });
    }

    const data = { status: "pending", ...pick(req.body) };
    const problem = await checkBusinessRules(data);
    if (problem) {
      return res.status(problem.code).json({ status: "error", message: problem.message });
    }

    const created = await bookingManager.addBooking(data);
    res.status(201).json({ status: "success", payload: created });
  } catch (error) {
    next(error);
  }
});

// PUT /api/bookings/:bid
router.put("/:bid", async (req, res, next) => {
  try {
    const errors = validateBooking(req.body, { partial: true });
    if (errors.length) {
      return res.status(400).json({ status: "error", message: "Datos inválidos", errors });
    }

    const existing = await bookingManager.getBookingById(req.params.bid);
    if (!existing) {
      return res.status(404).json({ status: "error", message: "Reserva no encontrada" });
    }

    const problem = await checkBusinessRules({ ...existing, ...pick(req.body) }, existing.id);
    if (problem) {
      return res.status(problem.code).json({ status: "error", message: problem.message });
    }

    const updated = await bookingManager.updateBooking(req.params.bid, pick(req.body));
    res.status(200).json({ status: "success", payload: updated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/bookings/:bid
router.delete("/:bid", async (req, res, next) => {
  try {
    const deleted = await bookingManager.deleteBooking(req.params.bid);
    if (!deleted) {
      return res.status(404).json({ status: "error", message: "Reserva no encontrada" });
    }
    res.status(200).json({ status: "success", message: "Reserva eliminada", payload: deleted });
  } catch (error) {
    next(error);
  }
});

export default router;
