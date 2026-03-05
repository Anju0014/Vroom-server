import { INotification } from '@models/notification/notificationModel';
interface INotificationRepository {
  create(data: Partial<INotification>): Promise<INotification>;
  findByUserId(userId: string, limit: number): Promise<INotification[]>;
  markAllAsRead(userId: string): Promise<void>;
  getUnReadCount(userId: string): Promise<number>;
}
export default INotificationRepository;
