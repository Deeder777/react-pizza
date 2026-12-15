// Vercel runs this file as a serverless function. vercel.json sends every
// /api/* request here. An Express app is itself a (req, res) handler, so the
// same app that runs on Render can be exported as it is.
import { app } from '../server/src/app.js';

export default app;
