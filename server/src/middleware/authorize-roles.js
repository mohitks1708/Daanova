import AppError from "../utils/app-error.js";

function authorizeRoles(...allowedRoles) {
  return function authorize(request, _response, next) {
    if (!allowedRoles.includes(request.user.role)) {
      return next(
        new AppError("You do not have permission to perform this action", 403),
      );
    }

    next();
  };
}

export default authorizeRoles;
