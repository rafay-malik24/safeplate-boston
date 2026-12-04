/**
 * SafePlate Boston · Phase 1B media pipeline (research agent R-P). Research tooling only, never shipped.
 *
 * Steps (run from research/):
 *   npx tsx media.ts --step=download   originals -> research/media-src/ (gitignored), sequential, >= 2 s apart
 *   npx tsx media.ts --step=photos     AVIF q50 + WebP q72 ladder, LQIP, dominant colour -> frontend/public/media/
 *   npx tsx media.ts --step=videos     ffmpeg trim/transcode (<= 8 s, 720p, no audio) + Playwright poster frames
 *   npx tsx media.ts --step=manifest   frontend/src/fx/media/manifest.ts (MEDIA array + mediaById)
 *   npx tsx media.ts --step=credits    docs/IMAGE_CREDITS.md
 *   npx tsx media.ts --step=report     byte totals for frontend/public/media/
 *   npx tsx media.ts                   all of the above except download
 * Optional: --only=slug,slug  --force (re-encode even if outputs exist)
 *
 * Sources: Unsplash (Unsplash License) and Pexels (Pexels License) only. Originals are fetched from the
 * official CDNs (images.unsplash.com urls.raw, videos.pexels.com file URL listed on the video page);
 * robots.txt of unsplash.com disallows /photos/* /download for "*", so the CDN raw URL is used instead.
 * ffmpeg comes from scoop (user-level); posters are captured in Playwright's bundled Chromium.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'research', 'media-src');
const VSRC = path.join(SRC, 'video');
const META = path.join(SRC, '_meta.json');
const OUT = path.join(ROOT, 'frontend', 'public', 'media');
const VOUT = path.join(OUT, 'video');
const MANIFEST = path.join(ROOT, 'frontend', 'src', 'fx', 'media', 'manifest.ts');
const CREDITS = path.join(ROOT, 'docs', 'IMAGE_CREDITS.md');
const DOWNLOADED = '2026-11-26';

const LADDER = [480, 960, 1440, 2048] as const;
const POSTER_LADDER = [960, 1440] as const;
const AVIF = { quality: 50, effort: 6, chromaSubsampling: '4:2:0' } as const;
const WEBP = { quality: 72, effort: 6 } as const;
const VIDEO_MAX_BYTES = 3 * 1024 * 1024;
const VIDEO_TARGET_BYTES = 2.0 * 1024 * 1024;

type Group = 'dish' | 'ingredient' | 'kitchen' | 'place' | 'interior' | 'texture';

interface PhotoSrc {
  slug: string;
  group: Group;
  /** Unsplash photo id (page: https://unsplash.com/photos/<id>) */
  id: string;
  /** path on images.unsplash.com (urls.raw without query) */
  cdn: string;
  author: string;
  username: string;
  alt: string;
  tags: string[];
  /** keep the 2048 rendition (full-bleed landscape use); everything else stops at 1440 */
  big?: boolean;
  /** location as given on the Unsplash photo page, when it has one */
  location?: string;
  /** download date when it differs from DOWNLOADED */
  downloaded?: string;
}

interface VideoSrc {
  slug: string;
  pexelsId: number;
  page: string;
  file: string;
  author: string;
  authorUrl: string;
  /** trim window in source seconds */
  start: number;
  duration: number;
  alt: string;
  tags: string[];
  /** static regions (fractions of the frame, sized to cover the handheld drift) blurred in clip and poster */
  blur?: { x: number; y: number; w: number; h: number; why: string }[];
}

