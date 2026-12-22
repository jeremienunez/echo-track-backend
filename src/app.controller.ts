import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from './modules/users/users/users.service';
import { VehiclesService } from './modules/vehicles/vehicles/vehicles.service';
import { TermsConditionsService } from './modules/legal/terms-conditions/terms-conditions-service';
import { CreateUserDto } from './modules/users/dtos/create-user.dto';
import { UpdateUserDto } from './modules/users/dtos/update-user.dto';
import { CreateVehicleDto } from './modules/vehicles/dtos/create-vehicle.dto';
import { UpdateVehicleDto } from './modules/vehicles/dtos/update-vehicle.dto';
import { CreateTermsConditionsDto } from './modules/legal/terms-conditions/dto/create-terms-conditions.dto';
import { RequestWithUser } from './database/common/types/request-with-user';
import { Roles } from './database/common/decorators/roles.decorators';
import { Role } from './database/common/enums/role.enum';
import { RoleGuard } from './database/common/guards/role.guard';
import { assertSelfOrAdmin } from './database/common/guards/self-or-admin';

@Controller('app')
@UseGuards(AuthGuard('jwt'), RoleGuard) // Protection des routes via JWT, puis selon @Roles
export class AppController {
  constructor(
    private readonly usersService: UsersService,
    private readonly vehiclesService: VehiclesService,
    private readonly termsConditionsService: TermsConditionsService,
  ) {}

  // === USERS ===

  @Post('users')
  @Roles(Role.ADMIN)
  async createUser(@Body() createUserDto: CreateUserDto) {
    return await this.usersService.create(createUserDto);
  }

  @Get('users/:id')
  async getUser(@Req() req: RequestWithUser, @Param('id', new ParseUUIDPipe()) id: string) {
    assertSelfOrAdmin(req.user, id);
    return await this.usersService.findById(id);
  }

  @Put('users/:id')
  @Roles(Role.ADMIN)
  async updateUser(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return await this.usersService.update(id, updateUserDto);
  }

  @Delete('users/:id')
  async deleteUser(@Req() req: RequestWithUser, @Param('id', new ParseUUIDPipe()) id: string) {
    assertSelfOrAdmin(req.user, id);
    await this.usersService.remove(id);
  }

  // === VEHICLES ===

  @Post('vehicles')
  async createVehicle(
    @Req() req: RequestWithUser,
    @Body() createVehicleDto: CreateVehicleDto,
  ) {
    return await this.vehiclesService.create(req.user.id, createVehicleDto);
  }

  @Get('vehicles')
  async getAllVehicles(@Req() req: RequestWithUser) {
    return await this.vehiclesService.findAll(req.user.id);
  }

  @Get('vehicles/:id')
  async getVehicle(
    @Req() req: RequestWithUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return await this.vehiclesService.findOne(req.user.id, id);
  }

  @Put('vehicles/:id')
  async updateVehicle(
    @Req() req: RequestWithUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateVehicleDto: UpdateVehicleDto,
  ) {
    return await this.vehiclesService.update(req.user.id, id, updateVehicleDto);
  }

  @Delete('vehicles/:id')
  async deleteVehicle(
    @Req() req: RequestWithUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return await this.vehiclesService.remove(req.user.id, id);
  }

  // === TERMS & CONDITIONS ===

  @Post('terms-conditions')
  @Roles(Role.ADMIN)
  async createOrUpdateTerms(
    @Body() body: CreateTermsConditionsDto,
  ) {
    const { version, content, effectiveDate } = body;
    return await this.termsConditionsService.createOrUpdateTerms(
      version,
      content,
      new Date(effectiveDate),
    );
  }

  @Get('terms-conditions/:version')
  async getTermsByVersion(@Param('version') version: string) {
    return await this.termsConditionsService.findTermsByVersion(version);
  }

  @Post('terms-conditions/:version/accept')
  async acceptTermsConditions(
    @Req() req: RequestWithUser,
    @Param('version') version: string,
  ) {
    return await this.termsConditionsService.createAcceptance(req.user.id, version);
  }

  @Get('terms-conditions/acceptances/:userId')
  async getAcceptancesByUser(
    @Req() req: RequestWithUser,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    assertSelfOrAdmin(req.user, userId);
    return await this.termsConditionsService.findAcceptancesByUser(userId);
  }
}
