import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);

    configureApp(app);

    // Configuration du port
    const PORT = process.env.PORT || 3000;

    // Démarrage du serveur
    await app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Le serveur est démarré sur: http://localhost:${PORT}`);
      console.log(`📝 Mode: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📚 Documentation API: http://localhost:${PORT}/api/docs`);
    });
  } catch (error) {
    console.error('❌ Erreur lors du démarrage du serveur:', error);
    process.exit(1);
  }
}

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

bootstrap().catch(err => {
  console.error('❌ Erreur lors du démarrage du serveur:', err);
  process.exit(1);
});
