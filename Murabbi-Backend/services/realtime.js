
let io = null;

function setIO(serverIO) {
  io = serverIO;
}

function emitToUser(userId, event, payload) {
  if (io && userId) {
    io
      .to(`user:${String(userId)}`)
      .emit(event, payload);
  }
}

module.exports = {
  setIO,
  emitToUser
};
