import { IBooking } from '@models/booking/bookingModel';
import { IWallet } from '@models/wallet/walletModel';

interface ICarOwnerBookingRepository {
  getBookingsForCarOwner(
    carOwnerId: string,
    page: number,
    limit: number,
    search: string,
    status: string
  ): Promise<{ bookings: IBooking[]; total: number }>;

  markCarReturned(
    bookingId: string
    // carownerId:string
  ): Promise<IBooking | null>;
  createWallet(userId: string): Promise<IWallet | null>;
  findWalletByUserId(userId: string): Promise<IWallet | null>;
  saveWallet(wallet: IWallet): Promise<IWallet | null>;
  countCars(carOwnerId: string): Promise<number>;
  countBookings(carOwnerId: string): Promise<number>;
  countActiveBookings(carOwnerId: string): Promise<number>;
}
export default ICarOwnerBookingRepository;
