import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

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

const countWords = (text) => {
  if (!text) return 0;
  return text
    .toString()
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
};

// Build a richer, ~50+ word overview from existing fields
const buildOverview = (product, categoryName = '', brandName = '') => {
  const name = product.name || 'this product';
  const baseOverview = (product.overview || '').trim();
  const words = countWords(baseOverview);

  // If existing overview is already long enough, return as-is
  if (words >= 50) return baseOverview;

  const parts = [];

  if (baseOverview) {
    parts.push(baseOverview.replace(/\s+/g, ' ').trim());
  } else {
    parts.push(
      `${name} is a clinically focused medical device designed to support consistent performance in demanding hospital and critical care settings.`,
    );
  }

  // Add category / use-case context
  if (categoryName) {
    parts.push(
      `This product is part of our ${categoryName.toLowerCase()} portfolio and is intended to integrate smoothly into existing hospital workflows, covering both routine and high-acuity use cases.`,
    );
  } else {
    parts.push(
      'It is engineered to fit into standard hospital workflows, reducing complexity for clinicians while maintaining reliable outcomes for patients.',
    );
  }

  // Add brand / quality context
  if (brandName) {
    parts.push(
      `Developed in partnership with ${brandName}, it reflects a focus on build quality, safety, and long-term reliability in day-to-day clinical practice.`,
    );
  } else {
    parts.push(
      'The construction emphasises durability, patient comfort, and compatibility with commonly used equipment and accessories.',
    );
  }

  // Add operational / procurement context
  parts.push(
    'Typical applications include use in multi‑bed wards, intensive care units, operating theatres, and step‑down environments where predictable performance and easy training are important.',
  );

  parts.push(
    'It is available through HORI for bulk procurement, standardisation projects, and annual maintenance contracts, with documentation and training support available on request.',
  );

  const full = parts.join(' ');

  // Ensure we have at least ~50 words
  if (countWords(full) < 50 && baseOverview) {
    return `${baseOverview} ${parts.slice(1).join(' ')}`;
  }

  return full;
};

async function ensureProductOverviews() {
  try {
    console.log('Fetching products, categories, and brands from Firebase...\n');

    const productsSnapshot = await getDocs(
      query(collection(db, 'products'), orderBy('name', 'asc')),
    );
    const categoriesSnapshot = await getDocs(collection(db, 'categories'));
    const brandsSnapshot = await getDocs(collection(db, 'brands'));

    const products = productsSnapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    const categoryMap = Object.fromEntries(
      categoriesSnapshot.docs.map((docSnap) => [docSnap.id, docSnap.data().name || '']),
    );
    const brandMap = Object.fromEntries(
      brandsSnapshot.docs.map((docSnap) => [docSnap.id, docSnap.data().name || '']),
    );

    console.log(`Found ${products.length} products to inspect.\n`);

    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const product of products) {
      const currentWords = countWords(product.overview);
      if (currentWords >= 50) {
        skippedCount += 1;
        continue;
      }

      const categoryName = categoryMap[product.categoryId] || '';
      const brandName = brandMap[product.brandId] || '';

      const newOverview = buildOverview(product, categoryName, brandName);
      const newWords = countWords(newOverview);

      try {
        await setDoc(
          doc(db, 'products', product.id),
          {
            overview: newOverview,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );

        console.log(
          `✓ Updated "${product.name}" (id: ${product.id}) overview from ${currentWords} → ${newWords} words`,
        );
        updatedCount += 1;
      } catch (error) {
        console.error(`✗ Failed to update overview for "${product.name}" (${product.id})`, error);
        errorCount += 1;
      }
    }

    console.log('\n=== OVERVIEW UPDATE SUMMARY ===');
    console.log(`Updated overviews: ${updatedCount}`);
    console.log(`Already long enough (skipped): ${skippedCount}`);
    console.log(`Errors: ${errorCount}`);
    console.log('\nDone.');
  } catch (error) {
    console.error('Fatal error while ensuring product overviews:', error);
    process.exit(1);
  }
}

ensureProductOverviews()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });



