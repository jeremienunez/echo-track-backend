import { Test, TestingModule } from '@nestjs/testing';
import { BusinessService } from './business.service';
import { UsersService } from '../users/users/users.service';

describe('BusinessService', () => {
  let service: BusinessService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BusinessService, { provide: UsersService, useValue: {} }],
    }).compile();

    service = module.get<BusinessService>(BusinessService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
