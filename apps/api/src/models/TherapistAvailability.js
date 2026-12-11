import mongoose from "mongoose";
import { isValidTimeZone, parseTimeToMinutes } from "../utils/timezone.js";

const therapistAvailabilitySchema = new mongoose.Schema(
  {
    therapist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TherapistProfile",
      required: true
    },
    dayOfWeek: {
      type: Number,
      required: true,
      min: [0, "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)"],
      max: [6, "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)"]
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (val) => parseTimeToMinutes(val) !== null,
        message: "startTime must be in HH:mm 24-hour format"
      }
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (val) => parseTimeToMinutes(val) !== null,
        message: "endTime must be in HH:mm 24-hour format"
      }
    },
    slotDurationMinutes: {
      type: Number,
      required: true,
      min: [15, "Slot duration must be at least 15 minutes"],
      max: [240, "Slot duration cannot exceed 240 minutes"],
      default: 60
    },
    bufferMinutes: {
      type: Number,
      required: true,
      min: [0, "Buffer minutes cannot be negative"],
      max: [120, "Buffer minutes cannot exceed 120"],
      default: 15
    },
    timezone: {
      type: String,
      required: true,
      trim: true,
      default: "UTC",
      validate: {
        validator: isValidTimeZone,
        message: "timezone must be a valid IANA timezone"
      }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: "therapist_availabilities",
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

therapistAvailabilitySchema.index({ therapist: 1, dayOfWeek: 1, isActive: 1 });

const TherapistAvailability = mongoose.model(
  "TherapistAvailability",
  therapistAvailabilitySchema
);

export default TherapistAvailability;
