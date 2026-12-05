import { INestApplication, Module, OnModuleInit } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

@Module({})
export class DocsModule implements OnModuleInit {
  private app!: INestApplication;

  onModuleInit() {}

  static setup(app: INestApplication) {
    if (
      process.env.NODE_ENV === 'production' &&
      process.env.SWAGGER_ENABLED !== 'true'
    )
      return;

    const config = new DocumentBuilder()
      .setTitle(`${process.env.APP_NAME ?? ''} Back End Docs`)
      .setVersion('1.0.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        'access_token',
      )
      .build();

    const doc = SwaggerModule.createDocument(app, config, {
      deepScanRoutes: true,
    });
    SwaggerModule.setup(`api`, app, doc, { jsonDocumentUrl: `api/json` });
  }
}
