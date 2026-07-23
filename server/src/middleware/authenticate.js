import prisma from "../lib/prisma.js";
import { AccountStatus } from "../generated/prisma/enums.ts";
import AppError from "../utils/app-error.js";
import { hashSessionToken } from "../utils/session-token.js";

async function authenticate(request, _response, next) {
  try {
    const token = request.cookies.session_token;

    if (!token) {
      throw new AppError("Authentication required", 401);
    }

    const tokenHash = hashSessionToken(token);

    const session = await prisma.session.findUnique({
      where: {
        tokenHash,
      },
      select: {
        id: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            accountStatus: true,
            emailVerified: true,
          },
        },
      },
    });

    const sessionIsInvalid =
      !session || session.revokedAt || session.expiresAt <= new Date();

    if (sessionIsInvalid) {
      throw new AppError("Session is invalid or expired", 401);
    }

    if (session.user.accountStatus !== AccountStatus.ACTIVE) {
      throw new AppError("This account is not active", 403);
    }

    request.session = {
      id: session.id,
      expiresAt: session.expiresAt,
    };
    request.user = session.user;

    next();
  } catch (error) {
    next(error);
  }
}

export default authenticate;
