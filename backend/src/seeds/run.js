require('dotenv').config();
const mysql = require('mysql2/promise');
const { v4: uuidv4 } = require('uuid');

const institutes = [
  { id: uuidv4(), name: 'Brilliant Academy', code: 'BA001', address: 'Delhi', contact_mobile: '9876543210' },
  { id: uuidv4(), name: 'Success Library', code: 'SL002', address: 'Mumbai', contact_mobile: '9876543211' },
  { id: uuidv4(), name: 'Excellence Coaching', code: 'EC003', address: 'Jaipur', contact_mobile: '9876543212' },
];

const categories = [
  { id: uuidv4(), name: 'SSC CGL', slug: 'ssc-cgl', description: 'Staff Selection Commission Combined Graduate Level' },
  { id: uuidv4(), name: 'SSC CHSL', slug: 'ssc-chsl', description: 'SSC Combined Higher Secondary Level' },
  { id: uuidv4(), name: 'CDS', slug: 'cds', description: 'Combined Defence Services' },
  { id: uuidv4(), name: '10th CBSE', slug: '10th-cbse', description: 'CBSE Class 10 Board Preparation' },
  { id: uuidv4(), name: '12th CBSE', slug: '12th-cbse', description: 'CBSE Class 12 Board Preparation' },
  { id: uuidv4(), name: 'UPSC', slug: 'upsc', description: 'Union Public Service Commission' },
];

const subjectMap = {
  'ssc-cgl':  ['Mathematics', 'English', 'General Knowledge', 'Reasoning'],
  'ssc-chsl': ['Mathematics', 'English', 'General Knowledge', 'Reasoning'],
  'cds':      ['Mathematics', 'English', 'General Knowledge'],
  '10th-cbse':['Mathematics', 'Science', 'Social Science', 'English', 'Hindi'],
  '12th-cbse':['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English'],
  'upsc':     ['General Studies', 'General Ability', 'Essay'],
};

const sampleQuestions = (categoryId, subjectId) => [
  { question_text: 'What is the square root of 144?', option_a: '10', option_b: '12', option_c: '14', option_d: '16', correct_option: 'B', difficulty: 'easy', explanation: '12 × 12 = 144', tags: JSON.stringify(['arithmetic']) },
  { question_text: 'If 3x + 7 = 22, what is the value of x?', option_a: '3', option_b: '4', option_c: '5', option_d: '6', correct_option: 'C', difficulty: 'easy', explanation: '3x = 15, x = 5', tags: JSON.stringify(['algebra']) },
  { question_text: 'A train travels 240 km in 4 hours. What is its speed in km/h?', option_a: '50', option_b: '55', option_c: '60', option_d: '65', correct_option: 'C', difficulty: 'easy', explanation: 'Speed = 240/4 = 60', tags: JSON.stringify(['speed-time']) },
  { question_text: 'What percentage is 45 of 180?', option_a: '20%', option_b: '25%', option_c: '30%', option_d: '35%', correct_option: 'B', difficulty: 'easy', explanation: '(45/180)×100 = 25%', tags: JSON.stringify(['percentage']) },
  { question_text: 'The sum of two numbers is 50 and difference is 10. Find the larger.', option_a: '25', option_b: '28', option_c: '30', option_d: '35', correct_option: 'C', difficulty: 'medium', explanation: 'x+y=50, x-y=10 → x=30', tags: JSON.stringify(['algebra']) },
  { question_text: 'Who is the author of "Discovery of India"?', option_a: 'Mahatma Gandhi', option_b: 'Jawaharlal Nehru', option_c: 'Rabindranath Tagore', option_d: 'Sardar Patel', correct_option: 'B', difficulty: 'easy', explanation: 'Written by Nehru in 1946', tags: JSON.stringify(['history','gk']) },
  { question_text: 'Which planet is known as the Red Planet?', option_a: 'Venus', option_b: 'Jupiter', option_c: 'Mars', option_d: 'Saturn', correct_option: 'C', difficulty: 'easy', explanation: 'Mars has iron oxide on its surface', tags: JSON.stringify(['science','space']) },
  { question_text: 'The LCM of 12 and 18 is:', option_a: '24', option_b: '30', option_c: '36', option_d: '48', correct_option: 'C', difficulty: 'easy', explanation: 'LCM(12,18) = 36', tags: JSON.stringify(['lcm-hcf']) },
  { question_text: 'Shopkeeper sells at 20% profit. CP = ₹500. Find SP.', option_a: '₹550', option_b: '₹575', option_c: '₹600', option_d: '₹625', correct_option: 'C', difficulty: 'medium', explanation: 'SP = 500 × 1.20 = ₹600', tags: JSON.stringify(['profit-loss']) },
  { question_text: 'What is the capital of Australia?', option_a: 'Sydney', option_b: 'Melbourne', option_c: 'Canberra', option_d: 'Brisbane', correct_option: 'C', difficulty: 'easy', explanation: 'Canberra is the capital', tags: JSON.stringify(['geography']) },
  { question_text: 'If A:B = 3:4 and B:C = 2:3, then A:B:C = ?', option_a: '3:4:6', option_b: '6:8:12', option_c: '3:4:3', option_d: '6:8:6', correct_option: 'A', difficulty: 'medium', explanation: 'A:B:C = 6:8:12 = 3:4:6', tags: JSON.stringify(['ratio']) },
  { question_text: 'CI on ₹1000 at 10% p.a. for 2 years is:', option_a: '₹200', option_b: '₹210', option_c: '₹220', option_d: '₹250', correct_option: 'B', difficulty: 'medium', explanation: '1000×1.1²-1000 = ₹210', tags: JSON.stringify(['compound-interest']) },
  { question_text: 'Synonym of "Benevolent":', option_a: 'Cruel', option_b: 'Kind', option_c: 'Angry', option_d: 'Selfish', correct_option: 'B', difficulty: 'easy', explanation: 'Benevolent = kind', tags: JSON.stringify(['vocabulary']) },
  { question_text: 'Next in series: 2, 6, 12, 20, 30, ?', option_a: '40', option_b: '42', option_c: '44', option_d: '48', correct_option: 'B', difficulty: 'medium', explanation: 'n(n+1): 6×7=42', tags: JSON.stringify(['reasoning']) },
  { question_text: 'HCF of 48 and 36 is:', option_a: '6', option_b: '9', option_c: '12', option_d: '18', correct_option: 'C', difficulty: 'easy', explanation: 'HCF(48,36) = 12', tags: JSON.stringify(['lcm-hcf']) },
  { question_text: 'Who was the first President of India?', option_a: 'Jawaharlal Nehru', option_b: 'Sardar Patel', option_c: 'Dr. Rajendra Prasad', option_d: 'B.R. Ambedkar', correct_option: 'C', difficulty: 'easy', explanation: 'Dr. Rajendra Prasad (1950–1962)', tags: JSON.stringify(['polity','history']) },
  { question_text: 'Speed of light in vacuum is approximately:', option_a: '2×10⁸ m/s', option_b: '3×10⁸ m/s', option_c: '4×10⁸ m/s', option_d: '5×10⁸ m/s', correct_option: 'B', difficulty: 'easy', explanation: '≈ 3×10⁸ m/s', tags: JSON.stringify(['physics']) },
  { question_text: 'Which gas is used in photosynthesis?', option_a: 'Oxygen', option_b: 'Nitrogen', option_c: 'Carbon Dioxide', option_d: 'Hydrogen', correct_option: 'C', difficulty: 'easy', explanation: 'Plants use CO₂', tags: JSON.stringify(['biology']) },
  { question_text: 'If APPLE=50 then MANGO=?', option_a: '45', option_b: '50', option_c: '55', option_d: '60', correct_option: 'B', difficulty: 'hard', explanation: 'M+A+N+G+O = 13+1+14+7+15 = 50', tags: JSON.stringify(['reasoning','coding']) },
  { question_text: 'Two pipes fill cistern in 20 and 30 min. Time when opened together?', option_a: '10', option_b: '12', option_c: '15', option_d: '25', correct_option: 'B', difficulty: 'medium', explanation: '1/20+1/30 = 5/60 = 1/12', tags: JSON.stringify(['pipes-cisterns']) },
].map(q => ({ ...q, id: uuidv4(), category_id: categoryId, subject_id: subjectId }));

