import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '../../database/common/enums/role.enum';
import { UsersService } from '../users/users/users.service';
import { RolesService } from './roles.service';

describe('RolesService', () => {
  const usersService = {
    countByRole: jest.fn(),
    update: jest.fn(),
  };
  let service: RolesService;

  beforeEach(async () => {
    jest.resetAllMocks();
    usersService.update.mockImplementation(async (id, changes) => ({
      id,
      ...changes,
    }));
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
  });

  it('should list every role with its number of accounts', async () => {
    usersService.countByRole.mockImplementation(async (role) =>
      role === Role.USER ? 3 : 0,
    );

    const roles = await service.findAll();

    expect(roles.map(({ role }) => role)).toEqual(Object.values(Role));
    expect(roles).toContainEqual({ role: Role.USER, users: 3 });
  });

  it('should only change the role of the account', async () => {
    await expect(service.assign('user-1', Role.ADMIN)).resolves.toMatchObject({
      id: 'user-1',
      role: Role.ADMIN,
    });
    expect(usersService.update).toHaveBeenCalledWith('user-1', {
      role: Role.ADMIN,
    });
  });

  it('should put the account back to USER when its role is removed', async () => {
    await expect(service.remove('user-1')).resolves.toMatchObject({
      role: Role.USER,
    });
  });
});
