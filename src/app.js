import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { engine } from "express-handlebars";
import servicesRouter from "./routes/services.router.js";
import bookingsRouter from "./routes/bookings.router.js";
import messagesRouter from "./routes/messages.router.js";
import viewsRouter from "./routes/views.router.js";
import { notFoundHandler, errorHandler } from "./middlewares/error.middleware.js";

const STATUS_LABELS = { pending: "Pendiente", confirmed: "Confirmada", cancelled: "Cancelada", completed: "Completada" };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Handlebars: plantillas en src/views, archivos estáticos (css/js del navegador) en /public
app.engine(
  "handlebars",
  engine({
    defaultLayout: "main",
    helpers: {
      formatPrice: (value) =>
        Number(value).toLocaleString("es-AR", { style: "currency", currency: "ARS" }),
      statusLabel: (status) => STATUS_LABELS[status] ?? status,
    },
  })
);
app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// Vistas
app.get("/", (req, res) => res.redirect("/views/services"));
app.use("/views", viewsRouter);

// API REST
app.use("/api/services", servicesRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/messages", messagesRouter);

// 404 para rutas inexistentes y manejo de errores (400, 404, 500...)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
