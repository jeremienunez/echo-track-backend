import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { UsersService } from './modules/users/users/users.service';
import { VehiclesService } from './modules/vehicles/vehicles/vehicles.service';
import { TermsConditionsService } from './modules/legal/terms-conditions/terms-conditions-service';

describe('AppController', () => {
  const vehiclesService = { findAll: jest.fn(), findOne: jest.fn() };
  const termsConditionsService = { createAcceptance: jest.fn() };
  const request = { user: { id: 'user-1', email: 'user@example.com' } } as any;
  let controller: AppController;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        { provide: UsersService, useValue: {} },
        { provide: VehiclesService, useValue: vehiclesService },
        { provide: TermsConditionsService, useValue: termsConditionsService },
      ],
    }).compile();

    controller = module.get<AppController>(AppController);
  });

  it('should only list the vehicles of the authenticated user', async () => {
    vehiclesService.findAll.mockResolvedValue([{ id: 'vehicle-1' }]);

    await expect(controller.getAllVehicles(request)).resolves.toEqual([
      { id: 'vehicle-1' },
    ]);
    expect(vehiclesService.findAll).toHaveBeenCalledWith('user-1');
  });

  it('should accept the terms in the name of the authenticated user', async () => {
    await controller.acceptTermsConditions(request, 'v1.0');

    expect(termsConditionsService.createAcceptance).toHaveBeenCalledWith(
      'user-1',
      'v1.0',
    );
  });
});
