# Administrator guide

## Shared Braintiq school access

Staff join by invitation only. Open **People → Invite & approve**, enter their name and email, choose what they can do, and send. They receive an invitation with a button. It opens a page that asks for their email address, sends them a six-digit code, and lets them in. There are no passwords: the same kind of code signs them in every time. Codes last 15 minutes, work once, stop after five wrong tries, and are limited to one every 45 seconds and ten emails a day per person. **Send again** repeats the invitation. Someone with an existing Braintiq account uses the same address and nothing changes on Braintiq. Administrators also need an authenticator app.

Keep at least two super administrators. If the only one loses their phone, nobody in the portal can let them back in.

The same page is used to issue learner/parent codes by grade, approve verified-account requests and appoint designated safety responders. Learners and parents use `/portal` as a read-only grade-filtered library. Educators upload PDF notes, past papers, assignments, homework and timetables by grade, subject and term. Public forms and policies stay in Resources.

Speak Up remains closed in both the website and database until responders, an approved policy, retention/privacy arrangements and monitoring procedures exist. Administrator status alone does not grant report-reading access. See [Community features](COMMUNITY-FEATURES.md). The account invitation instructions later in this guide apply to standalone projects; shared mode uses its separate membership operation.

## Enter the workspace

Use **School portal** in the header, enter your email, then the code you are sent. The first time, administrators also set up an authenticator app: scan the square on a computer, or open or copy the key on a phone. Educators see only what they can use. Select your name to correct how it appears to other staff. Use **Sign out** on shared devices.

Home lists the common jobs, anything waiting for attention and the latest Staffroom messages. A number that cannot be loaded is reported, never replaced with a sample.

## Publish information

1. Open the appropriate module and choose **Add**.
2. Enter a title and plain-text content. Blank lines separate paragraphs; HTML is not rendered.
3. Choose **Draft** while reviewing. Public visibility alone does not publish a record.
4. Choose **Published** and **Public**, then save, or use the table’s Publish action.
5. Open the public website to verify the content. No redeployment is needed.

Use **Unpublish** to return material to draft. Delete requires confirmation and cannot be undone in the portal. Announcements with a future publication instant remain hidden until that time. Enter dates in South African time; storage uses UTC.

## Website pages and settings

In **Website pages**, create one record per page slug. Supported slugs: about, history, vision-and-mission, leadership, departments, curriculum, engineering, projects, innovation, news, events, gallery, admissions, policies, educators, achievements, resources, contact, privacy. Published content appears above the page’s dynamic module, if any. Use the `achievements` page only for verified achievements. Add official admissions guidance before publishing.

Super administrators manage **Website settings** through four labelled forms: homepage introduction, official contacts, website colours and staff email configuration. No JSON editing is needed. Save each section separately. Leave unconfirmed contact fields blank. The colour form previews the primary colours and reports the main text contrast ratios; unreadable combinations are rejected both in the form and by server validation. Review the complete website after changing colours. Provider configuration is private; never enter credentials in onboarding guidance.

The school’s default colours are royal blue `#153DC4`, white `#FFFFFF` and yellow `#FFD42A`. Keep these as the institutional palette unless the school authorises a branding change. Existing saved theme settings take precedence over defaults.

Use the search box and status filter in administration modules to find records across the database, then page through the results. The placeholder identifies the field being searched. Staff account and notification reference searches require a full user/enquiry ID. Super administrators can select staff by name when linking educator profiles or assigning roles. Existing role assignments cannot be transferred to a different account.

Use **Preview** on a content record to review its saved draft, photographs and attachments before publishing. The preview requires the same role/MFA checks and database permissions as the module. It never makes a draft public. The website-page selector lists actual supported routes so an editor cannot accidentally create a page that visitors cannot open.

## Educators and accounts

An educator profile is separate from the login account. Enter their teaching subjects directly; linking a learning area is optional and does not represent a separate school department. Use **Learning areas** only for school-approved subject and learning information. Once the person has joined through **Invite & approve**, a super administrator opens the educator profile and picks them under **Portal account**. This grants educator self-service on that profile. Add only approved professional information; the public email field is optional and must contain an authorised school address. Publish the profile with Public access and Active profile checked to list it publicly.

Educators may edit their own biography and subjects, and create own draft announcements/resources. They cannot change their name, position, role or publication status. A school administrator reviews and publishes their submissions. Reviewed submissions remain visible to their author as read-only records, including access to the approved linked files. Merely linking someone else’s file in an unreviewed draft does not grant file access. Educator resources start with restricted uploads; an administrator must separately review and upload an authorised public copy before public release.

Super administrators change account roles in **People → Roles**. To disable an account, clear Platform access enabled in **People → Accounts**. Existing tokens immediately lose database privileges. Deactivating only an educator’s public profile removes that profile from the directory but does not disable the login account. Platform access and provider mailbox access are distinct; suspend both when appropriate. The last active super administrator is protected from removal.

## Media, documents and projects

Upload a file through **Website → Photos & files → Upload a file**. Choose a descriptive asset title, select a supported file up to 20 MB, and choose access carefully. Public assets require a recorded authorisation/consent attestation. Review photographs for learner consent and remove personal metadata before upload. PDF/MP4 files are supported; SVG, HTML and executable files are rejected. A public object is accessible to anyone with its link, including while its page remains a draft. Confidential files always belong in restricted storage.

Use the asset selector to attach uploaded media to an announcement, educator, gallery item, document or project. Documents have a category; use exactly `Policy` for items that should appear in School policies. Resources lists all published public documents. Private downloads require an authorised session and expire after 60 seconds. Media deletion is blocked while referenced; remove references first.

Add projects with a category, development status and optional cover asset/video URL. Add extra photographs, approved MP4 videos or PDFs in **Project attachments**, selecting the parent project and asset. Public projects cannot contain restricted attachments. The project detail page displays the case-study body and attachments. Review rights and links before publication.

## Enquiries, privacy requests and email

Review messages in **Enquiries** and mark them resolved after responding through the school’s authorised communication process. Deleting an enquiry also deletes its notification queue records; audit logs retain only operation metadata. For correction requests, verify the requester and use the authorised operations process described in the maintenance guide; the portal deliberately does not rewrite the original submitted message. The Notifications page appears only on a standalone set-up with a delivery provider.

The **Educator email directory** is private. It tracks planned/active/suspended/deactivated mailboxes, their provider and linked educator. It does not provision a mailbox or reset its password. Perform those actions in Microsoft 365 or Google Workspace, then update the directory. Never store passwords, app passwords, tokens or recovery codes in notes.
