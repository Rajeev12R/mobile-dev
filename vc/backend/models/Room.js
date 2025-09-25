import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true },
  participants: { type: [String], default: [] },
  maxParticipants: { type: Number, default: 4 },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Room", roomSchema);
