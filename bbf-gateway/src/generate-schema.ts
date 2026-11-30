import { NestFactory } from '@nestjs/core';
import { GraphQLSchemaHost } from '@nestjs/graphql';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { printSchema } from 'graphql';
import { AppModule } from './app.module.js';

async function generateSchema(): Promise<void> {
  process.env.GRAPHQL_SCHEMA_ONLY = 'true';
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  try {
    const { schema } = app.get(GraphQLSchemaHost);
    if (!schema) {
      throw new Error('GraphQL schema was not generated');
    }

    const outputDirectory = join(process.cwd(), 'schema');
    await mkdir(outputDirectory, { recursive: true });
    await writeFile(
      join(outputDirectory, 'schema.graphql'),
      `${printSchema(schema)}\n`,
      'utf8',
    );
  } finally {
    await app.close();
  }
}

await generateSchema();
