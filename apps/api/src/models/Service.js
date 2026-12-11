import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    therapist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TherapistProfile",
      required: true
    },
    name: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
      minlength: [2, "Service name must be at least 2 characters"],
      maxlength: [120, "Service name cannot exceed 120 characters"]
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1500, "Description cannot exceed 1500 characters"],
      default: ""
    },
    category: {
      type: String,
      required: [true, "Service category is required"],
      trim: true,
      maxlength: [80, "Category cannot exceed 80 characters"]
    },
    durationMinutes: {
      type: Number,
      required: [true, "Service duration is required"],
      min: [15, "Service duration must be at least 15 minutes"],
      max: [240, "Service duration cannot exceed 240 minutes"]
    },
    price: {
      type: Number,
      required: [true, "Service price is required"],
      min: [0, "Service price cannot be negative"],
      max: [100000, "Service price exceeds allowed limit"]
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      default: "INR"
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: "services",
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

serviceSchema.index({ therapist: 1, isActive: 1 });
serviceSchema.index({ category: 1, isActive: 1, price: 1 });

const Service = mongoose.model("Service", serviceSchema);

export default Service;
