import { Request, Response } from 'express';
import ICarOwnerController from '@controllers/interfaces/carowner/ICarOwnerContoller';
import { ICarOwnerService } from '@services/interfaces/carOwner/ICarOwnerServices';
import { CustomRequest } from '@middlewares/authMiddleWare';
import { MESSAGES } from '@constants/message';
import { StatusCode } from '@constants/statusCode';
import { getCookieOptions } from '@utils/cookieOptions';
import { CarOwnerMapper } from '@mappers/carOwner.mapper';
import logger from '@utils/logger';

class CarOwnerController implements ICarOwnerController {
  private _carOwnerService: ICarOwnerService;

  constructor(_carOwnerService: ICarOwnerService) {
    this._carOwnerService = _carOwnerService;
  }

  async registerBasicDetailsOwner(req: Request, res: Response): Promise<void> {
    try {
      const { carOwner } = await this._carOwnerService.registerBasicDetails(req.body);

      res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.SUCCESS.OTP_SENT,
        data: CarOwnerMapper.toBasicRegisterDTO(carOwner),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async verifyOtpOwner(req: Request, res: Response): Promise<void> {
    try {
      const { email, otp } = req.body;

      await this._carOwnerService.otpVerify(email, otp);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.OTP_VERIFIED,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async resendOtpOwner(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      if (!email) {
        res
          .status(StatusCode.BAD_REQUEST)
          .json({ success: false, message: MESSAGES.ERROR.EMAIL_REQUIRED });
        return;
      }

      await this._carOwnerService.resendOtp(email);
      res.status(StatusCode.OK).json({ success: true, message: MESSAGES.SUCCESS.OTP_RESENT });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async loginOwner(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res
          .status(StatusCode.BAD_REQUEST)
          .json({ success: false, message: MESSAGES.ERROR.MISSING_FIELDS });
        return;
      }

      const { accessToken, refreshToken, carOwner } = await this._carOwnerService.loginCarOwner(
        email,
        password
      );

      res.cookie('refreshToken', refreshToken, getCookieOptions(true));
      res.cookie('accessToken', accessToken, getCookieOptions(false));

      if (!carOwner) {
        res.status(StatusCode.NOT_FOUND).json({ error: 'carOwner not found' });
        return;
      }
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.LOGIN_SUCCESS,
        ...CarOwnerMapper.toLoginDTO(carOwner, accessToken),
      });
    } catch (error) {
      logger.error(error);
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async renewRefreshAccessTokenOwner(req: Request, res: Response): Promise<void> {
    try {
      logger.info('Reached renewRefreshAccessTokenOwner');
      const oldRefreshToken = req.cookies.refreshToken;
      if (!oldRefreshToken) {
        res
          .status(StatusCode.UNAUTHORIZED)
          .json({ success: false, message: MESSAGES.ERROR.UNAUTHORIZED });
        return;
      }

      const { accessToken, refreshToken } =
        await this._carOwnerService.renewAuthToken(oldRefreshToken);

      res.cookie('refreshToken', refreshToken, getCookieOptions(true));
      res.cookie('accessToken', accessToken, getCookieOptions(false));
      res.status(StatusCode.OK).json({ success: true, accessToken });
    } catch (error) {
      if (error instanceof Error) {
        logger.error('Error renewing token:', error.message);
        if (
          error.message === 'Refresh token expired' ||
          error.message === 'Invalid refresh token'
        ) {
          res
            .status(StatusCode.UNAUTHORIZED)
            .json({ success: false, message: 'Invalid or expired refresh token' });
        } else {
          this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
        }
      }
    }
  }

  async completeRegistration(req: CustomRequest, res: Response): Promise<void> {
    try {
      const carOwnerId = req.userId;

      if (!carOwnerId) {
        res.status(StatusCode.FORBIDDEN).json({
          success: false,
          message: MESSAGES.ERROR.NO_OWNER_ID_FOUND,
        });
        return;
      }

      const completeOwner = await this._carOwnerService.completeRegister(carOwnerId, req.body);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.COMPLETED_REGISTRATION_FORM,
        completeOwner,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async forgotPasswordOwner(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;
      if (!email) {
        res
          .status(StatusCode.BAD_REQUEST)
          .json({ success: false, message: MESSAGES.ERROR.EMAIL_REQUIRED });
        return;
      }
      await this._carOwnerService.forgotPassword(email);
      res
        .status(StatusCode.OK)
        .json({ success: true, message: MESSAGES.SUCCESS.PASSWORD_RESET_SENT });
    } catch (error) {
      logger.error('Forgot password error:', error);
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async resetPasswordOwner(req: Request, res: Response): Promise<void> {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_FIELDS,
        });
        return;
      }
      let role = 'carOwner';
      await this._carOwnerService.resetPassword(token, newPassword, role);

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.PASSWORD_RESET_SUCCESSFULLY
      });
    } catch (error) {
      logger.error('Reset Password Error:', error);
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async changePasswordOwner(req: CustomRequest, res: Response): Promise<void> {
    try {
      const ownerId = req.userId;
      if (!ownerId) {
        res.status(StatusCode.UNAUTHORIZED).json({
          success: false,
          message: MESSAGES.ERROR.UNAUTHORIZED,
        });
        return;
      }
      const result = await this._carOwnerService.changePassword(ownerId, req.body);
      if (!result.success) {
        res.status(StatusCode.BAD_REQUEST).json(result);
        return;
      }
      res.status(StatusCode.OK).json(result);
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async logout(req: Request, res: Response): Promise<void> {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.NO_REFRESH_TOKEN,
        });
        return;
      }
      await this._carOwnerService.logoutCarOwner(refreshToken);

      // res.clearCookie("carOwnerRefreshToken", {
      //   ...getCookieOptions(true),
      // });
      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
      });
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.LOGOUT_SUCCESS,
      });
    } catch (error) {
      logger.error('Logout Error:', error);
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async googleSignIn(req: Request, res: Response): Promise<void> {
    try {
      logger.info('reached here at google signin');
      const { fullName, email, profileImage, provider, role } = req.body;

      if (!email || !provider) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_FIELDS,
        });
        return;
      }

      const { accessToken, refreshToken, carOwner } = await this._carOwnerService.loginOwnerGoogle(
        fullName,
        email,
        profileImage,
        provider,
        role
      );

      // res.cookie('refreshToken', refreshToken, {
      //   httpOnly: true,
      //   secure: process.env.NODE_ENV === 'production',
      //   sameSite: 'strict',
      //   maxAge: 7 * 24 * 60 * 60 * 1000,
      // });
        res.cookie('refreshToken', refreshToken, getCookieOptions(true));
        res.cookie('accessToken', accessToken, getCookieOptions(false));

      if (!carOwner) {
        res.status(StatusCode.NOT_FOUND).json({
          success: false,
          message: MESSAGES.ERROR.CUSTOMER_NOT_FOUND,
        });
        return;
      }

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.LOGIN_SUCCESS,
        accessToken,
        user: CarOwnerMapper.toPublicDTO(carOwner),
      });
    } catch (error) {
      logger.error('Google Sign-In Error:', error);
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getOwnerProfile(req: CustomRequest, res: Response): Promise<void> {
    try {
      const ownerId = req.userId;
      if (!ownerId) {
        logger.warn('no ownerId');
        res.status(StatusCode.UNAUTHORIZED).json({
          success: false,
          message: MESSAGES.ERROR.UNAUTHORIZED,
        });
        return;
      }
      const ownerProfile = await this._carOwnerService.getOwnerProfile(ownerId);
      if (!ownerProfile) {
        res.status(StatusCode.NOT_FOUND).json({
          success: false,
          message: MESSAGES.ERROR.PROFILE_NOT_FOUND,
        });
        return;
      }
      res.status(StatusCode.OK).json({
        success: true,
        owner: CarOwnerMapper.toDTOProfile(ownerProfile),
      });
    } catch (error) {
      logger.error('Error fetching profile:', error);
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async updateProfileOwner(req: CustomRequest, res: Response): Promise<void> {
    try {
      const carOwnerId = req.userId;

      if (!carOwnerId) {
        logger.warn('carOwnerId is absent');
        res.status(StatusCode.FORBIDDEN).json({
          success: false,
          message: MESSAGES.ERROR.NO_OWNER_ID_FOUND,
        });
        return;
      }
      const { phoneNumber, address, profileImage } = req.body;
      if (!phoneNumber && !address) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.NO_UPDATE_DATA,
        });
        return;
      }
      const updatedOwner = await this._carOwnerService.updateCarOwnerProfile(carOwnerId, {
        phoneNumber,
        address,
        profileImage,
      });

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.PROFILE_UPDATED,
        // updatedOwner,
        owner: CarOwnerMapper.toPublicDTO(updatedOwner),
      });
    } catch (error) {
      logger.error('Error updating profile:', error);
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getBlockStatus(req: Request, res: Response): Promise<void> {
    try {
      logger.info('block status checking..................');
      const { userId } = req.params;
      const status = await this._carOwnerService.checkBlockStatus(userId);

      res.status(StatusCode.OK).json({ blockStatus: status });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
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

export default CarOwnerController;
