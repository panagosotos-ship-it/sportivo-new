import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { citiesTable } from "@workspace/db/schema";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  const cities = await db.select().from(citiesTable);
  res.json(cities);
});

export default router;
