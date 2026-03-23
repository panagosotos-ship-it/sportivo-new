import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import venuesRouter from "./venues";
import courtsRouter from "./courts";
import bookingsRouter from "./bookings";
import gamesRouter from "./games";
import citiesRouter from "./cities";
import reviewsRouter from "./reviews";
import favoritesRouter from "./favorites";
import ownerRouter from "./owner";
import matchesRouter from "./matches";
import leaderboardRouter from "./leaderboard";
import teamsRouter from "./teams";
import referralsRouter from "./referrals";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/cities", citiesRouter);
router.use("/venues", venuesRouter);
router.use("/courts", courtsRouter);
router.use("/bookings", bookingsRouter);
router.use("/games", gamesRouter);
router.use("/reviews", reviewsRouter);
router.use("/favorites", favoritesRouter);
router.use("/owner", ownerRouter);
router.use("/matches", matchesRouter);
router.use("/leaderboard", leaderboardRouter);
router.use("/teams", teamsRouter);
router.use("/referrals", referralsRouter);

export default router;
