
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const pool = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

const JWT_SECRET =
    process.env.JWT_SECRET || "monibee-development-secret-change-before-deployment";

// ================= HOME =================

app.get("/", (req, res) => {
    res.send("Welcome to MoniBee Backend!");
});

// ================= AUTHENTICATION =================

// Signup
app.post("/api/auth/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                error: "Name, email and password are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                error: "Password must be at least 6 characters"
            });
        }

        const existingUser = await pool.query(
            "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
            [email.trim()]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                error: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO users (name, email, password, role, status)
             VALUES ($1, $2, $3, 'user', 'active')
             RETURNING id, name, email, role, status, created_at`,
            [name.trim(), email.trim().toLowerCase(), hashedPassword]
        );

        res.status(201).json({
            message: "Account created successfully",
            user: result.rows[0]
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Login
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: "Please enter your email and password."
            });
        }

        const result = await pool.query(
            "SELECT * FROM users WHERE LOWER(email) = LOWER($1)",
            [email.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Account doesn't exist. Please create an account first."
            });
        }

        const user = result.rows[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                error: "Incorrect password. Please try again."
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({
                error: "Your account is inactive. Contact admin."
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ================= AUTH MIDDLEWARE =================

function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Authentication required"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        return res.status(401).json({
            error: "Invalid or expired token"
        });
    }
}

// Admin access check
function verifyAdmin(req, res, next) {
    if (String(req.user.role).toLowerCase() !== "admin") {
        return res.status(403).json({
            error: "Admin access only"
        });
    }

    next();
}

// ================= CURRENT USER =================

app.get("/api/auth/me", verifyToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, role, status
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (
            result.rows.length === 0 ||
            result.rows[0].status !== "active"
        ) {
            return res.status(401).json({
                error: "User account not available"
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ================= TRANSACTIONS =================

// Get only logged-in user's transactions
app.get("/api/transactions", verifyToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM transactions
             WHERE user_id = $1
             ORDER BY id DESC`,
            [req.user.id]
        );

        res.json(result.rows);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add transaction for logged-in user
app.post("/api/transactions", verifyToken, async (req, res) => {
    try {
        const {
            title,
            amount,
            type,
            category,
            transaction_date,
            note
        } = req.body;

        if (
            !title ||
            amount === undefined ||
            !["income", "expense"].includes(type) ||
            !transaction_date
        ) {
            return res.status(400).json({
                error: "Please provide valid transaction details."
            });
        }

        const result = await pool.query(
            `INSERT INTO transactions
             (title, amount, type, category, transaction_date, note, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                title,
                amount,
                type,
                category || "",
                transaction_date,
                note || "",
                req.user.id
            ]
        );

        res.status(201).json(result.rows[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update only logged-in user's transaction
app.put("/api/transactions/:id", verifyToken, async (req, res) => {
    try {
        const {
            title,
            amount,
            type,
            category,
            transaction_date,
            note
        } = req.body;

        const result = await pool.query(
            `UPDATE transactions
             SET title = $1,
                 amount = $2,
                 type = $3,
                 category = $4,
                 transaction_date = $5,
                 note = $6
             WHERE id = $7 AND user_id = $8
             RETURNING *`,
            [
                title,
                amount,
                type,
                category || "",
                transaction_date,
                note || "",
                req.params.id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Transaction not found"
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete only logged-in user's transaction
app.delete("/api/transactions/:id", verifyToken, async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM transactions
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Transaction not found"
            });
        }

        res.json({
            message: "Transaction deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ================= ADMIN PANEL =================

// Admin dashboard statistics
app.get("/api/admin/stats", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM users) AS total_users,
                (SELECT COUNT(*) FROM transactions) AS total_transactions,
                (SELECT COALESCE(SUM(amount), 0)
                 FROM transactions WHERE type = 'income') AS total_income,
                (SELECT COALESCE(SUM(amount), 0)
                 FROM transactions WHERE type = 'expense') AS total_expenses
        `);

        res.json({
            totalUsers: Number(result.rows[0].total_users),
            totalTransactions: Number(result.rows[0].total_transactions),
            totalIncome: Number(result.rows[0].total_income),
            totalExpenses: Number(result.rows[0].total_expenses)
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all users
app.get("/api/admin/users", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, role, status, created_at
             FROM users
             ORDER BY id DESC`
        );

        res.json(result.rows);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Activate / deactivate a user
app.patch("/api/admin/users/:id/status", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["active", "inactive"].includes(status)) {
            return res.status(400).json({
                error: "Status must be active or inactive"
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET status = $1
             WHERE id = $2 AND LOWER(role) != 'admin'
             RETURNING id, name, email, role, status`,
            [status, req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "User not found or cannot modify admin account"
            });
        }

        res.json({
            message: "User status updated",
            user: result.rows[0]
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin can view all transactions
app.get("/api/admin/transactions", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT transactions.*, users.name AS user_name,
                    users.email AS user_email
             FROM transactions
             LEFT JOIN users ON transactions.user_id = users.id
             ORDER BY transactions.id DESC`
        );

        res.json(result.rows);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ================= START SERVER =================

app.listen(5000, () => {
    console.log("MoniBee backend running at http://localhost:5000");
});
