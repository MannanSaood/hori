import { initializeApp } from 'firebase/app';
import { collection, getDocs, getFirestore, orderBy, query } from 'firebase/firestore';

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

async function listBrandsAndCategories() {
  try {
    console.log('Fetching brands...\n');
    const brandsRef = collection(db, 'brands');
    const brandsQuery = query(brandsRef, orderBy('name'));
    const brandsSnapshot = await getDocs(brandsQuery);

    if (brandsSnapshot.empty) {
      console.log('No brands found.');
    } else {
      console.log('BRANDS:');
      console.table(
        brandsSnapshot.docs.map((doc) => ({
          id: doc.id,
          name: doc.data().name ?? 'Unnamed',
        })),
      );
    }

    console.log('\nFetching categories...\n');
    const categoriesRef = collection(db, 'categories');
    const categoriesQuery = query(categoriesRef, orderBy('name'));
    const categoriesSnapshot = await getDocs(categoriesQuery);

    if (categoriesSnapshot.empty) {
      console.log('No categories found.');
    } else {
      console.log('CATEGORIES:');
      console.table(
        categoriesSnapshot.docs.map((doc) => ({
          id: doc.id,
          name: doc.data().name ?? 'Unnamed',
          order: doc.data().order ?? '—',
        })),
      );
    }
  } catch (error) {
    console.error('Failed to list brands and categories:', error);
    process.exit(1);
  }
}

listBrandsAndCategories()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

