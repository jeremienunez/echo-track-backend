import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { Role } from '../../../../database/common/enums/role.enum';

export class AssignRoleDto {
  @ApiProperty({
    enum: Role,
    example: Role.ADMIN,
    description: 'Rôle à attribuer.',
  })
  @IsEnum(Role, { message: 'Rôle utilisateur invalide.' })
  role: Role;
}
