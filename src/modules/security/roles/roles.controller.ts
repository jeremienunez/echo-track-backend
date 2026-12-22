import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../database/common/decorators/roles.decorators';
import { Role } from '../../../database/common/enums/role.enum';
import { RoleGuard } from '../../../database/common/guards/role.guard';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesService } from '../roles.service';
import { AssignRoleDto } from './dtos/assign-role.dto';

@ApiTags('roles')
@ApiBearerAuth('access-token')
@Controller('roles')
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles(Role.ADMIN)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les rôles et leur nombre de comptes' })
  async findAll() {
    return this.rolesService.findAll();
  }

  @Get(':role')
  @ApiOperation({ summary: "Compter les comptes d'un rôle" })
  async findOne(@Param('role', new ParseEnumPipe(Role)) role: Role) {
    return this.rolesService.findOne(role);
  }

  @Put('users/:userId')
  @ApiOperation({ summary: 'Attribuer un rôle à un utilisateur' })
  async assign(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() { role }: AssignRoleDto,
  ) {
    return this.rolesService.assign(userId, role);
  }

  @Delete('users/:userId')
  @ApiOperation({ summary: 'Remettre un utilisateur au rôle USER' })
  async remove(@Param('userId', new ParseUUIDPipe()) userId: string) {
    return this.rolesService.remove(userId);
  }
}
