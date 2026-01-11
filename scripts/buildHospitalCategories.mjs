import { initializeApp } from 'firebase/app';
import { collection, deleteDoc, doc, getDocs, getFirestore, setDoc } from 'firebase/firestore';
import * as XLSX from 'xlsx';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const firebaseConfig = {
  apiKey: 'AIzaSyB_N-TienflaeQfytkqVjSq5TG_FdEaRE4',
  authDomain: 'hori-c4823.firebaseapp.com',
  projectId: 'hori-c4823',
  storageBucket: 'hori-c4823.firebasestorage.app',
  messagingSenderId: '72814851652',
  appId: '1:72814851652:web:b5c99a6c8c358ebc042e11',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const slugify = (value) => {
  if (!value) return '';
  return value
    .toString()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

async function buildHospitalCategories() {
  try {
    console.log('Reading Hospital_Categorized_Products.csv from public/ ...');
    const csvPath = join(__dirname, '..', 'public', 'Hospital_Categorized_Products.csv');
    const fileBuffer = readFileSync(csvPath);

    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

    if (!rows.length) {
      console.log('CSV appears to be empty, nothing to import.');
      return;
    }

    console.log(`Found ${rows.length} rows in CSV.`);

    // Build category -> subcategory sets
    const categoryMap = new Map();

    rows.forEach((row) => {
      const hospitalCategory = (row['Hospital Category'] || '').toString().trim();
      const subCategory = (row['Sub-Category'] || '').toString().trim();
      if (!hospitalCategory) return;

      const categoryId = slugify(hospitalCategory);
      const existing = categoryMap.get(categoryId) || {
        id: categoryId,
        name: hospitalCategory,
        subcategories: new Map(),
      };

      if (subCategory) {
        const subId = slugify(`${hospitalCategory} ${subCategory}`);
        if (!existing.subcategories.has(subId)) {
          existing.subcategories.set(subId, { id: subId, name: subCategory });
        }
      }

      categoryMap.set(categoryId, existing);
    });

    const categories = Array.from(categoryMap.values());

    console.log(`Will write ${categories.length} hospital categories to Firestore "categories".`);

    // Read existing categories so we can clean out legacy ones
    const existingSnapshot = await getDocs(collection(db, 'categories'));
    console.log(`Existing categories in Firestore: ${existingSnapshot.size}`);

    let index = 0;
    for (const category of categories) {
      const order = index + 1;
      const subcategories = Array.from(category.subcategories.values());

      await setDoc(
        doc(db, 'categories', category.id),
        {
          name: category.name,
          order,
          type: 'hospital',
          subcategories,
        },
        { merge: true },
      );

      console.log(
        `✓ Upserted category "${category.name}" with ${subcategories.length} subcategories (id: ${category.id})`,
      );
      index += 1;
    }

    // Delete any categories that are not part of the hospital set
    const allowedIds = new Set(categories.map((c) => c.id));
    const legacy = existingSnapshot.docs.filter((docSnap) => !allowedIds.has(docSnap.id));

    if (legacy.length > 0) {
      console.log(`\nRemoving ${legacy.length} legacy categories not in hospital taxonomy...`);
      for (const docSnap of legacy) {
        await deleteDoc(doc(db, 'categories', docSnap.id));
        console.log(`✗ Deleted legacy category "${docSnap.data().name || docSnap.id}" (${docSnap.id})`);
      }
    }

    console.log('\nHospital categories sync complete.');
  } catch (error) {
    console.error('Fatal error while building hospital categories:', error);
    process.exit(1);
  }
}

buildHospitalCategories()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });


