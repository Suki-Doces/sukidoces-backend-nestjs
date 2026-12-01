import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { allSchemas } from '@infrastructure/persistence/schemas';

// synchronize is always false: schema changes go through explicit migrations.
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        url: config.get<string>('DATABASE_URL'),
        entities: allSchemas,
        migrations: [__dirname + '/migrations/*{.js,.ts}'],
        migrationsRun: true,
        synchronize: false,
        maxQueryExecutionTime: 200,
        logger: 'advanced-console',
      }),
    }),
  ],
})
export class DatabaseModule {}
