import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { HttpServerTransport } from '@modelcontextprotocol/sdk/server/http.js';
import { GoogleAuth } from 'google-auth-library';
import * as z from 'zod';

// Initialize the MCP server
const server = new McpServer({
  name: 'jules-node-mcp',
  version: '1.0.0',
});

// Initialize Google Auth
const auth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform'],
});

// Register the list-sessions tool
server.tool(
  'list-sessions',
  'Lists all Jules sessions',
  {
      pageSize: z.number().min(1).max(100).optional().describe("The number of sessions to return. Defaults to 30."),
      pageToken: z.string().optional().describe("A page token, received from a previous sessions.list call."),
  },
  async ({ pageSize, pageToken }) => {
    try {
      const client = await auth.getClient();
      const url = new URL('https://jules.googleapis.com/v1alpha/sessions');

      if (pageSize) {
          url.searchParams.append('pageSize', pageSize.toString());
      }
      if (pageToken) {
          url.searchParams.append('pageToken', pageToken);
      }

      const response = await client.request({
        url: url.toString(),
        method: 'GET',
      });

      const data = response.data as any;

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: 'text',
            text: `Error listing sessions: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// Connect based on command-line argument
const main = async () => {
  const transportType = process.argv[2] || 'stdio'; // Default to stdio

  if (transportType === 'http') {
    const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
    const transport = new HttpServerTransport({ port });
    await server.connect(transport);
    console.error(`Jules Node MCP Server running on http://localhost:${port}`);
  } else {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('Jules Node MCP Server running on stdio');
  }
};

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
