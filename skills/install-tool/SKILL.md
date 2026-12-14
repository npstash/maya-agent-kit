---
name: install-tool
description: Install a tool of this kit for the agent that works in the workspace - make its runtime and add its MCP server to the MCP configuration of the agent. Use when the user asks, e.g. "install the browser tool", "add browser automation here", "set up the tools of the kit", or when the instructions of a session tell you to install the tools of a kit.
---

# Install a tool of the kit

A tool of the kit is a folder in `tools/` of the kit: `tools/<name>` next to the `skills/` folder
of this skill. A tool with an MCP server has a text "Client setup".

## Steps

1. Read `README.md` of the tool. Read its section "Client setup", or follow its link to the
   client setup.
2. Make the runtime: run `<tool folder>/run.sh install`, if the launcher has this command. If it
   has none, the first start of the tool makes the runtime.
3. If the tool needs a folder for its configuration, use the place that the rules of the
   repository give for the configuration of a tool. If the rules give no place, ask the user.
   Do not use a folder inside the kit.
4. Add the MCP server to the MCP configuration of your own agent, as the client setup tells.
   Give the path of the launcher relative to the root of the workspace.
5. Tell the user that the agent loads the tool at the start of its next session.

## Rules

- Keep each entry that the MCP configuration has. If it has the server already, change nothing.
- On a machine where no person sees the screen, e.g. a server or a container, give a tool with
  a browser the mode without a window, as its client setup tells.
- Do not write a secret into the MCP configuration.
