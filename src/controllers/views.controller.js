import { servicesService, viewsService } from "../container.js";

// Controllers de vistas: piden los datos a los services y renderizan la plantilla Handlebars.

// GET /views/services  -> listado de todos los servicios
export const renderServices = async (req, res, next) => {
  try {
    const services = await servicesService.getAllServices();
    res.render("services", { title: "Servicios", services });
  } catch (error) {
    next(error);
  }
};

// GET /views/availability  -> servicios disponibles
export const renderAvailability = async (req, res, next) => {
  try {
    const services = await servicesService.getAllServices({ available: true });
    res.render("availability", { title: "Servicios disponibles", services });
  } catch (error) {
    next(error);
  }
};

// GET /views/realtimeservices  -> alta, baja y cambio de disponibilidad en tiempo real
export const renderRealtimeServices = async (req, res, next) => {
  try {
    const services = await servicesService.getAllServices();
    res.render("realtimeservices", { title: "Gestión de servicios", services });
  } catch (error) {
    next(error);
  }
};

// GET /views/bookings  -> reservas con sus servicios
export const renderBookings = async (req, res, next) => {
  try {
    const { bookings, services } = await viewsService.getBookingsData();
    res.render("bookings", { title: "Reservas", bookings, availableServices: services });
  } catch (error) {
    next(error);
  }
};
