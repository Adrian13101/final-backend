// Repository: expone las operaciones de persistencia de reservas que necesita el negocio.
export default class BookingsRepository {
  constructor(dao) {
    this.dao = dao;
  }

  getAll() {
    return this.dao.getAll();
  }

  // { populate: true } trae los servicios completos en lugar de solo sus ids
  getById(id, options = {}) {
    return this.dao.getById(id, options);
  }

  create(data) {
    return this.dao.create(data);
  }

  addService(bookingId, serviceId) {
    return this.dao.addService(bookingId, serviceId);
  }
}
