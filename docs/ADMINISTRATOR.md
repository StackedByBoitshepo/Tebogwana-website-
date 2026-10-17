# Administrator guide

## Enter the workspace

Use **Staff portal** in the header. Sign in with your invited account. Administrators must enrol an authenticator the first time, scan the QR code and enter a current code. Subsequent sign-ins require the authenticator code. Educators see only their permitted modules. Use **Sign out** on shared devices.

The overview displays database counts, including active accounts with the educator role. A missing educator profile and an inactive educator public profile do not change the active account count. Drafts are not counted as published. The events count includes published future start times. An unavailable count is reported as unavailable, never replaced with a sample value.

## Publish information

1. Open the appropriate module and choose **Add**.
2. Enter a title and plain-text content. Blank lines separate paragraphs; HTML is not rendered.
3. Choose **Draft** while reviewing. Public visibility alone does not publish a record.
4. Choose **Published** and **Public**, then save, or use the table’s Publish action.
5. Open the public website to verify the content. No redeployment is needed.

Use **Unpublish** to return material to draft. Delete requires confirmation and cannot be undone in the portal. Announcements with a future publication instant remain hidden until that time. Enter dates in South African time; storage uses UTC.

## Website pages and settings

In **Website pages**, create one record per page slug. Supported slugs: about, history, vision-and-mission, leadership, departments, curriculum, engineering, projects, innovation, news, events, gallery, admissions, policies, educators, achievements, resources, contact, privacy. Published content appears above the page’s dynamic module, if any. Use the `achievements` page only for verified achievements. Add official admissions guidance before publishing.

Super administrators manage **Website settings**. Each setting has a unique key and a validated JSON object. Examples use generic copy only:

```json
{
  "heading": "Engineering tomorrow’s innovators.",
  "introduction": "School-approved homepage introduction."
}
```

Save that as `homepage`. For `contact`, supply approved `address`, `telephone` and `email`. For `theme`, supply hex values such as `{"navy":"#092631","accent":"#71d9d2","background":"#fafaf7"}`. Check colour contrast before applying theme changes. The private `email` setting accepts `provider`, `domain` and `onboarding_guidance`. Credentials are not allowed. All keys are unique; edit existing settings rather than adding duplicates.

## Educators and accounts

An educator profile is separate from the login account. Add departments first, then educators. A super administrator invites staff using **User accounts → Invite a staff account**. Copy the invited account’s user ID into the linked educator profile’s User ID field. This grants educator self-service on that profile. Add only approved professional information; the public email field is optional and must contain an authorised school address. Publish the profile with Public access and Active profile checked to list it publicly.

Educators may edit their own biography and subjects, and create own draft announcements/resources. They cannot change their name, position, role or publication status. A school administrator reviews and publishes their submissions. Educator resources start with restricted uploads; an administrator must separately review and upload an authorised public copy before public release.

Super administrators change account roles in **Roles & permissions**. To disable an account, clear Platform access enabled in **User accounts**. Existing tokens immediately lose database privileges. Deactivating only an educator’s public profile removes that profile from the directory but does not disable the login account. Platform access and provider mailbox access are distinct; suspend both when appropriate. The last active super administrator is protected from removal.

## Media, documents and projects

Upload a file through **Media library → Upload a file**. Choose a descriptive asset title, select a supported file up to 20 MB, and choose access carefully. Public assets require a recorded authorisation/consent attestation. Review photographs for learner consent and remove personal metadata before upload. PDF/MP4 files are supported; SVG, HTML and executable files are rejected. A public object is accessible to anyone with its link, including while its page remains a draft. Confidential files always belong in restricted storage.

Use the asset selector to attach uploaded media to an announcement, educator, gallery item, document or project. Documents have a category; use exactly `Policy` for items that should appear in School policies. Resources lists all published public documents. Private downloads require an authorised session and expire after 60 seconds. Media deletion is blocked while referenced; remove references first.

Add projects with a category, development status and optional cover asset/video URL. Add extra photographs, approved MP4 videos or PDFs in **Project attachments**, selecting the parent project and asset. Public projects cannot contain restricted attachments. The project detail page displays the case-study body and attachments. Review rights and links before publication.

## Enquiries, privacy requests and email

Review messages in **Contact enquiries** and mark them resolved after responding through the school’s authorised communication process. Deleting an enquiry also deletes its notification queue records; audit logs retain only operation metadata. For correction requests, verify the requester and use the authorised operations process described in the maintenance guide; the portal deliberately does not rewrite the original submitted message. Check **Notification delivery** for pending/failed notifications and retry due items after resolving provider configuration.

The **Educator email directory** is private. It tracks planned/active/suspended/deactivated mailboxes, their provider and linked educator. It does not provision a mailbox or reset its password. Perform those actions in Microsoft 365 or Google Workspace, then update the directory. Never store passwords, app passwords, tokens or recovery codes in notes.
