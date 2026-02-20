import ICarOwnerBookingRepository from '@repositories/interfaces/carOwner/ICarOwnerBookingRepository';
import { BaseRepository } from '@repositories/base/BaseRepository';
import { Car, ICar } from '@models/car/carModel';
import { Booking, IBooking } from '@models/booking/bookingModel';
import { IWallet, Wallet } from '@models/wallet/walletModel';
import logger from '@utils/logger';
import { StdioNull } from 'node:child_process';

class CarOwnerBookingRepository extends BaseRepository<ICar> implements ICarOwnerBookingRepository {
  constructor() {
    super(Car);
  }

  // async getBookingsForCarOwner(
  //   carOwnerId: string,
  //   page: number,
  //   limit: number,
  //   search:string,
  //   status:string,
  // ): Promise<{ bookings: IBooking[]; total: number }> {
  //   const query = {
  //     carOwnerId: carOwnerId,
  //     status: { $in: ['confirmed', 'cancelled'] },
  //   };

  //   const total = await Booking.countDocuments(query);

  //   const bookings = await Booking.find(query)
  //     .populate({
  //       path: 'userId',
  //       select: '_id fullName email',
  //     })
  //     .populate({
  //       path: 'carId',
  //       select: '_id carName brand model',
  //     })
  //     .sort({ createdAt: -1 })
  //     .skip((page - 1) * limit)
  //     .limit(limit);

  //   return { bookings, total };
  // }

  async getBookingsForCarOwner(
    carOwnerId: string,
    page: number,
    limit: number,
    search?: string,
    status?: string
  ): Promise<{ bookings: IBooking[]; total: number }> {
    const query: any = {
      carOwnerId,
      status: { $in: ['confirmed', 'cancelled'] },
    };

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');

      query.$or = [
        { bookingId: regex },
        { 'carId.carName': regex },
        { 'carId.brand': regex },
        { 'carId.model': regex },
        { 'userId.fullName': regex },
        { 'userId.email': regex },
      ];
    }

    const total = await Booking.countDocuments(query);

    const bookings = await Booking.find(query)
      .populate({
        path: 'userId',
        select: '_id fullName email',
      })
      .populate({
        path: 'carId',
        select: '_id carName brand model',
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return { bookings, total };
  }

  // async markCarReturned(bookingId: string,carOwnerId:string):Promise<IBooking|null> {
  //     return Booking.findByIdAndUpdate(
  //       bookingId,
  //       {
  //         isCarReturned: true,
  //       },
  //       { new: true }
  //     );
  //   }
  async markCarReturned(
    bookingId: string
    // carOwnerId: string
  ): Promise<IBooking | null> {
    console.log(bookingId);
    return Booking.findOneAndUpdate(
      {
        bookingId,
        // carOwnerId,
        // isCarReturned: false,
      },
      {
        $set: { isCarReturned: true },
      },
      { new: true }
    );
  }

  async findWalletByUserId(userId: string): Promise<IWallet | null> {
    return Wallet.findOne({ userId, userType: 'CarOwner' });
  }

  async createWallet(userId: string): Promise<IWallet> {
    const wallet = new Wallet({
      userId,
      userType: 'CarOwner',
      balance: 0,
      transactions: [],
    });
    await wallet.save();
    logger.info('Wallet created for userId:', userId);
    return wallet;
  }

  async saveWallet(wallet: IWallet): Promise<IWallet | null> {
    return Wallet.findOneAndUpdate({ userId: wallet.userId }, wallet, { new: true });
  }

  async countCars(carOwnerId: string): Promise<number> {
    return Car.countDocuments({
      owner: carOwnerId,
      verifyStatus: 1,
      isDeleted: false,
      available: true,
    });
  }

  async countBookings(carOwnerId: string): Promise<number> {
    return Booking.countDocuments({
      carOwnerId,
      status: { $in: ['confirmed', 'cancelled', 'completed', 'active'] },
    });
  }

  async countActiveBookings(carOwnerId: string): Promise<number> {
    const today = new Date();

    return Booking.countDocuments({
      carOwnerId,
      status: 'confirmed',
      startDate: { $lte: today },
      endDate: { $gte: today },
    });
  }
}
export default CarOwnerBookingRepository;
