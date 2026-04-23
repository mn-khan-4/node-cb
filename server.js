require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const chatRoutes = require("./routes/chat");

const app = express();
const PORT = process.env.PORT || 3500;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/api", chatRoutes);

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`\n  nodecb chatbot server running`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Widget:  http://localhost:${PORT}/widget.js\n`);
});
