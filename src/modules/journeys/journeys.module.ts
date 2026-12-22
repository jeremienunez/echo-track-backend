import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Journey } from './entities/journey.entity';
import { LocationPoint } from './entities/location-point.entity';
import { JourneysController } from './journeys/journeys.controller';
import { JourneysService } from './journeys/journeys.service';

@Module({
  imports: [TypeOrmModule.forFeature([Journey, LocationPoint])],
  controllers: [JourneysController],
  providers: [JourneysService],
})
export class JourneysModule {}
