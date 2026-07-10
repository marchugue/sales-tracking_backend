import bcrypt from "bcryptjs";
import { HttpError } from "../utils/HttpError";
import { signToken } from "../utils/jwt";
import { UserModel } from "../models/user.model";

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
const SALT_ROUNDS = 10;

function assertValidCredentials(username: string, password: string) {
  if (!username || !password) {
    throw new HttpError(400, "Username and password are required");
  }
  if (!USERNAME_REGEX.test(username)) {
    throw new HttpError(400, "Username must be 3-20 characters: letters, numbers, underscores only");
  }
  if (password.length < 8) {
    throw new HttpError(400, "Password must be at least 8 characters");
  }
}

// Service layer: business logic + orchestration. No direct DB or HTTP access.
export const AuthService = {
  async register(username: string, password: string) {
    assertValidCredentials(username, password);

    const existing = await UserModel.findByUsername(username);
    if (existing) {
      throw new HttpError(409, "Username is already taken");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await UserModel.create(username, passwordHash);

    const token = signToken({ userId: user.id, username: user.username });
    return { token, user: { id: user.id, username: user.username } };
  },

  async login(username: string, password: string) {
    if (!username || !password) {
      throw new HttpError(400, "Username and password are required");
    }

    const user = await UserModel.findByUsername(username);
    if (!user) {
      // Same message as a bad password, so we don't reveal which part was wrong.
      throw new HttpError(401, "Invalid username or password");
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new HttpError(401, "Invalid username or password");
    }

    const token = signToken({ userId: user.id, username: user.username });
    return { token, user: { id: user.id, username: user.username } };
  },

  async getProfile(userId: string) {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new HttpError(404, "User not found");
    }
    return { id: user.id, username: user.username, createdAt: user.created_at };
  },
};
