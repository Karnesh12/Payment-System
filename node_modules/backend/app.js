const express       = require("express");
const http          = require("http");
const { Server }    = require("socket.io");
const connectDB     = require("./config/db");
const transactionRoutes     = require("./routes/transaction");
const reportRoutes          = require("./routes/reportRoutes");
const reconciliationRoutes  = require("./routes/reconciliation");
const notificationRoutes = require("./routes/notificationRoutes");
const cors          = require("cors");

const app    = express();
// Wrap Express with a native HTTP server
const server = http.createServer(app);

// Attach Socket.io
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",  // your React app origin
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// Make `io` available in your routes/controllers as req.app.get("io")
app.set("io", io);

// Middlewares
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// Connect to MongoDB
connectDB();

// Mount API routes
app.use("/api/transaction", transactionRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/reconciliation", reconciliationRoutes);
app.use("/api/notifications", notificationRoutes);

// Health check
app.get("/", (req, res) => {
  res.send("✅ POS System API is running");
});

// Socket.io connection logging (optional)
io.on("connection", (socket) => {
  console.log("🟢 Socket connected:", socket.id);
  socket.on("disconnect", () => {
    console.log("🔴 Socket disconnected:", socket.id);
  });
});

// Start both HTTP & WebSocket server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`✅ Server listening on http://localhost:${PORT}`);
});
