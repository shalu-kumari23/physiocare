import mongoose from "mongoose";

export const VERIFICATION_STATUSES = [
  "pending",
  "under_review",
  "verified",
  "rejected"
];

const verificationHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: VERIFICATION_STATUSES,
      required: true
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const therapistProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    qualification: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ""
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },
    yearsOfExperience: {
      type: Number,
      min: [0, "Years of experience cannot be negative"],
      max: [70, "Years of experience seems invalid"],
      default: 0
    },
    licenseNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    clinicAddress: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    state: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    consultationFee: {
      type: Number,
      min: [0, "Consultation fee cannot be negative"],
      default: 0
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: "pending"
    },
    verificationNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    verifiedAt: {
      type: Date,
      default: null
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    verificationHistory: {
      type: [verificationHistorySchema],
      default: []
    },
    bookingSequence: {
      type: Number,
      default: 0,
      select: false
    }
  },
  {
    timestamps: true,
    collection: "therapist_profiles",
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.bookingSequence;
        return ret;
      }
    }
  }
);

therapistProfileSchema.index({ verificationStatus: 1, city: 1 });
therapistProfileSchema.index({ specialization: 1 });

const TherapistProfile = mongoose.model("TherapistProfile", therapistProfileSchema);

export default TherapistProfile;