const PHOTOS: PhotoSrc[] = [
  // ── dishes (25)
  { slug: 'dumplings-pan-fried', group: 'dish', id: 'BKHhTsvDnZw', cdn: 'photo-1768046308289-469b32eeec5c', author: 'Lara Bellens', username: 'lara_bellens',
    alt: 'Pan-fried dumplings fanned around a small brass bowl of sesame-topped dipping sauce on a pale blue plate, seen from above on a wooden table',
    tags: ['dumplings', 'chinese', 'overhead', 'blue', 'wood', 'warm'] },
  { slug: 'oysters-on-ice', group: 'dish', id: 'kTgcnTj2NdI', cdn: 'photo-1700913281386-e2cfc713f117', author: 'okeykat', username: 'okeykat',
    alt: 'Three shucked oysters on crushed ice in a black dish on a dark stone counter, shot from above',
    tags: ['oysters', 'seafood', 'raw-bar', 'overhead', 'dark', 'cool'] },
  { slug: 'bagels-stacked', group: 'dish', id: 'TwFUDYOa8i4', cdn: 'photo-1775911189121-e8caae0f991b', author: 'm m', username: 'thisisdumb',
    alt: 'Glossy golden bagels piled on top of each other in warm side light',
    tags: ['bagels', 'bakery', 'breakfast', 'close-up', 'golden', 'warm'] },
  { slug: 'pho-overhead', group: 'dish', id: 'LdMOXLJWfQ4', cdn: 'photo-1730900979914-7e34981744b0', author: 'Sergei Mironov', username: 'svmironov',
    alt: 'A bowl of pho with sliced beef, red onion, fresh herbs and a lime slice, chopsticks resting on the rim, on a light wooden table',
    tags: ['pho', 'vietnamese', 'soup', 'noodles', 'overhead', 'herbs'] },
  { slug: 'tacos-beef-cilantro', group: 'dish', id: 'z_PfaGzeN9E', cdn: 'photo-1599974579688-8dbdd335c77f', author: 'Jeswin Thomas', username: 'jeswinthomas',
    alt: 'A tight row of beef tacos in yellow corn tortillas topped with chopped white onion and cilantro',
    tags: ['tacos', 'mexican', 'street-food', 'close-up', 'yellow', 'green'], big: true },
  { slug: 'croissants-baking-sheet', group: 'dish', id: 'P3uyZxdjhX8', cdn: 'photo-1747459707229-7b1b7c8367e0', author: 'arh Lee', username: 'arhlee_00',
    alt: 'Freshly baked croissants lined up on a perforated baking sheet in a bakery',
    tags: ['croissants', 'pastry', 'bakery', 'tall', 'golden', 'warm'] },
  { slug: 'pizza-slice-paper', group: 'dish', id: 'OklpRh8-Sns', cdn: 'photo-1544982503-9f984c14501a', author: 'Peter Bravo de los Rios', username: 'studio754',
    alt: 'A single pepperoni pizza slice on white paper on a dark wooden table, with two spice shakers and a glass of beer beside it',
    tags: ['pizza', 'slice', 'italian', 'overhead', 'red', 'wood'] },
  { slug: 'salad-blue-bowl', group: 'dish', id: 'yhc4pSbl01A', cdn: 'photo-1623428187969-5da2dcea5ebf', author: 'Sonny Mauricio', username: 'northernstatemedia',
    alt: 'A grain bowl of quinoa, chickpeas, avocado, tomatoes and snap peas in a dark blue bowl with a wooden spoon, from above on black',
    tags: ['salad', 'bowl', 'vegetables', 'overhead', 'dark', 'green'] },
  { slug: 'curry-steel-bowls', group: 'dish', id: 'ZN-TT10kf4o', cdn: 'photo-1585937421612-70a008356fbe', author: 'Andy Hay', username: 'eastcoastkitchen',
    alt: 'Two steel bowls of orange curry and two of white rice garnished with cilantro, seen from above',
    tags: ['curry', 'indian', 'rice', 'overhead', 'orange', 'steel'] },
  { slug: 'sushi-salmon-pink', group: 'dish', id: '4Ox9HVB2wlM', cdn: 'photo-1781478990255-f4f61976a1dc', author: 'Artem Fotor', username: 'artemfotor',
    alt: 'Chopsticks lifting a salmon nigiri topped with orange roe above a row of sushi rolls, against a bright pink background',
    tags: ['sushi', 'japanese', 'salmon', 'close-up', 'pink', 'orange'] },
  { slug: 'cannoli-orange', group: 'dish', id: '_LzeRmyIhsU', cdn: 'photo-1679907345387-3ce6b4d52737', author: 'frogses production', username: 'frogses',
    alt: 'Three cream-filled cannoli in a diagonal row on a flat bright orange surface',
    tags: ['cannoli', 'pastry', 'italian', 'minimal', 'orange', 'square'] },
  { slug: 'clam-chowder', group: 'dish', id: 'SH8_JmrsQcw', cdn: 'photo-1560684352-8497838a2229', author: 'Do mee', username: 'meemeeno',
    alt: 'Creamy clam chowder with clams in their shells, diced vegetables and herbs in a wide white bowl, from above',
    tags: ['chowder', 'clams', 'soup', 'new-england', 'overhead', 'white'] },
  // generic cuisine photos, one per cuisine family (restaurant-card fallbacks; the City data has no photos), downloaded 2026-12-03
  { slug: 'latte-art-cup', group: 'dish', id: 'T3fFz5W0Foc', cdn: 'photo-1760163178873-7644a924519e', author: 'nameless 3791', username: 'unidentifieduser', downloaded: '2026-12-03',
    alt: 'A white cup of cappuccino with a heart-shaped leaf of latte art on a white saucer with a steel spoon, on a round light wooden table',
    tags: ['latte', 'coffee', 'cafe', 'close-up', 'wood', 'warm'] },
  { slug: 'burger-fries-board', group: 'dish', id: '8l8Yl2ruUsg', cdn: 'photo-1561758033-d89a9ad46330', author: 'Jonathan Borba', username: 'jonathanborba', downloaded: '2026-12-03',
    alt: 'A double cheeseburger with pickles, red onion and tomato beside a pile of golden fries on a wooden board, against a dark background',
    tags: ['burger', 'fries', 'grill', 'american', 'close-up', 'dark', 'warm'] },
  { slug: 'stir-fry-wok-noodles', group: 'dish', id: 'wEBg_pYtynw', cdn: 'photo-1585032226651-759b368d7246', author: 'Orijit Chatterjee', username: 'orijit57', downloaded: '2026-12-03',
    alt: 'Stir-fried noodles with vegetables on a leaf-shaped wooden platter, two chopsticks resting across it and a carved carrot garnish beside, from above on a dark table',
    tags: ['noodles', 'stir-fry', 'chinese', 'thai', 'chopsticks', 'overhead', 'orange'] },
  { slug: 'pasta-tomato-basil', group: 'dish', id: 'khQeenz99H0', cdn: 'photo-1673442635965-34f1b36d8944', author: 'Sofia Ciravegna', username: 'sociravegna', location: 'Siracusa, Sicilia, Italy', downloaded: '2026-12-03',
    alt: 'Spaghetti twirled into a nest with blistered cherry tomatoes, torn basil and toasted breadcrumbs in a wide white bowl, a fork resting at the edge',
    tags: ['pasta', 'spaghetti', 'italian', 'tomato', 'basil', 'close-up', 'white'] },
  { slug: 'falafel-hummus-plate', group: 'dish', id: 'zUMeZl7oxsA', cdn: 'photo-1788795567489-22430aa94402', author: 'Wera Durakova', username: 'wera', location: 'Prague, Czechia', downloaded: '2026-12-03',
    alt: 'Falafel balls with hummus, chopped tomatoes and pita bread on a white plate with a blue rim, a cafe table softly out of focus behind',
    tags: ['falafel', 'hummus', 'pita', 'mediterranean', 'middle-eastern', 'close-up', 'blue'] },
  { slug: 'rice-beans-plantain', group: 'dish', id: 'om5xZt9gaNI', cdn: 'photo-1566740933507-3e0cf8460501', author: 'Creative Headline', username: 'creativeheadline', downloaded: '2026-12-03',
    alt: 'A round white bowl seen from above, holding black beans and yellow rice topped with shredded pork, fried sweet plantains, avocado slices and chopped white onion, on a light wooden table',
    tags: ['rice', 'beans', 'plantain', 'caribbean', 'latin', 'overhead', 'black'] },
  { slug: 'deli-sandwich-board', group: 'dish', id: 'Ea_IbQfxm-0', cdn: 'photo-1550507992-eb63ffee0847', author: 'amirali mirhashemian', username: 'amir_v_ali', downloaded: '2026-12-03',
    alt: 'A sandwich on sesame-crusted bread layered with salami, sliced cheese, tomato, pickles and lettuce, close-up on a wooden board',
    tags: ['sandwich', 'deli', 'sub', 'close-up', 'warm', 'wood'] },
  { slug: 'ice-cream-cones', group: 'dish', id: '8beTH4VkhLI', cdn: 'photo-1501443762994-82bd5dace89a', author: 'Brooke Lark', username: 'brookelark', downloaded: '2026-12-03',
    alt: 'Waffle cones of pastel ice cream topped with blueberries and edible flowers, scattered over crumpled white paper',
    tags: ['ice-cream', 'dessert', 'cones', 'overhead', 'pink', 'white'] },
  { slug: 'plated-entree-dish', group: 'dish', id: 'XgCI2ExTr9I', cdn: 'photo-1625862692743-3f57873bb37c', author: 'Emma Houghton', username: 'madebyswish', downloaded: '2026-12-03',
    alt: 'A seared fish fillet with green beans, blistered tomatoes and a slice of red sausage on a grey stoneware plate, on a polished wooden restaurant table with glasses behind',
    tags: ['entree', 'main-course', 'restaurant', 'fish', 'close-up', 'wood', 'warm'] },
  { slug: 'shared-plates-table', group: 'dish', id: '81yZExqt-J8', cdn: 'photo-1633195000232-ca6e3cbcfd41', author: 'Scott Greer', username: 'sgreer', downloaded: '2026-12-03',
    alt: 'A round wooden table seen from above, crowded with white plates: baked oysters on ice, seafood pasta, risotto, asparagus, a salmon dish and a crème brûlée beside sliced bread',
    tags: ['shared-plates', 'table', 'restaurant', 'overhead', 'wood', 'warm'] },
  { slug: 'soup-bowl-bread', group: 'dish', id: 'uBnIROT_p5M', cdn: 'photo-1553881781-4c55163dc5fd', author: 'Sven Brandsma', username: 'seffen99', downloaded: '2026-12-03',
    alt: 'A blue-patterned bowl of tomato-based soup beside a dark rustic loaf on a round wooden board over a blue checked cloth, from above',
    tags: ['soup', 'bread', 'tomato', 'overhead', 'blue', 'warm'] },
  { slug: 'brunch-plate-coffee', group: 'dish', id: '1aeVP7IgcV8', cdn: 'photo-1764480527054-db33eaf227d6', author: 'Kouji Tsuru', username: 'pafuxu', downloaded: '2026-12-03',
    alt: 'A fried egg on ham, a thick slice of buttered toast and a small green salad on a white plate, beside a cup of black coffee on a tray on a wooden table',
    tags: ['brunch', 'breakfast', 'eggs', 'toast', 'coffee', 'close-up', 'tall', 'warm'] },
  // ── ingredients (6)
  { slug: 'lemons-on-linen', group: 'ingredient', id: 'HzswivUN-tI', cdn: 'photo-1608322368735-b6b6ec262af7', author: 'Vladimir Gladkov', username: 'vovkapanda',
    alt: 'Whole and halved lemons scattered over rumpled white fabric with deep shadows',
    tags: ['lemons', 'citrus', 'produce', 'tall', 'yellow', 'white'] },
  { slug: 'basil-leaves', group: 'ingredient', id: '6Csjylh9-m4', cdn: 'photo-1749655248287-d1e0acb5f8d1', author: 'John Cameron', username: 'john_cameron',
    alt: 'Fresh basil leaves beaded with water droplets, filling the frame from above',
    tags: ['basil', 'herbs', 'produce', 'full-frame', 'green'] },
  { slug: 'bell-peppers-market', group: 'ingredient', id: 'u7dJ7c3znt4', cdn: 'photo-1763768277687-442af3b171bc', author: 'Tadeusz Zachwieja', username: 'haiku_ted',
    alt: 'A heap of glossy red, orange and green sweet peppers at a market stall',
    tags: ['peppers', 'produce', 'market', 'full-frame', 'red', 'orange'], big: true },
  { slug: 'sourdough-crumb', group: 'ingredient', id: 'UQsFG9u94NI', cdn: 'photo-1627308595181-fa2b6f5f04e9', author: 'Vicky Ng', username: 'vickyng',
    alt: 'A sourdough loaf cut in half to show its open crumb, on grey cloth with dried flowers',
    tags: ['bread', 'sourdough', 'bakery', 'close-up', 'dark', 'neutral'] },
  { slug: 'eggs-carton-grid', group: 'ingredient', id: 'leOh1CzRZVQ', cdn: 'photo-1506976785307-8732e854ad03', author: 'Erol Ahmed', username: 'erol',
    alt: 'Rows of brown eggs in a molded carton, shot straight down as a repeating grid',
    tags: ['eggs', 'produce', 'pattern', 'overhead', 'brown', 'warm'] },
  { slug: 'spice-tin', group: 'ingredient', id: 'SvM3z6WcYO8', cdn: 'photo-1771541897176-44a3e01dc484', author: 'Deepak Adhikari', username: 'deepsadhi',
    alt: 'A round steel spice tin holding six small bowls of ground spices, seeds and salt, from above on speckled granite',
    tags: ['spices', 'pantry', 'overhead', 'steel', 'orange', 'yellow'] },
  // ── kitchen & food-safety details (5)
  { slug: 'ladles-steel-rack', group: 'kitchen', id: 'UquJVddwx9s', cdn: 'photo-1789568682842-dedbf3af4bc0', author: 'engin akyurt', username: 'enginakyurt',
    alt: 'Stainless steel ladles hanging from a rail in a professional kitchen, shallow focus',
    tags: ['kitchen', 'stainless', 'utensils', 'professional', 'grey', 'cool'] },
  { slug: 'thermometer-in-pot', group: 'kitchen', id: '9Vl24ce0-QA', cdn: 'photo-1788537405131-56f1f6cc58f9', author: 'Dan Smedley', username: 'nadyeldems',
    alt: 'A hand holding a round dial thermometer, reading in °C and °F, with its probe inside a steel cooking pot',
    tags: ['food-safety', 'thermometer', 'temperature', 'hands', 'steel', 'cool'] },
  { slug: 'gloved-hands-prep', group: 'kitchen', id: '3VRmAc5tBiY', cdn: 'photo-1673705988648-819eaf8a8843', author: 'rossella porta', username: 'rosspor',
    alt: 'Hands in dark blue nitrile gloves arranging vegetables in a steel tray',
    tags: ['food-safety', 'gloves', 'prep', 'hands', 'blue', 'steel'] },
  { slug: 'handwash-steel-sink', group: 'kitchen', id: 'LMvsRxze8Ls', cdn: 'photo-1606619353146-a7732c58345d', author: 'Kristine Wook', username: 'kwook',
    alt: 'Soapy hands being scrubbed over a stainless steel sink set in a white counter, a chrome tap beside them',
    tags: ['food-safety', 'handwashing', 'sink', 'hands', 'steel', 'neutral'] },
  { slug: 'canisters-labeled', group: 'kitchen', id: 'HDJ1HjKSu_U', cdn: 'photo-1776219189056-15335575f274', author: 'James Coleman', username: 'jhc',
    alt: 'White storage canisters labeled sugar, tea and coffee next to a white enamel pot on a wooden shelf',
    tags: ['storage', 'labels', 'pantry', 'shelf', 'white', 'neutral'] },
  // ── Boston places (5)
  { slug: 'boston-gas-lamp', group: 'place', id: 'PceVQnyotIU', cdn: 'photo-1561299264-5dc09904451b', author: 'FilterGrade', username: 'filtergrade',
    alt: 'A lit gas lamp on a black post against a weathered red brick wall',
    tags: ['boston', 'gas-lamp', 'brick', 'street', 'red', 'warm'] },
  { slug: 'boston-mansard-rowhouse', group: 'place', id: 'uGGy672VX1E', cdn: 'photo-1598555815256-50d050a3e1d6', author: 'Clark Van Der Beken', username: 'snapsbyclark', location: 'Boston, MA, USA',
    alt: 'The upper floors of a stone townhouse with a green slate mansard roof, dormer windows and twin chimneys against a blue-to-pink sky',
    tags: ['boston', 'brownstone', 'architecture', 'sky', 'brown', 'green'] },
  { slug: 'beacon-hill-acorn-street', group: 'place', id: '5aSGI7qPx5I', cdn: 'photo-1766381854360-e4ab2f8f7291', author: 'Mike Bryant', username: 'maviemation', location: 'Beacon Hill, Boston, MA, USA',
    alt: 'Acorn Street on Beacon Hill: a narrow cobblestone lane between red brick rowhouses on an overcast day',
    tags: ['boston', 'beacon-hill', 'cobblestone', 'street', 'brick', 'red'], big: true },
  { slug: 'boston-harbor-dusk', group: 'place', id: 'ou8T92pgS-8', cdn: 'photo-1784600464051-9973b9dd56c3', author: 'Rina Kemppainen', username: 'rinakemp', location: 'Boston, MA, USA',
    alt: 'The Boston skyline across the harbor at dusk under pink and blue clouds, boats moored in the foreground',
    tags: ['boston', 'harbor', 'skyline', 'dusk', 'water', 'pink'] },
  { slug: 'beacon-hill-snow', group: 'place', id: 'VtqqOg_eHTM', cdn: 'photo-1613937640023-f83c79201287', author: 'Andrew Spencer', username: 'iam_aspencer', location: 'Beacon Hill, Boston, MA, USA',
    alt: 'Large snowflakes falling past dark red brick rowhouses on Beacon Hill',
    tags: ['boston', 'beacon-hill', 'snow', 'winter', 'brick', 'red'] },
  // ── dining tables / interiors (6)
  { slug: 'table-detail-wood', group: 'interior', id: 'txEs7QQJr7Y', cdn: 'photo-1740990619829-d449616c97c0', author: 'yuk', username: 'yukprince',
    alt: 'Corner of a set restaurant table with a folded black napkin, cutlery, a small plate and a water glass beside a curved wooden chair',
    tags: ['interior', 'table', 'restaurant', 'detail', 'wood', 'warm'] },
  { slug: 'table-setting-glassware', group: 'interior', id: 'jN0Dgcxirxs', cdn: 'photo-1669310064556-65eaea6c843f', author: 'Max Griss', username: 'grissphoto',
    alt: 'A round marble-topped table set with wine glasses, a water carafe and folded napkins, striped banquettes softly out of focus behind it',
    tags: ['interior', 'table', 'restaurant', 'glassware', 'soft', 'neutral'] },
  { slug: 'teal-banquette', group: 'interior', id: 'yjQDnOhGE34', cdn: 'photo-1583354608715-177553a4035e', author: 'Klara Kulikova', username: 'kkalerry', downloaded: '2026-11-27',
    alt: 'An empty dining room corner with a blue-green velvet banquette, small round tables and a glowing wall sconce above a checkered floor',
    tags: ['interior', 'banquette', 'restaurant', 'empty', 'teal', 'dark'] },
  { slug: 'bistro-tables-plants', group: 'interior', id: 'ljJ72cUcwiA', cdn: 'photo-1612723445735-bd7fac001311', author: 'Simona Sergi', username: 'i_am_simoesse', downloaded: '2026-11-27',
    alt: 'Wooden tables set with wine glasses and white plates between bentwood chairs, leafy plants along the window behind',
    tags: ['interior', 'table', 'restaurant', 'glassware', 'wood', 'green'] },
  { slug: 'beer-pints-bar', group: 'interior', id: 'vt0O0Av96R4', cdn: 'photo-1687771454203-97d0b08bbeb2', author: 'Bohdan Stocek', username: 'bohdans', location: 'Prague, Czechia', downloaded: '2026-12-03',
    alt: 'A wooden paddle holding five small glasses of beer, pale to dark, on a stainless steel bar counter with a drip tray',
    tags: ['interior', 'bar', 'beer', 'pub', 'glassware', 'steel', 'warm'] },
  { slug: 'campus-dining-hall', group: 'interior', id: 'xxH2ilmV1WU', cdn: 'photo-1708998111039-b5e9342f2154', author: 'Paul Greenberg', username: 'greenpau', downloaded: '2026-12-04',
    alt: 'A large empty dining hall with rows of long wooden tables and stools under linear ceiling lights, tall windows along the far wall',
    tags: ['interior', 'dining-hall', 'cafeteria', 'campus', 'empty', 'wood', 'warm'] },
  // ── textures (4)
  { slug: 'texture-brushed-steel', group: 'texture', id: 'tRrIXmtOmL4', cdn: 'photo-1667892702884-faa077e80d7b', author: 'apryan widodo', username: 'apryan_cahyo',
    alt: 'Brushed stainless steel with fine grain lines and a soft diagonal band of reflected light',
    tags: ['texture', 'stainless', 'metal', 'grey', 'square'] },
  { slug: 'texture-cube-tile', group: 'texture', id: 'q9ZiOzsMAhE', cdn: 'photo-1580398562556-d33329a0f29b', author: 'Mitchell Luo', username: 'mitchel3uo',
    alt: 'White rhombus ceramic tiles laid in a tumbling-block pattern',
    tags: ['texture', 'tile', 'ceramic', 'pattern', 'white'] },
  { slug: 'texture-marble', group: 'texture', id: 'fcWAwPKpkTU', cdn: 'photo-1551554781-c46200ea959d', author: 'Madison Bracaglia', username: 'rosellastudio',
    alt: 'White marble with soft grey veining',
    tags: ['texture', 'marble', 'stone', 'white', 'grey'] },
  { slug: 'texture-linen', group: 'texture', id: 'xTaOPMa6wAE', cdn: 'photo-1528458909336-e7a0adfed0a5', author: 'Annie Spratt', username: 'anniespratt',
    alt: 'Close-up of beige linen fabric with a visible plain weave',
    tags: ['texture', 'linen', 'fabric', 'beige', 'neutral'] },
];

