import { 
  Controller, 
  Get, 
  Put, 
  Body, 
  Req, 
  UseInterceptors, 
  UploadedFile, 
  UseGuards, 
  HttpStatus, 
  ParseFilePipe, 
  MaxFileSizeValidator, 
  FileTypeValidator, 
  Logger, 
  BadRequestException, 
  NotFoundException, 
  InternalServerErrorException,
  HttpCode,
  HttpException
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';
import { UpdateProfileDto } from '../dtos/update-profile.dto';
import { RequestWithUser } from '../../../database/common/types/request-with-user';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';
import { promises as fs } from 'fs';
import { UserResponseDto } from '../../auth/dtos/user.response.dto';

// Constants
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = /^image\/(jpeg|jpg|png)$/i;
const DEFAULT_UPLOAD_PATH = 'uploads/profile-images';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  private readonly logger = new Logger(UsersController.name);
  private readonly uploadPath: string;

  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {
    this.uploadPath = this.configService.get<string>('UPLOAD_PATH') ?? DEFAULT_UPLOAD_PATH;
    this.initializeUploadDirectory().catch(err => {
      this.logger.error('Failed to initialize upload directory', err);
    });
  }

  @Get('profile')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Profile retrieved successfully',
    type: UserResponseDto 
  })
  async getProfile(@Req() req: RequestWithUser) {
    try {
      const user = await this.usersService.findById(req.user.id);
      if (!user) {
        throw new NotFoundException('User not found');
      }
      return this.usersService.transformToGetUserDto(user);
    } catch (error) {
      this.handleError('Failed to retrieve profile', error);
    }
  }

  @Put('profile')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update user profile with image' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Profile updated successfully',
    type: UserResponseDto
  })
  @UseInterceptors(
    FileInterceptor('profileImage', {
      // En mémoire : FileTypeValidator lit le contenu pour vérifier que c'est une image
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        if (!ALLOWED_MIME_TYPES.test(file.mimetype)) {
          return cb(new BadRequestException('Invalid file type. Only JPEG and PNG are allowed.'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: MAX_FILE_SIZE_BYTES },
    }),
  )
  async updateProfile(
    @Req() req: RequestWithUser,
    @Body() updateProfileDto: UpdateProfileDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_FILE_SIZE_BYTES }),
          new FileTypeValidator({ fileType: ALLOWED_MIME_TYPES }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ) {
    try {
      if (file) {
        await this.storeProfileImage(req.user.id, file);
      }
      const updatedUser = await this.usersService.updateProfile(req.user.id, updateProfileDto, file);
      return this.usersService.transformToGetUserDto(updatedUser);
    } catch (error) {
      if (file?.path) {
        await this.removeFile(file.path);
      }
      this.handleError('Failed to update profile', error);
    }
  }

  private async storeProfileImage(userId: string, file: Express.Multer.File): Promise<void> {
    const extension = file.mimetype === 'image/png' ? 'png' : 'jpg';
    file.filename = `${userId}-${Date.now()}.${extension}`;
    file.path = join(this.uploadPath, file.filename);
    await fs.writeFile(file.path, file.buffer);
  }

  private async initializeUploadDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.uploadPath, { recursive: true });
    } catch (error) {
      this.logger.error(`Failed to create upload directory: ${this.uploadPath}`, error);
      throw error;
    }
  }

  private handleError(message: string, error: unknown): never {
    this.logger.error(message, error instanceof Error ? error.stack : error);
    
    if (error instanceof HttpException) {
      throw error;
    }
    throw new InternalServerErrorException(message);
  }

  private async removeFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      this.logger.error(`Failed to remove file: ${filePath}`, error);
    }
  }
}
