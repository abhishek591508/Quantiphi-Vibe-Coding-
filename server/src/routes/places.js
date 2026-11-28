import { Router } from "express";
import { asyncHandler } from "../errors.js";
import { requireAuth } from "../middleware/auth.js";
import { searchPlaces } from "../services/places.js";

const router = Router();
router.use(requireAuth);

router.get("/search", asyncHandler(async (req, res) => {
  const places = await searchPlaces(String(req.query.q || ""));
  res.json({ places });
}));

export default router;
