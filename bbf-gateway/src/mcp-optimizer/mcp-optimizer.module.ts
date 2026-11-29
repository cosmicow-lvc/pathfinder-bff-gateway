import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { McpOptimizerService } from './mcp-optimizer.service.js';

export const MCP_OPTIMIZER_TIMEOUT_MS = 25_000;

const mcpApiToken = process.env.MCP_API_TOKEN;

@Module({
  imports: [
    HttpModule.register({
      baseURL: process.env.MCP_OPTIMIZER_URL || 'http://localhost:3000',
      timeout: MCP_OPTIMIZER_TIMEOUT_MS,
      ...(mcpApiToken
        ? { headers: { Authorization: `Bearer ${mcpApiToken}` } }
        : {}),
    }),
  ],
  providers: [McpOptimizerService],
  exports: [McpOptimizerService],
})
export class McpOptimizerModule {}
