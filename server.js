const express = require("express");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

// Supabase Pooler (задашь на Render в Environment Variables)
const pool = new Pool({
  host: process.env.PG_HOST,
  port: Number(process.env.PG_PORT || "6543"),
  database: process.env.PG_DB || "postgres",
  user: process.env.PG_USER,
  password: process.env.PG_PASS,
  ssl: { rejectUnauthorized: false },
  max: 5
});

// Проверка что сервис жив
app.get("/", (req, res) => res.json({ status: "ok", service: "jewelry-api" }));

// Авторизация: принимает { email, password }
app.post("/auth", async (req, res) => {
  try {
    const email = (req.body.email || "").trim();
    const password = (req.body.password || "").trim();

    if (!email || !password) {
      return res.status(400).json({ status: "error", message: "Empty email or password" });
    }

    const q = await pool.query(
      `select id, fullname, email, phone, discount, password
       from customers
       where email = $1
       limit 1`,
      [email]
    );

    if (q.rowCount === 0) {
      return res.status(401).json({ status: "error", message: "User not found" });
    }

    const user = q.rows[0];

    // Учебный вариант: пароль хранится текстом
    if (user.password !== password) {
      return res.status(401).json({ status: "error", message: "Wrong password" });
    }

    delete user.password;
    return res.json({ status: "success", message: "Auth ok", user });
  } catch (e) {
    return res.status(500).json({
      status: "error",
      message: "Server error",
      details: String(e.message || e)
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Listening on", PORT));