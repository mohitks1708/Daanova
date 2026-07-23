import {
  cancelDonorOffer,
  createDonorOffer,
  getDonorOffer,
  listDonorOffers,
} from "../services/donor-offer.service.js";

async function createDonorOfferController(request, response, next) {
  try {
    const offer = await createDonorOffer(request.user.id, request.body);

    response.status(201).json({
      status: "success",
      message: "Donation offer submitted successfully",
      data: {
        offer,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function listDonorOffersController(request, response, next) {
  try {
    const result = await listDonorOffers(
      request.user.id,
      request.validated.query,
    );

    response.json({
      status: "success",
      message: "Donation offers retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getDonorOfferController(request, response, next) {
  try {
    const offer = await getDonorOffer(
      request.user.id,
      request.validated.params.offerId,
    );

    response.json({
      status: "success",
      message: "Donation offer retrieved successfully",
      data: {
        offer,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function cancelDonorOfferController(request, response, next) {
  try {
    const offer = await cancelDonorOffer(
      request.user.id,
      request.validated.params.offerId,
    );

    response.json({
      status: "success",
      message: "Donation offer cancelled successfully",
      data: {
        offer,
      },
    });
  } catch (error) {
    next(error);
  }
}

export {
  cancelDonorOfferController,
  createDonorOfferController,
  getDonorOfferController,
  listDonorOffersController,
};
