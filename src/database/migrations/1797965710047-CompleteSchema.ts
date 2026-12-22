import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Amène le schéma au niveau des entités : jusqu'ici seules les colonnes de
 * départ de "users" étaient migrées, le reste venait de `synchronize` et
 * manquait donc en production.
 *
 * Chaque étape teste l'existant, car trois bases de départ sont possibles :
 * vide, construite par les seules migrations (production) ou déjà complétée
 * par `synchronize` (postes de développement).
 */
export class CompleteSchema1797965710047 implements MigrationInterface {
  name = 'CompleteSchema1797965710047';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.completeUsers(queryRunner);
    await this.createTables(queryRunner);
    await this.addForeignKeys(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS "token_blacklist", "vehicle_image", "vehicle",
        "location_points", "journeys", "terms_conditions_acceptance", "terms_conditions"
    `);
    await queryRunner.query(`
      ALTER TABLE "users"
        DROP CONSTRAINT IF EXISTS "UQ_fe0bb3f6520ee0469504521e710",
        ALTER COLUMN "isEmailConfirmed" DROP NOT NULL,
        ALTER COLUMN "isActive" DROP NOT NULL,
        ALTER COLUMN "role" DROP DEFAULT,
        ALTER COLUMN "role" TYPE varchar USING "role"::text,
        ALTER COLUMN "provider" DROP DEFAULT,
        ALTER COLUMN "provider" TYPE varchar USING lower("provider"::text),
        ALTER COLUMN "provider" SET DEFAULT 'local',
        DROP COLUMN IF EXISTS "confirmationToken",
        DROP COLUMN IF EXISTS "providerId",
        DROP COLUMN IF EXISTS "resetPasswordToken",
        DROP COLUMN IF EXISTS "resetPasswordExpires",
        DROP COLUMN IF EXISTS "lastLoginAt",
        ADD COLUMN IF NOT EXISTS "resetTokenExpires" TIMESTAMP,
        ADD COLUMN IF NOT EXISTS "lastLogin" TIMESTAMP,
        ADD COLUMN IF NOT EXISTS "refreshToken" varchar,
        ADD COLUMN IF NOT EXISTS "refreshTokenExpiresAt" TIMESTAMP,
        ADD COLUMN IF NOT EXISTS "failedLoginAttempts" integer DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "accountLockedUntil" TIMESTAMP,
        ADD COLUMN IF NOT EXISTS "lastPasswordChange" TIMESTAMP,
        ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP
    `);
    await queryRunner.query(
      `DROP TYPE IF EXISTS "users_role_enum", "users_provider_enum"`,
    );
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_users_email" ON "users" ("email");
      CREATE INDEX IF NOT EXISTS "IDX_users_username" ON "users" ("username");
      CREATE INDEX IF NOT EXISTS "IDX_users_refreshTokenExpiresAt" ON "users" ("refreshTokenExpiresAt");
      CREATE INDEX IF NOT EXISTS "IDX_users_accountLockedUntil" ON "users" ("accountLockedUntil");
      CREATE INDEX IF NOT EXISTS "IDX_users_confirmationTokenExpires" ON "users" ("confirmationTokenExpires");
      CREATE INDEX IF NOT EXISTS "IDX_users_resetTokenExpires" ON "users" ("resetTokenExpires");
    `);
  }

  private async completeUsers(queryRunner: QueryRunner): Promise<void> {
    // Index et colonnes créés par les anciennes migrations, absents de
    // l'entité User : aucun code ne les a jamais lus ni remplis.
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_users_email", "IDX_users_username",
        "IDX_users_refreshTokenExpiresAt", "IDX_users_accountLockedUntil",
        "IDX_users_confirmationTokenExpires", "IDX_users_resetTokenExpires"
    `);
    await queryRunner.query(`
      ALTER TABLE "users"
        DROP COLUMN IF EXISTS "resetTokenExpires",
        DROP COLUMN IF EXISTS "lastLogin",
        DROP COLUMN IF EXISTS "refreshToken",
        DROP COLUMN IF EXISTS "refreshTokenExpiresAt",
        DROP COLUMN IF EXISTS "failedLoginAttempts",
        DROP COLUMN IF EXISTS "accountLockedUntil",
        DROP COLUMN IF EXISTS "lastPasswordChange",
        DROP COLUMN IF EXISTS "deletedAt",
        ADD COLUMN IF NOT EXISTS "confirmationToken" varchar,
        ADD COLUMN IF NOT EXISTS "confirmationTokenExpires" TIMESTAMP,
        ADD COLUMN IF NOT EXISTS "providerId" varchar,
        ADD COLUMN IF NOT EXISTS "resetPasswordToken" varchar,
        ADD COLUMN IF NOT EXISTS "resetPasswordExpires" TIMESTAMP,
        ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP
    `);

    await queryRunner.query(`
      UPDATE "users"
      SET "isEmailConfirmed" = COALESCE("isEmailConfirmed", false),
          "isActive" = COALESCE("isActive", true)
      WHERE "isEmailConfirmed" IS NULL OR "isActive" IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "users"
        ALTER COLUMN "isEmailConfirmed" SET NOT NULL,
        ALTER COLUMN "isActive" SET NOT NULL
    `);
    await this.addConstraint(
      queryRunner,
      'users',
      'UQ_fe0bb3f6520ee0469504521e710',
      'UNIQUE ("username")',
    );

    // Conversion sur place, pour garder le rôle des comptes existants.
    await this.convertToEnum(
      queryRunner,
      'role',
      ['USER', 'ADMIN', 'guard', 'BUSINESS_ADMIN'],
      `"role"::text`,
      'USER',
    );
    await this.convertToEnum(
      queryRunner,
      'provider',
      ['LOCAL', 'GOOGLE', 'FACEBOOK'],
      `upper("provider"::text)`,
      'LOCAL',
    );
  }

  private async createTables(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "terms_conditions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "version" varchar NOT NULL,
        "content" text NOT NULL,
        "effectiveDate" TIMESTAMPTZ NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_f1918cf91c5ee27feee077e9b48" UNIQUE ("version"),
        CONSTRAINT "PK_8646783cf3677db5157b4a1af76" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "terms_conditions_acceptance" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "acceptedAt" TIMESTAMPTZ NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "termsConditionsId" uuid,
        "userId" uuid,
        CONSTRAINT "PK_76a8e9aa94e06ab60ffeab72944" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "journeys" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "startTime" TIMESTAMP NOT NULL,
        "endTime" TIMESTAMP,
        "distance" double precision NOT NULL,
        "duration" double precision NOT NULL,
        "emissions_co2" double precision NOT NULL,
        "start_location" varchar(255) NOT NULL,
        "end_location" varchar(255) NOT NULL,
        "userId" uuid NOT NULL,
        CONSTRAINT "PK_94b31b067846c92b6811046c81e" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "location_points" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "latitude" double precision NOT NULL,
        "longitude" double precision NOT NULL,
        "altitude" double precision,
        "speed" double precision,
        "timestamp" TIMESTAMP NOT NULL,
        "journeyId" uuid NOT NULL,
        CONSTRAINT "PK_fed4c7c0d6cb9710c7e5734f936" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "vehicle" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "make" varchar NOT NULL,
        "brand" varchar NOT NULL,
        "model" varchar NOT NULL,
        "year" integer NOT NULL,
        "vin" varchar(17),
        "mileage" integer,
        "color" varchar,
        "licensePlate" varchar,
        "registrationState" varchar,
        "description" text,
        "featuredImageUrl" varchar,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "userId" uuid,
        CONSTRAINT "UQ_960e864037056a9e38cb4277bdd" UNIQUE ("vin"),
        CONSTRAINT "PK_187fa17ba39d367e5604b3d1ec9" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "vehicle_image" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "imageUrl" varchar NOT NULL,
        "vehicleId" uuid,
        CONSTRAINT "PK_0bd063038ccfd449961f3debcb3" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "token_blacklist" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "token" varchar NOT NULL,
        "expiresAt" TIMESTAMP NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_8c2ca80e62a4a178870aa9e7a0e" UNIQUE ("token"),
        CONSTRAINT "PK_3e37528d03f0bd5335874afa48d" PRIMARY KEY ("id")
      )
    `);
  }

  private async addForeignKeys(queryRunner: QueryRunner): Promise<void> {
    const foreignKeys = [
      [
        'terms_conditions_acceptance',
        'FK_b421c6ee0845431b22de5f90304',
        'termsConditionsId',
        'terms_conditions',
      ],
      [
        'terms_conditions_acceptance',
        'FK_282689e81ff2cac39aaab577ab3',
        'userId',
        'users',
      ],
      [
        'location_points',
        'FK_eb997c210fb0268ab0192885113',
        'journeyId',
        'journeys',
      ],
      ['journeys', 'FK_1ff87a35d91c146eb26842948d0', 'userId', 'users'],
      ['vehicle', 'FK_86aea53f0b2b4f046e25e8315d1', 'userId', 'users'],
      [
        'vehicle_image',
        'FK_2e5579dbc64445ef9f92ca0555f',
        'vehicleId',
        'vehicle',
      ],
    ];
    for (const [table, name, column, target] of foreignKeys) {
      await this.addConstraint(
        queryRunner,
        table,
        name,
        `FOREIGN KEY ("${column}") REFERENCES "${target}"("id") ON DELETE CASCADE`,
      );
    }
  }

  private async addConstraint(
    queryRunner: QueryRunner,
    table: string,
    name: string,
    definition: string,
  ): Promise<void> {
    const existing = await queryRunner.query(
      `SELECT 1 FROM pg_constraint WHERE conname = $1 AND conrelid = $2::regclass`,
      [name, `"${table}"`],
    );
    if (existing.length === 0) {
      await queryRunner.query(
        `ALTER TABLE "${table}" ADD CONSTRAINT "${name}" ${definition}`,
      );
    }
  }

  private async convertToEnum(
    queryRunner: QueryRunner,
    column: string,
    values: string[],
    using: string,
    defaultValue: string,
  ): Promise<void> {
    const [{ data_type: dataType }] = await queryRunner.query(
      `SELECT data_type FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'users' AND column_name = $1`,
      [column],
    );
    if (dataType === 'USER-DEFINED') {
      return;
    }

    const type = `"users_${column}_enum"`;
    await queryRunner.query(
      `CREATE TYPE ${type} AS ENUM(${values.map((value) => `'${value}'`).join(', ')})`,
    );
    await queryRunner.query(`
      ALTER TABLE "users"
        ALTER COLUMN "${column}" DROP DEFAULT,
        ALTER COLUMN "${column}" TYPE ${type} USING (${using})::${type},
        ALTER COLUMN "${column}" SET DEFAULT '${defaultValue}',
        ALTER COLUMN "${column}" SET NOT NULL
    `);
  }
}
