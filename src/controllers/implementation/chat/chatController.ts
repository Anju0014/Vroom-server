import { Response, Request } from 'express';
import { CustomRequest } from '@middlewares/authMiddleWare';
import { StatusCode } from '@constants/statusCode';

import IChatController from '@controllers/interfaces/chat/IChatController';
import { IChatService } from '@services/interfaces/chat/IChatServices';
import { MESSAGES } from '@constants/message';
import logger from '@utils/logger';

class ChatController implements IChatController {
  private _chatService: IChatService;

  constructor(_chatService: IChatService) {
    this._chatService = _chatService;
  }

  async getChatHistory(req: Request, res: Response): Promise<void> {
    try {
      const { roomId } = req.params;
      logger.info(',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', roomId);
      const messages = await this._chatService.fetchMessages(roomId);
      res.status(StatusCode.OK).json(messages);
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async getOwnerChats(req: CustomRequest, res: Response) {
    console.log("reached at ownerchats")
    const ownerId = req.userId;
    if (!ownerId) {
      logger.warn('missing');
      res.status(StatusCode.UNAUTHORIZED).json({
       success: false,
       message: 'Unauthorized',
     
      })
       return
    }

    try {
      const chats = await this._chatService.fetchOwnerChats(ownerId);
      logger.info('ChatService', chats);
      res.status(StatusCode.OK).json(chats);
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }


    async getCustomerChats(req: CustomRequest, res: Response) {
    const customerId = req.userId;
    if (!customerId) {
         res.status(StatusCode.UNAUTHORIZED).json({
       success: false,
       message: 'Unauthorized',
     
      })
      logger.warn('missing');
      return;
    }

    try {
      const chats = await this._chatService.fetchCustomerChats(customerId);
      logger.info('ChatService', chats);
      res.status(StatusCode.OK).json(chats);
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }
  private handleError(
    res: Response,
    error: unknown,
    statusCode: StatusCode = StatusCode.INTERNAL_SERVER_ERROR
  ): void {
    logger.error('Error:', error);

    const errorMessage = error instanceof Error ? error.message : MESSAGES.ERROR.SERVER_ERROR;

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
}
export default ChatController;
