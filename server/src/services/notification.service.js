import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  message: true,
  relatedNgoId: true,
  isRead: true,
  createdAt: true,
  readAt: true,
  relatedNgo: {
    select: {
      id: true,
      organizationName: true,
      verificationStatus: true,
    },
  },
};

async function listNotifications(userId, { unreadOnly, page, limit }) {
  const where = {
    userId,
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const [unreadCount, totalItems, notifications] = await prisma.$transaction([
    prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    }),
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
      select: notificationSelect,
    }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function markNotificationAsRead(userId, notificationId) {
  return prisma.$transaction(async (transaction) => {
    const notification = await transaction.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
      select: {
        id: true,
        isRead: true,
      },
    });

    if (!notification) {
      throw new AppError("Notification not found", 404);
    }

    if (notification.isRead) {
      return transaction.notification.findUnique({
        where: {
          id: notificationId,
        },
        select: notificationSelect,
      });
    }

    return transaction.notification.update({
      where: {
        id: notificationId,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
      select: notificationSelect,
    });
  });
}

async function markAllNotificationsAsRead(userId) {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  return {
    updatedCount: result.count,
  };
}

export {
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
};
