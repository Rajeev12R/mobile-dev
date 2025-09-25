import Room from "./models/Room.js";

export default (io) => {
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join room event
    socket.on("join-room", async ({ roomId }) => {
      try {
        // Input validation
        if (!roomId || typeof roomId !== 'string') {
          socket.emit("error", "Invalid room ID");
          return;
        }

        // Find room
        const room = await Room.findOne({ roomId });
        if (!room) {
          socket.emit("error", "Room not found");
          return;
        }

        // Check if user is already in the room
        if (room.participants.includes(socket.id)) {
          socket.emit("error", "Already joined this room");
          return;
        }

        // Check if room is full
        if (room.participants.length >= room.maxParticipants) {
          socket.emit("error", "Room is full");
          return;
        }

        // Add user to room
        room.participants.push(socket.id);
        await room.save();

        // Join socket room
        socket.join(roomId);
        
        // Notify others in the room
        socket.to(roomId).emit("user-joined", { 
          userId: socket.id,
          participantsCount: room.participants.length
        });

        // Send current participants to the new user (excluding themselves)
        const otherParticipants = room.participants.filter(id => id !== socket.id);
        socket.emit("all-users", { 
          participants: otherParticipants,
          roomId: roomId
        });

        console.log(`User ${socket.id} joined room ${roomId}`);

      } catch (error) {
        console.error("Error joining room:", error);
        socket.emit("error", "Internal server error");
      }
    });

    // WebRTC signaling events
    socket.on("offer", ({ target, sdp, roomId }) => {
      // Validate target and room membership
      if (!target || !roomId) {
        socket.emit("error", "Invalid offer data");
        return;
      }
      
      // Verify sender is in the room
      socket.rooms.has(roomId) && io.to(target).emit("offer", { 
        sdp, 
        sender: socket.id,
        roomId 
      });
    });

    socket.on("answer", ({ target, sdp, roomId }) => {
      if (!target || !roomId) {
        socket.emit("error", "Invalid answer data");
        return;
      }
      
      socket.rooms.has(roomId) && io.to(target).emit("answer", { 
        sdp, 
        sender: socket.id,
        roomId 
      });
    });

    socket.on("ice-candidate", ({ target, candidate, roomId }) => {
      if (!target || !roomId) {
        socket.emit("error", "Invalid ICE candidate data");
        return;
      }
      
      socket.rooms.has(roomId) && io.to(target).emit("ice-candidate", { 
        candidate, 
        sender: socket.id,
        roomId 
      });
    });

    // Handle user disconnection
    socket.on("disconnect", async () => {
      console.log(`User disconnected: ${socket.id}`);
      
      try {
        const rooms = await Room.find({ participants: socket.id });
        
        for (const room of rooms) {
          const initialCount = room.participants.length;
          room.participants = room.participants.filter(id => id !== socket.id);
          
          if (room.participants.length === 0) {
            // Delete empty room
            await Room.findByIdAndDelete(room._id);
            console.log(`Room ${room.roomId} deleted (empty)`);
          } else {
            // Update room and notify remaining participants
            await room.save();
            socket.to(room.roomId).emit("user-left", { 
              userId: socket.id,
              participantsCount: room.participants.length
            });
            console.log(`User ${socket.id} removed from room ${room.roomId}`);
          }
        }
      } catch (error) {
        console.error("Error handling disconnect:", error);
      }
    });

    // Leave specific room (manual leave)
    socket.on("leave-room", async (roomId) => {
      try {
        if (!roomId) {
          socket.emit("error", "Room ID required");
          return;
        }

        const room = await Room.findOne({ roomId });
        if (!room) {
          socket.emit("error", "Room not found");
          return;
        }

        // Remove user from room
        room.participants = room.participants.filter(id => id !== socket.id);
        
        if (room.participants.length === 0) {
          await Room.findByIdAndDelete(room._id);
        } else {
          await room.save();
          socket.to(roomId).emit("user-left", { 
            userId: socket.id,
            participantsCount: room.participants.length
          });
        }

        socket.leave(roomId);
        socket.emit("left-room", { roomId });
        console.log(`User ${socket.id} left room ${roomId}`);

      } catch (error) {
        console.error("Error leaving room:", error);
        socket.emit("error", "Error leaving room");
      }
    });

    // Handle connection errors
    socket.on("error", (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
  });

  // Global error handling
  io.engine.on("connection_error", (err) => {
    console.error("Connection error:", err);
  });
};