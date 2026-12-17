import { Booking } from "../models/index.js";

// DAO: único lugar que sabe CÓMO se guardan las reservas (ahora, MongoDB con Mongoose).
export default class BookingsDAO {
  constructor(model = Booking) {
    this.model = model;
  }

  async getAll() {
    const docs = await this.model.find().sort({ date: 1, time: 1, _id: 1 });
    return docs.map((d) => d.toJSON());
  }

  // Con { populate: true }, `services.service` trae cada servicio completo (relación con la colección services).
  // Sin populate, `services.service` es solo el id. Se usa solo para leer: no cambia lo que está guardado.
  async getById(id, { populate = false } = {}) {
    const query = this.model.findById(id);
    if (populate) query.populate("services.service");
    const doc = await query;
    return doc ? doc.toJSON() : null;
  }

  // Toda reserva nace "pending" y sin servicios; los servicios se asocian después con addService.
  async create(data) {
    const { clientName, clientEmail, date, time } = data;
    const doc = await this.model.create({ clientName, clientEmail, date, time, status: "pending", services: [] });
    return doc.toJSON();
  }

  // Asocia un servicio a la reserva sin duplicar la referencia:
  //  - si ya está asociado, incrementa su cantidad en 1;
  //  - si no, lo agrega con { service, quantity: 1 }.
  // Cada paso es una única operación atómica de MongoDB. Devuelve la reserva actualizada (con populate) o null.
  async addService(bookingId, serviceId) {
    const increment = () =>
      this.model.updateOne(
        { _id: bookingId, "services.service": serviceId },
        { $inc: { "services.$.quantity": 1 } }
      );

    let result = await increment();

    if (result.matchedCount === 0) {
      // Todavía no está asociado: se agrega solo si sigue sin estarlo
      result = await this.model.updateOne(
        { _id: bookingId, "services.service": { $ne: serviceId } },
        { $push: { services: { service: serviceId, quantity: 1 } } }
      );
      // Si tampoco coincidió, otro pedido simultáneo lo agregó en el medio: se incrementa su cantidad
      if (result.matchedCount === 0) result = await increment();
    }

    if (result.matchedCount === 0) return null; // la reserva no existe
    return this.getById(bookingId, { populate: true });
  }
}
