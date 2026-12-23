import Link from "next/link";
import type { CurrentContact } from "@/lib/school-contact";
import { school } from "@/lib/catalog";

export const legalSlugs = [
  "privacy",
  "cookies",
  "terms",
  "access-to-information",
];
const updated = "23 December 2026";
const regulator = {
  site: "https://inforegulator.org.za/",
  complaints: "https://inforegulator.org.za/complaints/",
  popiaForms: "https://inforegulator.org.za/popia-forms/",
  paiaForms: "https://inforegulator.org.za/paia-forms/",
};

function Outside({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
function Regulator() {
  return (
    <p>
      Information Regulator (South Africa), Woodmead North Office Park, 54
      Maxwell Drive, Woodmead, Johannesburg, 2191. Telephone{" "}
      <a href="tel:+27100235200">010 023 5200</a>, toll free{" "}
      <a href="tel:0800017160">0800 017 160</a>, email{" "}
      <a href="mailto:enquiries@inforegulator.org.za">
        enquiries@inforegulator.org.za
      </a>
      . <Outside href={regulator.complaints}>How to complain</Outside>.
    </p>
  );
}
function Reach({ contact }: { contact: CurrentContact }) {
  return (
    <p>
      {school.name}, {contact.address}. Telephone{" "}
      <a href={`tel:${contact.telephoneLink}`}>{contact.telephone}</a>, email{" "}
      <a href={`mailto:${contact.email}`}>{contact.email}</a>.
    </p>
  );
}

function Privacy({ contact }: { contact: CurrentContact }) {
  return (
    <>
      <h2>Your information, handled with care.</h2>
      <p>
        This notice explains what this website and the school portal collect,
        why, who can see it and what you can ask us to do. It is written to meet
        the Protection of Personal Information Act 4 of 2013 (POPIA).
      </p>
      <h3>Who is responsible</h3>
      <p>
        The school decides why and how your information is used, so it is the
        responsible party.
      </p>
      <Reach contact={contact} />
      <p>
        OmnitechWorks (Pty) Ltd built the website and looks after it for the
        school. It may use the information only to do that work.
      </p>
      <h3>If you are only visiting</h3>
      <p>
        You can read the whole public website without telling us who you are.
        The companies that host it keep short technical records of visits, such
        as the network address, the page and the time, to keep it running and
        safe. We do not use them to build a picture of you.
      </p>
      <h3>What we collect, and why</h3>
      <div
        className="table-scroll"
        role="region"
        aria-label="What we collect and why"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">What</th>
              <th scope="col">Why</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>You use the contact form</td>
              <td>Your name, email address, subject and message</td>
              <td>To answer you</td>
            </tr>
            <tr>
              <td>You are a staff member with an account</td>
              <td>
                Your name, email address and role, what you write or upload, and
                a record of changes you make
              </td>
              <td>To run the school and keep the portal safe</td>
            </tr>
            <tr>
              <td>You are a learner or parent with an account</td>
              <td>
                Your email address, role and grade, and your name if you add it
              </td>
              <td>To show you the learning material for that grade</td>
            </tr>
            <tr>
              <td>You ask to sign in</td>
              <td>
                Your email address, and for a short time a scrambled copy of
                your network address
              </td>
              <td>
                To send you a code, and to stop people guessing who has an
                account
              </td>
            </tr>
            <tr>
              <td>You send a Speak Up report</td>
              <td>
                Only what you write or attach. We do not ask for your name or
                email address, and hidden details inside photographs are removed
              </td>
              <td>To keep learners safe</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        You do not have to give us anything. Without an email address, though,
        we cannot answer you or give you an account. Please leave out identity
        numbers, health details and passwords.
      </p>
      <h3>Why the law lets us do this</h3>
      <p>
        We use information because you asked us to do something, because you
        agreed, because the school has a legal duty, or because it is needed to
        run the school and protect learners.
      </p>
      <h3>Children</h3>
      <p>
        A child&apos;s information may be used only with the permission of a
        parent or guardian, or where the law allows it. Photographs of learners
        are published only after the school confirms it has permission. If you
        see a picture of yourself or your child that you want taken down, tell
        us and we will remove it while we look into it.
      </p>
      <h3>Who can see it</h3>
      <p>
        Only staff who need it. Speak Up reports can be opened only by the
        school&apos;s safety team. We do not sell information or use it for
        advertising. These companies store or carry it for us:
      </p>
      <ul>
        <li>Supabase keeps the database, accounts and files, in France.</li>
        <li>
          Vercel, an American company, runs the website, mainly on computers in
          France.
        </li>
        <li>Resend delivers sign-in codes and invitations by email.</li>
        <li>
          Google receives your network address if you choose to load the map on
          the contact page.
        </li>
      </ul>
      <p>
        This means information can leave South Africa. We may also have to share
        information when a law or a court requires it, or to protect a child.
      </p>
      <h3>How long we keep it</h3>
      <p>
        Account details stay while you have an account. Everything else is kept
        only as long as the school needs it or the law requires, and then
        deleted.
      </p>
      <h3>How we protect it</h3>
      <p>
        The website is encrypted. Staff accounts are by invitation only,
        administrators need a second step to sign in, and the database checks
        every request against that person&apos;s role. No system is perfectly
        safe. If information is ever exposed, we will tell the people affected
        and the Information Regulator, as the law requires.
      </p>
      <h3>Your rights</h3>
      <p>You may ask the school, free of charge, to:</p>
      <ul>
        <li>say whether it holds information about you, and what it is</li>
        <li>correct it, or delete it when there is no reason to keep it</li>
        <li>stop using it, if you object</li>
        <li>take back permission you gave before</li>
      </ul>
      <p>
        Write to the school at the address above. The official forms are on the{" "}
        <Outside href={regulator.popiaForms}>
          Information Regulator&apos;s website
        </Outside>
        : Form 1 to object, Form 2 to correct or delete. We may ask you to show
        who you are first.
      </p>
      <h3>If you are not satisfied</h3>
      <p>Speak to us first. You can also complain to the regulator.</p>
      <Regulator />
      <h3>Still to be confirmed by the school</h3>
      <p>
        The name of the school&apos;s Information Officer and exact periods for
        keeping each kind of record. Until they appear here, ask the school
        office.
      </p>
      <p>
        See also our <Link href="/cookies">cookie policy</Link> and{" "}
        <Link href="/access-to-information">access to information</Link>.
      </p>
    </>
  );
}

function Cookies() {
  return (
    <>
      <h2>Only what the site needs.</h2>
      <p>
        A cookie is a small note that a website leaves in your browser. This
        website has no advertising cookies, no visitor counting and nothing that
        follows you to other websites. That is why there is nothing to accept or
        refuse.
      </p>
      <h3>What is stored</h3>
      <div
        className="table-scroll"
        role="region"
        aria-label="What is stored in your browser"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">What it does</th>
              <th scope="col">How long</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Sign-in cookies, with names that start with “sb-”</td>
              <td>
                Keep you signed in to the school portal. Set only when you sign
                in
              </td>
              <td>Until you sign out, or 400 days at most</td>
            </tr>
            <tr>
              <td>tebogwana-cookie-notice</td>
              <td>
                Remembers that you have seen the cookie message. It stays in
                your browser and is never sent to us
              </td>
              <td>Until you clear your browser</td>
            </tr>
          </tbody>
        </table>
      </div>
      <h3>Other companies</h3>
      <p>
        The map on the contact page comes from Google. It loads only if you
        press “Load Google map”, and Google may then set its own cookies. The
        contact and Speak Up forms can use a check by Cloudflare that keeps out
        automated spam, which may do the same while the form is open. Links to
        other websites take you to places with their own cookies and rules.
      </p>
      <h3>Taking control</h3>
      <p>
        You can delete or block cookies in your browser&apos;s settings. The
        public website will still work. The school portal will not, because it
        would forget who you are after every page.
      </p>
      <p>
        If we ever want to use other cookies, such as for counting visitors, we
        will ask you first and change this page.
      </p>
      <p>
        Read the <Link href="/privacy">privacy notice</Link> for what else we
        collect.
      </p>
    </>
  );
}

function Terms({ contact }: { contact: CurrentContact }) {
  return (
    <>
      <h2>Using this website.</h2>
      <p>
        By using this website or the school portal you agree to these terms. If
        you do not agree, please do not use them. Learners under 18 should read
        them with a parent or guardian.
      </p>
      <h3>What the website is for</h3>
      <p>
        It gives general information about {school.name}. We work to keep it
        right, but dates, fees and arrangements change. Before you rely on
        something important, such as an admission date, check with the school
        office. Nothing here is legal, financial or medical advice.
      </p>
      <h3>Bursaries, applications and other websites</h3>
      <p>
        We share bursaries, university applications, learnerships and
        internships to help learners find them. The school does not run them,
        does not choose who is accepted, and is not paid for listing them. A
        listing is not a promise of funding, a place or a job. Always check the
        rules and the closing date on the official website, and never pay
        anybody to apply for NSFAS.
      </p>
      <p>
        Links lead to websites we do not control. We are not responsible for
        what they contain or how they treat your information.
      </p>
      <h3>Using it fairly</h3>
      <p>You may not:</p>
      <ul>
        <li>break into the website, overload it or look for a way around it</li>
        <li>pretend to be somebody else</li>
        <li>
          post or send anything unlawful, threatening, hateful or false, or
          anything that harms a child
        </li>
        <li>copy names or contact details from the website to send adverts</li>
      </ul>
      <h3>Staff accounts</h3>
      <ul>
        <li>
          Your account is yours alone. Never share your code or your
          authenticator app, and tell an administrator at once if somebody else
          has used them.
        </li>
        <li>
          Upload only what the school may use. Get permission before you publish
          a photograph of a learner, and keep marks, health details and other
          private matters off the website.
        </li>
        <li>
          Messages, files and tasks in the workspace belong to the school&apos;s
          work. Administrators can remove them, and changes are recorded.
        </li>
        <li>
          The school can close an account, for example when somebody leaves.
        </li>
      </ul>
      <h3>Who owns what</h3>
      <p>
        The school&apos;s name, crest, words and photographs belong to the
        school or to the people who made them. You may read, print and share
        pages for school and private use. Ask us before you use them for
        anything else. Learning material and past papers may belong to the
        Department of Basic Education or another publisher.
      </p>
      <h3 id="takedown">Asking us to take something down</h3>
      <p>
        If something here uses your work, shows you or your child without
        permission, or is wrong or harmful, tell us. Give the address of the
        page, say what the problem is and how to reach you. We will look at it
        as soon as we can, and can hide it while we do.
      </p>
      <Reach contact={contact} />
      <h3>Emergencies</h3>
      <p>
        The website and Speak Up are not watched day and night. If somebody is
        in danger now, call the police on <a href="tel:10111">10111</a>, or
        Childline on <a href="tel:116">116</a>.
      </p>
      <h3>What we are responsible for</h3>
      <p>
        <strong>
          We provide the website as it is. It may sometimes be wrong, slow or
          unavailable. As far as the law allows, the school, its staff and
          OmnitechWorks (Pty) Ltd are not liable for loss caused by using the
          website, by not being able to use it, or by relying on information on
          it or on websites it links to.
        </strong>{" "}
        This does not take away any right that the law says cannot be taken
        away, including under the Consumer Protection Act, and it does not cover
        harm caused on purpose or through gross negligence.
      </p>
      <h3>The law, and changes</h3>
      <p>
        South African law applies. We may change these terms, and the date at
        the bottom shows when we last did.
      </p>
    </>
  );
}

function AccessToInformation({ contact }: { contact: CurrentContact }) {
  return (
    <>
      <h2>Asking for records.</h2>
      <p>
        The Promotion of Access to Information Act 2 of 2000 (PAIA) gives you
        the right to ask for records the school holds. The school must give them
        to you unless the Act allows it to refuse, for example to protect
        somebody else&apos;s private information.
      </p>
      <h3>Already open to everyone</h3>
      <p>
        You do not need to ask for anything on this website. Start with{" "}
        <Link href="/policies">school policies</Link>,{" "}
        <Link href="/resources">resources and downloads</Link> and{" "}
        <Link href="/admissions">admissions</Link>.
      </p>
      <h3>How to ask</h3>
      <ul>
        <li>
          Fill in Form 2, “Request for access to record”, from the{" "}
          <Outside href={regulator.paiaForms}>
            Information Regulator&apos;s website
          </Outside>
          . The office can help if you cannot read or write it.
        </li>
        <li>
          Send it to the school, marked for the attention of the Information
          Officer.
        </li>
        <li>
          The school must answer within 30 days, unless the Act allows it more
          time. There may be a small fee, and it will tell you first.
        </li>
      </ul>
      <Reach contact={contact} />
      <h3>If the answer is no</h3>
      <p>
        The school must give you reasons. You can complain to the Information
        Regulator, or go to court.
      </p>
      <Regulator />
      <h3>Still to be confirmed by the school</h3>
      <p>
        The name of its Information Officer, and its PAIA manual. Both will be
        published here. Until then, ask the school office.
      </p>
    </>
  );
}

export function LegalPage({
  slug,
  contact,
}: {
  slug: string;
  contact: CurrentContact;
}) {
  return (
    <div className="prose legal">
      {slug === "privacy" ? (
        <Privacy contact={contact} />
      ) : slug === "cookies" ? (
        <Cookies />
      ) : slug === "terms" ? (
        <Terms contact={contact} />
      ) : (
        <AccessToInformation contact={contact} />
      )}
      <p className="legal-date">Last changed on {updated}.</p>
    </div>
  );
}