const VIDEOS: VideoSrc[] = [
  { slug: 'steam-stew-pot', pexelsId: 33091224, page: 'https://www.pexels.com/video/steamy-tofu-and-vegetable-soup-in-blue-pot-33091224/',
    file: 'https://videos.pexels.com/video-files/33091224/14105404_2560_1440_24fps.mp4', author: 'IslandHopper X', authorUrl: 'https://www.pexels.com/@iwashere/',
    start: 0, duration: 8,
    alt: 'Steam rising from a blue enamel pot of tofu and vegetable stew simmering on a black stovetop',
    tags: ['video', 'steam', 'stew', 'cooking', 'blue', 'warm'] },
  { slug: 'knife-dicing-onion', pexelsId: 7752901, page: 'https://www.pexels.com/video/person-using-red-knife-slicing-onion-7752901/',
    file: 'https://videos.pexels.com/video-files/7752901/7752901-hd_1920_1080_30fps.mp4', author: 'Emre Vonal', authorUrl: 'https://www.pexels.com/@emre-vonal-51672462/',
    start: 0, duration: 8,
    alt: 'Close-up of a red-bladed chef’s knife rocking through finely diced onion on a wooden board',
    tags: ['video', 'knife', 'prep', 'onion', 'red', 'warm'] },
  { slug: 'oil-pour-pan', pexelsId: 41259327, page: 'https://www.pexels.com/video/pouring-oil-into-a-hot-frying-pan-41259327/',
    file: 'https://videos.pexels.com/video-files/41259327/17679183_1080_1920_30fps.mp4', author: 'ARGA', authorUrl: 'https://www.pexels.com/@arga-26647557/',
    start: 1.4, duration: 8,
    alt: 'A thin stream of oil pooling and spreading across a dark steel frying pan, seen from above',
    tags: ['video', 'oil', 'pan', 'cooking', 'steel', 'dark'] },
  { slug: 'boston-common-dusk', pexelsId: 36326783, page: 'https://www.pexels.com/video/winter-evening-skyline-in-boston-36326783/',
    file: 'https://videos.pexels.com/video-files/36326783/15406100_1080_1920_30fps.mp4', author: 'Richard Lathrop', authorUrl: 'https://www.pexels.com/@richardlathrop/',
    start: 0, duration: 8,
    alt: 'The lit gold dome of the Massachusetts State House and downtown towers at dusk, above a snowy Boston Common strung with holiday lights',
    tags: ['video', 'boston', 'skyline', 'dusk', 'blue', 'winter'] },
];

