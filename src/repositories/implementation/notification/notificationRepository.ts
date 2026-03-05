import { Notification, INotification } from '@models/notification/notificationModel';
import { BaseRepository } from '@repositories/base/BaseRepository';
import INotificationRepository from '@repositories/interfaces/notification/INotificationRepository';

export class NotificationRepository
  extends BaseRepository<INotification>
  implements INotificationRepository
{
  constructor() {
    super(Notification);
  }
  async create(data: Partial<INotification>): Promise<INotification> {
    return await Notification.create(data);
  }

  async findByUserId(userId: string, limit = 10): Promise<INotification[]> {
    return await Notification.find({ userId }).sort({ createdAt: -1 }).limit(limit);
  }

  async markAllAsRead(userId: string): Promise<void> {
   
     const notification=await Notification.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true } }
    )
    console.log("notification",notification)
    return 
  }

  async getUnReadCount(userId: string): Promise<number> {
    return await Notification.countDocuments({ userId, isRead: false });
  }
}
export default NotificationRepository;
