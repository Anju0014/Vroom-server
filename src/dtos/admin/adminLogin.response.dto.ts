// import { AdminDTO } from './admin.dto';

// export interface AdminLoginResponseDTO {
//   admin: AdminDTO;
//   accessToken: string;
//   refreshToken: string;
// }

export interface AdminLoginResponseDTO {
  accessToken: string;
  admin: {
    id: string;
    email: string;
    role: 'admin';
  };
}
