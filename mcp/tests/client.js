// Маленький MCP-клієнт для тестів і спільного сценарію: запускає сервер як дочірній процес по stdio,
// так само як це робить агент (Claude Code, Claude Desktop).
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MCP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function connect(serverName) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(MCP_DIR, serverName, 'server.js')],
    stderr: 'ignore'
  });
  const client = new Client({ name: 'gymapp-tests', version: '1.0.0' });
  await client.connect(transport);
  return client;
}

// Виклик інструмента: повертає { isError, data, text } з розібраним JSON.
export async function call(client, name, args = {}) {
  const res = await client.callTool({ name, arguments: args });
  const text = res.content?.map((c) => c.text).join('\n') ?? '';
  let data = null;
  try { data = JSON.parse(text); } catch { data = null; }
  return { isError: Boolean(res.isError), data, text };
}
