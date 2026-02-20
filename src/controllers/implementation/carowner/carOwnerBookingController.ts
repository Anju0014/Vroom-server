import { Request,Response } from 'express';
import { CustomRequest } from '@middlewares/authMiddleWare';
import { MESSAGES } from '@constants/message';
import { StatusCode } from '@constants/statusCode';
import ICarOwnerBookingController from '@controllers/interfaces/carowner/ICarOwnerBookingController';
import { ICarOwnerBookingService } from '@services/interfaces/carOwner/ICarOwnerBookingServices';
import { Booking } from '@models/booking/bookingModel';
import { generateViewRecieptPresignedUrl } from '@services/s3Service';
import { OwnerBookingListResponseDTO } from '@dtos/booking/carOwnerBookingList.response.dto';
import { toBookingDTOs } from '@mappers/ownerBooking.mapper';
import logger from '@utils/logger';

class CarOwnerBookingController implements ICarOwnerBookingController {
  private _ownerBookingService: ICarOwnerBookingService;

  constructor(_ownerBookingService: ICarOwnerBookingService) {
    this._ownerBookingService = _ownerBookingService;
  }

  async getCarOwnerBookings(req: CustomRequest, res: Response) {
    try {
      const carOwnerId = req.userId;
      if (!carOwnerId) {
        res
          .status(StatusCode.NOT_FOUND)
          .json({ success: false, message: MESSAGES.ERROR.NO_OWNER_ID_FOUND });
        return;
      }
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 9;
      if (page < 1 || limit < 1 || limit > 100) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.INVALID_PAGE_OR_LIMIT,
        });
      }
       const search = req.query.search as string|| '';
        const status = req.query.status as string ||'' ;
      const { bookings, total } = await this._ownerBookingService.getBookingsForCarOwner(
        carOwnerId,
        page,
        limit,
        search,
        status,
      );
      console.log("bookings......",bookings)
      const bookingDTOs = await toBookingDTOs(bookings);
      const response: OwnerBookingListResponseDTO = {
        bookings: bookingDTOs,
        total,
      };

      res.status(StatusCode.OK).json({
        success: true,
        ...response,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getReceiptUrl(req: CustomRequest, res: Response) {
    try {
      const { bookingId } = req.params;
      logger.info('bookingId', bookingId);
      const userId = req.userId;
      if (!bookingId) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.INVALID_BOOKING_ID,
        });
        return;
      }

      if (!userId) {
        res.status(StatusCode.UNAUTHORIZED).json({
          success: false,
          message: MESSAGES.ERROR.UNAUTHORIZED,
        });
        return;
      }

      const booking = await Booking.findById(bookingId);

      if (!booking || !booking.receiptKey) {
        res.status(StatusCode.NOT_FOUND).json({
          success: false,
          message: MESSAGES.ERROR.RECEIPT_NOT_FOUND,
        });
        return;
      }

      const isAuthorized =
        booking.userId.toString() === userId || booking.carOwnerId.toString() === userId;

      if (!isAuthorized) {
        res.status(StatusCode.FORBIDDEN).json({
          success: false,
          message: MESSAGES.ERROR.FORBIDDEN,
        });
        return;
      }

      const url = await generateViewRecieptPresignedUrl(booking.receiptKey);

      logger.info(url);
      res.status(StatusCode.OK).json({
        success: true,
        url,
      });
    } catch (error) {
      this.handleError(res, error);
    }
  }

   async markCarReturned(req: Request, res: Response) {
     try {
      const{ bookingId } = req.params;
      console.log(bookingId)
      if(!bookingId){
        console.log("error")
        return
      }
      // const carOwnerId = req.userId; 
      console.log("reached here*****")
      // if(!carOwnerId){
      //   console.log("owneidmissing")
      //   res.status(StatusCode.NOT_FOUND).json({
      //     success:false,
      //     message:"not authenticated"
      //   })
      //   return
      // }

      const updatedBooking =
        await this._ownerBookingService.markCarReceived(
          bookingId,
          // carOwnerId
        );

      res.status(StatusCode.OK).json({
        success: true,
        message: "Car marked as received successfully",
      });
    } catch (error) {
      this.handleError(res, error);
    }
  
    }

    async getOwnerStats(req: CustomRequest, res: Response): Promise<void> {
        try {
          const carOwnerId = req.userId;
      if (!carOwnerId) {
        res
          .status(StatusCode.NOT_FOUND)
          .json({ success: false, message: MESSAGES.ERROR.NO_OWNER_ID_FOUND });
        return;
      }
          const stats= await this._ownerBookingService.getOwnerStats(carOwnerId);
          console.log("stats",stats)
          res.status(StatusCode.OK).json({
            success: true,
            message: MESSAGES.SUCCESS.STATS_RETRIEVED ?? 'Vroom stats retrieved successfully',
            data:stats
          });
        } catch (error) {
          this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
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

export default CarOwnerBookingController;
