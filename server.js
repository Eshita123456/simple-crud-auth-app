const express = require("express");
const session = require("express-session");
const bcrypt = require("bcrypt");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const db = new sqlite3.Database("./database.db");

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));

app.use(
  session({
    secret: "simple-secret-key",
    resave: false,
    saveUninitialized: false,
  })
);

/* ================= DATABASE ================= */
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      title TEXT
    )
  `);
});

/* ================= AUTH MIDDLEWARE ================= */
function isAuthenticated(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/");
  }
  next();
}

/* ================= AUTH ROUTES ================= */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views/login.html"));
});

app.get("/register", (req, res) => {
  res.sendFile(path.join(__dirname, "views/register.html"));
});

app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.send("All fields are required");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  db.run(
    "INSERT INTO users (email, password) VALUES (?, ?)",
    [email, hashedPassword],
    (err) => {
      if (err) return res.send("User already exists");
      res.redirect("/");
    }
  );
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.send("Email and password required");
  }

  db.get(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, user) => {
      if (!user) return res.send("Invalid credentials");

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) return res.send("Invalid credentials");

      // ✅ SESSION SET
      req.session.userId = user.id;

      // ✅ REDIRECT TO DASHBOARD
      res.redirect("/dashboard");
    }
  );
});

app.get("/dashboard", isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, "views/dashboard.html"));
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

/* ================= CRUD ROUTES ================= */

// GET all tasks
app.get("/tasks", isAuthenticated, (req, res) => {
  db.all(
    "SELECT * FROM tasks WHERE userId = ?",
    [req.session.userId],
    (err, rows) => {
      res.json(rows);
    }
  );
});

// CREATE task
app.post("/tasks", isAuthenticated, (req, res) => {
  const { title } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: "Task title required" });
  }

  db.run(
    "INSERT INTO tasks (title, userId) VALUES (?, ?)",
    [title.trim(), req.session.userId],
    () => res.sendStatus(200)
  );
});

// UPDATE task
app.put("/tasks/:id", isAuthenticated, (req, res) => {
  const { title } = req.body;

  db.run(
    "UPDATE tasks SET title = ? WHERE id = ? AND userId = ?",
    [title.trim(), req.params.id, req.session.userId],
    () => res.sendStatus(200)
  );
});

// DELETE task
app.delete("/tasks/:id", isAuthenticated, (req, res) => {
  db.run(
    "DELETE FROM tasks WHERE id = ? AND userId = ?",
    [req.params.id, req.session.userId],
    () => res.sendStatus(200)
  );
});

/* ================= SERVER ================= */
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
