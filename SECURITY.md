# Security policy

**Report a vulnerability** privately through [GitHub's security advisory form](https://github.com/thexplorers42/cra-desk/security/advisories/new). Please do not open a public issue for it.

- The app runs only on Atlassian Forge. There is no server of ours, and no customer data leaves Atlassian.
- Before the app changes a case or answers Rovo or an MCP client, it checks the person's own Jira permissions. If that check fails, nothing runs.
- Recording awareness or a submission has no Rovo action and no MCP tool. A person does it in Jira.
- Dependencies are checked with `npm audit`.
