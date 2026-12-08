
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
    user: "postgres",
    host: "localhost",
    database: "monibee",
    password: "rachana",
    port: 5432,
});

pool.connect()
    .then((client) => {
        console.log("MoniBee PostgreSQL connected!");
        client.release();
    })
    .catch((err) => {
        console.error("Database connection error:", err.message);
    });

module.exports = pool;
