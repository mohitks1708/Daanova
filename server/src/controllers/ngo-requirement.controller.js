import {
  closeNgoRequirement,
  createNgoRequirement,
  getNgoRequirement,
  listNgoRequirements,
  updateNgoRequirement,
} from "../services/ngo-requirement.service.js";

async function createNgoRequirementController(request, response, next) {
  try {
    const requirement = await createNgoRequirement(
      request.user.id,
      request.body,
    );

    response.status(201).json({
      status: "success",
      message: "Donation requirement created successfully",
      data: {
        requirement,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function listNgoRequirementsController(request, response, next) {
  try {
    const result = await listNgoRequirements(
      request.user.id,
      request.validated.query,
    );

    response.json({
      status: "success",
      message: "Donation requirements retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getNgoRequirementController(request, response, next) {
  try {
    const requirement = await getNgoRequirement(
      request.user.id,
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

async function updateNgoRequirementController(request, response, next) {
  try {
    const requirement = await updateNgoRequirement(
      request.user.id,
      request.validated.params.requirementId,
      request.body,
    );

    response.json({
      status: "success",
      message: "Donation requirement updated successfully",
      data: {
        requirement,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function closeNgoRequirementController(request, response, next) {
  try {
    const requirement = await closeNgoRequirement(
      request.user.id,
      request.validated.params.requirementId,
    );

    response.json({
      status: "success",
      message: "Donation requirement closed successfully",
      data: {
        requirement,
      },
    });
  } catch (error) {
    next(error);
  }
}

export {
  closeNgoRequirementController,
  createNgoRequirementController,
  getNgoRequirementController,
  listNgoRequirementsController,
  updateNgoRequirementController,
};
