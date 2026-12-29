import "dotenv/config";

export const env = process.env;
export const port = env.PORT || 5000;
export const firebaseProjectId = env.FIREBASE_PROJECT_ID || "brand-shop-10-b5fbc";

// Comma-separated emails of the people who may manage products. Empty: nobody can.
export const ADMIN_EMAILS = (env.ADMIN_EMAILS || "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const ALLOWED_ORIGINS = [
  "https://brand-shop-10-b5fbc.web.app",
  "https://brand-shop-10-b5fbc.firebaseapp.com",
  "http://localhost:5173",
  "http://localhost:4173",
];
