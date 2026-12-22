import { IntersectionType, PartialType, PickType } from '@nestjs/swagger';
import { RegisterDto } from '../../auth/dtos/register.dto';
import { UpdateUserDto } from './update-user.dto';

/**
 * Champs qu'un utilisateur peut modifier sur son propre compte, avec les mêmes
 * règles qu'à l'inscription. Le rôle et le fournisseur d'authentification
 * restent réservés aux administrateurs, et l'image de profil passe par le
 * fichier envoyé.
 */
export class UpdateProfileDto extends IntersectionType(
  PartialType(
    PickType(RegisterDto, ['username', 'email', 'password'] as const),
  ),
  PickType(UpdateUserDto, ['firstName', 'lastName'] as const),
) {}
