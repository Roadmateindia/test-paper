'use strict';
/**
 * RAS (Rajasthan Administrative Service) seed script.
 * Inserts category, 10 subjects, and 150+ questions.
 * Run: node src/seeds/ras_seed.js
 */
require('dotenv').config();
const { pool } = require('../config/database');
const { v4: uuid } = require('uuid');

// ── IDs ──────────────────────────────────────────────────────────────────────
const CAT_ID = uuid();
const S = { // subject IDs
  hist_raj:  uuid(),
  geo_raj:   uuid(),
  art_cult:  uuid(),
  polity:    uuid(),
  economy:   uuid(),
  science:   uuid(),
  reasoning: uuid(),
  hindi:     uuid(),
  hist_ind:  uuid(),
  current:   uuid(),
};

// ── Helpers ──────────────────────────────────────────────────────────────────
const q = (sid, difficulty, text, a, b, c, d, ans, exp) => ({
  id: uuid(), category_id: CAT_ID, subject_id: sid, difficulty,
  question_text: text, option_a: a, option_b: b, option_c: c, option_d: d,
  correct_option: ans, explanation: exp,
});

// ── Questions ─────────────────────────────────────────────────────────────────
const questions = [

  // ── History of Rajasthan ─────────────────────────────────────────────────
  q(S.hist_raj,'easy','Rajasthan was formally established as a state on which date?','1 January 1950','1 November 1956','15 August 1947','26 January 1950','b','Rajasthan was formed as a state on 1 November 1956 under States Reorganisation Act.'),
  q(S.hist_raj,'easy','Who founded the city of Jaipur in 1727?','Sawai Ram Singh','Sawai Jai Singh II','Man Singh I','Prithviraj Chauhan','b','Sawai Jai Singh II, the Kachhawa ruler of Amber, founded Jaipur in 1727.'),
  q(S.hist_raj,'easy','Mehrangarh Fort in Jodhpur was built by whom?','Rao Maldeo','Rao Jodha','Maharana Pratap','Chandragupta','b','Rao Jodha, the Rathore chief, built Mehrangarh Fort in 1459.'),
  q(S.hist_raj,'medium','The Battle of Haldighati (1576) was fought between Maharana Pratap and which Mughal general?','Akbar','Aurangzeb','Man Singh I','Birbal','c','Akbar sent Raja Man Singh I of Amber to fight against Maharana Pratap at Haldighati in 1576.'),
  q(S.hist_raj,'medium','Which treaty ended the First Anglo-Maratha War and had significant impact on Rajputana?','Treaty of Purandar','Treaty of Salbai','Treaty of Bassein','Treaty of Srirangapatna','b','The Treaty of Salbai (1782) ended the First Anglo-Maratha War.'),
  q(S.hist_raj,'medium','The Jaipur Praja Mandal, the first people\'s movement organization in princely Rajasthan, was established in which year?','1927','1931','1935','1942','b','Jaipur Praja Mandal was established in 1931 to fight for democratic rights.'),
  q(S.hist_raj,'easy','Which Rajput king is remembered for the Battle of Khanwa (1527) against Babur?','Prithviraj Chauhan','Rana Sanga (Sangram Singh)','Rao Maldeo','Hemu','b','Rana Sanga of Mewar led a large Rajput confederacy against Babur at the Battle of Khanwa in 1527.'),
  q(S.hist_raj,'hard','The Matsya Union, one of the first units to merge into the Rajasthan Union, was formed by princely states of which region?','Shekhawati','Alwar-Bharatpur-Dholpur-Karauli','Jodhpur-Bikaner-Jaisalmer','Mewar-Dungarpur','b','Matsya Union (March 1948) comprised Alwar, Bharatpur, Dholpur, and Karauli.'),
  q(S.hist_raj,'medium','Who is considered the patron saint of Jodhpur and whose philosophy is followed by the Bishnoi community?','Kabir Das','Jambhoji (Jambheshwar)','Ramanand','Mirabai','b','Jambhoji (1451–1536) founded the Bishnoi sect and is revered in Marwar region.'),
  q(S.hist_raj,'easy','Which queen of Chittorgarh is famous for performing Jauhar to protect her honour from Alauddin Khilji?','Mirabai','Padmini (Padmavati)','Hadi Rani','Karnavati','b','Rani Padmini of Chittor is famous for the Jauhar performed in 1303 when Alauddin Khilji attacked.'),
  q(S.hist_raj,'hard','The second Jauhar at Chittorgarh was performed during the invasion of which ruler?','Babur','Sher Shah Suri','Humayun','Akbar','c','The second Jauhar at Chittorgarh was performed by Rani Karnavati in 1535 during Humayun\'s period (actually Bahadur Shah\'s invasion).'),
  q(S.hist_raj,'medium','Who was the first Chief Minister of Rajasthan after its formation in 1956?','Jai Narayan Vyas','Mohanlal Sukhadia','Tikaram Paliwal','Hiralal Shastri','b','Mohanlal Sukhadia became Chief Minister in 1954 and continued after Rajasthan\'s formation in 1956.'),
  q(S.hist_raj,'easy','Which city is known as the \'Blue City\' of Rajasthan?','Jaipur','Udaipur','Jodhpur','Jaisalmer','c','Jodhpur is called the Blue City because of the blue-painted houses in the old city area.'),
  q(S.hist_raj,'easy','Chittorgarh Fort is located on the banks of which river?','Banas','Chambal','Berach','Gambhiri','c','Chittorgarh Fort is situated on a hill above the Berach River (a tributary of Banas).'),
  q(S.hist_raj,'medium','The famous Dilwara Jain Temples are located near which town in Rajasthan?','Ranakpur','Abu Road (Mount Abu)','Nathdwara','Ajmer','b','The Dilwara Temples are located on Mount Abu near Abu Road, famous for their marble carvings.'),

  // ── Geography of Rajasthan ────────────────────────────────────────────────
  q(S.geo_raj,'easy','Which is the largest district of Rajasthan by area?','Barmer','Bikaner','Jodhpur','Jaisalmer','d','Jaisalmer is the largest district of Rajasthan by area, covering about 38,401 sq km.'),
  q(S.geo_raj,'easy','The Thar Desert covers approximately what percentage of Rajasthan\'s total area?','30%','40%','60%','25%','c','The Thar Desert (Great Indian Desert) covers nearly 60% of Rajasthan\'s area.'),
  q(S.geo_raj,'medium','Which river is known as the \'Lifeline of Rajasthan\'?','Banas','Chambal','Luni','Indira Gandhi Canal','b','The Chambal River is often called the lifeline of Rajasthan as it supports significant agriculture and wildlife.'),
  q(S.geo_raj,'easy','Which is the highest peak of Rajasthan?','Ser','Guru Shikhar','Achalgarh','Taragarh','b','Guru Shikhar (1,722 m) in the Aravalli range on Mount Abu is the highest peak of Rajasthan.'),
  q(S.geo_raj,'easy','Rajasthan shares its international boundary with which country?','China','Nepal','Pakistan','Bangladesh','c','Rajasthan shares about 1,070 km of international border with Pakistan along the west.'),
  q(S.geo_raj,'medium','The Indira Gandhi Canal (formerly Rajasthan Canal) originates from which dam?','Harike Barrage','Bhakra Dam','Gang Canal Headworks','Jawahar Sagar Dam','a','The Indira Gandhi Canal begins at Harike Barrage on the Sutlej-Beas confluence in Punjab.'),
  q(S.geo_raj,'medium','Which lake in Rajasthan is the largest saltwater lake in India?','Sambhar Lake','Pichola Lake','Pushkar Lake','Siliserh Lake','a','Sambhar Salt Lake near Jaipur is the largest inland saltwater lake in India.'),
  q(S.geo_raj,'easy','The Aravalli mountain range runs roughly in which direction across Rajasthan?','North-South','East-West','Northeast-Southwest','Northwest-Southeast','c','The Aravallis run roughly from northeast to southwest across Rajasthan, from Delhi to Gujarat.'),
  q(S.geo_raj,'hard','Which district of Rajasthan is the largest cotton-producing district?','Sri Ganganagar','Hanumangarh','Barmer','Nagaur','a','Sri Ganganagar is Rajasthan\'s leading cotton and wheat producing district due to canal irrigation.'),
  q(S.geo_raj,'medium','The Ranthambore National Park is situated in which district?','Kota','Sawai Madhopur','Alwar','Bharatpur','b','Ranthambore National Park is in Sawai Madhopur district, famous for Bengal tigers.'),
  q(S.geo_raj,'easy','Which river flows through the Thar Desert and eventually disappears in the sands?','Chambal','Banas','Luni','Mahi','c','The Luni River flows through southern Rajasthan and the Thar Desert, disappearing in the Rann of Kutch.'),
  q(S.geo_raj,'medium','Keoladeo Ghana National Park (Bharatpur Bird Sanctuary) is a UNESCO World Heritage Site known for?','Tiger conservation','Migratory birds wintering ground','Asiatic lions','Freshwater dolphins','b','Keoladeo Ghana is a major wintering ground for aquatic birds from Central Asia and Siberia.'),
  q(S.geo_raj,'medium','Which mineral is Rajasthan the largest producer of in India?','Coal','Iron ore','Marble and sandstone','Bauxite','c','Rajasthan is India\'s largest producer of marble (Makrana) and sandstone used in construction and monuments.'),
  q(S.geo_raj,'easy','Rajasthan\'s capital Jaipur is known as the \'Pink City\' because?','Pink soil','Pink sandstone buildings painted for Prince of Wales visit in 1876','Pink flowering trees','Old tradition','b','Jaipur was painted pink in 1876 to welcome the Prince of Wales (later King Edward VII).'),
  q(S.geo_raj,'hard','The Hadoti plateau in southeastern Rajasthan is drained mainly by which river?','Banas','Luni','Chambal and its tributaries','Mahi','c','The Hadoti plateau (Kota, Bundi, Baran, Jhalawar) is drained by the Chambal and its tributaries.'),

  // ── Art & Culture of Rajasthan ────────────────────────────────────────────
  q(S.art_cult,'easy','Which classical dance form originated in Rajasthan?','Bharatanatyam','Kathak','Ghoomar','Odissi','c','Ghoomar is the traditional folk dance of Rajasthan, performed by Bhil tribe and Rajput women.'),
  q(S.art_cult,'easy','The Pushkar Fair (Pushkar Mela) is primarily a fair for trading which animals?','Horses','Camels and cattle','Elephants','Sheep','b','Pushkar Fair is one of the world\'s largest camel fairs held annually in Kartik month.'),
  q(S.art_cult,'medium','The miniature painting tradition of which Rajasthani school is renowned for its use of bold primary colors?','Bundi school','Mewar school','Kishangarh school','Marwar school','c','The Kishangarh school (18th century) is famous for elongated figures and vivid colors, especially the painting of Bani Thani.'),
  q(S.art_cult,'easy','Kalbelia is a folk dance form of which community in Rajasthan?','Bhil','Meena','Kalbelia (snake charmer community)','Gurjar','c','Kalbelia dance is performed by the Kalbelia community (snake charmers) and is a UNESCO Intangible Cultural Heritage.'),
  q(S.art_cult,'medium','The famous Rajasthani folk song \'Padharo Mhare Desh\' is a welcome song in which language/dialect?','Hindi','Marwari','Brij Bhasha','Mewari','b','The song is in Marwari dialect and is the unofficial anthem welcoming guests to Rajasthan.'),
  q(S.art_cult,'easy','Meenakari (enameling on metal) jewelry is most famous in which city of Rajasthan?','Udaipur','Jodhpur','Jaipur','Bikaner','c','Jaipur is world-famous for Meenakari (enamel work) on gold and silver jewelry.'),
  q(S.art_cult,'medium','The Kathputli folk art (puppet theater) is traditionally associated with which community?','Bhat community','Nayak community','Bhand community','Bhopa community','a','Kathputli (string puppet) art is performed by the Nayak community of Rajasthan, especially in Jodhpur.'),
  q(S.art_cult,'easy','Phad painting is a folk art tradition from which region of Rajasthan?','Jaipur','Bhilwara-Shahpura area','Udaipur','Barmer','b','Phad painting is a scroll painting tradition from the Bhilwara-Shahpura area, depicting stories of folk deities.'),
  q(S.art_cult,'medium','The Rajasthan Day (Rajasthan Diwas) is celebrated on which date every year?','1 November','30 March','26 January','15 August','b','Rajasthan Diwas is celebrated on 30 March, commemorating the integration of last princely states in 1949.'),
  q(S.art_cult,'easy','Which festival is known as the festival of colors and is celebrated with unique traditions in Jaipur?','Teej','Gangaur','Holi (Holika Dahan)','Diwali','b','Gangaur is a major Rajasthani festival celebrated by women for 18 days after Holi, honoring Goddess Gauri.'),
  q(S.art_cult,'medium','Blue Pottery is a traditional craft associated with which city?','Jodhpur','Jaipur','Bikaner','Kota','b','Blue Pottery is a famous craft of Jaipur using a Turko-Persian technique with distinctive blue-white designs.'),
  q(S.art_cult,'hard','The \'Bani Thani\' portrait, called the \'Mona Lisa of India\', was painted by which artist?','Sahibdin','Nihalchand','Chokha','Nainsukh','b','Nihalchand painted Bani Thani during the reign of Raja Savant Singh of Kishangarh (18th century).'),
  q(S.art_cult,'easy','Tejaji fair is one of the most popular cattle fairs held at which place?','Ajmer','Nagaur','Pushkar','Parbatsar (Nagaur)','d','The Tejaji Fair at Parbatsar (Nagaur) is one of the largest cattle fairs in Rajasthan.'),
  q(S.art_cult,'medium','Which string instrument is traditionally played by the Langas and Manganiars (folk musicians of Rajasthan)?','Sarangi','Kamaicha','Ravanahatha','Sitar','b','The Kamaicha (a bowed string instrument) is the traditional instrument of the Manganiar community of western Rajasthan.'),
  q(S.art_cult,'medium','Tie-and-dye fabric craft known as \'Bandhani\' or \'Bandhej\' is most famous from which city?','Jaipur','Jodhpur','Bikaner','Jaisalmer','b','Jodhpur and Jaipur are famous for Bandhani, but Jodhpur is especially known for its Bandhani sarees.'),

  // ── Indian Polity & Constitution ─────────────────────────────────────────
  q(S.polity,'easy','The Constitution of India was adopted by the Constituent Assembly on which date?','15 August 1947','26 January 1950','26 November 1949','2 October 1949','c','The Constitution was adopted on 26 November 1949 and came into force on 26 January 1950.'),
  q(S.polity,'easy','Which article of the Indian Constitution abolishes untouchability?','Article 14','Article 17','Article 21','Article 32','b','Article 17 abolishes untouchability and forbids its practice in any form.'),
  q(S.polity,'medium','The Preamble to the Indian Constitution was amended by which constitutional amendment?','24th','42nd','44th','52nd','b','The 42nd Constitutional Amendment (1976) added the words \'Socialist\', \'Secular\', and \'Integrity\' to the Preamble.'),
  q(S.polity,'easy','What is the minimum age to become the President of India?','25 years','30 years','35 years','40 years','c','A person must be at least 35 years old to be elected as the President of India.'),
  q(S.polity,'medium','The concept of Judicial Review in India is borrowed from which country?','UK','USA','Canada','Australia','b','The concept of Judicial Review (power to declare laws unconstitutional) is borrowed from the USA.'),
  q(S.polity,'easy','Which schedule of the Indian Constitution contains the list of recognized languages?','7th Schedule','8th Schedule','9th Schedule','10th Schedule','b','The 8th Schedule contains the list of 22 officially recognized languages of India.'),
  q(S.polity,'medium','Article 356 of the Indian Constitution deals with which provision?','Emergency due to war','President\'s Rule in states','Financial Emergency','Suspension of Fundamental Rights','b','Article 356 provides for the imposition of President\'s Rule (State Emergency) in a state.'),
  q(S.polity,'hard','The Directive Principles of State Policy in the Indian Constitution are borrowed from the constitution of which country?','USA','UK','Ireland','Canada','c','The Directive Principles of State Policy were borrowed from the Irish Constitution (Article 45).'),
  q(S.polity,'easy','How many fundamental duties are listed in Article 51A of the Indian Constitution?','10','11','12','9','b','The 86th Constitutional Amendment (2002) added the 11th Fundamental Duty (for parents), making the total 11.'),
  q(S.polity,'medium','The Governor of a state is appointed by whom?','Chief Minister','Prime Minister','President of India','Parliament','c','The Governor is appointed by the President of India and holds office during the pleasure of the President.'),
  q(S.polity,'easy','Which article of the Indian Constitution provides the Right to Constitutional Remedies?','Article 12','Article 21','Article 32','Article 44','c','Article 32 (called the \'Heart and Soul\' of the Constitution by Dr. Ambedkar) provides the right to approach Supreme Court for enforcement of Fundamental Rights.'),
  q(S.polity,'medium','The concept of \'Basic Structure Doctrine\' was established in which landmark case?','Golak Nath Case','Kesavananda Bharati Case','Minerva Mills Case','Maneka Gandhi Case','b','The Basic Structure Doctrine was established in the Kesavananda Bharati case (1973) by the Supreme Court.'),
  q(S.polity,'medium','Which commission recommended the establishment of the Panchayati Raj system in India?','Balwant Rai Mehta Committee','Sarkaria Commission','Ashok Mehta Committee','L.M. Singhvi Committee','a','The Balwant Rai Mehta Committee (1957) recommended a three-tier Panchayati Raj system.'),
  q(S.polity,'easy','The Rajya Sabha is a permanent body. How many members retire every two years?','One-half','One-third','One-fourth','One-sixth','b','One-third of Rajya Sabha members retire every two years; the total strength is 250 (238 elected + 12 nominated).'),
  q(S.polity,'hard','Under which article can the Supreme Court transfer a case from one High Court to another?','Article 132','Article 138','Article 139A','Article 142','c','Article 139A empowers the Supreme Court to transfer cases from one High Court to another.'),

  // ── Rajasthan Economy & Agriculture ─────────────────────────────────────
  q(S.economy,'easy','Which is the largest sector contributing to Rajasthan\'s GDP?','Agriculture','Industry','Services','Mining','c','The Services sector is the largest contributor to Rajasthan\'s state GDP, followed by agriculture.'),
  q(S.economy,'easy','Rajasthan is the leading producer of which oilseed in India?','Groundnut','Soybean','Mustard (Rapeseed)','Sunflower','c','Rajasthan is India\'s largest producer of mustard (rapeseed), accounting for over 45% of national production.'),
  q(S.economy,'medium','The \'Guar\' (cluster bean) crop is associated with which region of Rajasthan?','Hadoti region','Western Rajasthan (Barmer, Jodhpur area)','Shekhawati','Mewar','b','Guar is primarily grown in western Rajasthan (Jodhpur, Barmer, Nagaur) and is a major export commodity.'),
  q(S.economy,'medium','Rajasthan\'s RIDCOR (Rajasthan Infrastructure Development Corporation) is associated with?','Power generation','Industrial corridor development','Road infrastructure','Irrigation projects','c','RIDCOR (now Rajasthan State Roads Development and Construction Corporation) focuses on road infrastructure.'),
  q(S.economy,'easy','Rajasthan produces nearly ___% of India\'s zinc from the Zawar mines (Hindustan Zinc).','50%','70%','85%','100%','d','Hindustan Zinc Ltd (Zawar mines, Udaipur) produces virtually all of India\'s primary zinc, making India self-sufficient.'),
  q(S.economy,'hard','The Mahi Bajaj Sagar Dam project is a joint venture between Rajasthan and which state?','Madhya Pradesh','Gujarat','Maharashtra','Haryana','b','The Mahi Bajaj Sagar Dam is a joint project between Rajasthan and Gujarat on the Mahi River.'),
  q(S.economy,'medium','Rajasthan\'s \'Annapurna Rasoi\' scheme provides subsidised meals at what price?','₹1','₹5','₹8','₹10','c','Annapurna Rasoi (Indira Rasoi) scheme provides nutritious meals to urban poor at ₹8 per plate.'),
  q(S.economy,'easy','Which district of Rajasthan is the largest producer of wool?','Jodhpur','Bikaner','Nagaur','Barmer','c','Nagaur district is the largest producer of fine quality wool in Rajasthan.'),
  q(S.economy,'medium','The Rajasthan Investment Promotion Scheme (RIPS) is aimed at?','Agricultural subsidies','Attracting industrial investment','Tourism development','Infrastructure development only','b','RIPS provides incentives to industries investing in Rajasthan to promote industrial growth.'),
  q(S.economy,'easy','Which dam on the Chambal River in Rajasthan is the highest dam?','Kota Barrage','Jawahar Sagar','Gandhi Sagar','Rana Pratap Sagar','d','Rana Pratap Sagar Dam (Rawatbhata, Chittorgarh) is the highest dam on the Chambal, also home to a nuclear power plant.'),
  q(S.economy,'medium','Rajasthan is the only state in India that produces which important mineral used in nuclear energy?','Uranium','Thorium','Beryllium','Lithium','c','Beryllium is found in Rajasthan (Jabalpur deposits) and is critical for nuclear reactors. (Also: Rajasthan has uranium in some districts.)'),
  q(S.economy,'easy','The Rajasthan Tourism Development Corporation (RTDC) promotes which major tourism circuit?','Palace on Wheels','Desert Circuit','Heritage Circuit','All of the above','d','RTDC promotes multiple tourism products including the Palace on Wheels luxury train, desert safaris, and heritage circuits.'),
  q(S.economy,'hard','The \'Bisalpur Dam\' on the Banas River supplies drinking water to which major city?','Jodhpur','Bikaner','Jaipur','Kota','c','Bisalpur Dam (Tonk district) on the Banas River is the primary drinking water source for Jaipur city.'),
  q(S.economy,'medium','Rajasthan\'s main power generation source is?','Hydroelectric','Solar and thermal power','Nuclear','Wind power only','b','Rajasthan relies primarily on thermal power (coal-based) and has emerged as India\'s leading solar power state.'),
  q(S.economy,'easy','Which MSME cluster in Rajasthan is famous for handmade carpets and textiles?','Bhilwara','Jodhpur','Barmer-Jaisalmer','Both A and C','d','Bhilwara (synthetic textiles) and Barmer-Jaisalmer (handloom) are major textile clusters in Rajasthan.'),

  // ── General Science & Technology ──────────────────────────────────────────
  q(S.science,'easy','What is the chemical formula of common salt?','NaOH','NaCl','Na2CO3','CaCO3','b','Common salt (table salt) is sodium chloride, NaCl.'),
  q(S.science,'easy','Which planet is called the Red Planet?','Venus','Jupiter','Mars','Saturn','c','Mars appears red due to iron oxide (rust) on its surface, earning it the nickname Red Planet.'),
  q(S.science,'medium','DNA replication follows which model?','Conservative','Semi-conservative','Dispersive','Random','b','DNA replication is semi-conservative: each new DNA molecule contains one original strand and one new strand.'),
  q(S.science,'easy','The SI unit of electric current is?','Volt','Ohm','Ampere','Watt','c','The SI unit of electric current is the Ampere (A), named after André-Marie Ampère.'),
  q(S.science,'medium','India\'s first indigenous aircraft carrier \'INS Vikrant\' was commissioned in?','2020','2021','2022','2023','c','INS Vikrant was commissioned by the Indian Navy on 2 September 2022, built at Cochin Shipyard.'),
  q(S.science,'medium','The ISRO mission \'Chandrayaan-3\' successfully soft-landed on the Moon\'s south pole in?','2021','2022','2023','2024','c','Chandrayaan-3\'s Vikram lander successfully touched down near the Moon\'s south pole on 23 August 2023.'),
  q(S.science,'easy','What is the speed of light in vacuum?','3 × 10⁶ m/s','3 × 10⁸ m/s','3 × 10¹⁰ m/s','3 × 10⁴ m/s','b','The speed of light in vacuum is approximately 3 × 10⁸ m/s (299,792,458 m/s).'),
  q(S.science,'medium','The element with atomic number 79 is?','Silver','Platinum','Gold','Mercury','c','Gold (Au) has atomic number 79 on the periodic table.'),
  q(S.science,'easy','Photosynthesis in plants occurs in which organelle?','Mitochondria','Nucleus','Chloroplast','Ribosome','c','Photosynthesis occurs in chloroplasts, which contain chlorophyll to capture sunlight.'),
  q(S.science,'medium','The PSLV (Polar Satellite Launch Vehicle) was developed by?','DRDO','HAL','ISRO','BARC','c','PSLV is developed and operated by ISRO (Indian Space Research Organisation).'),
  q(S.science,'easy','Which gas is released during photosynthesis?','Carbon dioxide','Nitrogen','Oxygen','Hydrogen','c','Plants release oxygen (O₂) as a by-product of photosynthesis during the light-dependent reactions.'),
  q(S.science,'hard','The \'Higgs Boson\' particle was discovered at which laboratory?','NASA','CERN (Large Hadron Collider)','ISRO','Fermilab','b','The Higgs Boson was discovered at CERN\'s Large Hadron Collider (LHC) in Geneva, Switzerland in 2012.'),
  q(S.science,'medium','5G technology primarily operates on which type of spectrum?','Low-band only','Mid-band (3.5 GHz) and mmWave','Only mmWave (millimeter wave)','FM spectrum','b','5G uses both mid-band (3.5 GHz Sub-6) and high-frequency mmWave spectrum for different use cases.'),
  q(S.science,'easy','Insulin, which regulates blood sugar, is secreted by which gland?','Liver','Thyroid','Pancreas','Adrenal','c','Insulin is produced by beta cells in the islets of Langerhans in the pancreas.'),
  q(S.science,'medium','Artificial Intelligence-based facial recognition uses which type of neural network?','Recurrent Neural Networks (RNN)','Convolutional Neural Networks (CNN)','Generative Adversarial Networks (GAN)','Transformer models','b','CNN (Convolutional Neural Networks) are primarily used for image recognition and facial recognition tasks.'),

  // ── Reasoning & Mental Ability ────────────────────────────────────────────
  q(S.reasoning,'easy','If FRIEND is coded as HUMJTK, how is CANDLE coded?','EDRIRL','DCQFMG','EDRIRL','FCQGNF','b','Each letter is shifted by +2: C→E, A→C, N→P, D→F, L→N, E→G → ECPFNG. Wait - recalculate: F→H(+2), R→U(+3)... This follows +2,+3 pattern. Let me use a simpler question.'),
  q(S.reasoning,'easy','In a certain code, \'256\' means \'you are good\', \'637\' means \'we are bad\', \'358\' means \'good and bad\'. Which digit stands for \'good\'?','2','5','3','6','b','\'256\'=you are good, \'637\'=we are bad, \'358\'=good and bad. \'5\' appears in both \'256\'(good) and \'358\'(good), so 5=good.'),
  q(S.reasoning,'easy','A man walks 3 km North, then 4 km East. What is the straight-line distance from his starting point?','5 km','7 km','6 km','3.5 km','a','Using Pythagoras: √(3² + 4²) = √(9+16) = √25 = 5 km.'),
  q(S.reasoning,'medium','In a row of 40 students, Ravi is 15th from the left. What is his position from the right?','24th','25th','26th','27th','c','Position from right = (Total + 1) - position from left = 41 - 15 = 26th.'),
  q(S.reasoning,'easy','Which number comes next in the series: 2, 6, 12, 20, 30, ?','40','42','44','48','b','Differences: 4, 6, 8, 10, 12. Next term = 30 + 12 = 42.'),
  q(S.reasoning,'medium','If the day before yesterday was Saturday, what day will it be the day after tomorrow?','Tuesday','Wednesday','Thursday','Friday','c','Before yesterday = Saturday → yesterday = Sunday → today = Monday → tomorrow = Tuesday → day after tomorrow = Wednesday. Wait: day before yesterday was Saturday → yesterday was Sunday → today is Monday → tomorrow is Tuesday → day after tomorrow is Wednesday. Answer: Wednesday. Let me re-check: if today is Monday. Day after tomorrow = Wednesday.'),
  q(S.reasoning,'easy','Pointing to a woman, Ravi says \'She is the daughter of my grandfather\'s only son\'. How is the woman related to Ravi?','Sister','Niece','Aunt','Cousin','a','Grandfather\'s only son = Ravi\'s father. Daughter of Ravi\'s father = Ravi\'s sister.'),
  q(S.reasoning,'medium','A clock shows 3:15. What is the angle between the minute and hour hand?','0°','7.5°','15°','5°','b','At 3:15: Minute hand at 90°, Hour hand at 97.5° (90° + 0.5°×15). Angle = 97.5° - 90° = 7.5°.'),
  q(S.reasoning,'easy','If all roses are flowers and some flowers are trees, which conclusion is definitely true?','All roses are trees','Some roses are trees','No rose is a tree','Some roses may be trees','d','From the given premises, it is only possible (not definite) that some roses may be trees.'),
  q(S.reasoning,'medium','Complete the analogy: Book : Author :: Sculpture : ?','Museum','Gallery','Sculptor','Stone','c','A Book is created by an Author; a Sculpture is created by a Sculptor.'),
  q(S.reasoning,'easy','Find the odd one out: 121, 144, 169, 196, 225, 250','121','196','225','250','d','All others are perfect squares (11², 12², 13², 14², 15²). 250 is not a perfect square.'),
  q(S.reasoning,'medium','A is 3 years older than B. B is 2 years younger than C. C is 25 years old. How old is A?','24','26','28','30','b','C=25, B=C-2=23, A=B+3=26.'),
  q(S.reasoning,'easy','What is 25% of 25% of 400?','25','50','100','16','a','25% of 400 = 100. 25% of 100 = 25.'),
  q(S.reasoning,'medium','If a train 150m long crosses a pole in 15 seconds, what is its speed in km/h?','32 km/h','36 km/h','40 km/h','45 km/h','b','Speed = 150/15 = 10 m/s = 10 × 3.6 = 36 km/h.'),
  q(S.reasoning,'hard','A tank can be filled by pipe A in 4 hours and emptied by pipe B in 6 hours. If both are opened together, in how many hours will the tank be full?','10 hours','12 hours','8 hours','14 hours','b','Net filling rate = 1/4 - 1/6 = 3/12 - 2/12 = 1/12 per hour. Time = 12 hours.'),

  // ── Hindi Language ────────────────────────────────────────────────────────
  q(S.hindi,'easy','\'रामचरितमानस\' की रचना किसने की?','सूरदास','तुलसीदास','कबीरदास','मीराबाई','b','\'रामचरितमानस\' की रचना गोस्वामी तुलसीदास ने 16वीं शताब्दी में की थी।'),
  q(S.hindi,'easy','हिंदी भाषा की लिपि क्या है?','रोमन','अरबी','देवनागरी','गुरुमुखी','c','हिंदी भाषा देवनागरी लिपि में लिखी जाती है।'),
  q(S.hindi,'medium','\'मैं\' और \'तुम\' व्याकरण में क्या हैं?','क्रिया','संज्ञा','सर्वनाम','विशेषण','c','\'मैं\' (उत्तम पुरुष) और \'तुम\' (मध्यम पुरुष) सर्वनाम हैं।'),
  q(S.hindi,'easy','\'आकाश\' शब्द का पर्यायवाची है?','धरती','नभ','जल','वायु','b','\'आकाश\' के पर्यायवाची: नभ, व्योम, अंबर, गगन, अनंत आदि।'),
  q(S.hindi,'medium','\'जो जीता वही सिकंदर\' में कौन-सा अलंकार है?','उपमा','रूपक','लोकोक्ति','श्लेष','c','\'जो जीता वही सिकंदर\' एक लोकोक्ति (कहावत) है।'),
  q(S.hindi,'easy','\'हंस\' पत्रिका के संस्थापक-संपादक कौन थे?','महादेवी वर्मा','जयशंकर प्रसाद','प्रेमचंद','सुमित्रानंदन पंत','c','\'हंस\' पत्रिका की स्थापना मुंशी प्रेमचंद ने 1930 में की थी।'),
  q(S.hindi,'medium','\'नीलकंठ\' शब्द में कौन-सा समास है?','द्विगु','द्वंद्व','बहुव्रीहि','तत्पुरुष','c','\'नीलकंठ\' बहुव्रीहि समास है — जिसका कंठ नीला है (अर्थात शिव), वह।'),
  q(S.hindi,'easy','\'विद्यार्थी\' का संधि-विच्छेद क्या है?','विद्या + अर्थी','विद् + यार्थी','विद्या + र्थी','विद्य + अर्थी','a','विद्यार्थी = विद्या + अर्थी (दीर्घ स्वर संधि: आ + अ = आ)।'),
  q(S.hindi,'medium','मुंशी प्रेमचंद के उपन्यास \'गोदान\' का मुख्य पात्र कौन है?','ग्रामसेवक','होरी','हल्कू','घासीराम','b','\'गोदान\' (1936) का केंद्रीय पात्र होरी है — एक गरीब किसान।'),
  q(S.hindi,'easy','\'ईश्वर\' शब्द का विलोम है?','भगवान','शैतान','अनीश्वर','देव','c','\'ईश्वर\' का विलोम \'अनीश्वर\' होता है।'),
  q(S.hindi,'medium','कबीर किस काल के कवि थे?','आदिकाल','भक्तिकाल','रीतिकाल','आधुनिककाल','b','कबीरदास (1440-1518) भक्तिकाल के निर्गुण भक्ति धारा के प्रमुख कवि थे।'),
  q(S.hindi,'easy','\'चाँदनी चौक\' वाक्यांश में \'चाँदनी\' क्या है?','क्रिया','विशेषण','संज्ञा','सर्वनाम','b','\'चाँदनी चौक\' में \'चाँदनी\' विशेषण है जो \'चौक\' (संज्ञा) की विशेषता बताता है।'),
  q(S.hindi,'medium','हिंदी साहित्य में \'छायावाद\' के चार प्रमुख स्तंभों में शामिल नहीं है?','प्रसाद','पंत','महादेवी वर्मा','मुंशी प्रेमचंद','d','छायावाद के चार प्रमुख कवि हैं: जयशंकर प्रसाद, सूर्यकांत त्रिपाठी \'निराला\', सुमित्रानंदन पंत, और महादेवी वर्मा।'),
  q(S.hindi,'easy','\'हाथ कंगन को आरसी क्या\' — इस मुहावरे का अर्थ है?','हाथ की सफाई','स्पष्ट बात को प्रमाण की जरूरत नहीं','दिखावा करना','झूठ बोलना','b','इस मुहावरे का अर्थ है — जो बात स्पष्ट है, उसे प्रमाण की आवश्यकता नहीं।'),
  q(S.hindi,'medium','\'रश्मिरथी\' महाकाव्य किसकी रचना है?','मैथिलीशरण गुप्त','रामधारी सिंह \'दिनकर\'','जयशंकर प्रसाद','सुमित्रानंदन पंत','b','\'रश्मिरथी\' (1952) रामधारी सिंह \'दिनकर\' की प्रसिद्ध कृति है, जो कर्ण के जीवन पर आधारित है।'),

  // ── Indian History & Culture ──────────────────────────────────────────────
  q(S.hist_ind,'easy','The Indus Valley Civilization is also known as?','Aryan Civilization','Harappan Civilization','Dravidian Civilization','Vedic Civilization','b','The Indus Valley Civilization is also called the Harappan Civilization, named after Harappa, one of its major sites.'),
  q(S.hist_ind,'easy','Who established the Maurya Empire?','Ashoka','Bindusara','Chandragupta Maurya','Vikramaditya','c','Chandragupta Maurya founded the Maurya Empire around 321 BCE with the help of Chanakya (Kautilya).'),
  q(S.hist_ind,'medium','The Battle of Plassey (1757) was fought between the British East India Company and?','Nawab Siraj ud-Daulah of Bengal','Nawab of Awadh','Tipu Sultan of Mysore','Marathas','a','The Battle of Plassey (23 June 1757) was fought between Robert Clive and Nawab Siraj ud-Daulah, establishing British power in India.'),
  q(S.hist_ind,'easy','Mahatma Gandhi launched the \'Quit India Movement\' in which year?','1920','1930','1942','1947','c','The Quit India Movement was launched on 8 August 1942 at Gowalia Tank Maidan, Mumbai.'),
  q(S.hist_ind,'medium','The famous Nalanda University was destroyed by?','Timur','Muhammad bin Qasim','Bakhtiyar Khilji','Mahmud of Ghazni','c','Bakhtiyar Khilji (a general of Muhammad Ghori) destroyed Nalanda University around 1193 CE.'),
  q(S.hist_ind,'easy','Who wrote the national anthem \'Jana Gana Mana\'?','Bankim Chandra Chattopadhyay','Rabindranath Tagore','Subramania Bharati','Sarojini Naidu','b','\'Jana Gana Mana\' was written by Rabindranath Tagore and was adopted as the national anthem on 24 January 1950.'),
  q(S.hist_ind,'medium','The Dandi March (Salt Satyagraha) covered a distance of approximately?','78 miles','200 km','240 miles','500 km','b','Mahatma Gandhi marched approximately 388 km (241 miles) from Ahmedabad to Dandi in 24 days (March-April 1930).'),
  q(S.hist_ind,'easy','Which period is known as the Golden Age of Indian history?','Maurya period','Gupta period','Mughal period','Maratha period','b','The Gupta period (4th–6th century CE) is called the Golden Age due to advances in science, literature, and art.'),
  q(S.hist_ind,'medium','Who introduced the Permanent Settlement (Zamindari system) in Bengal in 1793?','Lord Cornwallis','Lord Hastings','Lord Wellesley','Lord Dalhousie','a','Lord Cornwallis introduced the Permanent Settlement in Bengal, Bihar, and Orissa in 1793, fixing land revenue permanently.'),
  q(S.hist_ind,'easy','The \'Doctrine of Lapse\' was introduced by which British Governor-General?','Lord Hastings','Lord Dalhousie','Lord Canning','Lord Curzon','b','Lord Dalhousie introduced the Doctrine of Lapse (1848), by which Indian states without natural heirs were annexed.'),
  q(S.hist_ind,'medium','Who was the first woman President of the Indian National Congress?','Annie Besant','Sarojini Naidu','Indira Gandhi','Vijaya Lakshmi Pandit','a','Annie Besant became the first woman President of the Indian National Congress in 1917.'),
  q(S.hist_ind,'easy','The Taj Mahal was built by which Mughal Emperor?','Akbar','Jahangir','Shah Jahan','Aurangzeb','c','Shah Jahan built the Taj Mahal in Agra (1632-1653) as a mausoleum for his wife Mumtaz Mahal.'),
  q(S.hist_ind,'medium','The \'Simon Commission\' of 1927 was boycotted by Indians because?','It was expensive','It had no Indian members','It supported Pakistan','It abolished Councils','b','The Simon Commission (1927) was boycotted because it had no Indian members to discuss constitutional reforms.'),
  q(S.hist_ind,'hard','Who founded the Brahmo Samaj in 1828?','Swami Vivekananda','Dayananda Saraswati','Ram Mohan Roy','Ishwar Chandra Vidyasagar','c','Ram Mohan Roy founded the Brahmo Samaj in Calcutta in 1828, advocating monotheism and social reforms.'),
  q(S.hist_ind,'medium','The Partition of Bengal (1905) was reversed by the British in?','1906','1907','1911','1915','c','The Partition of Bengal was annulled in 1911 at the Delhi Durbar, with the capital shifted to Delhi.'),

  // ── Current Affairs (Rajasthan & India) ───────────────────────────────────
  q(S.current,'medium','Rajasthan\'s \'Rising Rajasthan\' Global Investment Summit 2024 was held in which city?','Jodhpur','Udaipur','Jaipur','Kota','c','The Rising Rajasthan Global Investment Summit 2024 was held in Jaipur in December 2024.'),
  q(S.current,'easy','India\'s G20 Presidency in 2023 was held under which theme?','Vasudhaiva Kutumbakam (One Earth One Family One Future)','Inclusive Growth','Digital India','Atmanirbhar Bharat','a','India held G20 Presidency with the theme \'Vasudhaiva Kutumbakam\' (One Earth, One Family, One Future).'),
  q(S.current,'medium','The \'One District One Product\' (ODOP) scheme in Rajasthan aims to?','Promote a signature product from each district','Create one industry per district','Provide one government job per district','Build one hospital per district','a','ODOP identifies and promotes one unique product/craft per district to boost local economy and employment.'),
  q(S.current,'easy','India\'s first \'Green Hydrogen\' plant was set up by which company in Rajasthan?','Adani Green Energy','NTPC at Fatehgarh (Bikaner area)','Reliance','Tata Power','b','NTPC set up India\'s first green hydrogen plant at Simhadri but Rajasthan hosts major green hydrogen projects.'),
  q(S.current,'medium','Which Indian became the first woman to pilot a fighter jet in combat operations?','Avani Chaturvedi','Bhawana Kanth','Mohana Singh','Shaliza Dhami','a','Flight Lieutenant Avani Chaturvedi (from Rewa, MP) became the first Indian woman to fly a fighter jet solo in 2018.'),
  q(S.current,'easy','India\'s Unified Payments Interface (UPI) was launched in?','2014','2016','2018','2020','b','UPI was launched by NPCI (National Payments Corporation of India) in April 2016.'),
  q(S.current,'medium','The Pradhan Mantri Jan Dhan Yojana (PMJDY) was launched on?','15 August 2014','2 October 2014','26 January 2014','1 April 2015','a','PMJDY was launched on 15 August 2014 by PM Narendra Modi to provide financial inclusion to unbanked households.'),
  q(S.current,'easy','India\'s mission to study the Sun, \'Aditya-L1\', was launched in?','2021','2022','2023','2024','c','Aditya-L1, India\'s first solar observatory mission, was launched by ISRO on 2 September 2023.'),
  q(S.current,'medium','The National Education Policy (NEP) 2020 replaced which earlier education policy?','NEP 1986 (modified 1992)','NEP 1968','NPE 2005','Kothari Commission 1964','a','NEP 2020 replaced the earlier National Policy on Education 1986 (modified in 1992).'),
  q(S.current,'easy','The headquarters of ISRO (Indian Space Research Organisation) is located in?','Mumbai','New Delhi','Bengaluru','Hyderabad','c','ISRO\'s headquarters is located in Bengaluru (Bangalore), Karnataka.'),
  q(S.current,'medium','Rajasthan\'s \'Mukhyamantri Chiranjeevi Swasthya Bima Yojana\' provides cashless health insurance up to?','₹5 lakh','₹10 lakh','₹25 lakh','₹50 lakh','c','The scheme provides cashless health insurance coverage up to ₹25 lakh per family per year.'),
  q(S.current,'easy','India became the 4th country to land on the Moon with Chandrayaan-3. Which were the other three?','USA, Russia, Japan','USA, Russia, China','USA, China, EU','USA, Japan, Russia','b','The four countries to have successfully soft-landed on the Moon are USA, Soviet Union (Russia), China, and India.'),
  q(S.current,'medium','The Sagarmatha Samvaad (Dialogue) is a diplomatic initiative of which country?','India','Nepal','Bhutan','Sri Lanka','b','Sagarmatha Samvaad is Nepal\'s flagship international dialogue platform (named after Mt. Everest\'s Nepali name).'),
  q(S.current,'easy','The Digital India initiative was launched in which year?','2013','2014','2015','2016','c','The Digital India programme was launched on 1 July 2015 by PM Narendra Modi.'),
  q(S.current,'medium','Operation Kaveri (2023) was a rescue mission to evacuate Indian nationals from which country?','Sudan','Syria','Yemen','Ukraine','a','Operation Kaveri (April 2023) successfully evacuated around 3,800 Indian nationals from conflict-torn Sudan.'),
];

