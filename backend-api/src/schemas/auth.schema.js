const { z } = require("zod");

// Reusable components within this file
const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters long") 
  .max(50, "Username must not exceed 50 characters")
  .trim();

const passwordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters long"); 

const phoneSchema = z
  .string()
  .regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number format") 
  .max(20, "Phone number must not exceed 20 characters")
  .trim()
  .optional();

const bioSchema = z
  .string()
  .max(500, "Bio cannot exceed 500 characters") 
  .optional();

const authSchemas = {
  // Registration schema
  register: {
    body: z.object({
      username: usernameSchema,
      password: passwordSchema,
      address: z
        .string()
        .max(200, "Address must not exceed 200 characters")
        .trim()
        .optional(),
      phone: phoneSchema, 
      bio: bioSchema, 
    }),
  },

  // Login schema
  login: {
    body: z.object({
      username: z.string().min(1, "Username is required").trim(), // Simplified for login
      password: z.string().min(1, "Password is required"), // Simplified for login
    }),
  },
};

module.exports = authSchemas;
