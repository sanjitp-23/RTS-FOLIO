// All of Raghav's details live here. Change the words; the design follows.

export const site = {
  name: 'Raghav T. S.',
  // The site's address once it is online, ending in /. Setting it lets search engines list the
  // site, shows a picture when links are shared, and hides View CV while there is no CV file.
  url: '',
  email: 'raghavshankar06@gmail.com',
  // Add the path of the public CV (no phone number), e.g. 'raghav-cv.pdf' in public/.
  cv: '',
  // Icons shown beside the telephone. Known: linkedin, orcid, scholar.
  links: [{ icon: 'linkedin', label: 'LinkedIn', to: 'https://www.linkedin.com/in/raghav-t-s-75b9422b0' }],
};

export const menu = [
  { page: 'home', label: 'Home', to: '' },
  { page: 'works', label: 'Works', to: 'works/' },
  { page: 'about', label: 'About', to: 'about/' },
  { page: 'achievements', label: 'Achievements', to: 'about/#achievements' },
  { page: 'skills', label: 'Skills', to: 'skills/' },
  { page: 'contact', label: 'Contact', to: 'contact/' },
];

// The two halves of the headline part as he walks between them; the role sits under the second.
export const home = {
  title: ['Micro', 'biology'],
  role: 'Researcher',
  // The gate shown while Home loads: the hint for a mouse or a finger, then the line that follows.
  gate: { enter: 'Enter', mouse: 'Your cursor is the antibiotic.', touch: 'Your finger is the antibiotic.', after: 'The red ones resist. Raghav studies them.' },
  line: 'Exploring antimicrobial resistance and host–pathogen interactions.',
};

export const pages = {
  home: {
    title: 'Raghav T. S. | Microbiology researcher',
    description: 'Microbiology researcher exploring antimicrobial resistance and host–pathogen interactions.',
  },
  works: {
    title: 'Works | Raghav T. S.',
    description: 'Research projects and publications by Raghav T. S., microbiology researcher.',
  },
  about: {
    title: 'About | Raghav T. S.',
    description: 'Raghav T. S. is an M.Sc. Medical Microbiology and Applied Molecular Biology student in Chennai.',
  },
  skills: {
    title: 'Skills | Raghav T. S.',
    description: 'Laboratory skills in microbiology, antimicrobial testing and molecular biology.',
  },
  contact: {
    title: 'Contact | Raghav T. S.',
    description: 'Contact Raghav T. S., microbiology researcher in Chennai, India.',
  },
};

export const about = {
  name: ['Raghav', 'T. S.'],
  hello: 'Hello, I’m Raghav.',
  text: [
    'Microbiology graduate, now pursuing an M.Sc. in Medical Microbiology and Applied Molecular Biology at Sri Ramachandra Medical College and Research Institute, Chennai.',
    'My undergraduate research covered antimicrobial resistance and low-cost wastewater reclamation.',
    'I am first author of a paper in the Indian Journal of Environmental Protection and co-author of an Elsevier book chapter.',
  ],
  // Up to five lines of about 16 letters. Raghav may choose his own.
  typed: ['Exploring', 'antimicrobial', 'resistance and', 'host–pathogen', 'interactions.'],
  // Two sizes of one picture, so phones download the smaller file.
  portrait: { src: '/images/raghav.webp', small: '/images/raghav-640.webp', width: 1200, height: 1599, alt: 'Illustration of Raghav, bald with a full beard, in a white lab coat.' },
};

// shape: what the bacteria in the dish swim into: cup, eight, capsule, drop or bulb (src/dish.js).
export const achievements = [
  { result: 'Winner', title: 'Young Research Fellowship', shape: 'cup', event: 'APJ Abdul Kalam Fellowship, 2025–2026' },
  { result: 'First Prize', title: 'Research poster on IL-8', shape: 'eight', event: 'ICMBSD 2026' },
  { result: 'First Place', title: 'Gut microbiota capsules', shape: 'capsule', event: 'Bio-Hackathon, Institution of Engineers' },
  { result: 'Second Place', title: 'Wastewater filter paper', shape: 'drop', event: 'TITANIUM 2026, Rajalakshmi Engineering College' },
  { result: 'Second Place', title: 'BioPitch', shape: 'bulb', event: 'The Biopreneurship Hub, Institution of Engineers (India)' },
];

