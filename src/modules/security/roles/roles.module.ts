import { Module } from '@nestjs/common';
import { UsersModule } from '../../users/users.module';
import { RolesService } from '../roles.service';
import { RolesController } from './roles.controller';

@Module({
  imports: [UsersModule],
  controllers: [RolesController],
  providers: [RolesService],
  exports: [RolesService],
})
export class RolesModule {}
