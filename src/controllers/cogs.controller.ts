import { Request, Response } from "express";
import { CogsService } from "../services/cogs.service";

// Controller layer: parses the request, calls the service, shapes the response.
// No business logic and no direct DB access here.
export const CogsController = {
  async create(req: Request, res: Response) {
    const cogs = await CogsService.create(req.user!.userId, req.body);
    res.status(201).json({ cogs });
  },

  async update(req: Request, res: Response) {
    const cogs = await CogsService.update(req.user!.userId, req.params.id, req.body);
    res.status(200).json({ cogs });
  },

  async remove(req: Request, res: Response) {
    await CogsService.remove(req.user!.userId, req.params.id);
    res.status(204).send();
  },

  async getById(req: Request, res: Response) {
    const cogs = await CogsService.getById(req.user!.userId, req.params.id);
    res.status(200).json({ cogs });
  },

  async list(req: Request, res: Response) {
    const result = await CogsService.list(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },

  async report(req: Request, res: Response) {
    const result = await CogsService.report(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },
};