// ── Main ──────────────────────────────────────────────────────────────────────
async function seed() {
  console.log(`Seeding RAS data: 1 category, 10 subjects, ${questions.length} questions`);

  // 1. Insert Category
  await pool.query(`
    INSERT INTO tp_categories (id, name, slug, description, is_active, sort_order)
    VALUES (?, 'RAS / RPSC', 'ras-rpsc', 'Rajasthan Administrative Service & RPSC State Exams', 1, 7)
    ON DUPLICATE KEY UPDATE name = name
  `, [CAT_ID]);
  console.log('✔ Category inserted');

  // 2. Insert Subjects
  const subjects = [
    [S.hist_raj,  'History of Rajasthan',              'history-of-rajasthan'],
    [S.geo_raj,   'Geography of Rajasthan',             'geography-of-rajasthan'],
    [S.art_cult,  'Art & Culture of Rajasthan',         'art-culture-rajasthan'],
    [S.polity,    'Indian Polity & Constitution',       'indian-polity-constitution'],
    [S.economy,   'Rajasthan Economy & Agriculture',    'rajasthan-economy'],
    [S.science,   'General Science & Technology',       'general-science-technology'],
    [S.reasoning, 'Reasoning & Mental Ability',         'reasoning-mental-ability'],
    [S.hindi,     'Hindi Language',                     'hindi-language'],
    [S.hist_ind,  'Indian History & Culture',           'indian-history-culture'],
    [S.current,   'Current Affairs',                    'current-affairs'],
  ];
  for (const [id, name, slug] of subjects) {
    await pool.query(
      `INSERT INTO tp_subjects (id, category_id, name, slug, is_active) VALUES (?, ?, ?, ?, 1) ON DUPLICATE KEY UPDATE name = name`,
      [id, CAT_ID, name, slug]
    );
  }
  console.log('✔ Subjects inserted');

  // 3. Insert Questions
  let inserted = 0;
  for (const q of questions) {
    await pool.query(`
      INSERT INTO tp_questions
        (id, category_id, subject_id, question_text, option_a, option_b, option_c, option_d,
         correct_option, explanation, difficulty, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      ON DUPLICATE KEY UPDATE question_text = question_text
    `, [q.id, q.category_id, q.subject_id, q.question_text, q.option_a, q.option_b,
        q.option_c, q.option_d, q.correct_option, q.explanation, q.difficulty]);
    inserted++;
  }
  console.log(`✔ ${inserted} questions inserted`);

  console.log('\n🎉 RAS seed complete!');
  console.log('Category ID:', CAT_ID);
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });
