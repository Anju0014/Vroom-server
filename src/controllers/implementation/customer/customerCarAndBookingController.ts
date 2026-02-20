import { Response, Request } from 'express';
import { CustomRequest } from '@middlewares/authMiddleWare';
import { MESSAGES } from '@constants/message';
import { StatusCode } from '@constants/statusCode';

import ICustomerCarAndBookingController from '@controllers/interfaces/customer/ICustomerCarAndBookingController';
import { ICustomerCarAndBookingService } from '@services/interfaces/customer/ICustomerCarAndBookingServices';
import { generateAndUploadReceipt } from '@services/receiptService';
import { Booking } from '@models/booking/bookingModel';
import { CustomerCarMapper } from '@mappers/customerCar.mapper';
import logger from '@utils/logger';
import { Wallet } from '@models/wallet/walletModel';
import crypto from 'crypto';
import ICustomerCarAndBookingRepository from '@repositories/interfaces/customer/ICustomerCarAndBookingRepository';

class CustomerCarAndBookingController implements ICustomerCarAndBookingController {
  private _customerCarService: ICustomerCarAndBookingService;
  private _customerCarRepository: ICustomerCarAndBookingRepository;

  constructor(
    _customerCarService: ICustomerCarAndBookingService,
    _customerCarRepository: ICustomerCarAndBookingRepository
  ) {
    this._customerCarService = _customerCarService;
    this._customerCarRepository = _customerCarRepository;
  }

  async getNearbyCars(req: Request, res: Response): Promise<void> {
    const { lat, lng, maxDistance = '50' } = req.query;

    if (!lat || !lng) {
      res.status(StatusCode.BAD_REQUEST).json({
        success: false,
        message: MESSAGES.ERROR.MISSING_COORDINATES,
      });
      return;
    }

    try {
      const cars = await this._customerCarService.getNearbyCars(
        parseFloat(lat as string),
        parseFloat(lng as string),
        parseFloat(maxDistance as string)
      );
      res.status(StatusCode.OK).json({ success: true, data: CustomerCarMapper.toCarDTOs(cars) });
    } catch (err) {
      this.handleError(res, err);
    }
  }

  async getFeaturedCars(req: Request, res: Response): Promise<void> {
    try {
      logger.info('featuredcars');
      const cars = await this._customerCarService.getFeaturedCars();
      res.status(StatusCode.OK).json({ success: true, data: CustomerCarMapper.toCarDTOs(cars) });
    } catch (err) {
      this.handleError(res, err);
    }
  }