async function runSeeds() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    database: process.env.DB_NAME || 'testprep_db',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD,
  });

  await conn.beginTransaction();
  try {
    console.log('🌱 Seeding institutes...');
    for (const inst of institutes) {
      await conn.execute(
        'INSERT IGNORE INTO tp_institutes (id, name, code, address, contact_mobile) VALUES (?, ?, ?, ?, ?)',
        [inst.id, inst.name, inst.code, inst.address, inst.contact_mobile]
      );
    }

    console.log('🌱 Seeding categories...');
    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i];
      await conn.execute(
        'INSERT IGNORE INTO tp_categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)',
        [cat.id, cat.name, cat.slug, cat.description, i + 1]
      );
    }

    console.log('🌱 Seeding subjects and questions...');
    for (const cat of categories) {
      const subjectNames = subjectMap[cat.slug] || ['General'];
      for (const name of subjectNames) {
        const slug = name.toLowerCase().replace(/\s+/g, '-');
        const subId = uuidv4();
        await conn.execute(
          'INSERT IGNORE INTO tp_subjects (id, category_id, name, slug) VALUES (?, ?, ?, ?)',
          [subId, cat.id, name, slug]
        );
        const questions = sampleQuestions(cat.id, subId);
        for (const q of questions) {
          await conn.execute(
            `INSERT IGNORE INTO tp_questions
             (id, category_id, subject_id, question_text, option_a, option_b, option_c, option_d,
              correct_option, difficulty, explanation, tags)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [q.id, q.category_id, q.subject_id, q.question_text, q.option_a, q.option_b,
             q.option_c, q.option_d, q.correct_option, q.difficulty, q.explanation, q.tags]
          );
        }
      }
    }

    await conn.commit();
    console.log('\n✅ All seeds complete!');
    console.log(`  • ${institutes.length} institutes`);
    console.log(`  • ${categories.length} categories with subjects and questions`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    await conn.end();
  }
}

runSeeds().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
