// knexfile.js
require("dotenv").config();

module.exports = {
  // Development environment
  development: {
    client: "postgresql",
    connection: {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    },
    seeds: {
      directory: "./seeds",
    },
    pool: {
      min: 2,
      max: 10,
    },
    debug: true,
  },

  // Testing environment
  testing: {
    client: "postgresql",
    connection: {
      host: process.env.TEST_DB_HOST || "localhost",
      port: process.env.TEST_DB_PORT || 5432,
      database: process.env.TEST_DB_NAME || "myapp_test",
      user: process.env.TEST_DB_USER || "postgres",
      password: process.env.TEST_DB_PASSWORD || "password",
    },
    seeds: {
      directory: "./seeds",
    },
    pool: {
      min: 1,
      max: 5,
    },
  },

  // Production environment
  production: {
    client: "postgresql",
    connection: {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl:
        process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
    },
    seeds: {
      directory: "./seeds",
    },
    pool: {
      min: 2,
      max: 20,
    },
    acquireConnectionTimeout: 60000,
    debug: false,
  },

  // Staging environment
  staging: {
    client: "postgresql",
    connection: {
      host: process.env.STAGING_DB_HOST,
      port: process.env.STAGING_DB_PORT || 5432,
      database: process.env.STAGING_DB_NAME,
      user: process.env.STAGING_DB_USER,
      password: process.env.STAGING_DB_PASSWORD,
      ssl: { rejectUnauthorized: false },
    },
    seeds: {
      directory: "./seeds",
    },
    pool: {
      min: 2,
      max: 10,
    },
  },
};
