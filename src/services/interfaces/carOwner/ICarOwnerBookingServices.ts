import { IBooking } from '@models/booking/bookingModel';

export interface ICarOwnerBookingService {
  getBookingsForCarOwner(
    carOwnerId: string,
    page: number,
    limit: number,
    search:string,
    status:string,
  ): Promise<{ bookings: IBooking[]; total: number }>;
}
