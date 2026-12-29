import mongoose from "mongoose";

const TeamMessageSchema = new mongoose.Schema(
  {
    senderEmail: { type: String, required: true, lowercase: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, default: "Admin" },
    senderAvatar: { type: String, default: "" },
    recipientEmail: { type: String, required: true, lowercase: true },
    text: { type: String, default: "" },
    audioUrl: { type: String, default: "" },
    audioDuration: { type: Number, default: 0 },
    isWarning: { type: Boolean, default: false },
    deliveredTo: { type: [String], default: [] },
    readBy: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.TeamMessage ||
  mongoose.model("TeamMessage", TeamMessageSchema);
