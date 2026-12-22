import dataSource from '../database/data-source';
import { Role } from '../database/common/enums/role.enum';
import { User } from '../modules/users/entities/user.entity';

/**
 * Nomme le premier administrateur, puisque l'inscription ne crée que des
 * comptes USER : npm run admin:promote -- adresse@example.com
 */
async function promote(email: string | undefined): Promise<void> {
  if (!email) {
    throw new Error('Usage : npm run admin:promote -- adresse@example.com');
  }

  await dataSource.initialize();
  try {
    const { affected } = await dataSource
      .getRepository(User)
      .update({ email }, { role: Role.ADMIN });
    if (!affected) {
      throw new Error(`Aucun compte avec l'adresse ${email}`);
    }
    console.log(`${email} est maintenant administrateur`);
  } finally {
    await dataSource.destroy();
  }
}

promote(process.argv[2]).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
