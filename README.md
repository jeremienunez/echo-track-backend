# ECHOTRACK – API

API REST d'ECHOTRACK, une application de suivi des trajets et de leurs émissions de CO₂.
Elle est écrite avec [NestJS](https://nestjs.com) et TypeORM, et stocke ses données dans PostgreSQL.
Le site qui l'utilise est [echotrack-frontend](https://github.com/jeremienunez/echotrack-frontend).

## Prérequis

- Node.js 22 ou plus
- npm 11 ou plus : `npm install --global npm@11`. Avec npm 10, livré avec Node 22, `npm ci` juge le
  `package-lock.json` incomplet et s'arrête.
- PostgreSQL (testé avec la version 16)

## Installation

```bash
npm ci
cp .env.example .env   # puis renseigner DATABASE_URL et JWT_SECRET
createdb echotrack     # ou toute autre base vide
npm run start:dev
```

L'API écoute sur <http://localhost:3000/api> et sa documentation Swagger est sur <http://localhost:3000/api/docs>.
Le démarrage s'arrête avec un message clair s'il manque `DATABASE_URL` ou `JWT_SECRET`.
Toutes les variables sont décrites dans [.env.example](.env.example).

## Exemple

```bash
API=http://localhost:3000/api
JSON='Content-Type: application/json'

curl -X POST $API/auth/register -H "$JSON" \
  -d '{"username":"alice","email":"alice@example.com","password":"Passw0rd!x"}'

# répond {"accessToken":"...","expiresIn":3600}
curl -X POST $API/auth/login -H "$JSON" -d '{"email":"alice@example.com","password":"Passw0rd!x"}'

curl -X POST $API/journeys -H "$JSON" -H "Authorization: Bearer $TOKEN" \
  -d '{"startTime":"2026-12-22T08:00:00Z","endTime":"2026-12-22T08:30:00Z","distance":12.5,"duration":30,
       "emissionsCo2":2.31,"startLocation":"Nice","endLocation":"Antibes","locationPoints":[]}'
```

L'API enregistre ces valeurs sans les recalculer. Unités : kilomètres, minutes et kilogrammes de CO₂.

## Comptes et rôles

L'inscription (`POST /api/auth/register`) ne crée que des comptes `USER`. Le premier administrateur se nomme depuis le
serveur, une fois son compte créé :

```bash
npm run build
npm run admin:promote -- adresse@example.com
```

Il peut ensuite attribuer et retirer les rôles par l'API.

| Routes                                                               | Accès                                 |
| -------------------------------------------------------------------- | ------------------------------------- |
| `/api/auth/*`, `GET /api/terms-conditions/:version`                  | tout le monde                         |
| `/api/users/profile`, `/api/vehicles`, `/api/journeys`               | l'utilisateur connecté, pour lui-même |
| `GET` et `DELETE /api/app/users/:id`, acceptations des conditions    | l'utilisateur concerné ou un `ADMIN`  |
| `/api/roles`, `/api/admin/*`, `/api/business/*`, publication des CGU | `ADMIN`                               |

`GET /api/admin/stats` donne les chiffres du tableau de bord entreprise : comptes, véhicules, trajets, émissions des six
derniers mois et comptes qui émettent le plus.

Le rôle est relu en base à chaque requête : un changement s'applique tout de suite. Le dernier administrateur actif ne
peut être ni rétrogradé ni supprimé. `BUSINESS_ADMIN` existe dans l'enum `Role` mais n'ouvre encore aucun droit, faute
d'entreprise rattachée aux comptes.

## Base de données

Le schéma est construit uniquement par les migrations de `src/database/migrations`, lancées à chaque démarrage, en
développement comme en production. Après avoir modifié une entité :

```bash
npm run typeorm:generate -- src/database/migrations/NomDeLaMigration
```

puis ajouter la classe générée à la liste de `src/database/migrations/index.ts`. Un test e2e échoue si les migrations
ne donnent pas exactement le schéma des entités. `npm run typeorm:run` et `npm run typeorm:revert` appliquent ou
annulent les migrations sans démarrer l'API.

## Tests

```bash
npm test               # tests unitaires, sans base de données
createdb echotrack_test
npm run test:e2e       # tests de bout en bout, sur une vraie base PostgreSQL
```

Les tests e2e **vident** la base désignée par `TEST_DATABASE_URL` ; ils refusent une base dont le nom ne finit pas par
`_test`. Les mêmes commandes tournent sur GitHub à chaque pull request.

## État du projet

| Module                                                                                  | État                                                                            |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `auth`, `users`, `security/roles`, `admin`, `business`                                  | inscription, connexion par JWT, profil, comptes et rôles                        |
| `legal/terms-conditions`                                                                | conditions d'utilisation et acceptation                                         |
| `vehicles`, `journeys`                                                                  | véhicules et trajets de l'utilisateur : ajout, liste, modification, suppression |
| `enterprise`, le reste de `security`                                                    | code présent, pas branché                                                       |
| les autres dossiers de `src/modules` (`payments`, `gamification`, `support`, `social`…) | squelettes vides générés par la CLI                                             |

## Déploiement

Le `Procfile` démarre `node dist/main` sur Heroku. Il faut y définir `DATABASE_URL`, `JWT_SECRET` et `FRONTEND_URL`.
Avec `NODE_ENV=production`, la connexion à PostgreSQL passe en SSL ; `DATABASE_SSL=false` la désactive.
