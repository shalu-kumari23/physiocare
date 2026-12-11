import { Router } from "express";
import {
  getMyPatientProfile,
  updateMyPatientProfile
} from "../controllers/patient.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { updatePatientProfileSchema } from "../validators/profile.validator.js";

const router = Router();

router.use(protect, authorize("patient"));

router.get("/me", getMyPatientProfile);
router.put("/me", validate(updatePatientProfileSchema), updateMyPatientProfile);

export default router;
