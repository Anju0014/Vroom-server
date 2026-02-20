import { Request, Response } from 'express';
import ICustomerController from '@controllers/interfaces/customer/ICustomerContoller';
import { ICustomerService } from '@services/interfaces/customer/ICustomerServices';
import { CustomRequest } from '@middlewares/authMiddleWare';
import { MESSAGES } from '@constants/message';
import { StatusCode } from '@constants/statusCode';
import { getCookieOptions } from '@utils/cookieOptions';
import { CustomerMapper } from '@mappers/customer.mapper';
import logger from '@utils/logger';

class CustomerContoller implements ICustomerController {
  private _customerService: ICustomerService;

  constructor(_customerService: ICustomerService) {
    this._customerService = _customerService;
  }

  async registerBasicDetails(req: Request, res: Response): Promise<void> {
    try {
      const { customer } = await this._customerService.registerBasicDetails(req.body);
      console.log(customer);
      res.status(StatusCode.CREATED).json({
        success: true,
        message: MESSAGES.SUCCESS.OTP_SENT,
        data: CustomerMapper.toBasicRegisterDTO(customer),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async verifyOtp(req: Request, res: Response): Promise<void> {
    try {
      const { email, otp } = req.body;
      console.log(email, otp);
      await this._customerService.otpVerify(email, otp);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.OTP_VERIFIED,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async resendOtp(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;
      if (!email) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.EMAIL_REQUIRED,
        });
        return;
      }
      await this._customerService.resendOtp(email);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.OTP_RESENT,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_FIELDS,
        });
        return;
      }

      const { accessToken, refreshToken, customer } = await this._customerService.loginCustomer(
        email,
        password
      );

      res.cookie('refreshToken', refreshToken, getCookieOptions(true));
      res.cookie('accessToken', accessToken, getCookieOptions(false));
      if (!customer) {
        res.status(StatusCode.NOT_FOUND).json({
          success: false,
          message: MESSAGES.ERROR.CUSTOMER_NOT_FOUND,
        });
        return;
      }
      console.log(accessToken);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.LOGIN_SUCCESS,
        ...CustomerMapper.toLoginDTO(customer, accessToken),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async renewRefreshAccessToken(req: Request, res: Response): Promise<void> {
    try {
      logger.info('reached here at renewal');
      const oldRefreshToken = req.cookies.refreshToken;
      if (!oldRefreshToken) {
        res.status(StatusCode.UNAUTHORIZED).json({
          success: false,
          message: MESSAGES.ERROR.UNAUTHORIZED,
        });
        return;
      }
      const { accessToken, refreshToken } =
        await this._customerService.renewAuthToken(oldRefreshToken);

      res.cookie('refreshToken', refreshToken, getCookieOptions(true));
      res.cookie('accessToken', accessToken, getCookieOptions(false));

      res.status(StatusCode.OK).json({ success: true, accessToken });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;
      if (!email) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.EMAIL_REQUIRED,
        });
        return;
      }
      await this._customerService.forgotPassword(email);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.PASSWORD_RESET_SENT,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_FIELDS,
        });
        return;
      }
      let role = 'customer';
      await this._customerService.resetPassword(token, newPassword, role);
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.PASSWORD_RESET_SUCCESSFULLY,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.BAD_REQUEST);
    }
  }

  async changePassword(req: CustomRequest, res: Response): Promise<void> {
    try {
      const customerId = req.userId; // Set in middleware

      if (!customerId) {
        logger.warn('customer not reached  at change password');
        res.status(StatusCode.UNAUTHORIZED).json({
          success: false,
          message: MESSAGES.ERROR.UNAUTHORIZED,
        });
        return;
      }
      await this._customerService.changePassword(customerId, req.body);

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.PASSWORD_UPDATE_SUCCESS,
      });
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
      await this._customerService.logoutCustomer(refreshToken);

      // res.clearCookie("customerRefreshToken", {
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
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async googleSignIn(req: Request, res: Response): Promise<void> {
    try {
      logger.info('*******************reached here at google signin');
      const { fullName, email, profileImage, provider, role } = req.body;
      logger.info(profileImage);
      if (!email || !provider) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.MISSING_FIELDS,
        });
        return;
      }

      const { accessToken, refreshToken, customer } =
        await this._customerService.loginCustomerGoogle(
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

      // res.cookie('accessToken', accessToken, {
      //   httpOnly: true,
      //   secure: process.env.NODE_ENV === 'production',
      //   sameSite: 'strict',
      //   maxAge: 60 * 60 * 1000,
      // });

      res.cookie('refreshToken', refreshToken, getCookieOptions(true));
      res.cookie('accessToken', accessToken, getCookieOptions(false));
      if (!customer) {
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.CUSTOMER_NOT_FOUND,
        });
        return;
      }

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.LOGIN_SUCCESS,
        ...CustomerMapper.toLoginDTO(customer, accessToken),
        // accessToken,
        // user: customer ? CustomerMapper.toAuthDTO(customer) : null,
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getCustomerProfile(req: CustomRequest, res: Response): Promise<void> {
    try {
      const customerId = req.userId;
      if (!customerId) {
        logger.warn('no customerId');
        res.status(StatusCode.UNAUTHORIZED).json({
          success: false,
          message: MESSAGES.ERROR.UNAUTHORIZED,
        });
        return;
      }
      const { customer } = await this._customerService.getCustomerProfile(customerId);
      res.status(StatusCode.OK).json({
        success: true,
        customer: CustomerMapper.toDTO(customer),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async updateProfileCustomer(req: CustomRequest, res: Response): Promise<void> {
    try {
      const customerId = req.userId;
      if (!customerId) {
        logger.warn('no customerId');
        res.status(StatusCode.FORBIDDEN).json({
          success: false,
          message: MESSAGES.ERROR.NO_CUSTOMER_ID_FOUND,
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
      const updatedCustomer = await this._customerService.updateCustomerProfile(customerId, {
        phoneNumber,
        address,
        profileImage,
      });
      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.PROFILE_UPDATED,
        updatedCustomer: CustomerMapper.toDTOUpdateProfile(updatedCustomer),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async updateProfileCustomerIdProof(req: CustomRequest, res: Response): Promise<void> {
    try {
      const customerId = req.userId;
      if (!customerId) {
        logger.warn('no customerId');
        res.status(StatusCode.FORBIDDEN).json({
          success: false,
          message: MESSAGES.ERROR.NO_CUSTOMER_ID_FOUND,
        });
        return;
      }
      const { idProof } = req.body;
      logger.info('id', idProof);
      if (!idProof) {
        logger.warn(' no id proof error1');
        // res.status(400).json({ message: "No data provided to update." });
        res.status(StatusCode.BAD_REQUEST).json({
          success: false,
          message: MESSAGES.ERROR.NO_UPDATE_DATA,
        });
        return;
      }

      // const updatedCustomer =
      await this._customerService.updateCustomerProfileId(customerId, { idProof });

      res.status(StatusCode.OK).json({
        success: true,
        message: MESSAGES.SUCCESS.ID_PROOF_UPDATED,
        // customer: CustomerMapper.toDTO(updatedCustomer),
      });
    } catch (error) {
      this.handleError(res, error, StatusCode.INTERNAL_SERVER_ERROR);
    }
  }

  async getBlockStatus(req: Request, res: Response): Promise<void> {
    try {
      logger.info('block status checking..................');
      const { userId } = req.params;
      const status = await this._customerService.checkBlockStatus(userId);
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

export default CustomerContoller;
