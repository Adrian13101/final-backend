import { servicesService } from "../container.js";

// Controllers: solo manejan HTTP (req/res). La lógica vive en el service.
// Los datos ya llegaron validados por los middlewares de las rutas (src/middlewares).
// Los errores (400, 404...) los resuelve el middleware de errores.

// Arma el link a otra página conservando los demás query params (filtros, orden, limit)
const pageLink = (req, page) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string") params.set(key, value);
  }
  params.set("page", String(page));
  return `${req.baseUrl}?${params}`;
};

// GET /api/services?page=1&limit=10&sortBy=price&order=desc&category=peluquería&available=true
export const getServices = async (req, res, next) => {
  try {
    const { docs, prevPage, nextPage, ...pagination } = await servicesService.getServices(req.validatedQuery);
    res.status(200).json({
      status: "success",
      payload: docs,
      ...pagination, // total, page, limit, totalPages, hasPrevPage, hasNextPage
      prevLink: pagination.hasPrevPage ? pageLink(req, prevPage) : null,
      nextLink: pagination.hasNextPage ? pageLink(req, nextPage) : null,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/services/:sid
export const getServiceById = async (req, res, next) => {
  try {
    const service = await servicesService.getServiceById(req.params.sid);
    res.status(200).json({ status: "success", payload: service });
  } catch (error) {
    next(error);
  }
};

// POST /api/services
export const createService = async (req, res, next) => {
  try {
    const created = await servicesService.createService(req.body);
    res.status(201).json({ status: "success", payload: created });
  } catch (error) {
    next(error);
  }
};

// PUT /api/services/:sid
export const updateService = async (req, res, next) => {
  try {
    const updated = await servicesService.updateService(req.params.sid, req.body);
    res.status(200).json({ status: "success", payload: updated });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/services/:sid
export const deleteService = async (req, res, next) => {
  try {
    const deleted = await servicesService.deleteService(req.params.sid);
    res.status(200).json({ status: "success", message: "Servicio eliminado", payload: deleted });
  } catch (error) {
    next(error);
  }
};
