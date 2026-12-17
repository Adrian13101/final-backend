// Repository: capa intermedia entre la lógica de negocio y la persistencia.
// El service solo conoce esta interfaz; no sabe cómo se guardan los datos.
export default class ServicesRepository {
  constructor(dao) {
    this.dao = dao;
  }

  // Lista completa (sin paginar). Filtros opcionales: { available }
  getAll(filters = {}) {
    return this.dao.getAll(filters);
  }

  // Devuelve { docs, total } para la página pedida
  findPaginated({ filters, sort, page, limit }) {
    return this.dao.findPaginated({ filters, sort, page, limit });
  }

  getById(id) {
    return this.dao.getById(id);
  }

  create(data) {
    return this.dao.create(data);
  }

  update(id, data) {
    return this.dao.update(id, data);
  }

  delete(id) {
    return this.dao.delete(id);
  }
}
