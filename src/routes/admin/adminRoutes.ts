import { Router } from 'express';
import AdminController from '@controllers/implementation/admin/adminController';
import AdminRepository from '@repositories/implementation/admin/adminRepository';
import AdminService from '@services/implementation/admin/adminServices';

import AdminOwnerController from '@controllers/implementation/admin/adminOwnerController';
import AdminOwnerRepository from '@repositories/implementation/admin/adminOwnerRepository';
import AdminOwnerService from '@services/implementation/admin/adminOwnerServices';

const adminRouter = Router();

const adminRepository = new AdminRepository();
const adminService = new AdminService(adminRepository);
const adminController = new AdminController(adminService);

const adminOwnerRepository = new AdminOwnerRepository();
const adminOwnerService = new AdminOwnerService(adminOwnerRepository);
const adminOwnerController = new AdminOwnerController(adminOwnerService);

// adminRouter.post("/forgotpassword",(req,res)=>adminController.forgotPasswordOwner(req,res))

// adminRouter.post("/resetpassword",(req,res)=>adminController.resetPasswordOwner(req,res))

adminRouter.post('/auth/login', (req, res) => adminController.loginAdmin(req, res));

adminRouter.post('/auth/logout', (req, res) => adminController.logoutAdmin(req, res));

adminRouter.get('/customers', (req, res) => adminController.getAllCustomers(req, res));

adminRouter.get('/owners', (req, res) => adminController.getAllOwners(req, res));

adminRouter.post('/refresh-token', (req, res) =>
  adminController.renewRefreshAccessTokenAdmin(req, res)
);

adminRouter.get('/pendingcars', (req, res) => adminOwnerController.getAllCarsforVerify(req, res));

adminRouter.get('/verifiedcars', (req, res) => adminOwnerController.getAllVerifiedCars(req, res));

adminRouter.get('/bookings', (req, res) => adminOwnerController.getAllBookings(req, res));

adminRouter.get('/ownerpending', (req, res) =>
  adminOwnerController.getAllOwnersforVerify(req, res)
);

adminRouter.patch('/customers/block-status/:userId', (req, res) =>
  adminController.updateCustomerBlockStatus(req, res)
);

adminRouter.patch('/owners/block-status/:userId', (req, res) =>
  adminOwnerController.updateOwnerBlockStatus(req, res)
);

adminRouter.patch('/owners/verify-status/:userId', (req, res) =>
  adminOwnerController.updateOwnerVerifyStatus(req, res)
);

adminRouter.patch('/cars/block-status/:carId', (req, res) =>
  adminOwnerController.updateCarBlockStatus(req, res)
);

adminRouter.patch('/cars/verify-status/:carId', (req, res) =>
  adminOwnerController.updateCarVerifyStatus(req, res)
);

adminRouter.get('/getstats', (req, res) => {
  adminOwnerController.getStats(req, res);
});

export default adminRouter;

// Update customer status (-2 to 2)
// adminRouter.patch('/customer/:customerId/status', adminController.updateCustomerStatus);

// Verify customer (document or full)
// adminRouter.patch('/customers/:customerId/verify', adminController.verifyCustomer);
// adminRouter.patch('/owners/updatestatus/:userId', (req,res)=>adminController.updateOwnerStatus(req,res));

// adminRouter.patch('/customers/verifycustomer/:customerId',adminController.verifyCustomer)

// adminRouter.patch('/owners/verifydocument/:ownerId', adminController.verifyOwner);

// adminRouter.patch('/owners/verifyowner/:ownerId',adminController.verifyOwner)
