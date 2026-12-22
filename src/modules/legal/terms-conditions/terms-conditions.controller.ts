import {
  Controller,
  Get,
  Post,
  Body,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import { TermsConditionsService } from './terms-conditions-service';
import { CreateTermsConditionsDto } from './dto/create-terms-conditions.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RoleGuard } from '../../../database/common/guards/role.guard';
import { assertSelfOrAdmin } from '../../../database/common/guards/self-or-admin';
import { Roles } from '../../../database/common/decorators/roles.decorators';
import { Role } from '../../../database/common/enums/role.enum';
import { RequestWithUser } from '../../../database/common/types/request-with-user';

@Controller('terms-conditions')
export class TermsConditionsController {
  constructor(
    private readonly termsConditionsService: TermsConditionsService,
  ) {}

  // Créer ou mettre à jour des conditions générales
  @Post()
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN)
  async createOrUpdate(@Body() body: CreateTermsConditionsDto) {
    const { version, content, effectiveDate } = body;
    return await this.termsConditionsService.createOrUpdateTerms(
      version,
      content,
      new Date(effectiveDate),
    );
  }

  // Récupérer une version spécifique des conditions générales
  // (publique : elles se lisent avant l'inscription)
  @Get(':version')
  async findTerms(@Param('version') version: string) {
    return await this.termsConditionsService.findTermsByVersion(version);
  }

  // Créer une acceptation des conditions générales, pour soi-même uniquement
  @Post(':version/accept/:userId')
  @UseGuards(JwtAuthGuard)
  async acceptTerms(
    @Req() req: RequestWithUser,
    @Param('version') version: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    if (req.user.id !== userId) {
      throw new ForbiddenException(
        "Personne ne peut accepter les conditions à la place d'un autre",
      );
    }
    return await this.termsConditionsService.createAcceptance(userId, version);
  }

  // Récupérer toutes les acceptations d'un utilisateur
  @Get('acceptances/:userId')
  @UseGuards(JwtAuthGuard)
  async findAcceptances(
    @Req() req: RequestWithUser,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    assertSelfOrAdmin(req.user, userId);
    return await this.termsConditionsService.findAcceptancesByUser(userId);
  }
}
