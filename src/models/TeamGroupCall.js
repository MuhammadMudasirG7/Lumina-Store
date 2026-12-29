import mongoose from "mongoose";

const GroupSignalSchema = new mongoose.Schema(
  {
    fromEmail: { type: String, required: true, lowercase: true },
    toEmail: { type: String, required: true, lowercase: true },
    type: { type: String, enum: ["offer", "answer", "candidate"], required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: true, timestamps: true }
);

const GroupParticipantSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true },
    name: { type: String, required: true },
    role: { type: String, default: "Admin" },
    avatar: { type: String, default: "" },
    lastSeen: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TeamGroupCallSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true },
    hostEmail: { type: String, required: true, lowercase: true },
    hostName: { type: String, required: true },
    callType: { type: String, enum: ["audio", "video"], default: "video" },
    status: { type: String, enum: ["active", "ended"], default: "active" },
    participants: { type: [GroupParticipantSchema], default: [] },
    signals: { type: [GroupSignalSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.TeamGroupCall ||
  mongoose.model("TeamGroupCall", TeamGroupCallSchema);
