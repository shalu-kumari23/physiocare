import { Router } from "express";
import {
  createAvailability,
  createBlockedDate,
  deleteAvailability,
  deleteBlockedDate,
  getAvailableSlots,
  getMyAvailability,
  getTherapistAvailability,
  listMyBlockedDates,
  updateAvailability
} from "../controllers/availability.controller.js";
import {
  listMyServices,
  listTherapistServices
} from "../controllers/service.controller.js";
import {
  getMyTherapistProfile,
  getPublicTherapist,
  listPublicTherapists,
  updateMyTherapistProfile
} from "../controllers/therapist.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  availabilityIdParamSchema,
  availableSlotsQuerySchema,
  blockedDateIdParamSchema,
  createAvailabilitySchema,
  createBlockedDateSchema,
  therapistAvailabilityParamSchema,
  updateAvailabilitySchema
} from "../validators/availability.validator.js";
import {
  listPublicTherapistsSchema,
  publicTherapistIdSchema,
  updateTherapistProfileSchema
} from "../validators/profile.validator.js";
import { therapistServicesParamSchema } from "../validators/service.validator.js";

const router = Router();

// Public verified therapist listing.
router.get("/", validate(listPublicTherapistsSchema), listPublicTherapists);

// Therapist self-management routes (registered before /:therapistId routes).
router.get("/me", protect, authorize("therapist"), getMyTherapistProfile);
router.put(
  "/me",
  protect,
  authorize("therapist"),
  validate(updateTherapistProfileSchema),
  updateMyTherapistProfile
);
router.get("/me/services", protect, authorize("therapist"), listMyServices);

router.post(
  "/me/availability",
  protect,
  authorize("therapist"),
  validate(createAvailabilitySchema),
  createAvailability
);
router.get(
  "/me/availability",
  protect,
  authorize("therapist"),
  getMyAvailability
);
router.put(
  "/me/availability/:id",
  protect,
  authorize("therapist"),
  validate(updateAvailabilitySchema),
  updateAvailability
);
router.delete(
  "/me/availability/:id",
  protect,
  authorize("therapist"),
  validate(availabilityIdParamSchema),
  deleteAvailability
);

router.post(
  "/me/blocked-dates",
  protect,
  authorize("therapist"),
  validate(createBlockedDateSchema),
  createBlockedDate
);
router.get(
  "/me/blocked-dates",
  protect,
  authorize("therapist"),
  listMyBlockedDates
);
router.delete(
  "/me/blocked-dates/:id",
  protect,
  authorize("therapist"),
  validate(blockedDateIdParamSchema),
  deleteBlockedDate
);

// Public verified-therapist discovery & scheduling routes.
router.get(
  "/:therapistId/services",
  validate(therapistServicesParamSchema),
  listTherapistServices
);
router.get(
  "/:therapistId/availability",
  validate(therapistAvailabilityParamSchema),
  getTherapistAvailability
);
router.get(
  "/:therapistId/available-slots",
  validate(availableSlotsQuerySchema),
  getAvailableSlots
);
router.get(
  "/:therapistId",
  validate(publicTherapistIdSchema),
  getPublicTherapist
);

export default router;
