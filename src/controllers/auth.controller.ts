import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";

// Controller layer: parses the request, calls the service, shapes the response.
// No business logic and no direct DB access here.
export const AuthController = {
  async register(req: Request, res: Response) {
    const { username, password } = req.body;
    const result = await AuthService.register(username, password);
    res.status(201).json(result);
  },

  async login(req: Request, res: Response) {
    const { username, password } = req.body;
    const result = await AuthService.login(username, password);
    res.status(200).json(result);
  },

  async me(req: Request, res: Response) {
    const profile = await AuthService.getProfile(req.user!.userId);
    res.status(200).json({ user: profile });
  },
};