// Exactly seven: the strips are sized for seven.
export const skills = [
  { name: 'Core microbiology', image: 'culture', alt: 'Colonies growing on a culture plate.', text: 'I prepare media, culture bacteria and fungi, and keep the work sterile.', tags: ['Plating', 'CFU counts', 'Staining'] },
  { name: 'Identification', image: 'stain', alt: 'Stained round and rod-shaped bacteria.', text: 'I identify bacteria using staining and a range of biochemical tests.', tags: ['Catalase', 'Urease', 'TSI'] },
  { name: 'Antimicrobial testing', image: 'discs', alt: 'Clear zones around antibiotic discs on a plate.', text: 'I test how bacteria, including resistant strains, respond to antimicrobials.', tags: ['Kirby–Bauer', 'Agar well', 'Biofilm assay'] },
  { name: 'Molecular biology', image: 'helix', alt: 'A twisting strand of DNA.', text: 'I extract and measure DNA, run PCR and check results on agarose gels.', tags: ['DNA extraction', 'PCR', 'Electrophoresis'] },
  { name: 'Biochemical analysis', image: 'tubes', alt: 'A row of test tubes changing colour.', text: 'I screen plant extracts and estimate reducing sugars and ethanol.', tags: ['DPPH', 'Folin–Ciocalteu', 'Phytochemicals'] },
  { name: 'Nanobiotechnology', image: 'particles', alt: 'Tiny spheres scattered over fine fibres.', text: 'I work with green nanoparticles, biopolymer films and formulations.', tags: ['Nanoparticles', 'Electrospinning', 'Drug release'] },
  { name: 'Food microbiology', image: 'citrus', alt: 'A cut citrus fruit with spots of mould.', text: 'I test food for microbial load and carry out oil-degradation screening.', tags: ['Microbial load', 'Coated foods', 'Oil degradation'] },
];

export const contact = {
  intro: 'Good research starts with a conversation.',
  heading: ['Let’s work on research', 'that fights <em>resistance.</em>'],
  text: 'I am based in Chennai, India. Write to me about research, lab work or collaboration.',
};

