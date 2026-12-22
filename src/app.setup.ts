import {
  BadRequestException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationError } from 'class-validator';

/**
 * Réglages HTTP de l'API (CORS, validation, préfixe, documentation), partagés
 * par le serveur (main.ts) et les tests e2e.
 */
export function configureApp(app: INestApplication): void {
  // Configuration CORS
  app.enableCors({
    origin: [
      app.get(ConfigService).getOrThrow<string>('FRONTEND_URL'),
      'http://localhost:4000',
      'http://127.0.0.1:4000',
    ],
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
    ],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Configuration du ValidationPipe global
  app.useGlobalPipes(
    new ValidationPipe({
      exceptionFactory: (errors: ValidationError[]) => {
        return new BadRequestException(
          errors.map((err) => ({
            field: err.property,
            message: err.constraints
              ? Object.values(err.constraints).join(', ')
              : 'La validation a échoué',
          })),
        );
      },
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Préfixe global pour l'API, avant Swagger pour que la documentation
  // affiche les vraies adresses (/api/...).
  app.setGlobalPrefix('api');

  // Configuration Swagger
  const config = new DocumentBuilder()
    .setTitle('ECHOTRACK API')
    .setDescription("Documentation de l'API ECHOTRACK")
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        in: 'header',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
}
