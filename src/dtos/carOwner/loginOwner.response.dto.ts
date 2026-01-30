import { CarOwnerPublicDTO } from '@dtos/carOwner/carOwnerPublic.dto';

export interface LoginCarOwnerResponseDTO {
  accessToken: string;
  user: CarOwnerPublicDTO;
}