// ───────────────────────────────────────── helpers
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, '').split('=');
  return [k, v ?? 'true'];
})) as Record<string, string>;
const only = args.only ? new Set(args.only.split(',')) : null;
const force = args.force === 'true';
const pick = <T extends { slug: string }>(xs: T[]) => (only ? xs.filter((x) => only.has(x.slug)) : xs);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
const kb = (b: number) => `${(b / 1024).toFixed(0)} KB`;

type Meta = Record<string, {
  width: number; height: number; srcWidth: number; srcHeight: number; sizes: number[]; lqip: string; dominant: string;
  bytes: number; durationSec?: number; posterSizes?: number[]; posterFrameSec?: number; crf?: number;
}>;
const readMeta = (): Meta => (fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, 'utf8')) : {});
const writeMeta = (m: Meta) => fs.writeFileSync(META, JSON.stringify(m, null, 2));

function orientation(w: number, h: number) {
  const r = w / h;
  return r > 1.05 ? 'landscape' : r < 0.95 ? 'portrait' : 'square';
}

/** Dominant colour = mean of the largest k-means cluster (k=5) over a 64 px thumbnail (sharp's stats().dominant is 16-level binned). */
async function dominantColor(img: sharp.Sharp) {
  const { data, info } = await img.clone().resize(64, 64, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const px: [number, number, number][] = [];
  for (let i = 0; i < data.length; i += info.channels) px.push([data[i]!, data[i + 1]!, data[i + 2]!]);
  const lum = (p: number[]) => 0.2126 * p[0]! + 0.7152 * p[1]! + 0.0722 * p[2]!;
  const sorted = [...px].sort((a, b) => lum(a) - lum(b));
  const k = 5;
  let cent = Array.from({ length: k }, (_, j) => [...sorted[Math.floor(((j + 0.5) / k) * sorted.length)]!]);
  let counts = new Array(k).fill(0);
  for (let it = 0; it < 15; it++) {
    const sums = cent.map(() => [0, 0, 0]);
    counts = new Array(k).fill(0);
    for (const p of px) {
      let best = 0, bd = Infinity;
      cent.forEach((c, j) => {
        const d = (p[0] - c[0]!) ** 2 + (p[1] - c[1]!) ** 2 + (p[2] - c[2]!) ** 2;
        if (d < bd) { bd = d; best = j; }
      });
      sums[best]![0]! += p[0]; sums[best]![1]! += p[1]; sums[best]![2]! += p[2]; counts[best]++;
    }
    cent = sums.map((sm, j) => (counts[j] ? sm.map((v) => v / counts[j]) : cent[j]!));
  }
  const top = cent[counts.indexOf(Math.max(...counts))]!;
  return `#${hex(top[0]!)}${hex(top[1]!)}${hex(top[2]!)}`;
}

async function lqipAndDominant(img: sharp.Sharp) {
  const lq = await img.clone().resize({ width: 24 }).webp({ quality: 40 }).toBuffer();
  return { lqip: `data:image/webp;base64,${lq.toString('base64')}`, dominant: await dominantColor(img) };
}

async function writeLadder(raw: { data: Buffer; info: sharp.OutputInfo }, base: string, widths: readonly number[]) {
  let bytes = 0;
  const done: number[] = [];
  for (const w of widths) {
    if (w > raw.info.width) continue; // never upscale
    const img = sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: raw.info.channels } })
      .resize({ width: w, withoutEnlargement: true });
    const a = `${base}-${w}.avif`;
    const b = `${base}-${w}.webp`;
    if (force || !fs.existsSync(a)) await img.clone().avif(AVIF).toFile(a);
    if (force || !fs.existsSync(b)) await img.clone().webp(WEBP).toFile(b);
    bytes += fs.statSync(a).size + fs.statSync(b).size;
    done.push(w);
  }
  return { bytes, sizes: done };
}

