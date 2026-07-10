import { Request, Response } from "express";
import { RevenueService } from "../services/revenue.service";

// Controller layer: parses the request, calls the service, shapes the response.
// No business logic and no direct DB access here.
export const RevenueController = {
  async create(req: Request, res: Response) {
    const revenue = await RevenueService.create(req.user!.userId, req.body);
    res.status(201).json({ revenue });
  },

  async update(req: Request, res: Response) {
    const revenue = await RevenueService.update(req.user!.userId, req.params.id, req.body);
    res.status(200).json({ revenue });
  },

  async remove(req: Request, res: Response) {
    await RevenueService.remove(req.user!.userId, req.params.id);
    res.status(204).send();
  },

  async getById(req: Request, res: Response) {
    const revenue = await RevenueService.getById(req.user!.userId, req.params.id);
    res.status(200).json({ revenue });
  },

  async list(req: Request, res: Response) {
    const result = await RevenueService.list(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },

  async report(req: Request, res: Response) {
    const result = await RevenueService.report(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },
};
