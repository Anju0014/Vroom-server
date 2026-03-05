import { Router } from 'express';
import CarOwnerController from '@controllers/implementation/carOwner/carownerController';
import CarOwnerService from '@services/implementation/carOwner/carOwnerServices';
import CarOwnerRepository from '@repositories/implementation/carOwner/carOwnerRepository';
import authMiddleware, { verifyRole } from '@middlewares/authMiddleWare';

import CarOwnerCarsController from '@controllers/implementation/carOwner/carOwnerCarsController';
import CarOwnerCarsService from '@services/implementation/carOwner/carOwnerCarsServices';
import CarOwnerCarsRepository from '@repositories/implementation/carOwner/carOwnerCarsRepository';

import CarOwnerBookingRepository from '@repositories/implementation/carOwner/carOwnerBookingRepository';
import CarOwnerBookingService from '@services/implementation/carOwner/carOwnerBookingServices';
import CarOwnerBookingController from '@controllers/implementation/carOwner/carOwnerBookingController';
import NotificationService from '@services/implementation/notification/notificationServices';
import NotificationRepository from '@repositories/implementation/notification/notificationRepository';
import AdminRepository from '@repositories/implementation/admin/adminRepository';

const carOwnerRouter = Router();

const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);

const adminRepository = new AdminRepository();

const carOwnerRepository = new CarOwnerRepository();
const carOwnerService = new CarOwnerService(
  carOwnerRepository,
  adminRepository,
  notificationService
);
const carOwnerController = new CarOwnerController(carOwnerService);

const carOwnerCarsRepository = new CarOwnerCarsRepository();
const carOwnerCarsService = new CarOwnerCarsService(
  carOwnerCarsRepository,
  carOwnerRepository,
  adminRepository,
  notificationService
);
const carOwnerCarsController = new CarOwnerCarsController(carOwnerCarsService);

const carOwnerBookingRepository = new CarOwnerBookingRepository();
const carOwnerBookingService = new CarOwnerBookingService(carOwnerBookingRepository);
const carOwnerBookingController = new CarOwnerBookingController(carOwnerBookingService);

carOwnerRouter.post('/sign-up', (req, res) =>
  carOwnerController.registerBasicDetailsOwner(req, res)
);

carOwnerRouter.post('/verify-otp', (req, res) => carOwnerController.verifyOtpOwner(req, res));

carOwnerRouter.post('/resend-otp', (req, res) => carOwnerController.resendOtpOwner(req, res));

carOwnerRouter.post('/login', (req, res) => carOwnerController.loginOwner(req, res));

carOwnerRouter.post('/forgot-password', (req, res) =>
  carOwnerController.forgotPasswordOwner(req, res)
);

carOwnerRouter.post('/reset-password', (req, res) =>
  carOwnerController.resetPasswordOwner(req, res)
);

carOwnerRouter.post('/logout', (req, res) => carOwnerController.logout(req, res));

carOwnerRouter.post('/auth/google', (req, res) => carOwnerController.googleSignIn(req, res));

carOwnerRouter.post('/refresh-token', (req, res) =>
  carOwnerController.renewRefreshAccessTokenOwner(req, res)
);

carOwnerRouter.post(
  '/complete-registration',
  authMiddleware,
  verifyRole(['carOwner']),
  (req, res) => carOwnerController.completeRegistration(req, res)
);

// carOwnerRouter.post("/googleSignOut",(req,res)=>carOwnerController.googleSignOut(req,res))

carOwnerRouter.get('/me', authMiddleware, (req, res) =>
  carOwnerController.getOwnerProfile(req, res)
);

carOwnerRouter.put('/me', authMiddleware, (req, res) =>
  carOwnerController.updateProfileOwner(req, res)
);

carOwnerRouter.post('/me/password', authMiddleware, (req, res) =>
  carOwnerController.changePasswordOwner(req, res)
);

carOwnerRouter.get('/checkblockstatus/:userId', authMiddleware, (req, res) =>
  carOwnerController.getBlockStatus(req, res)
);

carOwnerRouter.post('/car', authMiddleware, (req, res) =>
  carOwnerCarsController.uploadCar(req, res)
);

carOwnerRouter.get('/cars', authMiddleware, (req, res) =>
  carOwnerCarsController.getCarList(req, res)
);

carOwnerRouter.delete('/cars/:id', authMiddleware, (req, res) =>
  carOwnerCarsController.deleteCar(req, res)
);

carOwnerRouter.put('/cars/:id', authMiddleware, (req, res) =>
  carOwnerCarsController.updateCar(req, res)
);

carOwnerRouter.get('/cars/:id/bookings', authMiddleware, (req, res) =>
  carOwnerCarsController.getBookingsByCarId(req, res)
);
carOwnerRouter.patch('/cars/:id/availability', authMiddleware, (req, res) =>
  carOwnerCarsController.updateCarAvailability(req, res)
);

carOwnerRouter.get('/bookings', authMiddleware, (req, res) =>
  carOwnerBookingController.getCarOwnerBookings(req, res)
);

carOwnerRouter.get('/activebooking/:carId', authMiddleware, (req, res) =>
  carOwnerCarsController.getActiveBooking(req, res)
);

carOwnerRouter.get('/booking/:bookingId/receipt-url', authMiddleware, (req, res) =>
  carOwnerBookingController.getReceiptUrl(req, res)
);
carOwnerRouter.patch('/bookings/:bookingId/markCarReturned', authMiddleware, (req, res) =>
  carOwnerBookingController.markCarReturned(req, res)
);

carOwnerRouter.get('/getStats', authMiddleware, (req, res) => {
  carOwnerBookingController.getOwnerStats(req, res);
});

carOwnerRouter.get('/me/wallet', authMiddleware, (req, res) =>
  carOwnerBookingController.getOwnerWalletDetails(req, res)
);

carOwnerRouter.post('/create-account', authMiddleware, (req, res) =>
  carOwnerBookingController.createConnectAccount(req, res)
)
export default carOwnerRouter;
