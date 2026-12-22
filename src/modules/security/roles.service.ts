import { Injectable } from '@nestjs/common';
import { Role } from '../../database/common/enums/role.enum';
import { UserResponseDto } from '../auth/dtos/user.response.dto';
import { UsersService } from '../users/users/users.service';

/**
 * Rôles des utilisateurs. La liste des rôles est fixée par l'enum `Role`, que
 * RoleGuard fait respecter : ici, on les attribue et on les retire.
 */
@Injectable()
export class RolesService {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Chaque rôle, avec le nombre de comptes qui l'ont.
   */
  async findAll(): Promise<{ role: Role; users: number }[]> {
    return Promise.all(Object.values(Role).map((role) => this.findOne(role)));
  }

  async findOne(role: Role): Promise<{ role: Role; users: number }> {
    return { role, users: await this.usersService.countByRole(role) };
  }

  async assign(userId: string, role: Role): Promise<UserResponseDto> {
    return new UserResponseDto(
      await this.usersService.update(userId, { role }),
    );
  }

  /**
   * Remet l'utilisateur au rôle de départ.
   */
  async remove(userId: string): Promise<UserResponseDto> {
    return this.assign(userId, Role.USER);
  }
}
