import { Router } from 'express';
import CustomerController from '@controllers/implementation/customer/customerController';
import CustomerService from '@services/implementation/customer/customerServices';
import CustomerRepository from '@repositories/implementation/customer/customerRepository';

import CustomerCarAndBookingController from '@controllers/implementation/customer/customerCarAndBookingController';
import CustomerCarAndBookingService from '@services/implementation/customer/customerCarAndBookingServices';
import CustomerCarAndBookingRepository from '@repositories/implementation/customer/customerCarAndBookingRepository';

import CustomerDashBoardController from '@controllers/implementation/customer/customerDashBoardController';
import CustomerDashBoardService from '@services/implementation/customer/customerDashBoardServices';
import CustomerDashBoardRepository from '@repositories/implementation/customer/customerDashBoardRepository';

import authMiddleware from '@middlewares/authMiddleWare';
import NotificationService from '@services/implementation/notification/notificationServices';
import NotificationRepository from '@repositories/implementation/notification/notificationRepository';

const customerRouter = Router();

const customerRepository = new CustomerRepository();
const customerService = new CustomerService(customerRepository);
const customerController = new CustomerController(customerService);

const customerCarAndBookingRepository = new CustomerCarAndBookingRepository();

const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);

const customerCarAndBookingService = new CustomerCarAndBookingService(
  customerCarAndBookingRepository,
  notificationService
);
const customerCarAndBookingController = new CustomerCarAndBookingController(
  customerCarAndBookingService,
  customerCarAndBookingRepository
);

const customerDashBoardRepository = new CustomerDashBoardRepository();
const customerDashBoardService = new CustomerDashBoardService(customerDashBoardRepository);
const customerDashBoardController = new CustomerDashBoardController(customerDashBoardService);

customerRouter.post('/sign-up', (req, res) => customerController.registerBasicDetails(req, res));

customerRouter.post('/verify-otp', (req, res) => customerController.verifyOtp(req, res));

customerRouter.post('/resend-otp', (req, res) => customerController.resendOtp(req, res));

customerRouter.post('/forgot-password', (req, res) => customerController.forgotPassword(req, res));

customerRouter.post('/reset-password', (req, res) => customerController.resetPassword(req, res));

customerRouter.post('/login', (req, res) => customerController.login(req, res));

customerRouter.post('/me/password', authMiddleware, (req, res) =>
  customerController.changePassword(req, res)
);

customerRouter.post('/refresh-token', (req, res) =>
  customerController.renewRefreshAccessToken(req, res)
);

customerRouter.post('/auth/logout', (req, res) => customerController.logout(req, res));

customerRouter.post('/auth/google', (req, res) => customerController.googleSignIn(req, res));

// customerRouter.post('/googleSignOut', (req, res) => customerController.googleSignOut(req, res));

customerRouter.get('/me', authMiddleware, (req, res) =>
  customerController.getCustomerProfile(req, res)
);

customerRouter.put('/me', authMiddleware, (req, res) =>
  customerController.updateProfileCustomer(req, res)
);

customerRouter.put('/me/id-proof', authMiddleware, (req, res) =>
  customerController.updateProfileCustomerIdProof(req, res)
);

customerRouter.get('/checkblockstatus/:userId', authMiddleware, (req, res) =>
  customerController.getBlockStatus(req, res)
);

customerRouter.get('/car/nearby', (req, res) =>
  customerCarAndBookingController.getNearbyCars(req, res)
);

customerRouter.get('/car/featured', (req, res) =>
  customerCarAndBookingController.getFeaturedCars(req, res)
);

customerRouter.get('/cars', (req, res) => customerCarAndBookingController.getAllCars(req, res));

customerRouter.get('/car/car-details/:carId', (req, res) =>
  customerCarAndBookingController.getCarDetail(req, res)
);

customerRouter.get('/car/booking-details/:carId', (req, res) =>
  customerCarAndBookingController.getbookedDatesCars(req, res)
);

customerRouter.post('/bookings/create', (req, res) =>
  customerCarAndBookingController.createPendingBooking(req, res)
);
customerRouter.get('/bookings/availability', (req, res) =>
  customerCarAndBookingController.checkBookingAvailability(req, res)
);
customerRouter.patch(`/bookings/:bookingId/confirm`, (req, res) =>
  customerCarAndBookingController.confirmBooking(req, res)
);
customerRouter.patch(`/bookings/:bookingId/pendingBooking`, (req, res) =>
  customerCarAndBookingController.updatePendingBooking(req, res)
);
customerRouter.patch(`/bookings/:bookingId/fail`, (req, res) =>
  customerCarAndBookingController.failedBooking(req, res)
);

customerRouter.get('/me/bookings', authMiddleware, (req, res) =>
  customerDashBoardController.getCustomerBookingDetails(req, res)
);

customerRouter.get('/me/wallet', authMiddleware, (req, res) =>
  customerDashBoardController.getCustomerwalletDetails(req, res)
);
customerRouter.patch(`/bookings/:bookingId/cancel`, (req, res) =>
  customerDashBoardController.cancelBooking(req, res)
);

customerRouter.post(`/tracking/update`, (req, res) =>
  customerCarAndBookingController.updateCarTracking(req, res)
);

customerRouter.get(`/bookings/:bookingId`, (req, res) =>
  customerCarAndBookingController.getBookingById(req, res)
);
customerRouter.post(`/bookings/:bookingId/request-pickup-otp`, authMiddleware, (req, res) =>
  customerCarAndBookingController.requestPickupOtp(req, res)
);
customerRouter.post(`/bookings/:bookingId/verify-pickup-otp`, authMiddleware, (req, res) =>
  customerCarAndBookingController.verifyPickupOtp(req, res)
);

customerRouter.get('/bookings/getBalance', authMiddleware, (req, res) => {
  console.log(' Wallet balance endpoint hit!');
  customerCarAndBookingController.getWalletBalance(req, res);
});

customerRouter.post(`/bookings/:bookingId/verify-pickup-otp`, authMiddleware, (req, res) =>
  customerCarAndBookingController.verifyPickupOtp(req, res)
);

customerRouter.get('/test', authMiddleware, (req, res) => {
  console.log(' Wallet balance endpoint hit!');
  customerCarAndBookingController.getWalletBalance(req, res);
});
customerRouter.post(`/bookings/payWithWalletBalance`, authMiddleware, (req, res) =>
  customerCarAndBookingController.payWithWallet(req, res)
);

export default customerRouter;
