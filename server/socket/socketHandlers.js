const connectedUsers = new Map(); // uid -> socketId

function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User joins with their uid
    socket.on('user:join', ({ uid, role }) => {
      connectedUsers.set(uid, socket.id);
      socket.uid = uid;
      socket.role = role;
      console.log(`👤 User joined: ${uid} (${role})`);
      
      // Broadcast online count
      io.emit('users:online', connectedUsers.size);
    });

    // Join week room for collaborative editing
    socket.on('week:join', (weekId) => {
      socket.join(`week:${weekId}`);
      console.log(`📅 Socket ${socket.id} joined week room: ${weekId}`);
      socket.to(`week:${weekId}`).emit('collaborator:joined', {
        socketId: socket.id,
        uid: socket.uid,
      });
    });

    // Leave week room
    socket.on('week:leave', (weekId) => {
      socket.leave(`week:${weekId}`);
      socket.to(`week:${weekId}`).emit('collaborator:left', { socketId: socket.id });
    });

    // Typing indicator - someone is editing a section
    socket.on('section:typing', ({ weekId, section, uid, name }) => {
      socket.to(`week:${weekId}`).emit('section:typing', { section, uid, name });
    });

    // Stop typing
    socket.on('section:stopTyping', ({ weekId, section }) => {
      socket.to(`week:${weekId}`).emit('section:stopTyping', { section });
    });

    // Send notification to specific user
    socket.on('notification:send', ({ recipientUid, notification }) => {
      const recipientSocketId = connectedUsers.get(recipientUid);
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('notification:received', notification);
      }
    });

    // Ping test
    socket.on('ping', () => socket.emit('pong', { ts: Date.now() }));

    // Disconnect
    socket.on('disconnect', () => {
      if (socket.uid) {
        connectedUsers.delete(socket.uid);
        console.log(`❌ User disconnected: ${socket.uid}`);
        io.emit('users:online', connectedUsers.size);
      }
    });
  });
}

module.exports = { setupSocketHandlers, connectedUsers };
