import { ForbiddenException } from '@nestjs/common';
import { Role } from '../enums/role.enum';
import { RequestWithUser } from '../types/request-with-user';

/**
 * Refuse l'accès au compte d'un autre utilisateur, sauf à un administrateur.
 */
export function assertSelfOrAdmin(
  user: RequestWithUser['user'],
  userId: string,
): void {
  if (user.id !== userId && user.role !== Role.ADMIN) {
    throw new ForbiddenException(
      "Accès au compte d'un autre utilisateur refusé",
    );
  }
}
