const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "client.html"));
});

io.on("connection", (socket) => {
  socket.on("join", ({ username, room }) => {
    const trimmedUsername = typeof username === "string" ? username.trim() : "";
    const trimmedRoom = typeof room === "string" ? room.trim() : "";

    if (!trimmedUsername || !trimmedRoom) {
      socket.emit("message", {
        sender: "System",
        text: "Username and room are required to join."
      });
      return;
    }

    const previousRoom = socket.data.room;
    const previousUsername = socket.data.username;

    if (previousRoom && previousRoom !== trimmedRoom) {
      socket.leave(previousRoom);
      socket.to(previousRoom).emit("message", {
        sender: "System",
        text: `${previousUsername || trimmedUsername} left the room.`
      });
    }

    socket.data.username = trimmedUsername;
    socket.data.room = trimmedRoom;
    socket.join(trimmedRoom);

    socket.emit("message", {
      sender: "System",
      text: `Welcome ${trimmedUsername}! You joined ${trimmedRoom}.`
    });

    socket.to(trimmedRoom).emit("message", {
      sender: "System",
      text: `${trimmedUsername} joined the room.`
    });
  });

  socket.on("sendMessage", ({ text }) => {
    const activeUsername = socket.data.username;
    const activeRoom = socket.data.room;
    const trimmedText = typeof text === "string" ? text.trim() : "";

    if (!activeUsername || !activeRoom || !trimmedText) {
      return;
    }

    io.to(activeRoom).emit("message", {
      sender: activeUsername,
      text: trimmedText
    });
  });

  socket.on("disconnect", () => {
    const { username, room } = socket.data;

    if (username && room) {
      socket.to(room).emit("message", {
        sender: "System",
        text: `${username} left the room.`
      });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
