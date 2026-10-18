# Research and design direction — Tebogwana

Research date: 18 October 2026.

## Scope and the US website-count question

There is no verified count of distinct school websites in the sources reviewed. A school may share a district website, and an institution can run many domains. Institution counts must not be presented as website counts.

NCES reports **99,297 operating public elementary and secondary schools in 2023–24** ([CCD final table](https://nces.ed.gov/ccd/tables/202324_summary_3.asp)). A separate NCES release reports **about 29,700 private schools in 2021–22** ([Condition of Education, updated May 2024](https://nces.ed.gov/programs/coe/indicator/cla/elementary-secondary-schools)). These dates differ, so they are not combined into a purported current total. Higher education adds further institutions; this research is a design sample, not a census.

## Ten official institutional references

The observations below are design interpretations of the official sites, not rankings or claims that their layouts were copied. All ten were reviewed for page structure/content. Live visual inspections were made for MIT, RISD, Olin, Exeter, Cooper Union, Andover and Caltech. Several reference media/video areas did not fully load in the research browser; the remaining observations use the official page's readable content and navigation.

| Institution                                      | Official source           | Observation                                                                        | Application to Tebogwana                                                                        |
| ------------------------------------------------ | ------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| MIT                                              | https://www.mit.edu/      | Research-led homepage with prominent resources for different audiences.            | Give returning visitors direct routes without making them read marketing copy.                  |
| Rhode Island School of Design                    | https://www.risd.edu/     | Expressive editorial typography and a recognisable institutional identity.         | Let the real school motto carry the composition. Choose a deliberate type pairing.              |
| Olin College of Engineering                      | https://www.olin.edu/     | Clear engineering proposition with direct request/visit/apply navigation.          | Keep the specialisation concrete and make admissions easy to find. Do not borrow Olin's claims. |
| Phillips Exeter Academy                          | https://exeter.edu/       | Confident scale, strong institutional colour and distinct school identity.         | Use royal blue as a substantial field with a restrained crest.                                  |
| Cooper Union                                     | https://cooper.edu/       | Compact institutional navigation and editorial news/events hierarchy.              | Remove repeating feature-card layouts and make notices scannable.                               |
| Phillips Academy Andover                         | https://www.andover.edu/  | Restrained navigation with school identity at the centre; media-dependent opening. | Preserve useful navigation and avoid making the site depend on an unprovided campus video.      |
| Caltech                                          | https://www.caltech.edu/  | Research/news and resources presented at different levels of emphasis.             | Give news and calendar distinct roles rather than matching empty panels.                        |
| Stanford University                              | https://www.stanford.edu/ | Explicit sections for research, education, campus and admissions.                  | Use plain institutional page titles instead of interchangeable slogans.                         |
| North Carolina School of Science and Mathematics | https://www.ncssm.edu/    | STEM focus, programme navigation and information for different school audiences.   | Help families, learners and educators find an appropriate starting point.                       |
| Illinois Mathematics and Science Academy         | https://www.imsa.edu/     | Distinct routes for prospective/current students, educators and parents.           | Build an accessible community selector with real links to existing pages.                       |

## Critique of the previous implementation

The earlier layout used a large framed crest as its principal illustration, several miniature uppercase labels, repeated directory rows and two oversized empty panels. Those devices made the homepage read as a presentation template. They did not explain anything specific about engineering or give the school a memorable typographic voice.

## The implemented direction

A contemporary institutional prospectus: the actual motto in large Source Serif 4, a compact crest/wordmark, white space, royal blue fields, and yellow reserved for emphasis and the engineering input gear. Inter remains the navigation/body face. Both fonts are hosted locally, with licences retained.

The composition progresses through identity → community starting points → an engineering principle → live school notices/calendar → admissions. The working gear-ratio study is authored in SVG/React. It is labelled as a simplified illustration and does not claim to be a school project or a curricular offering. Its geometry and reverse angular relationship follow the introductory mechanisms material from [Carnegie Mellon University](https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt7.html). The two available ratios use 12:24 and 12:36 tooth counts. Motion occurs only in response to input; there is no autoplay.

The school has not supplied approved campus photographs, staff imagery or project records. No other institution's photos or results have been repurposed as Tebogwana's. The design uses original vector work until real material is available. The original supplied crest remains preserved alongside the website's SVG rendition.

The research supports an original composition; it does not establish that no other website anywhere uses a similar arrangement. The practical standard is a coherent, institution-specific design that functions well, rather than an unverifiable claim of worldwide uniqueness.

## Validation targets

- One clear primary heading; meaningful headings throughout.
- Keyboard-operable community tabs (left/right/Home/End), with correct tab/panel relationships.
- Native range control and ratio buttons, with output rotation announced accessibly.
- Header dropdown dismissal using Escape/outside interaction; mobile menu links remain available.
- Public CMS content still comes from the existing publication-filtered data layer.
- No invented news, events, staff, statistics or campus imagery.
- Representative desktop, tablet and 320px/390px mobile checks, plus reduced motion and no-JavaScript routes.
- Existing production, database/security and browser checks continue to pass.
