import Room from "../models/Room.js";
import { v4 as uuidv4 } from "uuid";

export const createRoom = async (req, res) => {
    try {
    const roomId = uuidv4().replace(/-/g, "").slice(0, 8);
    const room = new Room({ roomId });
    await room.save();
    res.status(201).json({ roomId });
    } catch (error) {
        res.status(500).json({ error: error.message }); 
    }
}

export const getRoom = async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId });
    if (!room) return res.status(404).json({ error: "Room not found" });
    res.json(room);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};