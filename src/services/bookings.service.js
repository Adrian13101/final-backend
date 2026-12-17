import { eventBus, EVENTS } from "../events/event-bus.js";
import { NotFoundError } from "../utils/errors.js";

// Service de reservas: reglas de negocio. Para comprobar el servicio que se asocia usa ServicesService
// (otra regla de negocio), nunca accede directamente a la base de datos.
// Los datos ya llegan validados (middlewares de validación / handlers de Socket.io).
export default class BookingsService {
  constructor(bookingsRepository, servicesService, events = eventBus) {
    this.repository = bookingsRepository;
    this.servicesService = servicesService;
    this.events = events;
  }

  // Lista con los servicios como { service: id, quantity } (la usan las vistas)
  async getBookings() {
    return this.repository.getAll();
  }

  // Estado inicial "pending" y sin servicios (lo fija el DAO)
  async createBooking(data) {
    const created = await this.repository.create(data);
    this.events.emit(EVENTS.BOOKINGS_CHANGED);
    return created;
  }

  // La reserva se devuelve con `populate`: en services[].service viene el servicio completo, junto a su quantity
  async getBookingById(bid) {
    const booking = await this.repository.getById(bid, { populate: true });
    if (!booking) throw new NotFoundError("Reserva no encontrada");
    return booking;
  }

  // Primera vez: se agrega con quantity 1. Si ya estaba asociado: se incrementa la cantidad (sin duplicar la referencia).
  async addServiceToBooking(bid, sid) {
    // Que el id tenga formato válido no garantiza que el documento exista: se comprueban los dos
    const booking = await this.repository.getById(bid);
    if (!booking) throw new NotFoundError("Reserva no encontrada");
    await this.servicesService.getServiceById(sid); // lanza 404 si el servicio no existe

    const updated = await this.repository.addService(bid, sid); // devuelve la reserva con populate
    if (!updated) throw new NotFoundError("Reserva no encontrada");
    this.events.emit(EVENTS.BOOKINGS_CHANGED);
    return updated;
  }
}