// ───────────────────────────────────────── steps
async function download() {
  fs.mkdirSync(SRC, { recursive: true });
  fs.mkdirSync(VSRC, { recursive: true });
  for (const p of pick(PHOTOS)) {
    const out = path.join(SRC, `${p.slug}.jpg`);
    if (fs.existsSync(out)) continue;
    const r = await fetch(`https://images.unsplash.com/${p.cdn}?ixlib=rb-4.1.0`);
    if (!r.ok) throw new Error(`${p.slug}: HTTP ${r.status}`);
    fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
    console.log('photo', p.slug, r.headers.get('content-type'), kb(fs.statSync(out).size));
    await sleep(2100);
  }
  for (const v of pick(VIDEOS)) {
    const out = path.join(VSRC, `${v.slug}.mp4`);
    if (fs.existsSync(out)) continue;
    const r = await fetch(v.file);
    if (!r.ok) throw new Error(`${v.slug}: HTTP ${r.status}`);
    fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
    console.log('video', v.slug, kb(fs.statSync(out).size));
    await sleep(2100);
  }
}

async function photos() {
  fs.mkdirSync(OUT, { recursive: true });
  const meta = readMeta();
  for (const p of pick(PHOTOS)) {
    const src = path.join(SRC, `${p.slug}.jpg`);
    const ladder = LADDER.filter((w) => w <= 1440 || p.big);
    const top = ladder[ladder.length - 1]!;
    // decode once (EXIF-rotated, sRGB) at the largest needed width, then derive every rendition from it
    const raw = await sharp(src, { limitInputPixels: false }).rotate().resize({ width: top, withoutEnlargement: true })
      .toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const srcMeta = await sharp(src, { limitInputPixels: false }).metadata();
    const swap = (srcMeta.orientation ?? 1) >= 5;
    const base = path.join(OUT, p.slug);
    // drop renditions that are no longer in the ladder (e.g. 2048 after a budget change)
    for (const w of LADDER) if (!ladder.includes(w)) for (const ext of ['avif', 'webp']) fs.rmSync(`${base}-${w}.${ext}`, { force: true });
    const { bytes, sizes } = await writeLadder(raw, base, ladder);
    const img = sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: raw.info.channels } });
    const { lqip, dominant } = await lqipAndDominant(img);
    const maxW = sizes[sizes.length - 1]!;
    meta[p.slug] = {
      width: maxW, height: Math.round((raw.info.height * maxW) / raw.info.width),
      srcWidth: swap ? srcMeta.height! : srcMeta.width!, srcHeight: swap ? srcMeta.width! : srcMeta.height!,
      sizes, lqip, dominant, bytes,
    };
    console.log(p.slug.padEnd(28), sizes.join('/').padEnd(18), dominant, kb(bytes));
    writeMeta(meta);
  }
}

