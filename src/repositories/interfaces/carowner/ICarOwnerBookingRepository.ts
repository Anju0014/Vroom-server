import { IBooking } from '@models/booking/bookingModel';

interface ICarOwnerBookingRepository {
  getBookingsForCarOwner(
    carOwnerId: string,
    page: number,
    limit: number,
    search:string,
    status:string,
  ): Promise<{ bookings: IBooking[]; total: number }>;
}
export default ICarOwnerBookingRepository;
