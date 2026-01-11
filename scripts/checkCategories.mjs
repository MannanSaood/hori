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

async function checkCategories() {
  try {
    console.log('Fetching categories from Firebase...\n');
    
    // Try with orderBy
    const categoriesRef = collection(db, 'categories');
    const q = query(categoriesRef, orderBy('order', 'asc'));
    
    try {
      const snapshot = await getDocs(q);
      const categories = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      
      console.log(`Found ${categories.length} categories:\n`);
      categories.forEach((cat) => {
        console.log(`- ${cat.name} (ID: ${cat.id}, Order: ${cat.order ?? 'MISSING'})`);
      });
      
      if (categories.length === 0) {
        console.log('\n⚠️  No categories found! The navbar will use fallback categories.');
      } else {
        const missingOrder = categories.filter((cat) => cat.order === undefined || cat.order === null);
        if (missingOrder.length > 0) {
          console.log(`\n⚠️  ${missingOrder.length} categories are missing the 'order' field:`);
          missingOrder.forEach((cat) => {
            console.log(`   - ${cat.name} (${cat.id})`);
          });
        }
      }
    } catch (error) {
      if (error.code === 'failed-precondition') {
        console.error('❌ Query failed - index required or order field missing');
        console.error('Error:', error.message);
        
        // Try without orderBy
        console.log('\nTrying without orderBy...');
        const snapshot = await getDocs(categoriesRef);
        const categories = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        
        console.log(`Found ${categories.length} categories (without ordering):\n`);
        categories.forEach((cat) => {
          console.log(`- ${cat.name} (ID: ${cat.id}, Order: ${cat.order ?? 'MISSING'})`);
        });
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error('Failed to check categories:', error);
    process.exit(1);
  }
}

checkCategories()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });


