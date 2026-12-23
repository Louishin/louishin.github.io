// Everything the site says. Facts come from Manik's own résumé notes.
// The address is put together here so that robots reading the files for addresses do not find one.
export const ME = {
  email: ['maniksharma434343', 'gmail.com'].join('@'), linkedin: 'https://www.linkedin.com/in/manik-sharma434343', github: 'https://github.com/Manikatlantis',
};
// Compass places follow the traditional navaratna setting: ruby in the centre, one stone per direction.
export const STONES = [
  { id: 'ruby', dir: null, dirName: 'centre', short: 'Manik', title: 'Manik Sharma',
    line: 'Computer science and physics graduate. I build AI products end to end, then make them something people want to look at.',
    body: ['Manik means ruby. In the old Indian setting of nine gems, the ruby holds the centre and stands for the Sun.', 'I graduated from UMass Boston in August 2026 with a B.S. in Computer Science and Physics, summa cum laude. The island under the ruby is my campus, extruded from its real building footprints. I am looking for a full-time new grad or entry-level role, in Boston or anywhere in the US.'],
    facts: [['1st', 'of 240+ teams, Equitable AI for Dermatology'], ['3.785', 'GPA, summa cum laude'], ['30M', 'views in 30 days for PuranPaper']],
    links: [['Email me', 'mailto:' + ME.email], ['LinkedIn', ME.linkedin], ['GitHub', ME.github], ['Campus website', 'https://umassboston.ink/']] },
  { id: 'topaz', dir: 0, dirName: 'north', short: 'PuranPaper', title: 'PuranPaper',
    line: 'Hindu scripture retold as short animated films.',
    body: ['I founded PuranPaper and direct every episode: the stories, the look, the edit and the final yes. The films use code-based animation and Blender models built with Claude Code under my direction, with ElevenLabs for voice and music, in Hindi and English.', 'This is the Samudra Manthan, the churning of the ocean of milk. Gods and demons wound a serpent round a mountain and pulled, and treasures came up from the deep.'],
    facts: [['30M', 'views in the first 30 days'], ['30K', 'followers in the same month'], ['15.1M', 'views on one episode']],
    stack: ['Claude Code', 'Blender', 'ElevenLabs', 'Creative direction'],
    links: [['Instagram', 'https://www.instagram.com/puranpaper'], ['In English', 'https://www.instagram.com/englishpuranpaper'], ['YouTube', 'https://www.youtube.com/@PuranPaper']] },
  { id: 'emerald', dir: 45, dirName: 'north-east', short: 'Rizz the Grid', title: 'Rizz the Grid',
    line: 'Forecasting how dirty the electricity will be, state by state.',
    body: ['Built with my team at HackHarvard 2025 on seven years of U.S. energy data. Ridge regression forecasts CO2 intensity 14 days ahead, a PyTorch optimizer simulates grid stress, and anomaly detection watches the live streams. Our forecast was 50% more accurate than the baseline tool we were given.', 'The map is drawn from the forecast files in the repository. Tower height is predicted fossil generation. Colour is CO2 per unit of energy.'],
    facts: [['50%', 'more accurate than the baseline tool we were given'], ['14 days', 'forecast horizon'], ['7 years', 'of U.S. EIA data']],
    stack: ['PyTorch', 'scikit-learn', 'Flask', 'Next.js', 'TypeScript', 'Gemini API'],
    links: [['Code', 'https://github.com/Manikatlantis/EV-charge-optimization']] },
  { id: 'diamond', dir: 90, dirName: 'east', short: 'Ising GFlowNet', title: 'Learning criticality',
    line: 'Can a neural network find the exact temperature where order breaks?',
    body: ['My physics research trains a generative flow network to sample the two-dimensional Ising model, then reads the critical temperature back out of what it learned. I checked it against exact enumeration of all 65,536 states of a 4 by 4 lattice and against seeded Metropolis chains.', 'The lattice wraps at its edges, so its true shape is a torus. Every tile here is a spin, flipping live in your browser. I set the physics question, the milestones and the validation gates; an AI coding agent wrote code inside them.'],
    facts: [['2.25 to 2.27', 'my estimate of the critical temperature'], ['2.269', 'the exact answer (Onsager, 1944)'], ['< 0.0033', 'nats of KL divergence from the exact distribution at 4 by 4']],
    stack: ['PyTorch', 'GFlowNets', 'Monte Carlo', 'Statistical physics'],
    links: [['Paper and code', 'https://github.com/Manikatlantis/INC-Physics']] },
  { id: 'pearl', dir: 135, dirName: 'south-east', short: 'Hear Me Out', title: 'Hear Me Out',
    line: 'Tell it your story and it writes you a song.',
    body: ['An AI music therapy platform, built with my team for HackHealth 2026. A five-stage Claude pipeline expands your story, maps the feeling to therapy parameters such as tempo and key, writes lyrics and checks they are faithful, arranges them, then has ElevenLabs sing the result.', 'Facial emotion tracking runs in the browser, and crisis detection steps in with the 988 Lifeline. In the original, the landscape is made of musical notation. This sea is its echo.'],
    facts: [['2nd place', 'HackHealth 2026 (ACM)'], ['5', 'stage Claude pipeline'], ['7', 'channels of facial emotion']],
    stack: ['Claude API', 'FastAPI', 'ElevenLabs', 'Three.js', 'MediaPipe', 'Web Audio'],
    links: [['Try it live', 'https://hearmeout.ink'], ['Code', 'https://github.com/Manikatlantis/HearMeOut-MentalHealth']] },
  { id: 'coral', dir: 180, dirName: 'south', short: 'TronBlazer', title: 'TronBlazer',
    line: 'A light-cycle racer for the browser. This one is playable.',
    body: ['I built TronBlazer for my computer graphics course and kept going: Three.js, my own shaders for the neon, nitro, light trails that hurt, lap timing, a ghost of your best lap and AI riders.', 'What you see here is a small arena in its honour. The full game is one click away.'],
    facts: [['Playable', 'in the browser, on GitHub Pages and itch.io'], ['GLSL', 'custom shaders for the trails and the glow']],
    stack: ['Three.js', 'WebGL', 'GLSL', 'Game design'],
    links: [['Play the full game', 'https://manikatlantis.github.io/TronBlazer/'], ['On itch.io', 'https://manikdmaniac.itch.io/tronblazer'], ['Code', 'https://github.com/Manikatlantis/TronBlazer']] },
  { id: 'hessonite', dir: 225, dirName: 'south-west', short: 'Equitable AI', title: 'Equitable AI for Dermatology',
    line: 'First place, for a skin model that works on every skin.',
    body: ['Dermatology models fail most often on dark skin, because dark skin is missing from the data. As an MIT Break Through Tech AI fellow I led our team to first place of 240+ teams in this Kaggle competition with the Algorithmic Justice League.', 'We moved from CNN baselines to ViT and Swin transformers with phased training and weighted loss, engineered augmentation for the skin types that were underrepresented, and let 200+ hyperparameter sweeps settle the arguments.'],
    facts: [['1st', 'of 240+ teams'], ['76.3', 'weighted F1 across 16 skin conditions'], ['200+', 'hyperparameter sweeps in W&B']],
    stack: ['ViT', 'Swin', 'Weights & Biases', 'Bias reduction'],
    links: [['Method and results', 'https://github.com/Manikatlantis/MIT-Equitable-AI-for-Health']] },
  { id: 'sapphire', dir: 270, dirName: 'west', short: 'JobOps', title: 'JobOps',
    line: 'A machine that reads the job market every morning, so I don’t have to.',
    body: ['JobOps scans 100+ sources through their APIs, removes duplicates, ranks what is left with a score that explains itself, tailors a résumé and fills in the form. It never presses submit. A person does that.', 'I built it end to end with AI coding agents, and reviewed, tested and corrected every component they wrote. The storm of paper in front of you is one morning’s scan.'],
    facts: [['23,000', 'postings fetched on a typical day'], ['100+', 'job sources'], ['58 s', 'median time to fill a form']],
    stack: ['Node.js', 'Playwright', 'GitHub Actions', 'Claude Code'],
    links: [] },
  { id: 'cat', dir: 315, dirName: 'north-west', short: 'iQuHACK', title: 'Quantum routes',
    line: 'Third place at MIT’s quantum hackathon.',
    body: ['For D-Wave’s challenge at iQuHACK 2025 my team wrote non-linear, constrained models for moving supplies, and ran them on a quantum annealer. They found solutions about 50% better than classical SciPy solvers did.', 'Below is why that can work. A marble rolls into the nearest valley and stays. A quantum state spreads, leaks through the walls and settles in the deepest one.'],
    facts: [['3rd place', 'iQuHACK 2025, D-Wave challenge'], ['~50%', 'better minimization than classical SciPy solvers']],
    stack: ['Python', 'D-Wave Ocean', 'Optimization'],
    links: [] },
];
export const byId = Object.fromEntries(STONES.map(s => [s.id, s]));
export const TOUR = ['topaz', 'emerald', 'diamond', 'pearl', 'coral', 'hessonite', 'sapphire', 'cat', 'ruby'];

