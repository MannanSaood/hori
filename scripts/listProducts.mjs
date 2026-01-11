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

async function listProducts() {
  const productsRef = collection(db, 'products');
  const q = query(productsRef, orderBy('name'));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    console.log('No products found. Add products to the "products" collection to see them here.');
    return;
  }

  console.table(
    snapshot.docs.map((doc) => ({
      id: doc.id,
      name: doc.data().name ?? 'Unnamed',
      category: doc.data().categoryId ?? 'uncategorised',
      status: doc.data().status ?? 'draft',
    })),
  );
}

listProducts()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Failed to list products:', error);
    process.exit(1);
  });

