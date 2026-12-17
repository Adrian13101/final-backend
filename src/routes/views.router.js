import { Router } from "express";
import {
  renderServices,
  renderAvailability,
  renderRealtimeServices,
  renderBookings,
} from "../controllers/views.controller.js";

const router = Router();

// Se monta en /views
router.get("/services", renderServices); // listado de servicios
router.get("/availability", renderAvailability); // servicios disponibles
router.get("/bookings", renderBookings); // reservas con sus servicios
router.get("/realtimeservices", renderRealtimeServices); // gestión de servicios con Socket.io

export default router;
