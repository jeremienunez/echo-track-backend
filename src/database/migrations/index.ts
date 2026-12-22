import {
  EnhanceUserAuth1700000000000,
  UpdateUserEntity1637000000000,
} from './1637000000000-UpdateUserEntity';
import { CompleteSchema1797965710047 } from './1797965710047-CompleteSchema';
import { MakeVehicleMakeOptional1797966000000 } from './1797966000000-MakeVehicleMakeOptional';
import { CreateUserTable1636000000000 } from './CreateUserTable1636000000000';

// src/database/migrations/index.ts
export const migrations = [
  CreateUserTable1636000000000,
  UpdateUserEntity1637000000000,
  EnhanceUserAuth1700000000000,
  CompleteSchema1797965710047,
  MakeVehicleMakeOptional1797966000000,
];