  async getAllCars(req: CustomRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 9;
      const search = req.query.search as string;
      const minPrice = parseFloat(req.query.minPrice as string) || 0;
      const maxPrice = parseFloat(req.query.maxPrice as string) || Infinity;
      const carType = req.query.carType as string;
      const location = req.query.location as string;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      logger.info(
        'reached at getAllCars controller',
        search,
        minPrice,
        maxPrice,
        carType,
        location
      );
      if (page < 1 || limit < 1 || limit > 100) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.INVALID_PAGE_OR_LIMIT,
        });
        return;
      }

      const cars = await this._customerCarService.getAllCars(page, limit, {
        search,
        minPrice,
        maxPrice,
        carType,
        location,
        startDate,
        endDate,
      });
      const total = await this._customerCarService.getCarsCount({
        search,
        minPrice,
        maxPrice,
        carType,
        location,
        startDate,
        endDate,
      });
      logger.info('Cars:', cars, 'Total:', total);

      res.status(StatusCode.OK).json({ data: CustomerCarMapper.toCarDTOs(cars), total });
    } catch (error) {
      logger.error('Failed to fetch cars:', error);
      res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: MESSAGES.ERROR.INTERNAL_SERVER_ERROR,
      });
    }
  }

  async getCarDetail(req: Request, res: Response): Promise<void> {
    try {
      const { carId } = req.params;
      const car = await this._customerCarService.getCarDetail(carId);
      if (!car) {
        res.status(StatusCode.NOT_FOUND).json({
          success: false,
          message: MESSAGES.ERROR.NOT_FOUND,
        });
        return;
      }
      res.status(StatusCode.OK).json({
        success: true,
        // data: CustomerCarMapper.toCarDetailDTO(car)
        data: car,
      });
    } catch (err) {
      this.handleError(res, err);
    }
  }

  async getbookedDatesCars(req: Request, res: Response): Promise<void> {
    try {
      const { carId } = req.params;
      if (!carId) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_CAR_ID,
        });
        return;
      }

      const bookedRanges = await this._customerCarService.getBookedDateRanges(carId);
      logger.info('bookedRanges', bookedRanges);
      res.status(StatusCode.OK).json({
        success: true,
        // data: CustomerCarMapper.toBookedDateRangeDTO(bookedRanges)
        data: bookedRanges,
      });
    } catch (err) {
      this.handleError(res, err);
    }
  }

  async checkBookingAvailability(req: Request, res: Response): Promise<void> {
    logger.info('reached availability point');
    try {
      const { carId, startDate, endDate } = req.query;

      const bookings = await Booking.find({
        carId,
        $or: [
          {
            status: 'confirmed',
            startDate: { $lte: endDate },
            endDate: { $gte: startDate },
          },
          {
            status: 'pending',
            lockedUntil: { $gte: new Date() },
            startDate: { $lte: endDate },
            endDate: { $gte: startDate },
          },
        ],
      });

      if (bookings.length > 0) {
        logger.warn(false);
        res.json({ available: false });
        return;
      }
      logger.info(true);
      res.json({ available: true });
      return;
    } catch (err) {
      logger.error(err);
      res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: 'Server error' });
    }
  }

  async createPendingBooking(req: Request, res: Response): Promise<void> {
    try {
      const bookingId = await this._customerCarService.createPendingBooking(req.body);
      logger.info(bookingId);
      res.status(StatusCode.CREATED).json({ success: true, bookingId });
    } catch (err) {
      this.handleError(res, err, StatusCode.BAD_REQUEST);
    }
  }
  async updatePendingBooking(req: Request, res: Response): Promise<void> {
    try {
      const { bookingId } = req.params;
      const { status } = req.body;

      if (!status) {
        res.status(StatusCode.NOT_FOUND).json({ message: 'Status is required' });
        return;
      }

      const booking = await Booking.findById(bookingId);
      if (!booking) {
        res.status(StatusCode.NOT_FOUND).json({ message: 'Booking not found' });
        return;
      }

      booking.status = status;
      await booking.save();

      res.status(StatusCode.OK).json({ message: 'Booking updated', booking });
    } catch (error) {
      logger.error(error);
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async confirmBooking(req: Request, res: Response): Promise<void> {
    const { bookingId } = req.params;
    // const { paymentIntentId } = req.body;
    // if (!paymentIntentId) {
    //   res.status(StatusCode.BAD_REQUEST).json({
    //     success: false,
    //     message: MESSAGES.ERROR.MISSING_PAYMENT_INTENT,
    //   });
    //   return;
    // }
    const { transactionId, paymentMethod } = req.body; // 'wallet' or 'stripe'

    if (!transactionId || !paymentMethod) {
      res
        .status(StatusCode.BAD_REQUEST)
        .json({ success: false, message: 'Missing transactionId or paymentMethod' });
      return;
    }

    try {
      // await this._customerCarService.confirmBooking(bookingId, paymentIntentId);
      await this._customerCarService.confirmBooking(bookingId, transactionId, paymentMethod);
      const receiptKey = await generateAndUploadReceipt(bookingId);
      res.status(StatusCode.OK).json({ success: true, bookingId, receiptKey });
    } catch (err) {
      this.handleError(res, err, StatusCode.BAD_REQUEST);
    }
  }
  // async confirmBooking(req: Request, res: Response): Promise<void> {
  //   const { bookingId } = req.params;
  //   const { paymentIntentId } = req.body;
  //   if (!paymentIntentId) {
  //     res.status(StatusCode.BAD_REQUEST).json({
  //       success: false,
  //       message: MESSAGES.ERROR.MISSING_PAYMENT_INTENT,
  //     });
  //     return;
  //   }
  //   try {
  //     await this._customerCarService.confirmBooking(bookingId, paymentIntentId);
  //     const receiptKey = await generateAndUploadReceipt(bookingId);
  //     res.status(StatusCode.OK).json({ success: true, bookingId, receiptKey });
  //   } catch (err) {
  //     this.handleError(res, err, StatusCode.BAD_REQUEST);
  //   }
  // }

  async failedBooking(req: Request, res: Response): Promise<void> {
    const { bookingId } = req.params;
    try {
      await this._customerCarService.failedBooking(bookingId);
      res.status(StatusCode.OK).json({ success: true });
    } catch (err) {
      this.handleError(res, err, StatusCode.BAD_REQUEST);
    }
  }

  async updateCarTracking(req: Request, res: Response): Promise<void> {
    try {
      const { bookingId, token, lat, lng } = req.body;

      await this._customerCarService.updateTrackingLocation({
        bookingId,
        token,
        lat,
        lng,
      });

      res.status(StatusCode.OK).json({ success: true });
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

  async getBookingById(req: Request, res: Response): Promise<void> {
    const { bookingId } = req.params;
    console.log(bookingId);
    // const userId = req.userId; // from JWT middleware

    const booking = await Booking.findOne({
      bookingId: bookingId,
      // userId,
    });

    if (!booking) {
      console.log('error occured');
      res.status(StatusCode.NOT_FOUND).json({ message: 'Booking not found' });
      return;
    }

    console.log('booking->', booking);
    res.json({ data: booking });
  }

  async requestPickupOtp(req: CustomRequest, res: Response): Promise<void> {
    const { bookingId } = req.params;
    const userId = req.userId;

    const booking = await Booking.findOne({
      bookingId: bookingId,
      userId,
      // pickupVerified: false,
    }).populate('userId', 'email');

    if (!booking) {
      console.log('error');
      res.status(StatusCode.NOT_FOUND).json({ message: 'Booking not found' });
      return;
    }

    const otp = crypto.randomInt(100000, 999999).toString();

    booking.pickupOtp = crypto.createHash('sha256').update(otp).digest('hex');

    booking.pickupOtpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min

    await booking.save();

    console.log(booking);
    // await sendEmail({
    //   to: booking.userId.email,
    //   ...pickupOtpTemplate(otp, booking._id),
    // });

    res.json({ message: 'Pickup OTP sent to your email' });
  }

  async verifyPickupOtp(req: CustomRequest, res: Response): Promise<void> {
    const { bookingId } = req.params;
    const { otp } = req.body;
    const userId = req.userId;

    const booking = await Booking.findOne({
      bookingId: bookingId,
      userId,
      // pickupVerified: false,
    });

    if (!booking || !booking.pickupOtp) {
      console.log('error ....', booking.pickupOtp);
      res.status(StatusCode.BAD_REQUEST).json({ message: 'Invalid request' });
      return;
    }

    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    if (booking.pickupOtp !== hashedOtp || booking.pickupOtpExpiresAt < new Date()) {
      console.log('error in otp');
      res.status(StatusCode.BAD_REQUEST).json({ message: 'Invalid or expired OTP' });
      return;
    }

    booking.pickupVerified = true;
    booking.pickupOtp = undefined;
    booking.pickupOtpExpiresAt = undefined;
    await booking.save();

    res.json({ message: 'Pickup verified successfully' });
  }

  // async getBookingById(req: Request, res: Response) {
  //   const { bookingId } = req.body;
  //    const booking = await Booking.findById(bookingId).populate("userId", "email name");
  //   if (!booking) {
  //     return res.status(404).json({ message: "Booking not found" });
  //   }

  // res.json(booking);
  // }

  // async requestPickupOtp(req: Request, res: Response) {
  //   const { bookingId } = req.body;

  //   const booking = await Booking.findById(bookingId).populate("userId", "email name");
  //   if (!booking) {
  //     return res.status(404).json({ message: "Booking not found" });
  //   }

  //   const otp = crypto.randomInt(100000, 999999).toString();

  //   booking.pickupOtp = otp;
  //   booking.pickupOtpExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
  //   await booking.save();

  //   const emailContent = pickupOtpTemplate(otp, booking._id);
  //   await sendEmail({
  //     to: booking.userId.email,
  //     ...emailContent,
  //   });

  //   res.json({ message: "Pickup OTP sent successfully" });
  // }

  // async verifyPickupOtp(req: Request, res: Response) {
  //   const { bookingId, otp } = req.body;

  //   const booking = await Booking.findById(bookingId);

  //   if (
  //     !booking ||
  //     booking.pickupOtp !== otp ||
  //     booking.pickupOtpExpiresAt < new Date()
  //   ) {
  //     return res.status(400).json({ message: "Invalid or expired OTP" });
  //   }

  //   booking.pickupVerified = true;
  //   booking.pickupOtp = undefined;
  //   booking.pickupOtpExpiresAt = undefined;
  //   await booking.save();

  //   res.json({ message: "Pickup verified successfully" });
  // };

  // async payWithWallet(req: CustomRequest, res: Response):Promise<void> {
  //   const { bookingId, amount } = req.body;
  //   const userId = req.userId;

  //   const wallet = await Wallet.findOne({ userId });

  //   if (!wallet) {
  //     console.log("show wallet no")
  //     res.status(404).json({ message: 'Wallet not found' });
  //     return
  //   }

  //   if (wallet.balance < amount) {
  //     res.status(400).json({ message: 'Insufficient wallet balance' });
  //     return
  //   }

  //   // deduct wallet
  //   wallet.balance -= amount;
  //   wallet.transactions.push({
  //     type: 'payment',
  //     amount,
  //     description: `Booking payment - ${bookingId}`,
  //     date: new Date(),
  //   });

  //   await wallet.save();

  //   // update booking
  //   await Booking.findByIdAndUpdate(bookingId, {
  //     paymentStatus: 'paid',
  //     paymentMethod: 'wallet',
  //   });

  //   res.json({ success: true });
  // };
  async payWithWallet(req: CustomRequest, res: Response): Promise<void> {
    const { bookingId, amount } = req.body;
    const userId = req.userId;

    const wallet = await Wallet.findOne({ userId });
    const booking = await Booking.findOne({ _id: bookingId });
    if (!wallet) {
      console.log('show wallet no');
      res.status(StatusCode.NOT_FOUND).json({ message: 'Wallet not found' });
      return;
    }
    if (!booking) {
      // console.log("show wallet no")
      res.status(StatusCode.NOT_FOUND).json({ message: 'booking not found' });
      return;
    }

    if (wallet.balance < amount) {
      res.status(StatusCode.BAD_REQUEST).json({ message: 'Insufficient wallet balance' });
      return;
    }
    if (!booking.bookingId) {
      booking.bookingId = await this._customerCarRepository.generateBookingId();
      await booking.save(); // save generated bookingId
    }

    const transactionId = `wallet_${booking.bookingId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    // Deduct wallet
    wallet.balance -= amount;
    wallet.transactions.push({
      transactionId,
      type: 'payment',
      amount,
      description: `Booking payment - ${booking.bookingId}`,
      date: new Date(),
    });
    await wallet.save();

    // Update booking payment info
    await Booking.findByIdAndUpdate(bookingId, {
      paymentStatus: 'paid',
      paymentMethod: 'wallet',
    });

    // Call unified confirm booking
    try {
      await this._customerCarService.confirmBooking(bookingId, transactionId, 'wallet');
      const receiptKey = await generateAndUploadReceipt(bookingId);
      res.json({ success: true, bookingId, transactionId, receiptKey });
    } catch (err) {
      console.error('Booking confirmation failed after wallet payment:', err);
      res.json({
        success: true,
        bookingId,
        transactionId,
        warning: 'Payment succeeded but booking confirmation failed',
      });
    }
  }

  async getWalletBalance(req: CustomRequest, res: Response): Promise<void> {
    console.log('come');
    const userId = req.userId;

    const wallet = await Wallet.findOne({ userId });

    if (!wallet) {
      console.log('no wallet');
      res.status(StatusCode.NOT_FOUND).json({ message: 'Wallet not found' });
      return;
    }
    console.log(wallet.balance);
    res.json({ balance: wallet.balance });
  }
}

export default CustomerCarAndBookingController;
