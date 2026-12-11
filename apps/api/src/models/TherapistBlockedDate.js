import mongoose from "mongoose";

const therapistBlockedDateSchema = new mongoose.Schema(
  {
    therapist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TherapistProfile",
      required: true
    },
    startDateTime: {
      type: Date,
      required: true
    },
    endDateTime: {
      type: Date,
      required: true
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [300, "Reason cannot exceed 300 characters"],
      default: ""
    }
  },
  {
    timestamps: true,
    collection: "therapist_blocked_dates",
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

therapistBlockedDateSchema.index({ therapist: 1, startDateTime: 1, endDateTime: 1 });

const TherapistBlockedDate = mongoose.model(
  "TherapistBlockedDate",
  therapistBlockedDateSchema
);

export default TherapistBlockedDate;
