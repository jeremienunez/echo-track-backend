import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users/users.service';
import { CreateUserDto } from '../users/dtos/create-user.dto';
import { UpdateUserDto } from '../users/dtos/update-user.dto';
import { UserResponseDto } from '../auth/dtos/user.response.dto';

@Injectable()
export class AdminService {
  constructor(private readonly usersService: UsersService) {}

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    return new UserResponseDto(await this.usersService.create(createUserDto));
  }

  async updateUser(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return new UserResponseDto(
      await this.usersService.update(id, updateUserDto),
    );
  }

  async deleteUser(id: string): Promise<void> {
    await this.usersService.remove(id);
  }

  async getAllUsers(page: number = 1, limit: number = 10) {
    return await this.usersService.findAll(page, limit);
  }
}
