import { eventBus, EVENTS } from "../events/event-bus.js";
import { NotFoundError } from "../utils/errors.js";

// Valores predeterminados de las consultas avanzadas (el límite máximo, 100, lo controla la validación)
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const DEFAULT_SORT_BY = "price";
const DEFAULT_ORDER = "asc";

// Service: reglas de negocio. No conoce req/res ni el formato de persistencia.
// Los datos ya llegan validados (middlewares de validación / handlers de Socket.io).
export default class ServicesService {
  constructor(repository, events = eventBus) {
    this.repository = repository;
    this.events = events;
  }

  // Consulta de la API: filtros + ordenamiento + paginación.
  // Query params: page, limit, sortBy, order, category, available, search, minPrice, maxPrice.
  async getServices(query = {}) {
    const {
      page = DEFAULT_PAGE,
      limit = DEFAULT_LIMIT,
      sortBy = DEFAULT_SORT_BY,
      order = DEFAULT_ORDER,
      ...filters
    } = query;

    const sort = { [sortBy]: order === "desc" ? -1 : 1 };
    const { docs, total } = await this.repository.findPaginated({ filters, sort, page, limit });

    const totalPages = Math.ceil(total / limit);
    const hasPrevPage = page > 1 && totalPages > 0;
    const hasNextPage = page < totalPages;

    return {
      docs,
      total,
      limit,
      page,
      totalPages,
      hasPrevPage,
      hasNextPage,
      prevPage: hasPrevPage ? Math.min(page - 1, totalPages) : null,
      nextPage: hasNextPage ? page + 1 : null,
    };
  }

  // Lista completa, sin paginar (la usan las vistas y los sockets). Filtro opcional: { available: boolean }
  async getAllServices(filters = {}) {
    return this.repository.getAll(filters);
  }

  async getServiceById(sid) {
    const service = await this.repository.getById(sid);
    if (!service) throw new NotFoundError("Servicio no encontrado");
    return service;
  }

  async createService(data) {
    const created = await this.repository.create(data);
    this.events.emit(EVENTS.SERVICES_CHANGED);
    return created;
  }

  async updateService(sid, data) {
    const updated = await this.repository.update(sid, data);
    if (!updated) throw new NotFoundError("Servicio no encontrado");
    this.events.emit(EVENTS.SERVICES_CHANGED);
    return updated;
  }

  async deleteService(sid) {
    const deleted = await this.repository.delete(sid);
    if (!deleted) throw new NotFoundError("Servicio no encontrado");
    this.events.emit(EVENTS.SERVICES_CHANGED);
    return deleted;
  }
}
