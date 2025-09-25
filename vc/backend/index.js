import express from "express";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import mongoose from "mongoose";
import roomRoutes from "./routes/roomRoutes.js";
import socketHandler from "./socket.js";
import cors from "cors"; // Add this import

dotenv.config();

const app = express();

// Add CORS middleware - UNCOMMENT THIS
app.use(cors({
  origin: ["http://localhost:3000", "http://128.185.168.207:3000"], 
  credentials: true
}));

app.use(express.json());

// Routes
app.use("/api/rooms", roomRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { 
    origin: ["http://localhost:3000", "http://128.185.168.207:3000"], 
    methods: ["GET", "POST"] 
  },
});

// Socket.IO logic
socketHandler(io);

// Connect MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));