# Educator email infrastructure plan

No mailbox tenant, domain ownership, subscription or provider API access has been supplied. The application includes a private email directory and configuration fields; it does not create or host mailboxes. Account creation must be carried out by an authorised provider administrator. Platform invitations and school mailbox provisioning are separate workflows.

## Select and approve the provider

Choose Microsoft 365 Education or Google Workspace for Education under school ownership, with at least two protected tenant administrators. Confirm eligibility directly with the provider and document the approved subscription, seat requirements, storage limits, support arrangements and renewal/billing contact. Do not assume school eligibility or a no-cost entitlement. [Microsoft academic eligibility](https://learn.microsoft.com/en-us/microsoft-365/commerce/subscriptions/verify-academic-eligibility?view=o365-worldwide), [Google eligibility](https://support.google.com/a/answer/134628), [Google education editions](https://edu.google.com/workspace-for-education/editions/compare-editions/).

The brief’s example addresses and `tebogwana.co.za` are illustrative. Verify the actual school-owned domain and approved naming convention before creating accounts. Store the domain and provider in the private `email` website setting. Create only authorised accounts, such as approved role mailboxes and named educator accounts. Decide whether role addresses should be shared mailboxes, aliases or licensed accounts according to the provider’s terms and school workflow. Do not share individual passwords.

## Domain and DNS worksheet

Obtain the exact current values from the selected tenant’s domain setup wizard. DNS must be changed by the authorised domain administrator; this project has not changed DNS.

| Record                                  | Owner/name                       | Value / acceptance                                                                                                |
| --------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Domain verification TXT                 | Provider-specified               | Unique tenant verification value; confirm provider reports domain verified                                        |
| MX                                      | Provider-specified, usually apex | Exact provider routing target and priority; verify inbound mail before removing former routes                     |
| SPF TXT                                 | Sending domain                   | One SPF record authorising all approved senders; merge existing senders instead of creating duplicate SPF records |
| DKIM TXT/CNAME                          | Provider-generated selector      | Publish the tenant’s key or CNAME records, then enable signing in the provider console                            |
| DMARC TXT                               | `_dmarc` on sending domain       | Start with an approved monitoring/reporting policy; enforce quarantine/reject after legitimate senders align      |
| Autodiscover or related service records | Provider-specified               | Add only where required by the chosen provider                                                                    |

Keep web hosting records and mail routing records coordinated. Record existing DNS, change owner, TTL, rollback procedure and verification evidence before changing MX. Run inbound/outbound tests, inspect Authentication-Results for SPF/DKIM/DMARC and confirm delivery to external providers. Configure an authorised DMARC reporting destination; reports can themselves contain personal data. Do not publish a fictitious reporting address.

Follow the current [Microsoft domain DNS guide](https://learn.microsoft.com/en-us/microsoft-365/admin/get-help-with-domains/create-dns-records-at-any-dns-hosting-provider?view=o365-worldwide), [Microsoft SPF guide](https://learn.microsoft.com/en-us/microsoft-365/security/office-365-security/set-up-spf-in-office-365-to-help-prevent-spoofing?view=o365-worldwide) or the selected Google Admin console’s generated setup guidance. DNS targets, selectors and subscription features are tenant-dependent.

## Provisioning and secure onboarding

1. Obtain the school’s authorised staff list and approved addresses; do not infer staff identities from public sources.
2. Verify the provider’s education eligibility and assign the appropriate licences in the provider console.
3. Create each mailbox or shared mailbox using delegated administrator access with MFA.
4. Deliver any first-use credentials through an approved separate channel, require password change and enrol MFA/recovery methods. Never put passwords in the website, email directory notes or source repository.
5. Verify mail flow and recovery with the educator, then record only the school address, provider, linked educator and account state in **Educator email directory**.
6. Separately invite the staff member to the school platform with the least necessary role. Link their platform user ID to their educator profile if applicable.

API-based mailbox provisioning is intentionally not implemented without licensed API access, delegated scopes, tenant approval and an agreed onboarding/offboarding policy. The manual workflow is complete and does not present a simulated “create mailbox” action.

## Recovery and offboarding

Use the provider’s verified self-service recovery or administrator identity-check process. Lost platform TOTP devices require identity verification by a super administrator and the supported Supabase admin factor recovery procedure; do not bypass MFA by changing frontend code or granting roles at AAL1. Record recovery actions without storing recovery secrets.

On departure, disable platform access, suspend provider login/revoke sessions in the provider console, and handle mailbox retention/delegation according to an approved policy. Then update the private directory state. Preserve required records, remove public directory visibility, review shared mailbox delegation and remove licences only after retention decisions. A suspended mailbox entry in this application does not itself suspend a provider account.
