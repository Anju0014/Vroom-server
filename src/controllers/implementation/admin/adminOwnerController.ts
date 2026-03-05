import { Response, Request } from 'express';
import IAdminOwnerController from '@controllers/interfaces/admin/IAdminOwnerController';
import { IAdminOwnerService } from '@services/interfaces/admin/IAdminOwnerServices';
import { StatusCode } from '@constants/statusCode';
import { MESSAGES } from '@constants/message';
import logger from '@utils/logger';
import { AdminOwnerMapper } from '@mappers/adminOwner.mapper';

class AdminOwnerController implements IAdminOwnerController {
  private _adminOwnerService: IAdminOwnerService;

  constructor(_adminOwnerService: IAdminOwnerService) {
    this._adminOwnerService = _adminOwnerService;
  }

  async getAllOwnersforVerify(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || '';
      const { carOwners, total } = await this._adminOwnerService.listAllOwnerforVerify(
        page,
        limit,
        search
      );

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.OWNERS_FETCHED || 'Car owners fetched successfully',
        data: carOwners.map(AdminOwnerMapper.toOwnerVerifyDTO),
        total,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getAllCarsforVerify(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || '';
      const { cars, total } = await this._adminOwnerService.listAllCarsforVerify(
        page,
        limit,
        search
      );

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.CARS_FETCHED || 'Cars fetched successfully',
        data: cars.map(AdminOwnerMapper.toCarVerifyDetailDTO),
        total,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getAllVerifiedCars(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || '';
      const { cars, total } = await this._adminOwnerService.listAllVerifiedCars(
        page,
        limit,
        search
      );

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.CARS_FETCHED || 'Cars fetched successfully',
        data: cars.map(AdminOwnerMapper.toCarVerifyDetailDTO),
        total,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }
  async getAllBookings(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || '';

      const { bookings, total } = await this._adminOwnerService.listAllBookings(
        page,
        limit,
        search
      );
      logger.info('Finished calling listAllBookings()');
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.BOOKINGS_FETCHED || 'Bookings fetched successfully',
        data: bookings.map(AdminOwnerMapper.toBookingListDTO),
        total,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async updateOwnerVerifyStatus(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { status, reason } = req.body;

      if (!userId || status === undefined) {
        res.status(StatusCode.NOT_FOUND).json({ message: 'Missing required fields' });
        return;
      }

      const verifyDetails =
        status === -1
          ? { verifyStatus: status, rejectionReason: reason }
          : { verifyStatus: status };
      let updatedOwner = await this._adminOwnerService.updateOwnerVerifyStatus(
        userId,
        verifyDetails
      );
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.STATUS_UPDATED || 'Owner status updated successfully',
        data: AdminOwnerMapper.toOwnerVerifyDTO(updatedOwner),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async updateOwnerBlockStatus(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { status } = req.body;
      if (!userId || status === undefined) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_FIELDS,
        });
        return;
      }

      const updatedUser = await this._adminOwnerService.updateOwnerBlockStatus(userId, status);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.STATUS_UPDATED || 'Owner status updated successfully',
        user: AdminOwnerMapper.toOwnerVerifyDTO(updatedUser),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async updateCarBlockStatus(req: Request, res: Response): Promise<void> {
    try {
      logger.info('show the details of block');
      const { carId } = req.params;
      const { status } = req.body;
      if (!carId || status === undefined) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_FIELDS,
        });
        return;
      }

      const updatedCar = await this._adminOwnerService.updateCarBlockStatus(carId, status);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.STATUS_UPDATED || 'Car status updated successfully',
        car: AdminOwnerMapper.toCarVerifyDTO(updatedCar),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async updateCarVerifyStatus(req: Request, res: Response): Promise<void> {
    try {
      const { carId } = req.params;
      const { status, reason } = req.body;

      if (!carId || status === undefined) {
        res.status(StatusCode.NOT_FOUND).json({ message: 'Missing required fields' });
        return;
      }

      const verifyDetails =
        status === -1
          ? { verifyStatus: status, rejectionReason: reason }
          : { verifyStatus: status };
      let updatedCar = await this._adminOwnerService.updateCarVerifyStatus(carId, verifyDetails);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.STATUS_UPDATED || 'Car status updated successfully',
        car: AdminOwnerMapper.toCarVerifyDTO(updatedCar),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getStats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this._adminOwnerService.getAdminStats();
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.STATS_RETRIEVED ?? 'Vroom stats retrieved successfully',
        data: stats,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

    async getOwnerWallets(req: Request, res: Response) {
    try {
      const wallets = await this._adminOwnerService.getOwnerWallets();
      res.status(StatusCode.OK).json({
        success: true,
        data: wallets,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async payoutOwner(req: Request, res: Response) {
    try {
      const { ownerId, amount } = req.body;
console.log("reached")
      const payout = await this._adminOwnerService.payoutOwner(ownerId, amount);

      res.status(StatusCode.OK).json({
        success: true,
        data: payout,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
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
  
}
export default AdminOwnerController;
