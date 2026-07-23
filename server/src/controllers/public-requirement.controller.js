import {
  getPublicRequirement,
  listPublicRequirements,
} from "../services/public-requirement.service.js";

async function listPublicRequirementsController(request, response, next) {
  try {
    const result = await listPublicRequirements(request.validated.query);

    response.json({
      status: "success",
      message: "Donation requirements retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getPublicRequirementController(request, response, next) {
  try {
    const requirement = await getPublicRequirement(
      request.validated.params.requirementId,
    );

    response.json({
      status: "success",
      message: "Donation requirement retrieved successfully",
      data: {
        requirement,
      },
    });
  } catch (error) {
    next(error);
  }
}

export {
  getPublicRequirementController,
  listPublicRequirementsController,
};
