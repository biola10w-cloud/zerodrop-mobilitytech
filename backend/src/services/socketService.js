const jwt = require('jsonwebtoken');

function initSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.user = payload;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { id: userId, role } = socket.user;

    // Technicians join a city-scoped room so dispatch broadcasts stay city-isolated
    if (role === 'TECHNICIAN' && socket.user.cityId) {
      socket.join(`city:${socket.user.cityId}`);
    }

    socket.on('booking:join', (bookingId) => {
      socket.join(`booking:${bookingId}`);
    });

    socket.on('technician:location', ({ bookingId, lat, lng }) => {
      io.to(`booking:${bookingId}`).emit('technician:location', { lat, lng });
    });

    socket.on('chat:message', ({ bookingId, message }) => {
      io.to(`booking:${bookingId}`).emit('chat:message', { senderId: userId, message, at: Date.now() });
    });

    socket.on('disconnect', () => {
      // connection cleanup hook for future presence tracking
    });
  });
}

module.exports = { initSocket };
