import prisma from "../lib/prisma.js";
import { AccountStatus, UserRole } from "../generated/prisma/enums.ts";
import AppError from "../utils/app-error.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
  createSessionExpiry,
  createSessionToken,
  hashSessionToken,
} from "../utils/session-token.js";

async function registerDonor({
  fullName,
  email,
  phone,
  city,
  state,
  password,
}) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await hashPassword(password);

  try {
    return await prisma.user.create({
      data: {
        name: fullName,
        email,
        phone,
        passwordHash,
        role: UserRole.DONOR,
        donorProfile: {
          create: {
            city,
            state,
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        accountStatus: true,
        emailVerified: true,
        createdAt: true,
        donorProfile: {
          select: {
            city: true,
            state: true,
            profileImageUrl: true,
          },
        },
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError("An account with this email already exists", 409);
    }

    throw error;
  }
}

async function registerNgo({
  authorizedPersonName,
  email,
  phone,
  password,
}) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await hashPassword(password);

  try {
    return await prisma.user.create({
      data: {
        name: authorizedPersonName,
        email,
        phone,
        passwordHash,
        role: UserRole.NGO,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        accountStatus: true,
        emailVerified: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError("An account with this email already exists", 409);
    }

    throw error;
  }
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      accountStatus: true,
      emailVerified: true,
      passwordHash: true,
    },
  });

  const passwordIsValid =
    user && (await verifyPassword(password, user.passwordHash));

  if (!passwordIsValid) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.accountStatus !== AccountStatus.ACTIVE) {
    throw new AppError("This account is not active", 403);
  }

  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = createSessionExpiry();

  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
  };

  return {
    user: safeUser,
    token,
    expiresAt,
  };
}

async function logoutSession(sessionId) {
  await prisma.session.update({
    where: {
      id: sessionId,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export { registerDonor, registerNgo, loginUser, logoutSession };
