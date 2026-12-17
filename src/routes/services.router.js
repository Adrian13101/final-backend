import { Router } from "express";
import {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} from "../controllers/services.controller.js";
import { validateBody, validateParams, validateQuery } from "../middlewares/validate.middleware.js";
import {
  createServiceSchema,
  updateServiceSchema,
  listServicesQuerySchema,
  serviceIdParamsSchema,
} from "../validations/services.validation.js";

const router = Router();

router.get("/", validateQuery(listServicesQuerySchema), getServices);
router.get("/:sid", validateParams(serviceIdParamsSchema), getServiceById);
router.post("/", validateBody(createServiceSchema), createService);
router.put("/:sid", validateParams(serviceIdParamsSchema), validateBody(updateServiceSchema), updateService);
router.delete("/:sid", validateParams(serviceIdParamsSchema), deleteService);

export default router;
