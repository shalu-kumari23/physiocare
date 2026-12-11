import mongoose from "mongoose";

const emergencyContactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    relationship: {
      type: String,
      trim: true,
      maxlength: 60,
      default: ""
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: ""
    }
  },
  { _id: false }
);

const patientProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    dateOfBirth: {
      type: Date,
      default: null
    },
    gender: {
      type: String,
      enum: ["female", "male", "non_binary", "prefer_not_to_say"],
      default: undefined
    },
    address: {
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
    emergencyContact: {
      type: emergencyContactSchema,
      default: () => ({})
    },
    medicalHistory: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    }
  },
  {
    timestamps: true,
    collection: "patient_profiles",
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

const PatientProfile = mongoose.model("PatientProfile", patientProfileSchema);

export default PatientProfile;
