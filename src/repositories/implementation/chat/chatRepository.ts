import ChatMessage, { IChatMessage } from '../../../models/chatMessage/chatMessageModel';

import IChatRepository from '@repositories/interfaces/chat/IChatRepository';
import { BaseRepository } from '@repositories/base/BaseRepository';
import { Booking } from '@models/booking/bookingModel';
import { Customer } from '@models/customer/customerModel';
import { CarOwner } from '@models/carowner/carOwnerModel';
import logger from '@utils/logger';

class ChatRepository extends BaseRepository<IChatMessage> implements IChatRepository {
  constructor() {
    super(ChatMessage);
  }

  async saveMessage(
    roomId: string,
    senderId: string,
    receiverId: string,
    message: string
  ): Promise<IChatMessage> {
    const user = (await Customer.findById(senderId)) || (await CarOwner.findById(senderId));
    if (!user) throw new Error('Sender not found');

    return await ChatMessage.create({
      roomId,
      senderId,
      receiverId,
      participants: [senderId, receiverId],
      senderName: user.fullName,
      senderRole: user.role,
      message,
      timestamp: new Date(),
    });
  }

  // async saveMessage(data: Partial<IChatMessage>): Promise<IChatMessage> {
  //   let user = await Customer.findById(data.senderId);
  //   if (!user) {
  //     user = await CarOwner.findById(data.senderId);
  //   }

  //   if (!user) {
  //     throw new Error('Sender not found');
  //   }

  //   const message = await ChatMessage.create({
  //     ...data,
  //     senderName: user.fullName,
  //     senderRole: user.role,
  //     timestamp: new Date(),
  //   });

  //   return message;
  // }
  async getMessagesByRoom(roomId: string): Promise<IChatMessage[]> {
    return await ChatMessage.find({ roomId }).sort({ timestamp: 1 }).limit(50).lean();
  }
 async getActiveChatsByOwner(ownerId: string): Promise<IChatMessage[]> {
    // Find all messages where owner is a participant
    const messages = await ChatMessage.find({ participants: ownerId })
      .sort({ timestamp: 1 })
      .lean();

    return messages;
  }

  async getActiveChatsByCustomer(customerId: string): Promise<IChatMessage[]> {
    const messages = await ChatMessage.find({ participants: customerId })
      .sort({ timestamp: 1 })
      .lean();

    return messages;
  }
}

  // async getActiveChatsByOwner(ownerId: string): Promise<IChatMessage[]> {
  //   const bookings = await Booking.find({ carOwnerId: ownerId }).select('bookingId');
  //   logger.info('bookings', bookings);
  //   const bookingIds = bookings.map((b) => b.bookingId);

  //   const chats = await ChatMessage.find({ roomId: { $in: bookingIds } }).sort({ timestamp: 1 });

  //   logger.info('chats', chats);
  //   return chats;
  // }

export default ChatRepository;
