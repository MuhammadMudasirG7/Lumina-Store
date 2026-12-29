import mongoose from "mongoose";

const TeamCallSignalSchema = new mongoose.Schema(
  {
    callId: { type: String, required: true, unique: true },
    callerEmail: { type: String, required: true, lowercase: true },
    callerName: { type: String, required: true },
    calleeEmail: { type: String, required: true, lowercase: true },
    calleeName: { type: String, required: true },
    callType: { type: String, enum: ["audio", "video"], default: "audio" },
    status: {
      type: String,
      enum: ["ringing", "connected", "ended", "declined"],
      default: "ringing",
    },
    offer: { type: mongoose.Schema.Types.Mixed, default: null },
    answer: { type: mongoose.Schema.Types.Mixed, default: null },
    callerCandidates: { type: [mongoose.Schema.Types.Mixed], default: [] },
    calleeCandidates: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.TeamCallSignal ||
  mongoose.model("TeamCallSignal", TeamCallSignalSchema);
