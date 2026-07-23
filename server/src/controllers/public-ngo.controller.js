import {
  getPublicNgo,
  getPublicPlatformStats,
  listPublicNgos,
} from "../services/public-ngo.service.js";

async function listPublicNgosController(request, response, next) {
  try {
    const result = await listPublicNgos(request.validated.query);
    response.json({
      status: "success",
      message: "Verified NGOs retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getPublicNgoController(request, response, next) {
  try {
    const ngo = await getPublicNgo(request.validated.params.ngoId);
    response.json({
      status: "success",
      message: "Verified NGO retrieved successfully",
      data: { ngo },
    });
  } catch (error) {
    next(error);
  }
}

async function getPublicPlatformStatsController(_request, response, next) {
  try {
    const stats = await getPublicPlatformStats();
    response.json({
      status: "success",
      message: "Public platform statistics retrieved successfully",
      data: { stats },
    });
  } catch (error) {
    next(error);
  }
}

export {
  getPublicNgoController,
  getPublicPlatformStatsController,
  listPublicNgosController,
};
