import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Vehicle, VehicleImage } from '../entities/vehicle.entity';
import { CreateVehicleDto } from '../dtos/create-vehicle.dto';
import { UpdateVehicleDto } from '../dtos/update-vehicle.dto';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehicle)
    private vehiclesRepository: Repository<Vehicle>,
  ) {}

  async create(
    userId: string,
    createVehicleDto: CreateVehicleDto,
  ): Promise<Vehicle> {
    const { imageUrls = [], ...fields } = createVehicleDto;
    const vehicle = this.vehiclesRepository.create({
      ...fields,
      images: this.toImages(imageUrls),
      user: { id: userId },
    });

    const { id } = await this.save(vehicle);
    return this.findOne(userId, id);
  }

  async findAll(userId: string): Promise<Vehicle[]> {
    return this.vehiclesRepository.find({
      where: { user: { id: userId } },
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(userId: string, vehicleId: string): Promise<Vehicle> {
    const vehicle = await this.vehiclesRepository.findOne({
      where: { id: vehicleId, user: { id: userId } },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  /**
   * Modifie les champs envoyés ; `imageUrls`, si présent, remplace toutes les
   * images.
   */
  async update(
    userId: string,
    vehicleId: string,
    updateVehicleDto: UpdateVehicleDto,
  ): Promise<Vehicle> {
    const vehicle = await this.findOne(userId, vehicleId);
    const { imageUrls, ...fields } = updateVehicleDto;

    this.vehiclesRepository.merge(vehicle, fields);
    if (imageUrls) {
      vehicle.images = this.toImages(imageUrls);
    }

    await this.save(vehicle);
    return this.findOne(userId, vehicleId);
  }

  async remove(userId: string, vehicleId: string): Promise<void> {
    const vehicle = await this.findOne(userId, vehicleId);
    await this.vehiclesRepository.delete(vehicle.id);
  }

  private toImages(imageUrls: string[]): VehicleImage[] {
    return imageUrls.map((imageUrl) =>
      Object.assign(new VehicleImage(), { imageUrl }),
    );
  }

  private async save(vehicle: Vehicle): Promise<Vehicle> {
    try {
      return await this.vehiclesRepository.save(vehicle);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError.code === UNIQUE_VIOLATION
      ) {
        throw new ConflictException('A vehicle with this VIN already exists');
      }
      throw error;
    }
  }
}
