import { Router } from "express";
import {
  cancelBooking,
  confirmBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  updateBookingStatus
} from "../controllers/booking.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  bookingIdParamSchema,
  cancelBookingSchema,
  confirmBookingSchema,
  createBookingSchema,
  listMyBookingsQuerySchema,
  updateBookingStatusSchema
} from "../validators/booking.validator.js";

const router = Router();

router.use(protect);

router.post("/", authorize("patient"), validate(createBookingSchema), createBooking);
router.get(
  "/my",
  authorize("patient", "therapist"),
  validate(listMyBookingsQuerySchema),
  getMyBookings
);
router.get(
  "/:id",
  authorize("patient", "therapist", "admin"),
  validate(bookingIdParamSchema),
  getBookingById
);
router.patch(
  "/:id/cancel",
  authorize("patient", "therapist", "admin"),
  validate(cancelBookingSchema),
  cancelBooking
);
router.patch(
  "/:id/confirm",
  authorize("therapist"),
  validate(confirmBookingSchema),
  confirmBooking
);
router.patch(
  "/:id/status",
  authorize("therapist"),
  validate(updateBookingStatusSchema),
  updateBookingStatus
);

export default router;
