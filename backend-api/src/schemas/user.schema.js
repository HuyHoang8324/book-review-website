const { z } = require("zod");

// Reusable components within this file
const uidParamSchema = z.object({
  uid: z
    .string()
    .regex(/^\d+$/, "User ID must be a valid number")
    .transform(Number)
    .refine((val) => val > 0, "User ID must be a positive number"),
});

const passwordValidation = z
  .string()
  .min(6, "Password must be at least 6 characters long")
  .max(128, "Password is too long");

const userSchemas = {
  // GET /users/:uid
  getUserProfileSchema: {
    params: uidParamSchema,
  },

  // PUT /users/:uid - Update profile (avatar handled by multer)
  updateUserProfileSchema: {
    params: uidParamSchema,
    body: z
      .object({
        address: z.string().max(255, "Address is too long").optional(),
        phone: z
          .string()
          .regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number format")
          .max(20, "Phone number is too long")
          .optional(),
        bio: z.string().max(500, "Bio cannot exceed 500 characters").optional(),
      })
      .optional(), // Make entire body optional for avatar-only updates
  },

  // PUT /users/:uid/password
  changePasswordSchema: {
    params: uidParamSchema,
    body: z
      .object({
        currentPassword: z.string().min(1, "Current password is required"),
        newPassword: passwordValidation,
      })
      .refine((data) => data.currentPassword !== data.newPassword, {
        message: "New password must be different from current password",
        path: ["newPassword"],
      }),
  },

};

module.exports = userSchemas;
