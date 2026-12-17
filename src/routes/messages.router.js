import { Router } from "express";
import { getMessages, getMessageById, createMessage } from "../controllers/messages.controller.js";
import { validateBody, validateParams } from "../middlewares/validate.middleware.js";
import { createMessageSchema, messageIdParamsSchema } from "../validations/messages.validation.js";

const router = Router();

router.get("/", getMessages);
router.get("/:mid", validateParams(messageIdParamsSchema), getMessageById);
router.post("/", validateBody(createMessageSchema), createMessage);

export default router;
