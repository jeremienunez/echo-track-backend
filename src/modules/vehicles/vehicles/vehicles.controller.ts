import {
  Controller,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  Get,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from '../dtos/create-vehicle.dto';
import { UpdateVehicleDto } from '../dtos/update-vehicle.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequestWithUser } from '../../../database/common/types/request-with-user';

@ApiTags('vehicles')
@ApiBearerAuth('access-token')
@Controller('vehicles')
@UseGuards(AuthGuard('jwt'))
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  create(@Req() req: RequestWithUser, @Body() createVehicleDto: CreateVehicleDto) {
    return this.vehiclesService.create(req.user.id, createVehicleDto);
  }

  @Put(':id')
  async update(
    @Req() req: RequestWithUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateVehicleDto: UpdateVehicleDto,
  ) {
    return this.vehiclesService.update(req.user.id, id, updateVehicleDto);
  }

  @Delete(':id')
  async remove(@Req() req: RequestWithUser, @Param('id', new ParseUUIDPipe()) id: string) {
    await this.vehiclesService.remove(req.user.id, id);
  }

  @Get()
  findAll(@Req() req: RequestWithUser) {
    return this.vehiclesService.findAll(req.user.id);
  }

  @Get(':id')
  async findOne(@Req() req: RequestWithUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.vehiclesService.findOne(req.user.id, id);
  }
}
