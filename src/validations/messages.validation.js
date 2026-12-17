import { z } from "zod";
import { emailField, objectIdParam, requiredText } from "./common.js";

export const messageIdParamsSchema = z.object({ mid: objectIdParam("mid") });

export const createMessageSchema = z.object(
  {
    customerEmail: emailField("customerEmail"),
    message: requiredText("message"),
  },
  { error: "El body debe ser un objeto JSON" }
);