function ffprobe(file: string) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(out);
  return { width: j.streams[0].width as number, height: j.streams[0].height as number, duration: Number(j.format.duration) };
}

function blurFilter(w: number, h: number, regions: NonNullable<VideoSrc['blur']>, scale: string) {
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  const n = regions.length;
  const parts = [`[0:v]${scale},split=${n + 1}[base]${regions.map((_, i) => `[s${i}]`).join('')}`];
  let prev = 'base';
  regions.forEach((b, i) => {
    const bx = even(b.x * w), by = even(b.y * h), bw = even(b.w * w), bh = even(b.h * h);
    const lr = Math.min(10, Math.floor(Math.min(bw, bh) / 2) - 1);
    const cr = Math.min(5, Math.floor(Math.min(bw, bh) / 4) - 1);
    parts.push(`[s${i}]crop=${bw}:${bh}:${bx}:${by},boxblur=${lr}:2:${cr}:2[b${i}]`);
    const out = i === n - 1 ? 'v' : `o${i}`;
    parts.push(`[${prev}][b${i}]overlay=${bx}:${by}[${out}]`);
    prev = out;
  });
  return parts.join(';');
}

async function videos() {
  fs.mkdirSync(VOUT, { recursive: true });
  const meta = readMeta();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let current = '';
  // serve the source over a fake origin (same-origin canvas, byte-range support so the media is seekable)
  await page.route('http://poster.local/**', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname === '/') {
      return route.fulfill({ contentType: 'text/html', body: `<!doctype html><body style="margin:0;background:#000"><video id="v" muted playsinline preload="auto" src="/clip${u.search}"></video></body>` });
    }
    const buf = fs.readFileSync(current);
    const m = /bytes=(\d+)-(\d*)/.exec(req.headers()['range'] ?? '');
    if (m) {
      const start = Number(m[1]);
      const end = m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1;
      return route.fulfill({ status: 206, headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${buf.length}` }, body: buf.subarray(start, end + 1) });
    }
    return route.fulfill({ status: 200, headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' }, body: buf });
  });
  for (const v of pick(VIDEOS)) {
    const src = path.join(VSRC, `${v.slug}.mp4`);
    const out = path.join(VOUT, `${v.slug}.mp4`);
    const probe = ffprobe(src);
    const portrait = probe.height > probe.width;
    const scale = portrait ? 'scale=720:-2:flags=lanczos' : 'scale=-2:720:flags=lanczos';
    const outW = portrait ? 720 : Math.round((probe.width * 720) / probe.height / 2) * 2;
    const outH = portrait ? Math.round((probe.height * 720) / probe.width / 2) * 2 : 720;
    let crf = meta[v.slug]?.crf ?? 24;
    if (force || !fs.existsSync(out)) {
      for (crf = 24; crf <= 36; crf += 2) {
        const filter = v.blur ? ['-filter_complex', blurFilter(outW, outH, v.blur, scale), '-map', '[v]'] : ['-vf', scale];
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(v.start), '-i', src, '-t', String(v.duration), '-an', ...filter,
          '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', String(crf),
          '-maxrate', '3M', '-bufsize', '6M', '-movflags', '+faststart', out]);
        if (fs.statSync(out).size <= VIDEO_TARGET_BYTES) break;
      }
    }
    const size = fs.statSync(out).size;
    if (size > VIDEO_MAX_BYTES) throw new Error(`${v.slug}: ${kb(size)} exceeds 3 MB`);
    const clip = ffprobe(out);

    // poster: first meaningful frame of the trimmed window, captured from the full-resolution source in Chromium
    current = src;
    await page.goto(`http://poster.local/?v=${v.slug}`);
    let t = v.start + 0.04;
    let png: Buffer | null = null;
    for (let i = 0; i < 12; i++) {
      const dataUrl = await page.evaluate(async (time: number) => {
        const el = document.getElementById('v') as HTMLVideoElement;
        if (el.readyState < 1) await new Promise((r) => el.addEventListener('loadedmetadata', r, { once: true }));
        // wait for the seek AND for the seeked frame to be presented, or drawImage can paint the previous frame
        const presented = new Promise<void>((r) => {
          if ('requestVideoFrameCallback' in el) el.requestVideoFrameCallback(() => r());
          setTimeout(r, 1500);
        });
        const seeked = new Promise((r) => el.addEventListener('seeked', r, { once: true }));
        el.currentTime = time;
        await seeked;
        await presented;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (Math.abs(el.currentTime - time) > 0.1) throw new Error(`seek to ${time} landed at ${el.currentTime}`);
        const c = document.createElement('canvas');
        c.width = el.videoWidth; c.height = el.videoHeight;
        c.getContext('2d')!.drawImage(el, 0, 0);
        return c.toDataURL('image/png');
      }, t);
      png = Buffer.from(dataUrl.split(',')[1]!, 'base64');
      const st = await sharp(png).stats();
      const luma = 0.2126 * st.channels[0]!.mean + 0.7152 * st.channels[1]!.mean + 0.0722 * st.channels[2]!.mean;
      const spread = (st.channels[0]!.stdev + st.channels[1]!.stdev + st.channels[2]!.stdev) / 3;
      if (luma > 16 && spread > 6) break; // not a black / blank / fade frame
      t += 0.25;
    }
    let poster = sharp(png!);
    if (v.blur) {
      const m = await poster.metadata();
      const patches = [];
      for (const b of v.blur) {
        const r = { left: Math.round(b.x * m.width!), top: Math.round(b.y * m.height!), width: Math.round(b.w * m.width!), height: Math.round(b.h * m.height!) };
        patches.push({ input: await sharp(png!).extract(r).blur(Math.max(4, Math.min(r.width, r.height) / 4)).toBuffer(), left: r.left, top: r.top });
      }
      png = await sharp(png!).composite(patches).png().toBuffer();
      poster = sharp(png);
    }
    const pm = await poster.metadata();
    const raw = await poster.toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const pbase = path.join(VOUT, `${v.slug}-poster`);
    const { bytes: pbytes, sizes: psizes } = await writeLadder(raw, pbase, POSTER_LADDER);
    const { lqip, dominant } = await lqipAndDominant(sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: raw.info.channels } }));
    meta[v.slug] = {
      width: clip.width, height: clip.height, srcWidth: probe.width, srcHeight: probe.height, sizes: [], lqip, dominant,
      bytes: size + pbytes, durationSec: Math.round(clip.duration * 100) / 100, posterSizes: psizes,
      posterFrameSec: Math.round((t - v.start) * 100) / 100, crf,
    };
    console.log(v.slug.padEnd(22), `${clip.width}x${clip.height}`, `${clip.duration.toFixed(2)}s`, `crf ${crf}`, kb(size), 'poster', psizes.join('/'), `${pm.width}x${pm.height}`, kb(pbytes));
    writeMeta(meta);
  }
  await browser.close();
}

