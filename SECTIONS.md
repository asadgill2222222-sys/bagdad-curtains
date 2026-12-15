# Bagdad Curtains & Decorations

## Art direction

A double outline in the initial, square picture edges and the narrow strip of fabric in the menu take their proportions from tall windows. The view changes scale from a whole room to the edge of a hem. The service selector opens one photograph at a time. The process places each copper number on the open side of its portrait.

### Typography
Saira Semi Condensed Light (300) sets the name, service headings, step numbers and oversized footer. Its narrow capitals echo the panes of the window. Rubik at 380 keeps the smaller text open, from the menu to the technical notes. Body text starts at 16px. Both faces are local Latin WOFF2 subsets.

### Layout signature
The tall openings of the Al Mamourah cover determine the width of the picture strips, the folds in the double-line B and the copper corner around each process photograph. Centre a broad name above the location at the foot of the cover. Open the directory from below, with a tall swatch of cloth beside the links. A visitor can open one of four service views in place on Home. The full index pairs the openings at different heights. Let the step number sit beside the bottom edge of each portrait, alternating margins down the page. On wider screens, text moves from one side of the photograph to the other. A reader moves the detail notes by hand. Keep the rooms still and the motion confined to controls. Finish on a pale ground with a wide, fading Bagdad.

### Palette and legibility

The three grounds are chalk white #F6F5F1, cool mist #E9ECE8 and pale sage #DEE4DD. Body copy uses ink green #17241E and slate #4B5550. Deep copper #7A4726 picks out captions, links and numerals. Thin decorative lines use copper #A4683F and soft clay #C9A48C. Deep bottle green #1F3A30 carries the primary contact action. Pale copper #EBCDB6 is the approved light accent on bottle green.

The lowest solid text pair is deep copper on pale sage at 5.89:1. The navigation fade ends at 80 pixels. The lower gradient begins 96 pixels above the copy and follows its height as the heading wraps. [Hero contrast](qa/hero-contrast.mjs) measures the brightest pixels behind each text element. [Hero brightness](qa/hero-brightness.mjs) compares the clear band between the two fades with the same photograph in isolation.

## Shop details

