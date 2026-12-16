import { Router } from "express";
import {
  getOverview,
  getTherapistById,
  listBookings,
  listTherapists,
  verifyTherapist
} from "../controllers/admin.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  listAdminBookingsSchema,
  listTherapistsSchema,
  therapistIdSchema,
  updateVerificationSchema
} from "../validators/admin.validator.js";

const router = Router();

router.use(protect, authorize("admin"));

router.get("/overview", getOverview);
router.get("/therapists", validate(listTherapistsSchema), listTherapists);
router.get("/therapists/:id", validate(therapistIdSchema), getTherapistById);
router.patch(
  "/therapists/:id/verification",
  validate(updateVerificationSchema),
  verifyTherapist
);
router.get("/bookings", validate(listAdminBookingsSchema), listBookings);

export default router;
