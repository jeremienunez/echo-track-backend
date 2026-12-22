import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Journey } from '../journeys/entities/journey.entity';
import { User } from '../users/entities/user.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';

const MONTHS = 6;
const TOP_USERS = 5;

export interface MonthlyStats {
  /** Mois au format AAAA-MM. */
  month: string;
  journeys: number;
  emissionsCo2: number;
}

export interface TopUser {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  journeys: number;
  emissionsCo2: number;
}

export interface AdminStats {
  users: { total: number; active: number };
  vehicles: number;
  journeys: { total: number; distance: number; emissionsCo2: number };
  /** Les six derniers mois, du plus ancien au mois en cours, mois vides compris. */
  monthly: MonthlyStats[];
  /** Les cinq comptes dont les trajets émettent le plus. */
  topUsers: TopUser[];
}

const round = (value: unknown) => Math.round(Number(value) * 100) / 100;

const lastMonths = (now: Date): string[] =>
  Array.from({ length: MONTHS }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (MONTHS - 1 - index),
      1,
    );
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });

@Injectable()
export class AdminStatsService {
  constructor(private readonly dataSource: DataSource) {}

  async getStats(now = new Date()): Promise<AdminStats> {
    const users = this.dataSource.getRepository(User);
    const journeys = this.dataSource.getRepository(Journey);
    const months = lastMonths(now);

    const [total, active, vehicles, totals, byMonth, topUsers] =
      await Promise.all([
        users.count(),
        users.count({ where: { isActive: true } }),
        this.dataSource.getRepository(Vehicle).count(),
        journeys
          .createQueryBuilder('journey')
          .select('COUNT(*)', 'total')
          .addSelect('COALESCE(SUM(journey.distance), 0)', 'distance')
          .addSelect('COALESCE(SUM(journey.emissionsCo2), 0)', 'emissions')
          .getRawOne(),
        journeys
          .createQueryBuilder('journey')
          .select(`TO_CHAR(journey.startTime, 'YYYY-MM')`, 'month')
          .addSelect('COUNT(*)', 'total')
          .addSelect('SUM(journey.emissionsCo2)', 'emissions')
          .where(`TO_CHAR(journey.startTime, 'YYYY-MM') IN (:...months)`, {
            months,
          })
          .groupBy('month')
          .getRawMany(),
        journeys
          .createQueryBuilder('journey')
          .innerJoin('journey.user', 'user')
          .select('user.id', 'id')
          .addSelect('user.username', 'username')
          .addSelect('user.firstName', 'firstName')
          .addSelect('user.lastName', 'lastName')
          .addSelect('COUNT(*)', 'journeys')
          .addSelect('SUM(journey.emissionsCo2)', 'emissions')
          .groupBy('user.id')
          .having('SUM(journey.emissionsCo2) > 0')
          .orderBy('emissions', 'DESC')
          .limit(TOP_USERS)
          .getRawMany(),
      ]);

    return {
      users: { total, active },
      vehicles,
      journeys: {
        total: Number(totals.total),
        distance: round(totals.distance),
        emissionsCo2: round(totals.emissions),
      },
      monthly: months.map((month) => {
        const row = byMonth.find((candidate) => candidate.month === month);
        return {
          month,
          journeys: Number(row?.total ?? 0),
          emissionsCo2: round(row?.emissions ?? 0),
        };
      }),
      topUsers: topUsers.map((row) => ({
        id: row.id,
        username: row.username,
        firstName: row.firstName ?? null,
        lastName: row.lastName ?? null,
        journeys: Number(row.journeys),
        emissionsCo2: round(row.emissions),
      })),
    };
  }
}
