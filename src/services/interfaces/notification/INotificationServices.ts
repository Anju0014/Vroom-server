import { CreateNotificationDto, NotificationResponseDto } from '@dtos/notification.dto';
export interface INotificationService {
  create(dto: CreateNotificationDto): Promise<NotificationResponseDto>;
  getByUserId(userId: string): Promise<NotificationResponseDto[]>;
  markAllAsRead(userId: string): Promise<void>;
  getUnReadCount(userId: string): Promise<number>;
}
