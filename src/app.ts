import cors from "cors";
import express from "express";
import authRoutes from "./routes/auth.routes";
import revenueRoutes from "./routes/revenue.routes";
import cogsRoutes from "./routes/cogs.routes";
import utilityRoutes from "./routes/utility.routes";
import reportRoutes from "./routes/report.routes";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/revenue", revenueRoutes);
app.use("/api/cogs", cogsRoutes);
app.use("/api/utilities", utilityRoutes);
app.use("/api/reports", reportRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
