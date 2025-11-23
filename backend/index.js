// server.js
import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 8080 });
console.log(" WebSocket server started on ws://localhost:8080");

// Broadcast helper
function broadcast(data, sender) {
  wss.clients.forEach(client => {
    if (client !== sender && client.readyState === client.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
}

wss.on("connection", (ws) => {
  console.log(" Client connected");

  ws.on("message", (message) => {
    try {
      const data = JSON.parse(message);
      if (data.type === "location") {
        console.log(` Received location: ${data.lat}, ${data.lng}`);
        broadcast(data, ws);
      }
    } catch (err) {
      console.error(" Invalid message:", err);
    }
  });

  ws.on("close", () => console.log("Client disconnected"));
});
