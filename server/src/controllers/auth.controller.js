import {
  loginUser,
  logoutSession,
  registerDonor,
  registerNgo,
} from "../services/auth.service.js";
import environment from "../config/environment.js";

const sessionCookieOptions = {
  httpOnly: true,
  secure: environment.isProduction,
  sameSite: "lax",
  path: "/",
};

async function registerDonorController(request, response, next) {
  try {
    const donor = await registerDonor(request.body);

    response.status(201).json({
      status: "success",
      message: "Donor account created successfully",
      data: {
        donor,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function registerNgoController(request, response, next) {
  try {
    const ngo = await registerNgo(request.body);

    response.status(201).json({
      status: "success",
      message: "NGO account created successfully",
      data: {
        ngo,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function loginController(request, response, next) {
  try {
    const { user, token, expiresAt } = await loginUser(request.body);

    response.cookie("session_token", token, {
      ...sessionCookieOptions,
      expires: expiresAt,
    });

    response.json({
      status: "success",
      message: "Login successful",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}

function getCurrentUserController(request, response) {
  response.json({
    status: "success",
    message: "Current user retrieved successfully",
    data: {
      user: request.user,
    },
  });
}

async function logoutController(request, response, next) {
  try {
    await logoutSession(request.session.id);

    response.clearCookie("session_token", sessionCookieOptions);

    response.json({
      status: "success",
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
}

export {
  registerDonorController,
  registerNgoController,
  loginController,
  getCurrentUserController,
  logoutController,
};
