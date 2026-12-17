import { Router } from "express";
import {
  createBooking,
  getBookingById,
  addServiceToBooking,
} from "../controllers/bookings.controller.js";
import { validateBody, validateParams } from "../middlewares/validate.middleware.js";
import {
  createBookingSchema,
  bookingIdParamsSchema,
  bookingServiceParamsSchema,
} from "../validations/bookings.validation.js";

const router = Router();

router.post("/", validateBody(createBookingSchema), createBooking);
router.get("/:bid", validateParams(bookingIdParamsSchema), getBookingById);
router.post("/:bid/services/:sid", validateParams(bookingServiceParamsSchema), addServiceToBooking);

export default router;
