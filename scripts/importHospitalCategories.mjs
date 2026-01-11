import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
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

async function importHospitalCategories() {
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

    console.log('Fetching all products from Firebase to build lookup map...');
    const productsSnapshot = await getDocs(collection(db, 'products'));
    const products = productsSnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

    const productByName = new Map();
    products.forEach((p) => {
      if (!p.name) return;
      productByName.set(p.name.toLowerCase().trim(), p);
    });

    let matchedCount = 0;
    let updatedCount = 0;
    const missing = [];

    const seenHospitalCategories = new Set();

    for (const row of rows) {
      const name = (row.Name || row['Product Name'] || '').toString().trim();
      const company = (row.Company || '').toString().trim();
      const hospitalCategory = (row['Hospital Category'] || '').toString().trim();
      const subCategory = (row['Sub-Category'] || '').toString().trim();
      const primaryUseCase = (row['Primary Use Case'] || '').toString().trim();

      if (!name) continue;

      const key = name.toLowerCase();
      let product = productByName.get(key);

      // Fallback: try to match using the catalogue code at the end of the name.
      // Handles both "(MCBI43000)" and "... MCBI43000" formats.
      if (!product) {
        let code = null;
        const parenMatch = name.match(/\(([A-Za-z0-9]+)\)\s*$/);
        if (parenMatch && parenMatch[1]) {
          code = parenMatch[1];
        } else {
          const parts = name.trim().split(/\s+/);
          const last = parts[parts.length - 1];
          if (/^[A-Za-z0-9-]+$/.test(last)) {
            code = last;
          }
        }

        if (code) {
          const lcCode = code.toLowerCase();
          product =
            products.find(
              (p) =>
                (typeof p.id === 'string' && p.id.toLowerCase().includes(lcCode)) ||
                (typeof p.name === 'string' && p.name.toLowerCase().includes(lcCode)),
            ) || null;
        }
      }

      if (!product) {
        missing.push({ name, company, hospitalCategory, subCategory });
        continue;
      }

      matchedCount += 1;
      seenHospitalCategories.add(hospitalCategory);

      const categoryId = slugify(hospitalCategory || '');
      const subCategoryId = slugify(subCategory ? `${hospitalCategory} ${subCategory}` : '');

      const payload = {
        hospitalCategory: hospitalCategory || null,
        hospitalSubCategory: subCategory || null,
        hospitalPrimaryUseCase: primaryUseCase || null,
        hospitalCompany: company || null,
        categoryId: categoryId || product.categoryId || null,
        subCategoryId: subCategoryId || product.subCategoryId || null,
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'products', product.id), payload, { merge: true });
      updatedCount += 1;
    }

    console.log('\n=== IMPORT SUMMARY ===');
    console.log(`Rows in CSV:        ${rows.length}`);
    console.log(`Matched products:   ${matchedCount}`);
    console.log(`Updated products:   ${updatedCount}`);
    console.log(`Unmatched products: ${missing.length}`);

    if (missing.length) {
      console.log('\nSome CSV rows could not be matched to existing products by name:');
      missing.slice(0, 30).forEach((m, index) => {
        console.log(
          `${index + 1}. ${m.name} [Company: ${m.company || 'N/A'}, Category: ${
            m.hospitalCategory || 'N/A'
          }, Sub: ${m.subCategory || 'N/A'}]`,
        );
      });
      if (missing.length > 30) {
        console.log(`... and ${missing.length - 30} more`);
      }
    }

    console.log('\nHospital usage categories seen in CSV:');
    Array.from(seenHospitalCategories)
      .filter(Boolean)
      .sort()
      .forEach((cat) => console.log(`- ${cat}`));

    console.log('\nImport complete.');
  } catch (error) {
    console.error('Fatal error while importing hospital categories:', error);
    process.exit(1);
  }
}

importHospitalCategories()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });


