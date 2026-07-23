import {
  acceptNgoOffer,
  confirmNgoOfferReceived,
  getNgoOffer,
  listNgoOffers,
  markNgoOfferInProgress,
  rejectNgoOffer,
} from "../services/ngo-offer.service.js";

async function listNgoOffersController(request, response, next) {
  try {
    const result = await listNgoOffers(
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

async function getNgoOfferController(request, response, next) {
  try {
    const offer = await getNgoOffer(
      request.user.id,
      request.validated.params.offerId,
    );

    response.json({
      status: "success",
      message: "Donation offer retrieved successfully",
      data: { offer },
    });
  } catch (error) {
    next(error);
  }
}

async function acceptNgoOfferController(request, response, next) {
  try {
    const offer = await acceptNgoOffer(
      request.user.id,
      request.validated.params.offerId,
      request.body.remarks,
    );

    response.json({
      status: "success",
      message: "Donation offer accepted successfully",
      data: { offer },
    });
  } catch (error) {
    next(error);
  }
}

async function rejectNgoOfferController(request, response, next) {
  try {
    const offer = await rejectNgoOffer(
      request.user.id,
      request.validated.params.offerId,
      request.body.remarks,
    );

    response.json({
      status: "success",
      message: "Donation offer rejected successfully",
      data: { offer },
    });
  } catch (error) {
    next(error);
  }
}

async function markNgoOfferInProgressController(request, response, next) {
  try {
    const offer = await markNgoOfferInProgress(
      request.user.id,
      request.validated.params.offerId,
    );

    response.json({
      status: "success",
      message: "Donation delivery marked as in progress",
      data: { offer },
    });
  } catch (error) {
    next(error);
  }
}

async function confirmNgoOfferReceivedController(request, response, next) {
  try {
    const offer = await confirmNgoOfferReceived(
      request.user.id,
      request.validated.params.offerId,
    );

    response.json({
      status: "success",
      message: "Donation confirmed as received",
      data: { offer },
    });
  } catch (error) {
    next(error);
  }
}

export {
  acceptNgoOfferController,
  confirmNgoOfferReceivedController,
  getNgoOfferController,
  listNgoOffersController,
  markNgoOfferInProgressController,
  rejectNgoOfferController,
};
