import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * "brand" a remplacé "make" dans l'API, mais "make" restait obligatoire en
 * base : aucun véhicule ne pouvait être ajouté.
 */
export class MakeVehicleMakeOptional1797966000000 implements MigrationInterface {
  name = 'MakeVehicleMakeOptional1797966000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "vehicle" ALTER COLUMN "make" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "vehicle" SET "make" = "brand" WHERE "make" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "vehicle" ALTER COLUMN "make" SET NOT NULL`,
    );
  }
}
