import {
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notification.service.js";

async function listNotificationsController(request, response, next) {
  try {
    const result = await listNotifications(
      request.user.id,
      request.validated.query,
    );

    response.json({
      status: "success",
      message: "Notifications retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function markNotificationAsReadController(request, response, next) {
  try {
    const notification = await markNotificationAsRead(
      request.user.id,
      request.validated.params.notificationId,
    );

    response.json({
      status: "success",
      message: "Notification marked as read",
      data: {
        notification,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function markAllNotificationsAsReadController(request, response, next) {
  try {
    const result = await markAllNotificationsAsRead(request.user.id);

    response.json({
      status: "success",
      message: "All notifications marked as read",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export {
  listNotificationsController,
  markAllNotificationsAsReadController,
  markNotificationAsReadController,
};
