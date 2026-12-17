import mongoose from "mongoose";

export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled", "completed"];

// Cada servicio asociado a la reserva: referencia (ObjectId) a la colección services + cantidad.
// No se guarda una copia del servicio: se consulta con populate("services.service").
const bookingServiceSchema = new mongoose.Schema(
  {
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    quantity: { type: Number, required: true, min: 1, default: 1, validate: Number.isInteger },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    clientName: { type: String, required: true, trim: true },
    clientEmail: { type: String, required: true, trim: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // HH:mm (24 hs)
    status: { type: String, enum: BOOKING_STATUSES, default: "pending" },
    services: { type: [bookingServiceSchema], default: [] },
  },
  {
    versionKey: false,
    toJSON: {
      transform: (_doc, { _id, services, ...rest }) => ({
        id: _id.toString(),
        ...rest,
        // Sin populate: `service` es el id (string). Con populate: el servicio completo
        // (ya transformado por el toJSON de su propio schema). Si el servicio fue eliminado, queda null.
        services: services.map(({ service, quantity }) => ({
          service: service instanceof mongoose.Types.ObjectId ? service.toString() : service,
          quantity,
        })),
      }),
    },
  }
);

export default mongoose.model("Booking", bookingSchema);
