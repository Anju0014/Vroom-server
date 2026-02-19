// import { Request, Response, NextFunction } from 'express';
// import JwtUtils from '@utils/jwtUtils';
// import { Customer } from '@models/customer/customerModel';
// import { CarOwner } from '@models/carowner/carOwnerModel';
// import { StatusCode } from '@constants/statusCode';
// import logger from '@utils/logger';

// export interface CustomRequest extends Request {
//   userId?: string;
//   email?: string;
//   role?: 'carOwner' | 'customer' | 'admin';
// }

// const authMiddleware = (req: CustomRequest, res: Response, next: NextFunction): void => {
//   try {
//     console.log('checking auth');
//     const token = req.header('Authorization')?.replace('Bearer ', '').trim();
//     if (!token) {
//       console.log('no token');
//       res.status(StatusCode.UNAUTHORIZED).json({ message: 'Unauthorized. No token provided.' });
//       return;
//     }

//     const decoded = JwtUtils.verifyToken(token);
//     if (!decoded || typeof decoded !== 'object') {
//       res.status(StatusCode.FORBIDDEN).json({ message: 'Invalid token.' });
//       return;
//     }

//     const { id, email, role } = decoded as {
//       id: string;
//       email: string;
//       role: 'carOwner' | 'customer' | 'admin';
//     };

//     if (!id) {
//       res.status(StatusCode.FORBIDDEN).json({ message: 'Invalid token: missing user ID.' });
//       return;
//     }

//     req.userId = id;
//     req.email = email;
//     req.role = role;
//     next();
//   } catch (error) {
//     logger.error(error);
//     res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: 'Internal server error.' });
//     return;
//   }
// };

// export const verifyRole = (allowedRoles: ('carOwner' | 'customer' | 'admin')[]) => {
//   return (req: CustomRequest, res: Response, next: NextFunction): void => {
//     if (!req.role || !allowedRoles.includes(req.role)) {
//       res.status(StatusCode.FORBIDDEN).json({ message: 'Forbidden: Access denied.' });
//       return;
//     }
//     next();
//   };
// };

// export const checkBlocked = async (
//   req: CustomRequest,
//   res: Response,
//   next: NextFunction
// ): Promise<void> => {
//   try {
//     const { userId, role } = req;

//     if (!userId || !role) {
//       res.status(StatusCode.UNAUTHORIZED).json({ message: 'Unauthorized: Missing user data.' });
//       return;
//     }

//     // Admins are never blocked
//     if (role === 'admin') {
//       next();
//       return;
//     }

//     let user: any;

//     if (role === 'customer') {
//       user = await Customer.findById(userId);
//     } else if (role === 'carOwner') {
//       user = await CarOwner.findById(userId);
//     }

//     if (!user) {
//       res.status(StatusCode.NOT_FOUND).json({ message: 'User not found.' });
//       return;
//     }

//     // 1 = blocked, 0 = active
//     if (user.blockStatus === 1) {
//       res.status(StatusCode.FORBIDDEN).json({
//         message: 'Your account is blocked. Contact support.',
//       });
//       return;
//     }

//     next();
//   } catch (err) {
//     logger.error('Block check error:', err);
//     res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: 'Internal server error.' });
//   }
// };
// export default authMiddleware;

// export const checkBlocked = async (req: CustomRequest, res: Response, next: NextFunction) => {
//   try {
//     const { userId, role } = req;

//     if (!userId || !role) {
//       return res
//         .status(StatusCode.UNAUTHORIZED)
//         .json({ message: 'Unauthorized: Missing user data.' });
//     }

//     let user: any;
//     if (role === 'customer') {
//       user = await Customer.findById(userId);
//     } else if (role === 'carOwner') {
//       user = await CarOwner.findById(userId);
//     } else {
//       // Admins aren't blocked
//       return next();
//     }

//     if (!user) {
//       return res.status(StatusCode.NOT_FOUND).json({ message: 'User not found.' });
//     }

//     if (user.blockStatus === 1) {
//       // assuming 1 = blocked, 0 = active
//       return res
//         .status(StatusCode.FORBIDDEN)
//         .json({ message: 'Your account is blocked. Contact support.' });
//     }

//     next();
//   } catch (err) {
//     logger.error('Block check error:', err);
//     res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: 'Internal server error.' });
//   }
// };





import { Request, Response, NextFunction } from 'express';
import JwtUtils from '../utils/jwtUtils';
import { Customer } from '../models/customer/customerModel';
import { CarOwner } from '../models/carowner/carOwnerModel';
import { StatusCode } from '@constants/statusCode';

export interface CustomRequest extends Request {
  userId?: string;
  email?: string;
  role?: 'carOwner' | 'customer' | 'admin';
}
const authMiddleware = (req: CustomRequest, res: Response, next: NextFunction): void => {
  try {
    // console.log('Auth Header:', req.header('Authorization'));

    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // console.log("authheader",authHeader)
      res.status(StatusCode.UNAUTHORIZED).json({ message: 'Unauthorized. Token missing.' });
      return;
    }

    const token = authHeader.replace('Bearer ', '').trim();

    const decoded = JwtUtils.verifyToken(token);

    if (!decoded || typeof decoded !== 'object') {
      // console.log("decoded error")
      res.status(StatusCode.UNAUTHORIZED).json({ message: 'Invalid token.' });
      return;
    }

    const { id, email, role } = decoded as {
      id: string;
      email: string;
      role: 'carOwner' | 'customer' | 'admin';
    };

    if (!id || !email || !role) {
      res.status(StatusCode.UNAUTHORIZED).json({ message: 'Invalid token payload.' });
      return;
    }

    req.userId = id;
    req.email = email;
    req.role = role;

    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      res.status(StatusCode.UNAUTHORIZED).json({ message: 'Token expired. Please login again.' });
      return;
    }

    res.status(StatusCode.UNAUTHORIZED).json({ message: 'Authentication failed.' });
  }
};

/**
 * Role Authorization Middleware
 */
export const verifyRole = (allowedRoles: ('carOwner' | 'customer' | 'admin')[]) => {
  return (req: CustomRequest, res: Response, next: NextFunction): void => {
    if (!req.role || !allowedRoles.includes(req.role)) {
      res.status(StatusCode.FORBIDDEN).json({ message: 'Forbidden: Access denied.' });
      return;
    }
    next();
  };
};

/**
 * Blocked User Check Middleware
 */
export const checkBlocked = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId, role } = req;

    if (!userId || !role) {
      res.status(StatusCode.UNAUTHORIZED).json({ message: 'Unauthorized request.' });
      return;
    }

    // Admins are never blocked
    if (role === 'admin') {
      next();
      return;
    }

    const user =
      role === 'customer'
        ? await Customer.findById(userId).lean()
        : await CarOwner.findById(userId).lean();

    if (!user) {
      res.status(StatusCode.NOT_FOUND).json({ message: 'User not found.' });
      return;
    }

    if (user.blockStatus === 1) {
      res.status(StatusCode.FORBIDDEN).json({
        message: 'Your account is blocked. Please contact support.',
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Blocked user check failed:', error);
    res.status(StatusCode.BAD_REQUEST).json({ message: 'Internal server error.' });
  }
};

export default authMiddleware;
