import { Router } from "express";
import {
  createService,
  deleteService,
  getService,
  listServices,
  updateService
} from "../controllers/service.controller.js";
import { optionalAuth, protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createServiceSchema,
  listServicesQuerySchema,
  serviceIdParamSchema,
  updateServiceSchema
} from "../validators/service.validator.js";

const router = Router();

router.get("/", validate(listServicesQuerySchema), listServices);
router.get("/:id", optionalAuth, validate(serviceIdParamSchema), getService);
router.post(
  "/",
  protect,
  authorize("therapist"),
  validate(createServiceSchema),
  createService
);
router.put(
  "/:id",
  protect,
  authorize("therapist"),
  validate(updateServiceSchema),
  updateService
);
router.delete(
  "/:id",
  protect,
  authorize("therapist"),
  validate(serviceIdParamSchema),
  deleteService
);

export default router;
