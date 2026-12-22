# Privacy: Early Warning

Early Warning is a Forge app. It runs on Atlassian's servers only.

- **What it stores:** case documents and settings, including the Atlassian account IDs of the people who took each step and of the SRP representatives; the text of reports linked as evidence; work items and Assets objects on your site.
- **Names and email addresses:** not stored. The app keeps account IDs and reads a person's name from Jira when it is shown.
- **Where:** only inside Atlassian: the app's Forge storage and your own site (work items, comments and issue properties). There is no outside server run by us.
- **Data leaving Atlassian:** none of your data. The app only makes GET requests for public vulnerability data (CISA, ENISA EUVD, NVD, cve.org).
- **Who can see it:** people on your site, with Jira's own permissions: the app checks them before it shows or changes a case. We (the developers) have no access to your stored data.
- **Logs:** Atlassian Forge keeps the app's technical logs, which we can read. They can contain case keys, product and version names and decision text, not people's names or email addresses.
- **Deleting it:** uninstalling the app deletes its Forge storage. Work items it created stay on your site until you delete them.
- **Contact:** see [SUPPORT.md](SUPPORT.md) and [SECURITY.md](SECURITY.md).

Early Warning is provided as is under the [MIT licence](LICENSE). It is not legal advice.
