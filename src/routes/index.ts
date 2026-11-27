import { Router } from "express";
import { UserRoutes } from "../modules/user/user.route.ts";

const router = Router();

router.use("/users", UserRoutes);

export const AppRoutes = router;
