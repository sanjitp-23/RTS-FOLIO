# Raghav T. S. | Microbiology Researcher

Portfolio of Raghav T. S., a microbiology researcher in Chennai, India, exploring antimicrobial resistance and host–pathogen interactions.

![The Home page: Raghav in a lab coat, standing on Earth between the words "Micro" and "biology"](public/images/share.jpg)

## What is inside

| Page | What happens there |
| --- | --- |
| **Loading gate** | A living culture of bacteria spreads while the site loads. Your cursor is the antibiotic; the red ones resist. |
| **Home** | Scrolling walks Raghav over the horizon of a 3D Earth, which you can turn by dragging. |
| **Works** | Four research projects, plus his education and leadership, each with its own page. |
| **Experience** | Scrolling draws a living streak of bacteria from role to role. Each role grows its own colony; the longer the role, the larger the colony. Touch one and it scatters, then grows back. |
| **About** | A short introduction, then his achievements beside a petri dish whose bacteria swim into a shape for each award. |
| **Skills** | Seven groups of laboratory skills that open one at a time. |
| **Contact** | A hand lifts the receiver of an old telephone while the cord stretches. Below, his profiles and publications are numbered lines beside a working dial: pointing at one dials it. |

The site works on phones, tablets and computers, and by keyboard. For visitors who turn motion off, the animations stay still.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer in version 20, or 22.12 and up.

```bash
npm install
npm run dev
```

Then open the address it prints.

To make the finished site:

```bash
npm run build
```

The result is in `dist/`. Upload the contents of that folder to any static host; it works from any address or subfolder.

## Change the content

Almost all the text is in [`src/content.js`](src/content.js): the introduction, experience, achievements, skills, projects and contact details. Change the words there and the design follows.

Three settings at the top of that file matter when the site goes online:

| Setting | What it does |
| --- | --- |
| `url` | The site's address, ending in `/`. While it is empty, search engines are asked not to list the site. |
| `email` | Where the Send Mail button writes to. |
| `cv` | The name of a PDF placed in `public/`. Once `url` is set, View CV stays hidden until there is one. |

Pictures are in `public/images/`.

## Where things are

```
src/content.js    all the text
src/render.js     turns the text into pages
src/styles/       the look of each page
src/gate/         the loading gate
src/home/         the 3D Earth and the character
src/colony.js     the streak and the colonies in Experience
src/dish.js       the petri dish in Achievements
src/art/          drawings: the character, typewriter and telephone
```

## Built with

- [Vite](https://vite.dev) and plain JavaScript, with no framework
- [three.js](https://threejs.org) for Earth and the character
- [Lenis](https://github.com/darkroomengineering/lenis) for smooth scrolling
- Allo, Instrument Serif and DM Mono, all under the SIL Open Font License
- Map data from [Natural Earth](https://www.naturalearthdata.com)

## Rights

The text, portrait and drawings are about or made for Raghav T. S. Please do not reuse them without permission. The fonts and libraries keep their own licences.
