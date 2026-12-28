import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

export function createMcpServer() {
  const server = new McpServer({
    name: "brouserengen",
    version: "0.1.0"
  });

  server.registerTool(
    "brouserengen_status",
    {
      title: "Check BrouserEngen status",
      description: "Check whether the BrouserEngen MCP endpoint is responding. Rendering and job tools will be added in the next implementation part.",
      inputSchema: z.strictObject({}),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async () => ({
      content: [{
        type: "text",
        text: "BrouserEngen MCP is online. The Blender render queue and render tools are not enabled yet."
      }]
    })
  );

  return server;
}