function q(s: string) {
  return JSON.stringify(s);
}

function manifest() {
  const meta = readMeta();
  const need = (slug: string, step: string) => {
    const m = meta[slug];
    if (!m) throw new Error(`no meta for ${slug}; run --step=${step}`);
    return m;
  };
  const credit = (author: string, authorUrl: string, sourceUrl: string, license: string) => `    credit: {
      author: ${q(author)},
      authorUrl: ${q(authorUrl)},
      sourceUrl: ${q(sourceUrl)},
      license: ${q(license)},
    },`;
  const photoEntries = PHOTOS.map((p) => {
    const m = need(p.slug, 'photos');
    return `  {
    id: ${q(p.slug)},
    kind: 'photo',
    group: ${q(p.group)},
    alt: ${q(p.alt)},
    tags: [${p.tags.map(q).join(', ')}],
    orientation: ${q(orientation(m.width, m.height))},
    aspect: ${(m.width / m.height).toFixed(4)},
    width: ${m.width},
    height: ${m.height},
    sizes: [${m.sizes.join(', ')}],
    src: ${q(`/media/${p.slug}`)},
    lqip: ${q(m.lqip)},
    dominant: ${q(m.dominant)},
${credit(p.author, `https://unsplash.com/@${p.username}`, `https://unsplash.com/photos/${p.id}`, 'Unsplash License')}
  },`;
  });
  const videoEntries = VIDEOS.map((v) => {
    const m = need(v.slug, 'videos');
    return `  {
    id: ${q(v.slug)},
    kind: 'video',
    alt: ${q(v.alt)},
    tags: [${v.tags.map(q).join(', ')}],
    orientation: ${q(orientation(m.width, m.height))},
    aspect: ${(m.width / m.height).toFixed(4)},
    width: ${m.width},
    height: ${m.height},
    sizes: [${(m.posterSizes ?? []).join(', ')}],
    src: ${q(`/media/video/${v.slug}.mp4`)},
    poster: ${q(`/media/video/${v.slug}-poster`)},
    durationSec: ${m.durationSec},
    lqip: ${q(m.lqip)},
    dominant: ${q(m.dominant)},
${credit(v.author, v.authorUrl, v.page, 'Pexels License')}
  },`;
  });
  const ids = [...PHOTOS.map((p) => p.slug), ...VIDEOS.map((v) => v.slug)];
  const text = [
    '// Generated by research/media.ts (--step=manifest). Do not edit by hand; change the data there and re-run.',
    '// Photos: Unsplash License. Videos: Pexels License. Full credits: docs/IMAGE_CREDITS.md.',
    '//',
    '// Photo files: `${src}-${w}.avif` and `${src}-${w}.webp` for every w in `sizes` (ascending, never upscaled).',
    '// Video files: `src` (H.264 MP4, no audio, 8 s, 720p); poster frames `${poster}-${w}.avif|.webp` for w in `sizes`.',
    '// `width`/`height`: largest photo rendition, or the clip itself (the poster has the same aspect).',
    '// Paths are absolute from the Vite public root (no `base` is configured).',
    '',
    "export type MediaKind = 'photo' | 'video';",
    "export type MediaOrientation = 'portrait' | 'landscape' | 'square';",
    "export type MediaLicense = 'Unsplash License' | 'Pexels License';",
    "export type MediaFormat = 'avif' | 'webp';",
    "export type PhotoGroup = 'dish' | 'ingredient' | 'kitchen' | 'place' | 'interior' | 'texture';",
    '',
    'export type MediaId =',
    ...ids.map((id, i) => `  | ${q(id)}${i === ids.length - 1 ? ';' : ''}`),
    '',
    'export interface MediaCredit {',
    '  author: string;',
    '  authorUrl: string;',
    '  sourceUrl: string;',
    '  license: MediaLicense;',
    '}',
    '',
    'interface MediaBase {',
    '  /** stable slug, also the file stem */',
    '  id: MediaId;',
    '  kind: MediaKind;',
    '  /** concrete description for alt / aria-label */',
    '  alt: string;',
    '  tags: string[];',
    '  orientation: MediaOrientation;',
    '  /** width / height */',
    '  aspect: number;',
    '  width: number;',
    '  height: number;',
    '  /** widths available: photo renditions, or poster renditions for a video */',
    '  sizes: number[];',
    '  /** ~24 px wide WebP as a data URI, for blur-up placeholders */',
    '  lqip: string;',
    '  /** dominant colour, #rrggbb */',
    '  dominant: string;',
    '  credit: MediaCredit;',
    '}',
    '',
    'export interface PhotoMedia extends MediaBase {',
    "  kind: 'photo';",
    '  group: PhotoGroup;',
    '  /** path stem: `${src}-${w}.${format}` */',
    '  src: string;',
    '}',
    '',
    'export interface VideoMedia extends MediaBase {',
    "  kind: 'video';",
    '  /** MP4 path */',
    '  src: string;',
    '  /** poster path stem: `${poster}-${w}.${format}` */',
    '  poster: string;',
    '  durationSec: number;',
    '}',
    '',
    'export type MediaItem = PhotoMedia | VideoMedia;',
    '',
    "export const MEDIA_FORMATS: readonly MediaFormat[] = ['avif', 'webp'];",
    '',
    'export const MEDIA: MediaItem[] = [',
    ...photoEntries,
    ...videoEntries,
    '];',
    '',
    'const BY_ID = new Map<string, MediaItem>(MEDIA.map((m) => [m.id, m]));',
    '',
    '/** Look up a media item by id; typed ids always resolve. */',
    'export function mediaById(id: MediaId): MediaItem;',
    'export function mediaById(id: string): MediaItem | undefined;',
    'export function mediaById(id: string): MediaItem | undefined {',
    '  return BY_ID.get(id);',
    '}',
    '',
  ].join('\n');
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, text);
  console.log('wrote', path.relative(ROOT, MANIFEST), PHOTOS.length, 'photos', VIDEOS.length, 'videos');
}

function credits() {
  const md = (s: string) => s.replace(/\|/g, '\\|');
  const rows = [
    ...PHOTOS.map((p) => `| \`${p.slug}\` | ${md(p.alt)}${p.location ? ` (${p.location})` : ''} | [${md(p.author)}](https://unsplash.com/@${p.username}) | https://unsplash.com/photos/${p.id} | Unsplash License | ${p.downloaded ?? DOWNLOADED} |`),
    ...VIDEOS.map((v) => `| \`video/${v.slug}\` | ${md(v.alt)}. Trimmed to ${v.duration} s from ${v.start} s, 720p, audio removed${v.blur ? `; blurred: ${v.blur.map((b) => b.why).join(', ')}` : ''} | [${md(v.author)}](${v.authorUrl}) | ${v.page} | Pexels License | ${DOWNLOADED} |`),
  ];
  const text = `# Image and video credits

Every photo and video under \`frontend/public/media/\` comes from Unsplash or Pexels. Neither license requires
attribution; we credit every author anyway. The machine-readable copy of this table is
\`frontend/src/fx/media/manifest.ts\` (field \`credit\`). Both files are generated by \`research/media.ts\`;
edit the data there and re-run instead of editing this file.

## Licenses (read on ${DOWNLOADED})

**Unsplash License** (https://unsplash.com/license). All images can be downloaded and used for free, for
commercial and non-commercial purposes, with no permission needed. Attribution is not required but is
appreciated. Not allowed: selling images without significant modification, and compiling Unsplash images to
replicate a similar or competing service. Unsplash+ images use a different license; none are used here (every
file comes from \`images.unsplash.com\`, none from \`plus.unsplash.com\`).

**Pexels License** (https://www.pexels.com/license/). All photos and videos on Pexels are free to use and may be
modified. Attribution is not required. Not allowed: selling unaltered copies (posters, prints, physical
products); redistributing or selling them on other stock or wallpaper platforms; using them as part of a
trademark, design mark, trade name, business name or service mark; showing identifiable people in a bad light
or in an offensive way; implying endorsement by people or brands shown in the imagery.

## Selection rules (SafePlate Boston)

- Sources: Unsplash and Pexels only, original files from the official CDNs (\`images.unsplash.com\` raw URL,
  \`videos.pexels.com\` file URL), downloaded one at a time at least 2 s apart. Originals stay in
  \`research/media-src/\` (gitignored); only converted files are committed.
- No identifiable faces at all, because the app shows food-safety judgments next to photos. Hands are fine.
- No logos, brand names, readable shop signage, packaging brands, visible trademarks or identifiable real
  restaurants. Where a clip was otherwise suitable, a small region was blurred and the table says so.
- Media are illustrative only and are never shown as a photo of a specific inspected restaurant.
- Conversion: AVIF (q50) and WebP (q72) at 480/960/1440 px wide, plus 2048 px for the full-bleed landscape
  images (${PHOTOS.filter((p) => p.big).map((p) => `\`${p.slug}\``).join(', ')}); never upscaled.
  Videos are H.264 MP4, at most 8 s, 720p, no audio, each under 3 MB, with
  poster frames (AVIF/WebP) captured in headless Chromium.

## Files

| File slug | Description | Author | Source | License | Downloaded |
|---|---|---|---|---|---|
${rows.join('\n')}
`;
  fs.writeFileSync(CREDITS, text);
  console.log('wrote', path.relative(ROOT, CREDITS), rows.length, 'rows');
}

function report() {
  let total = 0;
  let count = 0;
  const walk = (d: string) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else { total += fs.statSync(p).size; count++; }
    }
  };
  walk(OUT);
  const vids = fs.readdirSync(VOUT).filter((f) => f.endsWith('.mp4')).reduce((s, f) => s + fs.statSync(path.join(VOUT, f)).size, 0);
  console.log(`frontend/public/media: ${count} files, ${(total / 1024 / 1024).toFixed(2)} MB (videos ${(vids / 1024 / 1024).toFixed(2)} MB)`);
}

const step = args.step ?? 'all';
if (step === 'download') await download();
if (step === 'photos' || step === 'all') await photos();
if (step === 'videos' || step === 'all') await videos();
if (step === 'manifest' || step === 'all') manifest();
if (step === 'credits' || step === 'all') credits();
if (step === 'report' || step === 'all') report();
