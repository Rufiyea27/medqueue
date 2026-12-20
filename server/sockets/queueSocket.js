const initQueueSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Client joins room for a specific doctor + date
    socket.on('join-queue-room', ({ doctorId, date, role }) => {
      if (!doctorId || !date) return;
      const room = `queue:${doctorId}:${date}`;
      socket.join(room);
      console.log(`Socket ${socket.id} (${role || 'UNKNOWN'}) joined ${room}`);
    });

    // Doctor triggers "Call Next Patient" alert to receptionist
    socket.on(
      'call-next-patient',
      ({ doctorId, date, completedAppointmentId, message }) => {
        if (!doctorId || !date) return;
        const room = `queue:${doctorId}:${date}`;
        io.to(room).emit('call-next-patient', {
          doctorId,
          date,
          completedAppointmentId,
          message: message || 'Doctor is ready for the next patient',
          emittedAt: new Date().toISOString(),
        });
      },
    );

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = { initQueueSocket };
