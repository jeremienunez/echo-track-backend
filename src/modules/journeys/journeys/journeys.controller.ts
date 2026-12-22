import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JourneysService } from './journeys.service';
import { CreateJourneyDto } from '../dtos/create-journey.dto';
import { UpdateJourneyDto } from '../dtos/update-journey.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RequestWithUser } from '../../../database/common/types/request-with-user';

@ApiTags('journeys')
@ApiBearerAuth('access-token')
@Controller('journeys')
@UseGuards(JwtAuthGuard)
export class JourneysController {
  constructor(private readonly journeysService: JourneysService) {}

  @Post()
  async createJourney(
    @Req() req: RequestWithUser,
    @Body() createJourneyDto: CreateJourneyDto,
  ) {
    return this.journeysService.createJourney(req.user.id, createJourneyDto);
  }

  @Get()
  async getJourneys(@Req() req: RequestWithUser) {
    return this.journeysService.getJourneys(req.user.id);
  }

  @Get(':id')
  async getJourneyById(
    @Req() req: RequestWithUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.journeysService.getJourneyById(req.user.id, id);
  }

  @Put(':id')
  async updateJourney(
    @Req() req: RequestWithUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateJourneyDto: UpdateJourneyDto,
  ) {
    return this.journeysService.updateJourney(
      req.user.id,
      id,
      updateJourneyDto,
    );
  }

  @Delete(':id')
  async deleteJourney(
    @Req() req: RequestWithUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.journeysService.deleteJourney(req.user.id, id);
  }
}