- The four service pages cover custom curtains and curtain installation, blinds, sofas and sofa reupholstery, and interior design.
- Contact shows Muntaser Road, Al Mamourah, Ras Al Khaimah. The other pages use the neighbourhood and city. The [map search](https://www.google.com/maps/search/?api=1&query=Bagdad%20Curtains%20%26%20Decorations&query_place_id=ChIJXdwvalFx9j4RdXionMtNsI8) uses the shop’s place identifier.
- All call and WhatsApp links use 052 949 5448. The owner still needs to confirm WhatsApp. Service chat messages use the page heading. Other messages identify the page or topic. The floating link repeats the closing message and stays inactive until the entire hero has scrolled away.
- Only the closing section shows “4.9 on Google”, as plain text beside the map link. The shop confirms opening times directly.

## Sections by page

The header opens a directory of all 11 pages. The four service links appear under Services. Every page closes with “Let’s talk interiors” and the [Footer with Big Wordmark by @vilqor](https://21st.dev/@vilqor/components/wordmark-footer). The compact footer uses native disclosures. The wide layout keeps three columns over the location, phone number and fading name.

| Page | Sections between the hero and closing |
| --- | --- |
| [Home](index.html) | Where the light meets the cloth / Services / A close look at the hem / What goes beside a window? / Style inspiration |
| [Services](services.html) | What’s changing in your room? / Before you choose |
| [Custom curtains](services/custom-curtains.html) | Room for the folds / What’s included / Making a curtain / Details in plain words / Who it’s for / Common questions / Ask about your window |
| [Blinds](services/blinds.html) | The edge of the shade / What’s included / Choosing a blind / Details in plain words / Who it’s for / Common questions / Discuss a blind |
| [Sofas & reupholstery](services/sofas-reupholstery.html) | The seat you come back to / What’s included / Working with a sofa / Details in plain words / Who it’s for / Common questions / Talk about your sofa |
| [Interior design](services/interior-design.html) | A view from the chair / What’s included / Planning the room / Details in plain words / Who it’s for / Common questions / Share your room plan |
| [How it works](how-it-works.html) | Planning a room / What can stay? |
| [Style inspiration](style-inspiration.html) | Green in different lights / Save a detail |
| [About](about.html) | In Al Mamourah / A sofa worth keeping / At the window / Visit Bagdad |
| [FAQ & enquiries](faq.html) | About your room / How to enquire |
| [Contact](contact.html) | Find the shop / Before you visit |

The [404 page](404.html) opens with a short directory on chalk white and a link to Home. It keeps the menu, closing section and footer, including their phone layouts.

## Image map

The images directory contains responsive WebPs for 18 photographs and a single JPEG preview based on the wide home photograph. The file suffix gives each WebP’s width in pixels.

The menu has a single narrow fabric study, `detail-1`, on each page. It appears only in the directory. The closing uses type and links. The table gives all other pictures in reading order. Home switches to the wide view at 768px. All covers are people-free. The only human details are hands in the three craft studies. The examples illustrate decisions about materials and are independent of any client project.

The swatches and window sketch in `step-consult` are framed low in the body. The current source has a blank wall above the drawing. The blinds sequence uses a window drawing, a fabric comparison and a finished bedroom blind. The sofa sequence shows placement, fitting the cloth and seating under a lamp.

| Page | Hero | Body in order |
|---|---|---|
| [Home](index.html) | hero-mobile / hero-wide | about, svc-curtains, svc-blinds, svc-sofas, svc-interior, step-sew, gallery-2, gallery-1 |
| [Services](services.html) | services | svc-curtains, svc-blinds, svc-sofas, svc-interior, step-consult |
| [Custom curtains](services/custom-curtains.html) | svc-curtains | gallery-1, step-sew, svc-install, step-fit |
| [Blinds](services/blinds.html) | svc-blinds | step-consult, faq, gallery-2 |
| [Sofas & reupholstery](services/sofas-reupholstery.html) | svc-sofas | hero-wide, svc-upholstery, closing |
| [Interior design](services/interior-design.html) | svc-interior | hero-mobile, step-consult, gallery-2 |
| [How it works](how-it-works.html) | step-fit | step-consult, hero-wide, gallery-2, services, faq, step-sew, svc-upholstery, svc-install |
| [Style inspiration](style-inspiration.html) | gallery-1 | gallery-2, svc-interior, svc-sofas, step-fit, closing |
| [About](about.html) | about | svc-upholstery, svc-install |
| [FAQ & enquiries](faq.html) | faq | Text and controls |
| [Contact](contact.html) | closing | Text and controls |

## Asset descriptions

| Slot | Ratio | Alternative text |
|---|---|---|
| hero-mobile | 9:16 | Tall windows and pale green curtains behind a sofa with a dark green cushion. |
| hero-wide | 16:9 | A corner sofa and a green armchair face a low table beside tall windows. |
| svc-curtains | 4:5 | Full sage curtains hang in soft pleats beside a sheer panel and a tall window. |
| svc-install | 4:5 | Hands adjust a hook below copper rings at the head of a green curtain. |
| svc-blinds | 4:5 | A pale fabric blind covers the top of a window beside a vase of branches. |
| svc-sofas | 4:5 | A bottle green sofa with square arms, piped edges and two back cushions. |
| svc-upholstery | 4:5 | Hands pull sage fabric over a curved sofa arm beside pins and scissors. |
| svc-interior | 4:5 | A copper reading lamp stands beside a pale green chair and long curtains. |
| services | 4:5 | Tall bolts of fabric behind a cutting table with scissors, pins and folded cloth. |
| step-consult | 4:5 | Four fabric samples beside a drawing of a divided window. |
| step-sew | 4:5 | Hands guide the folded edge of dark green cloth through a sewing machine. |
| step-fit | 4:5 | Green curtains in even folds hang from copper rings at a corner. |
| about | 4:5 | Sample curtains and rolls of cloth around a curved sofa in a sunlit room. |
| gallery-1 | 4:5 | Tree shadows fall through a sheer curtain beside a dark cabinet. |
| gallery-2 | 4:5 | A light blind sits between green curtains beside a bed with a sage throw. |
| faq | 4:5 | Folded grey and green fabrics on a pale work surface with scissors and pins. |
| closing | 4:5 | A lamp lights the green curtains and seating beside a pale fireplace. |
| detail-1 | 1:1 | A copper ring rests against the folds of a finely woven green curtain. |
