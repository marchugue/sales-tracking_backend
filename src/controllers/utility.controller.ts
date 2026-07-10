import { Request, Response } from "express";
import { UtilityService } from "../services/utility.service";

// Controller layer: parses the request, calls the service, shapes the response.
// No business logic and no direct DB access here.
export const UtilityController = {
  async create(req: Request, res: Response) {
    const utility = await UtilityService.create(req.user!.userId, req.body);
    res.status(201).json({ utility });
  },

  async update(req: Request, res: Response) {
    const utility = await UtilityService.update(req.user!.userId, req.params.id, req.body);
    res.status(200).json({ utility });
  },

  async remove(req: Request, res: Response) {
    await UtilityService.remove(req.user!.userId, req.params.id);
    res.status(204).send();
  },

  async getById(req: Request, res: Response) {
    const utility = await UtilityService.getById(req.user!.userId, req.params.id);
    res.status(200).json({ utility });
  },

  async list(req: Request, res: Response) {
    const result = await UtilityService.list(req.user!.userId, req.query as Record<string, string>);
    res.status(200).json(result);
  },
};
