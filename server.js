
require("dotenv").config();

const express = require("express");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const session = require("express-session");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  }
}));

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Please log in first" });
  }
  next();
}

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({
        message: "Enter your name, email and password (minimum 8 characters)"
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM users WHERE email = ?", [email]
    );

    if (existing.length) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 12);

    const [result] = await db.execute(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hash]
    );

    res.status(201).json({
      message: "Registration successful",
      userId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Registration failed" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const [users] = await db.execute(
      "SELECT id, name, email, password FROM users WHERE email = ?",
      [email]
    );

    if (!users.length ||
        !(await bcrypt.compare(password, users[0].password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    req.session.userId = users[0].id;
    req.session.userName = users[0].name;

    res.json({
      message: "Login successful",
      name: users[0].name
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed" });
  }
});

app.post("/api/tickets", requireLogin, async (req, res) => {
  try {
    const { title, description, priority } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        message: "Title and description are required"
      });
    }

    const allowed = ["Low", "Medium", "High"];
    const safePriority = allowed.includes(priority) ? priority : "Medium";

    const [result] = await db.execute(
      `INSERT INTO tickets
       (user_id, title, description, priority, status)
       VALUES (?, ?, ?, ?, 'Open')`,
      [req.session.userId, title, description, safePriority]
    );

    res.status(201).json({
      message: "Ticket submitted successfully",
      ticketId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Ticket submission failed" });
  }
});

app.get("/api/tickets", requireLogin, async (req, res) => {
  try {
    const [tickets] = await db.execute(
      "SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC",
      [req.session.userId]
    );

    res.json(tickets);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load tickets" });
  }
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out successfully" });
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
