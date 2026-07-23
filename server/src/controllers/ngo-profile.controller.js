import {
  createNgoProfile,
  getNgoProfile,
} from "../services/ngo-profile.service.js";

async function createNgoProfileController(request, response, next) {
  try {
    const ngoProfile = await createNgoProfile(request.user.id, request.body);

    response.status(201).json({
      status: "success",
      message: "NGO profile created successfully",
      data: {
        ngoProfile,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getNgoProfileController(request, response, next) {
  try {
    const ngoProfile = await getNgoProfile(request.user.id);

    response.json({
      status: "success",
      message: "NGO profile retrieved successfully",
      data: {
        ngoProfile,
      },
    });
  } catch (error) {
    next(error);
  }
}

export { createNgoProfileController, getNgoProfileController };
