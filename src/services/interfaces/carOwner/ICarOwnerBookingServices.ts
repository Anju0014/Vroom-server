import { Stats } from '@app-types/stats';
import { IBooking } from '@models/booking/bookingModel';

export interface ICarOwnerBookingService {
  getBookingsForCarOwner(
    carOwnerId: string,
    page: number,
    limit: number,
    search: string,
    status: string
  ): Promise<{ bookings: IBooking[]; total: number }>;

  markCarReceived(
    bookingId: string
    // carOwnerId: string
  ): Promise<IBooking>;
  getOwnerStats(carOwnerId: string): Promise<Stats>;
}
