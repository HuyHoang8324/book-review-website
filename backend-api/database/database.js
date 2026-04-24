// src/database/database.js

const knex = require("knex");
const knexConfig = require("../knexfile");

// Get the environment (default to development)
const environment = process.env.NODE_ENV || "development";

// Create Knex instance with selected environment config
const db = knex(knexConfig[environment]);

// Optional: Test database connection on startup
db.raw("SELECT 1")
  .then(() => {
    console.log(
      `Database connected successfully in ${environment} environment`
    );
  })
  .catch((error) => {
    console.error("❌ Database connection failed:", error.message);
    process.exit(1);
  });

// Export the Knex instance
module.exports = db;
