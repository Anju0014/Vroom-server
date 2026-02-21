import { Response, Request } from 'express';
import { CustomRequest } from '@middlewares/authMiddleWare';
import { StatusCode } from '@constants/statusCode';

import IComplaintController from '@controllers/interfaces/complaint/IComplaintController';
import IComplaintService from '@services/interfaces/complaint/IComplaintServices';
import { MESSAGES } from '@constants/message';
import logger from '@utils/logger';
import { mapComplaintToResponse } from '@dtos/complaint/complaintResponse.dto';

class ComplaintController implements IComplaintController {
  private _complaintService: IComplaintService;

  constructor(_complaintService: IComplaintService) {
    this._complaintService = _complaintService;
  }

  async createComplaint(req: CustomRequest, res: Response) {
    console.log('report');
    const { userId, role } = req;
    console.log(userId, role);
    if (!userId || !role) {
      res.status(StatusCode.UNAUTHORIZED).json({
        message: 'Unauthorized',
      });
      return;
    }
    if (role === 'admin') {
      res.status(StatusCode.FORBIDDEN).json({
        message: 'Admins cannot create complaints',
      });
      return;
    }
    console.log('sending data');
    const complaint = await this._complaintService.createComplaint(req.body, userId, role);
    console.log('complaint', complaint);

    res.status(StatusCode.CREATED).json({
      message: 'Complaint created successfully',
      complaint: mapComplaintToResponse(complaint),
    });
    return;
  }

  async getMyComplaints(req: CustomRequest, res: Response) {
    const { userId, role } = req;
    if (!userId || !role) {
      res.status(StatusCode.UNAUTHORIZED).json({
        message: 'Unauthorized',
      });
      return;
    }
     const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 5;
      console.log(page,limit)
        if (page < 1 || limit < 1 || limit > 100) {
              res.status(StatusCode.BAD_REQUEST).json({
                success: false,
                message: MESSAGES.ERROR.INVALID_PAGE_OR_LIMIT,
              });
              return;
            }
    if (role === 'admin') {
      res.status(StatusCode.FORBIDDEN).json({
        message: 'Admins cannot create complaints',
      });
      return;
    }

    const {complaints,total}= await this._complaintService.getMyComplaints(userId, role,page, limit);

    res.status(StatusCode.OK).json({complaints,total});
    return;
  }

  // async getAllComplaints(req: Request, res: Response) {
  //   const complaints =
  //     await this._complaintService.getAllComplaints();

  //  res.status(StatusCode.OK).json(complaints);
  //   return
  // }
  async getAllComplaints(req: Request, res: Response) {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = (req.query.search as string)?.trim() || '';
    console.log('reached at complaints');

    const { complaints, total } = await this._complaintService.getAllComplaints(
      page,
      limit,
      search
    );
    // ();

    res.status(StatusCode.OK).json({ complaints, total });
  }

  async updateComplaintByAdmin(req: Request, res: Response) {
    const { id } = req.params;

    const updatedComplaint = await this._complaintService.updateComplaintByAdmin(id, req.body);

    res.status(StatusCode.OK).json({
      message: 'Complaint updated successfully',
      updatedComplaint,
    });
    return;
  }
}

export default ComplaintController;
