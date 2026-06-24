const express = require("express");
const app = express();

const http = require("http").Server(app);
const io = require("socket.io")(http);

app.use(express.static("public"));

let users = [];

io.on("connection", (socket) => {
  if (users.length >= 2) {
    socket.emit("room-full");
    return;
  }

  users.push(socket.id);

  if (users.length === 1) {
    socket.emit("waiting");
  }

  if (users.length === 2) {
    io.to(users[0]).emit("ready", users[1]);
    io.to(users[1]).emit("ready", users[0]);
  }

  socket.on("offer", data => {
    io.to(data.to).emit("offer", {
      from: socket.id,
      offer: data.offer
    });
  });

  socket.on("answer", data => {
    io.to(data.to).emit("answer", {
      from: socket.id,
      answer: data.answer
    });
  });

  socket.on("ice-candidate", data => {
    io.to(data.to).emit("ice-candidate", {
      from: socket.id,
      candidate: data.candidate
    });
  });

  socket.on("disconnect", () => {
    users = users.filter(id => id !== socket.id);
    io.emit("user-left");
  });
});

module.exports = app;