// The ring around the ruby.
export const ORBIT = [
  { y: '2023', t: 'Physics instructor and tutor', d: 'Led review sessions for Physics 113, then tutored physics and maths at UMass Boston.' },
  { y: '2024', t: 'AI Fellow, Break Through Tech at MIT', d: 'A year-long fellowship, selected from 3,000+ applicants. Machine learning coursework, industry projects, MIT mentors.' },
  { y: '2024', t: 'AI Studio Intern, Simulate Anything', d: 'Explored generative models, including diffusion, and ran open-source language models locally.' },
  { y: '2024', t: 'Academic Peer Advisor, ACES Center', d: 'Degree audits, résumé workshops and onboarding for new students at UMass Boston.' },
  { y: '2025', t: 'National winner, Jo Anne J. Trow Scholarship', d: 'One of 50 recipients nationwide, and the only UMass Boston nominee.' },
  { y: '2025', t: 'Software Engineer Co-op, DOM Tech Academy', d: 'Efficiency work on an early-stage learning platform. Led the robotics programme and taught young coders.' },
  { y: '2026', t: 'Award for Distinction in Physics', d: 'The only undergraduate in the major to receive it that year.' },
  { y: '2026', t: 'B.S. Computer Science and Physics', d: 'UMass Boston, summa cum laude, GPA 3.785, Dean’s List seven times.' },
];
// Lanterns drifting between the worlds.
export const LANTERNS = [
  { t: 'UMass Boston, rebuilt', d: 'A campus website I made alone: a 3D flyover, a map with walking routes, an arcade game and a chatbot.', u: 'https://umassboston.ink/' },
  { t: 'Model Arena', d: 'Paste a GitHub link and it finds, runs and scores three local LLMs on your own codebase. A hackathon team build.', u: 'https://github.com/Manikatlantis/Local-LLM-Dashboard' },
  { t: 'FocusBoard and EasySearch', d: 'A calmer web for teenagers and for older adults, with messy pages rewritten into plain answers.', u: 'https://github.com/Manikatlantis/WHACK2025' },
  { t: 'Cell count analysis', d: 'Immune cell counts from clinical trials: a SQLite schema, a statistics pipeline and a dashboard.', u: 'https://github.com/Manikatlantis/cell-count-analysis' },
  { t: 'Model UN', d: 'Best Delegation at FCMUN XIV, and Angola’s seat in ECOFIN at Harvard National Model UN.', u: '' },
];
export const RESUME = {
  exp: [
    ['Software Engineer Co-op', 'DOM Tech Academy, Waltham MA', 'Jun to Sep 2025', ['Built efficiency improvements for an early-stage educational software platform: production code, debugging and API integrations.', 'Lead instructor for the robotics programme; designed curriculum and mentored young coders.']],
    ['AI Fellow', 'Break Through Tech AI Fellowship, MIT', 'May 2024 to Apr 2025', ['Led the team to 1st place of 240+ teams in Equitable AI for Dermatology: ViT and Swin transformers, 76.3 weighted F1 across 16 skin conditions.', 'Ran 200+ hyperparameter sweeps in W&B and engineered augmentation for underrepresented skin types.']],
    ['AI Studio Intern', 'Simulate Anything, Boston MA', 'Aug to Dec 2024', ['Explored generative AI models, including diffusion models, and ran open-source language models locally with Ollama.']],
    ['Academic Peer Advisor, tutor and instructor', 'UMass Boston', '2023 to 2025', ['Advised new students, tutored physics and maths, and led supplemental instruction for Physics 113.']],
  ],
  edu: ['B.S. in Computer Science and Physics, University of Massachusetts Boston', 'Sept 2022 to Aug 2026. GPA 3.785, summa cum laude', 'Machine Learning, Computer Graphics, Compilers, Numerical Methods, Computational Physics'],
  awards: ['National Winner, Jo Anne J. Trow Scholarship (2025)', 'Physics Departmental Award for Distinction (2026)', 'Paul M. English ’87 CS Endowed Scholarship (2025/26)', 'Northrop Grumman Scholarship (2024, 2025)', '3rd place, iQuHACK 2025, D-Wave challenge', '2nd place, HackHealth 2026', 'Dean’s List, seven times'],
  skills: [['Languages', 'Python, JavaScript, TypeScript, C/C++, SQL, GLSL, Bash'], ['Machine learning', 'PyTorch, TensorFlow, scikit-learn, pandas, W&B, vision transformers, forecasting, anomaly detection'], ['LLMs and agents', 'Claude API pipelines, Gemini API, ElevenLabs, LangChain, AI coding agents with careful review'], ['Web and graphics', 'React, Next.js, Node.js, FastAPI, Flask, MongoDB, SQLite, Three.js, WebGL, CesiumJS, Web Audio']],
};
