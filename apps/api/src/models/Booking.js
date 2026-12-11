import mongoose from "mongoose";

export const BOOKING_STATUSES = [
  "requested",
  "confirmed",
  "en_route",
  "in_progress",
  "completed",
  "cancelled"
];

export const ACTIVE_BOOKING_STATUSES = [
  "requested",
  "confirmed",
  "en_route",
  "in_progress"
];

const serviceSnapshotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    category: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, required: true },
    price: { type: Number, required: true },
    currency: { type: String, required: true }
  },
  { _id: false }
);

const bookingStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    therapist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TherapistProfile",
      required: true
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true
    },
    serviceSnapshot: {
      type: serviceSnapshotSchema,
      required: true
    },
    appointmentStart: {
      type: Date,
      required: true
    },
    appointmentEnd: {
      type: Date,
      required: true
    },
    bufferMinutes: {
      type: Number,
      min: 0,
      default: 0
    },
    timezone: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "requested"
    },
    patientNotes: {
      type: String,
      trim: true,
      maxlength: [1000, "Patient notes cannot exceed 1000 characters"],
      default: ""
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, "Cancellation reason cannot exceed 500 characters"],
      default: ""
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    confirmedAt: {
      type: Date,
      default: null
    },
    enRouteAt: {
      type: Date,
      default: null
    },
    startedAt: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    },
    cancelledAt: {
      type: Date,
      default: null
    },
    statusHistory: {
      type: [bookingStatusHistorySchema],
      default: []
    }
  },
  {
    timestamps: true,
    collection: "bookings",
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

bookingSchema.index({ patient: 1, appointmentStart: -1 });
bookingSchema.index({ therapist: 1, appointmentStart: 1, appointmentEnd: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
