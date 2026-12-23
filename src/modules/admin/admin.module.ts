// src/modules/admin/admin.module.ts
import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminStatsService } from './admin-stats.service';
import { UsersModule } from '../users/users.module'; // Exemple de dépendance

@Module({
  imports: [UsersModule], // Importez les modules nécessaires
  controllers: [AdminController],
  providers: [AdminService, AdminStatsService],
  exports: [AdminService],
})
export class AdminModule {}
