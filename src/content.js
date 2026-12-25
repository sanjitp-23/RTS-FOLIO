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
  links: [
    { icon: 'linkedin', label: 'LinkedIn', to: 'https://www.linkedin.com/in/raghav-t-s-75b9422b0' },
    { icon: 'scholar', label: 'Google Scholar', to: 'https://scholar.google.com/citations?user=zWY-8vsAAAAJ&hl=en' },
    { icon: 'orcid', label: 'ORCID', to: 'https://orcid.org/0009-0008-4256-9824' },
  ],
};

export const menu = [
  { page: 'home', label: 'Home', to: '' },
  { page: 'works', label: 'Works', to: 'works/' },
  { page: 'experience', label: 'Experience', to: 'experience/' },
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
  experience: {
    title: 'Experience | Raghav T. S.',
    description: 'Laboratory, research and leadership roles held by Raghav T. S. since 2024.',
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
    'I am co-author of a paper in the Indian Journal of Environmental Protection and of an Elsevier book chapter.',
  ],
  // Up to five lines of about 16 letters. Raghav may choose his own.
  typed: ['Exploring', 'antimicrobial', 'resistance and', 'host–pathogen', 'interactions.'],
  // Two sizes of one picture, so phones download the smaller file.
  portrait: { src: '/images/raghav.webp', small: '/images/raghav-640.webp', width: 1200, height: 1599, alt: 'Illustration of Raghav, bald with a full beard, in a white lab coat.' },
};

// Oldest role first. The page draws a streak of bacteria from one role to the next, and each role
// grows a colony: round, cords, branches, rings, spiral or open (src/colony.js).
// size: how large the colony grows, up to 1. The longer the role, the larger.
// from and to place the role on the ruler; without "to" it is still going on.
export const experience = {
  label: 'Experience',
  heading: ['From intern', 'to team lead'],
  text: 'Six roles since May 2024, each grown as its own colony. The longer the role, the larger the colony.',
  now: 'Now',
  roles: [
    {
      id: 'david-labs', colony: 'round', size: 0.54, from: '2024-05', to: '2024-06', dates: 'May – Jun 2024',
      title: 'Laboratory Intern', place: 'David Labs & Scans, Chennai',
      text: 'I completed training in a diagnostic laboratory.',
      tags: ['Internship', 'Laboratory equipment', 'Sanitation'],
    },
    {
      id: 'icmr-nirt', colony: 'cords', size: 0.58, from: '2024-12', to: '2024-12', dates: 'Dec 2024',
      title: 'Bacteriology Intern', place: 'ICMR–National Institute for Research in Tuberculosis, Chennai',
      text: 'I completed an internship in the Department of Bacteriology, with exposure to bacterial culturing.',
      tags: ['Internship', 'Bacteriology', 'Bacterial culturing'],
    },
    {
      id: 'cubs', colony: 'branches', size: 1, from: '2025-03', to: '2026-07', dates: 'Mar 2025 – Jul 2026',
      title: 'Vice President', place: 'Community for United Biological Sciences (CUBS), Chennai',
      text: 'I organised guest lectures, workshops and student programmes with faculty and invited speakers.',
      tags: ['Leadership', 'Event coordination', 'Scientific events'],
      more: { label: 'Leadership & Teaching', to: 'work/leadership/' },
    },
    {
      id: 'true-amigo', colony: 'rings', size: 0.67, from: '2026-04', to: '2026-07', dates: 'Apr – Jul 2026',
      title: 'Laboratory Technician', place: 'True Amigo, K.K. Nagar, Chennai',
      text: 'I supported routine laboratory operations and technical work.',
      tags: ['Full-time', 'On-site'],
    },
    {
      id: 'research-intern', colony: 'spiral', size: 0.64, from: '2026-09', to: '2026-11', dates: 'Sep – Nov 2026',
      title: 'Research Intern', place: 'ZooLearn Academy, Chennai',
      text: 'I collected and analysed academic and market data, and supported learning content.',
      tags: ['Internship', 'Hybrid'],
    },
    {
      id: 'now', colony: 'open', size: 0.74, from: '2026-11', dates: 'Nov 2026 – present',
      title: 'Research Development Team Lead', place: 'ZooLearn Academy',
      text: 'I lead research and development for a biology learning platform, including content research and user insights.',
      tags: ['Part-time', 'Remote'],
    },
  ],
  end: {
    heading: 'Still growing',
    text: 'Alongside this role, I am studying for an M.Sc. in Medical Microbiology and Applied Molecular Biology.',
    more: { label: 'Education & Training', to: 'work/education/' },
  },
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
  // The numbered lines beside the dial, up to nine. icon takes its address from site.links above,
  // project from that project's button. shape: what the bacteria in the dial form (src/dish.js).
  lines: {
    title: ['Direct', 'Lines'],
    list: [
      { icon: 'linkedin', kind: 'Connect', title: 'LinkedIn', detail: 'My professional profile', shape: 'in' },
      { icon: 'scholar', kind: 'Citations', title: 'Google Scholar', detail: 'My publications and who cites them', shape: 'cap' },
      { icon: 'orcid', kind: 'Researcher ID', title: 'ORCID', detail: '0009-0008-4256-9824', shape: 'id' },
      { project: 'superfood-seeds', kind: 'Book chapter', title: 'Seeds as Superfoods', detail: 'Elsevier, 2026', shape: 'flower' },
      { project: 'water-filter', kind: 'Paper', title: 'Economical Water Filter', detail: 'Indian Journal of Environmental Protection, 2025', shape: 'drop' },
    ],
  },
};

