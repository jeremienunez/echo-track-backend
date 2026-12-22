import { Request } from 'express';
import { Role } from '../enums/role.enum';

/**
 * Requête authentifiée : `user` est le compte renvoyé par JwtStrategy.
 */
export interface RequestWithUser extends Request {
  user: {
    id: string;
    email: string;
    role: Role;
  };
}
