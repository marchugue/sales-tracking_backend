import { Request, Response } from "express";
import { ReportService } from "../services/report.service";

// Controller layer: parses the request, calls the service, shapes the response.
// No business logic and no direct DB access here.
export const ReportController = {
  async grossProfit(req: Request, res: Response) {
    const result = await ReportService.grossProfit(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },

  async grossProfitMargin(req: Request, res: Response) {
    const result = await ReportService.grossProfitMargin(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },

  async breakEven(req: Request, res: Response) {
    const result = await ReportService.breakEven(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },
};
