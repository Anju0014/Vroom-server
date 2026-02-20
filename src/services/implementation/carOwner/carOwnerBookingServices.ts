import { ICarOwnerBookingService } from '@services/interfaces/carOwner/ICarOwnerBookingServices';

import ICarOwnerBookingRepository from '@repositories/interfaces/carOwner/ICarOwnerBookingRepository';

import { IBooking } from '@models/booking/bookingModel';
import { Stats } from '@app-types/stats';

class CarOwnerBookingService implements ICarOwnerBookingService {
  private _ownersBookingRepository: ICarOwnerBookingRepository;

  constructor(ownerBookingRepository: ICarOwnerBookingRepository) {
    this._ownersBookingRepository = ownerBookingRepository;
  }

  async getBookingsForCarOwner(
    carOwnerId: string,
    page: number,
    limit: number,
    search: string,
    status: string
  ): Promise<{ bookings: IBooking[]; total: number }> {
    const { bookings, total } = await this._ownersBookingRepository.getBookingsForCarOwner(
      carOwnerId,
      page,
      limit,
      search,
      status
    );
    return { bookings, total };
  }
  async markCarReceived(
    bookingId: string
    // carOwnerId: string
  ): Promise<IBooking> {
    const booking = await this._ownersBookingRepository.markCarReturned(
      bookingId
      // carOwnerId
    );

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.status !== 'confirmed') {
      throw new Error('Only confirmed bookings can be completed');
    }
    // if (booking.isPayoutCompleted) {
    //   throw new Error("Payout already completed");
    // }
    const totalAmount = booking.totalPrice;
    const platformFeeRate = 0.03; // 3%
    const platformFee = Math.round(totalAmount * platformFeeRate);
    const payoutAmount = totalAmount - platformFee;

    let wallet = await this._ownersBookingRepository.findWalletByUserId(
      booking.carOwnerId.toString()
    );

    if (!wallet) {
      wallet = await this._ownersBookingRepository.createWallet(booking.carOwnerId.toString());
    }

    if (!wallet) {
      throw new Error('Failed to create wallet');
    }

    wallet.balance += payoutAmount;
    wallet.transactions.push({
      transactionId: `payout_${booking.bookingId}_${Date.now()}`,
      type: 'credit',
      amount: payoutAmount,
      description: `Payout for booking ${booking.bookingId}`,
      date: new Date(),
    });

    await this._ownersBookingRepository.saveWallet(wallet);
    await booking.save();

    return booking;
  }

  async getOwnerStats(carOwnerId: string): Promise<Stats> {
    const [totalCars, totalBookings, activeRentals] = await Promise.all([
      this._ownersBookingRepository.countCars(carOwnerId),
      this._ownersBookingRepository.countBookings(carOwnerId),
      this._ownersBookingRepository.countActiveBookings(carOwnerId),
    ]);

    return {
      totalCars,
      totalBookings,
      activeRentals,
    };
  }
}
export default CarOwnerBookingService;
