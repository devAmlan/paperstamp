# Certifier user roles: responsibilities and access

Reference notes on how [Certifier](https://certifier.io) handles team roles, for designing Paperstamp's role model.

Sources:

- [Understanding User Roles in Certifier](https://support.certifier.io/en/articles/10770479-understanding-user-roles-in-certifier)
- [Managing Team Members](https://support.certifier.io/en/articles/12638473-managing-team-members)

## Model

- A **workspace** has team members. Each member has **exactly one role** at a time.
- Roles stack: each role includes every permission of the roles below it.
- **Organization Admin** is a separate flag above the workspace that covers billing, subscriptions and other workspaces.

```
Designer  <  Draft Credential Manager  <  Credential Manager  <  Workspace Admin
                                                    (+ separate flag: Organization Admin)
```

## Roles, responsibilities and access

| Role | Job | Can do (in addition to the roles below it) |
|---|---|---|
| **Designer** | Brand and visual work | Create, edit and delete certificate/badge **designs** and **email templates**; set up the Issuer section (Premium Branding add-on) |
| **Draft Credential Manager** | Gets credentials ready but can't send them | Set up Custom Sender Details; full CRUD on **Credential Templates**; full CRUD on **draft** credentials only |
| **Credential Manager** | Runs issuance end to end | **Publish** (draft → live); view and export **analytics**; resend, update, delete and export **issued** credentials |
| **Workspace Admin** | Runs the workspace | Custom Sender Details, **Custom Domain**, **Access Tokens** (API), **invite and manage team members** |
| **Organization Admin** (flag) | Owns the account | **Billing and subscriptions**, managing **other workspaces**, can be made **Account Owner** |

### What each role can't do

- **Designer:** no Credentials or Credential Templates tabs.
- **Designer, Draft Credential Manager and Credential Manager:** no Email Sender Details, Custom Domain, Team, Subscription or Access Tokens.
- **Workspace Admin:** can't delete the organization account or manage subscriptions. Those need Organization Admin or the Account Owner.

### Organization Admin

- Only an existing Organization Admin can grant it, in one of three places:
  - while inviting a new member;
  - from a member's Actions menu, with **Make Organization Admin**;
  - in **Organization Settings → Administrators**, which is also where it's revoked.
- Grant it only to people who should see every setting.

### Custom roles

- **Who:** the Account Owner or a Workspace Admin.
- **Where:** Settings → Workspace → Roles.
- **How:** click **Create Custom Role** to start from scratch, or copy an existing role. Give it a name and description, toggle permissions section by section, then save.
- Custom roles can be edited or deleted later.

### Notes

- There's no limit on how many members can have the same role.
- A member's role can be changed at any time.
- An invited member only sees the workspace they were invited into. Only the Account Owner can switch between workspaces.