// Six project pages, in the order of the Works page. Each has a page file in work/<slug>/.
// button: 'paper' needs a link and stays hidden without one; 'cv' opens the public CV.
// pictures: public/images/work/<name>.webp and <name>-800.webp. The first is the cover.
export const projects = [
  {
    slug: 'il-8',
    title: 'IL-8 Against Resistance',
    description: 'Undergraduate research on recombinant IL-8/CXCL8 against multidrug-resistant bacteria.',
    // Methods only: no results, figures or poster.
    button: { type: 'paper', link: '' },
    tags: ['Antimicrobial resistance', 'Recombinant protein', 'Agar assays', 'Literature review'],
    credit: ['Presented at', 'ICMBSD 2026'],
    lead: 'Testing an immune protein against resistant bacteria.',
    intro: 'My undergraduate project explored the antimicrobial potential of recombinant IL-8/CXCL8, a chemokine of the immune system.',
    panels: [
      ['The question', ['Can recombinant IL-8/CXCL8 act against multidrug-resistant <i>Staphylococcus aureus</i> and <i>Escherichia coli</i>?']],
      ['The method', ['I reviewed the literature on chemokine-mediated antimicrobial activity. I then assessed susceptibility with agar-based tests, measured inhibition zones and compared how the bacteria responded.']],
      ['The outcome', ['The research poster won First Prize at ICMBSD 2026. I also presented the work at Biocencia 2026.', 'The findings are unpublished, so they are not shown here.']],
    ],
    pictures: [
      ['il-8', 'Illustration of small proteins surrounding round and rod-shaped bacteria.'],
      ['il-8-protein', 'Illustration of a folded protein made of one coil and three flat strands.'],
      ['il-8-bacteria', 'Illustration of grape-like clusters of round bacteria beside rod-shaped bacteria.'],
    ],
  },
  {
    slug: 'water-filter',
    title: 'Economical Water Filter',
    description: 'A low-cost filter that reclaims bathroom and reverse osmosis wastewater.',
    button: { type: 'paper', link: '' },
    tags: ['Wastewater reuse', 'Low-cost filtration', 'Waste-derived materials', 'First author'],
    credit: ['Published in', 'Indian Journal of Environmental Protection'],
    lead: 'A low-cost filter for bathroom and RO wastewater.',
    intro: 'This project used waste-derived materials to reclaim household wastewater. It led to a first-author publication.',
    panels: [
      ['The question', ['Can an economical filter make wastewater from bathrooms and reverse osmosis (RO) units usable again?']],
      ['The method', ['The work covered the development and evaluation of a low-cost filtration approach using waste-derived materials.']],
      ['The outcome', [
        '“Reuse of Bathroom and Reverse Osmosis Membrane Wastewater with Economical Water Filter”, <i>Indian Journal of Environmental Protection</i>, 45(3), 2025.',
        'The filter paper won Second Place at TITANIUM 2026. I also presented the work at TechBlaze Ideathon 2026.',
      ]],
    ],
    pictures: [
      ['water-filter', 'Illustration of cloudy water passing through a layered filter and leaving clear.'],
      ['water-filter-fibres', 'Illustration of particles caught between the fibres of a filter.'],
      ['water-filter-drop', 'Illustration of a clear drop falling into rippling water.'],
    ],
  },
  {
    slug: 'superfood-seeds',
    title: 'Seeds as Superfoods',
    description: 'Co-authored Elsevier book chapter on the nutrition of five seeds.',
    button: { type: 'paper', link: '' },
    tags: ['Book chapter', 'Nutrition', 'Health benefits', 'Co-author'],
    credit: ['Published by', 'Elsevier'],
    lead: 'A book chapter on the nutrition of five seeds.',
    intro: 'I co-authored a chapter on sunflower, pumpkin, chia, flax and hemp seeds.',
    panels: [
      ['The question', ['What do these five seeds offer in nutrition and health?']],
      ['The chapter', ['“Unleashing the Nutritional Power of Sunflower, Pumpkin, Chia, Flaxseeds and Hemp Seeds.”']],
      ['The outcome', ['Published in <i>Superfoods: Exploring Nutrition and Health Benefits</i>, Elsevier, 2026.']],
    ],
    pictures: [
      ['superfood-seeds', 'Illustration of sunflower, pumpkin, chia, flax and hemp seeds.'],
      ['superfood-seeds-sunflower', 'Illustration of seeds spiralling in the head of a sunflower.'],
      ['superfood-seeds-chia', 'Illustration of speckled chia seeds, close up.'],
    ],
  },
  {
    slug: 'microbiota-capsules',
    title: 'Gut Microbiota Capsules',
    description: 'Award-winning Bio-Hackathon project on sampling gut microbiota using fibre-coated capsules.',
    button: { type: 'paper', link: '' },
    tags: ['Gut microbiota', 'Fibre-coated capsules', 'Sampling'],
    credit: ['Presented at', 'Bio-Hackathon, Institution of Engineers'],
    // His brief gives only the title. Add how the capsule works when Raghav sends it.
    lead: 'Sampling gut microbiota using fibre-coated capsules.',
    intro: 'I presented this project at the Bio-Hackathon. Gut microbiota and immune regulation are among my research interests.',
    panels: [
      ['The question', ['How can a fibre-coated capsule be used to sample gut microbiota?']],
      ['The outcome', ['First Place, Bio-Hackathon, Institution of Engineers.']],
      ['Related talk', ['“Role of human gut microbiota in antimicrobial resistance”, Sathyabama Bioinformatics programme, October 2024.']],
    ],
    pictures: [
      ['microbiota-capsules', 'Illustration of a fibre-coated capsule among gut bacteria.'],
      ['microbiota-capsules-fibres', 'Illustration of bacteria held between fine fibres.'],
      ['microbiota-capsules-gut', 'Illustration of bacteria over the folded lining of the gut.'],
    ],
  },
  {
    slug: 'experience',
    title: 'Experience & Education',
    description: 'Research and laboratory experience, education and training of Raghav T. S.',
    button: { type: 'cv' },
    tags: ['Research', 'Laboratory work', 'M.Sc. student'],
    credit: ['Based in', 'Chennai'],
    lead: 'Research, laboratory work and an M.Sc. in progress.',
    intro: 'I lead research and development at ZooLearn Academy while studying Medical Microbiology and Applied Molecular Biology.',
    panels: [
      ['Experience', [
        '<b>Research Development Team Lead</b><br>ZooLearn Academy, Nov 2026 – present',
        '<b>Research Intern</b><br>ZooLearn Academy, Sep – Nov 2026',
        '<b>Laboratory Technician</b><br>True Amigo, Chennai, Apr – Jul 2026',
      ]],
      ['Education', [
        '<b>M.Sc. Medical Microbiology and Applied Molecular Biology</b><br>Sri Ramachandra Medical College and Research Institute, 2026 – present',
        '<b>B.Sc. Microbiology</b><br>Sathyabama Institute of Science and Technology, 2023 – 2026, CGPA 8.33/10',
      ]],
      ['Training', [
        '<b>Bacteriology Internship</b><br>ICMR–National Institute for Research in Tuberculosis, Dec 2024',
        '<b>Laboratory Animal Techniques</b><br>Sathyabama, May – Jun 2025',
      ]],
    ],
    pictures: [
      ['experience', 'Illustration of a microscope, flasks and test tubes on a laboratory bench.'],
      ['experience-tuberculosis', 'Illustration of slender rod-shaped bacteria under a microscope.'],
    ],
  },
  {
    slug: 'leadership',
    title: 'Leadership & Teaching',
    description: 'Student leadership and teaching by Raghav T. S.',
    tags: ['Vice President', 'Student programmes', 'Tutoring'],
    credit: ['Community', 'CUBS'],
    lead: 'Bringing students, faculty and speakers together.',
    intro: 'I was Vice President of the Community for United Biological Sciences, and I have tutored Biology and Chemistry.',
    panels: [
      ['Leadership', [
        '<b>Vice President</b><br>Community for United Biological Sciences (CUBS), Mar 2025 – Jul 2026',
        'I organised guest lectures, workshops and student programmes with faculty and invited speakers.',
      ]],
      ['Teaching', ['<b>Biology and Chemistry tutor</b><br>CBSE Grade 9, six months']],
    ],
    pictures: [
      ['leadership', 'Illustration of an audience watching a biology lecture.'],
      ['leadership-molecules', 'Illustration of ball-and-stick molecule models.'],
    ],
  },
];
