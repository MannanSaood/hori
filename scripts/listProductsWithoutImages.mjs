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

async function listProductsWithoutImages() {
  try {
    console.log('Fetching all products from Firebase...\n');
    
    const productsRef = collection(db, 'products');
    let snapshot;
    
    try {
      const q = query(productsRef, orderBy('name', 'asc'));
      snapshot = await getDocs(q);
    } catch (error) {
      snapshot = await getDocs(productsRef);
    }
    
    const products = snapshot.docs.map((doc) => ({ 
      id: doc.id, 
      ...doc.data() 
    }));
    
    const productsWithoutImages = [];
    
    products.forEach((product) => {
      const hasHeroImage = product.heroImage && product.heroImage.trim().length > 0;
      const hasGallery = Array.isArray(product.gallery) && product.gallery.length > 0;
      const galleryHasValidImages = hasGallery && product.gallery.some(img => img && img.trim().length > 0);
      
      // Check if heroImage is a valid HTTP URL (not base64 or placeholder)
      const heroImageValid = hasHeroImage && 
        product.heroImage.startsWith('http') && 
        !product.heroImage.includes('data:image') &&
        !product.heroImage.includes('[Image link placeholder]');
      
      // Check if gallery has valid HTTP URLs
      const galleryValid = hasGallery && product.gallery.some(img => 
        img && img.trim().length > 0 && 
        img.startsWith('http') && 
        !img.includes('data:image') &&
        !img.includes('[Image link placeholder]')
      );
      
      if (!heroImageValid && !galleryValid) {
        productsWithoutImages.push({
          id: product.id,
          name: product.name || 'Unnamed',
          categoryId: product.categoryId || 'None',
          brandId: product.brandId || 'None',
        });
      }
    });
    
    console.log(`=== PRODUCTS WITHOUT IMAGES (${productsWithoutImages.length}) ===\n`);
    
    productsWithoutImages.forEach((product, index) => {
      console.log(`${index + 1}. ${product.name}`);
      console.log(`   ID: ${product.id}`);
      console.log(`   Category: ${product.categoryId}`);
      console.log(`   Brand: ${product.brandId}`);
      console.log('');
    });
    
    console.log(`\nTotal: ${productsWithoutImages.length} products without images`);
    
  } catch (error) {
    console.error('Failed to list products:', error);
    process.exit(1);
  }
}

listProductsWithoutImages()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });


