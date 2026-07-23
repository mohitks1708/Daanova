import {
  closeAdminRequirement,
  getAdminDashboard,
  getAdminRequirement,
  getAdminUser,
  listAdminRequirements,
  listAdminUsers,
  reactivateAdminUser,
  suspendAdminUser,
} from "../services/admin-operations.service.js";

async function getAdminDashboardController(_request, response, next) {
  try {
    const dashboard = await getAdminDashboard();
    response.json({
      status: "success",
      message: "Admin dashboard retrieved successfully",
      data: { dashboard },
    });
  } catch (error) {
    next(error);
  }
}

async function listAdminUsersController(request, response, next) {
  try {
    const result = await listAdminUsers(request.validated.query);
    response.json({
      status: "success",
      message: "Users retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getAdminUserController(request, response, next) {
  try {
    const user = await getAdminUser(request.validated.params.userId);
    response.json({
      status: "success",
      message: "User retrieved successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

async function suspendAdminUserController(request, response, next) {
  try {
    const user = await suspendAdminUser(
      request.user.id,
      request.validated.params.userId,
      request.body.reason,
    );
    response.json({
      status: "success",
      message: "User suspended and active sessions revoked",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

async function reactivateAdminUserController(request, response, next) {
  try {
    const user = await reactivateAdminUser(
      request.user.id,
      request.validated.params.userId,
      request.body.reason,
    );
    response.json({
      status: "success",
      message: "User reactivated successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

async function listAdminRequirementsController(request, response, next) {
  try {
    const result = await listAdminRequirements(request.validated.query);
    response.json({
      status: "success",
      message: "Requirements retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getAdminRequirementController(request, response, next) {
  try {
    const requirement = await getAdminRequirement(
      request.validated.params.requirementId,
    );
    response.json({
      status: "success",
      message: "Requirement retrieved successfully",
      data: { requirement },
    });
  } catch (error) {
    next(error);
  }
}

async function closeAdminRequirementController(request, response, next) {
  try {
    const requirement = await closeAdminRequirement(
      request.user.id,
      request.validated.params.requirementId,
      request.body.reason,
    );
    response.json({
      status: "success",
      message: "Requirement closed successfully",
      data: { requirement },
    });
  } catch (error) {
    next(error);
  }
}

export {
  closeAdminRequirementController,
  getAdminDashboardController,
  getAdminRequirementController,
  getAdminUserController,
  listAdminRequirementsController,
  listAdminUsersController,
  reactivateAdminUserController,
  suspendAdminUserController,
};