// Six project pages, in the order of the Works page. Each has a page file in work/<slug>/.
// button: 'paper' needs a link and stays hidden without one (label changes its words). On Works
// that link takes the last tag's place; 'cv' opens the public CV.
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
    button: { type: 'paper', link: 'https://www.e-ijep.co.in/45-3-276-282/' },
    tags: ['Wastewater reuse', 'Low-cost filtration', 'Waste-derived materials', 'Co-author'],
    credit: ['Published in', 'Indian Journal of Environmental Protection'],
    lead: 'A low-cost filter for bathroom and RO wastewater.',
    intro: 'This project used waste-derived materials to reclaim household wastewater. It led to a journal publication.',
    panels: [
      ['The question', ['Can an economical filter make wastewater from bathrooms and reverse osmosis (RO) units usable again?']],
      ['The method', ['The work covered the development and evaluation of a low-cost filtration approach using waste-derived materials.']],
      ['The outcome', [
        '“Reuse of Bathroom and Reverse Osmosis Membrane Wastewater with Economical Water Filter”, <i>Indian Journal of Environmental Protection</i>, 45(3), pages 276–282, 2025.',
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
    button: { type: 'paper', label: 'View chapter', link: 'https://doi.org/10.1016/B978-0-443-33488-7.00003-5' },
    tags: ['Book chapter', 'Nutrition', 'Health benefits', 'Co-author'],
    credit: ['Published by', 'Elsevier'],
    lead: 'A book chapter on the nutrition of five seeds.',
    intro: 'I co-authored a chapter on sunflower, pumpkin, chia, flax and hemp seeds.',
    panels: [
      ['The question', ['What do these five seeds offer in nutrition and health?']],
      ['The chapter', ['“Unleashing the nutritional power of sunflower seeds, pumpkin seeds, chia seeds, flaxseeds, and hemp seeds.”']],
      ['The outcome', ['Published in <i>Superfoods: Exploring Nutrition and Health Benefits</i>, chapter 6, pages 99–128, Elsevier, 2026.']],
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
    slug: 'education',
    title: 'Education & Training',
    description: 'Degrees and research training of Raghav T. S.',
    button: { type: 'cv' },
    tags: ['M.Sc. student', 'B.Sc. Microbiology', 'Research training'],
    credit: ['Based in', 'Chennai'],
    lead: 'A microbiology degree, and an M.Sc. in progress.',
    intro: 'I am studying Medical Microbiology and Applied Molecular Biology after a degree in Microbiology.',
    panels: [
      ['Education', [
        '<b>M.Sc. Medical Microbiology and Applied Molecular Biology</b><br>Sri Ramachandra Medical College and Research Institute, 2026 – present',
        '<b>B.Sc. Microbiology</b><br>Sathyabama Institute of Science and Technology, 2023 – 2026, CGPA 8.33/10',
      ]],
      ['Training', [
        '<b>Laboratory Animal Techniques</b><br>Centre for Laboratory Animal Technology and Research, Sathyabama, May – Jun 2025',
        '<b>Proteomics in Practice</b><br>Centre for Drug Discovery and Development, Sathyabama, Nov 2024',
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
