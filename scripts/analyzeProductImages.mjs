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

// Helper to normalize product names for duplicate detection
const normalizeName = (name) => {
  if (!name) return '';
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s-]/g, '');
};

async function analyzeProductImages() {
  try {
    console.log('Fetching all products from Firebase...\n');
    
    const productsRef = collection(db, 'products');
    let snapshot;
    
    try {
      const q = query(productsRef, orderBy('name', 'asc'));
      snapshot = await getDocs(q);
    } catch (error) {
      // If orderBy fails, try without it
      console.log('OrderBy failed, fetching without ordering...');
      snapshot = await getDocs(productsRef);
    }
    
    const products = snapshot.docs.map((doc) => ({ 
      id: doc.id, 
      ...doc.data() 
    }));
    
    console.log(`Found ${products.length} total products\n`);
    
    // Check for duplicates
    console.log('=== CHECKING FOR DUPLICATES ===\n');
    const nameMap = new Map();
    const duplicates = [];
    
    products.forEach((product) => {
      const normalizedName = normalizeName(product.name);
      if (!normalizedName) return;
      
      if (nameMap.has(normalizedName)) {
        const existing = nameMap.get(normalizedName);
        duplicates.push({
          name: product.name,
          id1: existing.id,
          id2: product.id,
          normalized: normalizedName,
        });
      } else {
        nameMap.set(normalizedName, product);
      }
    });
    
    if (duplicates.length > 0) {
      console.log(`Found ${duplicates.length} potential duplicate products:\n`);
      duplicates.forEach((dup, index) => {
        console.log(`${index + 1}. "${dup.name}"`);
        console.log(`   ID 1: ${dup.id1}`);
        console.log(`   ID 2: ${dup.id2}`);
        console.log('');
      });
    } else {
      console.log('✓ No duplicates found\n');
    }
    
    // Check for products without images
    console.log('=== CHECKING FOR PRODUCTS WITHOUT IMAGES ===\n');
    const productsWithoutImages = [];
    const productsWithPartialImages = [];
    
    products.forEach((product) => {
      const hasHeroImage = product.heroImage && product.heroImage.trim().length > 0;
      const hasGallery = Array.isArray(product.gallery) && product.gallery.length > 0;
      const galleryHasValidImages = hasGallery && product.gallery.some(img => img && img.trim().length > 0);
      
      if (!hasHeroImage && !galleryHasValidImages) {
        productsWithoutImages.push({
          id: product.id,
          name: product.name || 'Unnamed',
          categoryId: product.categoryId || 'None',
          brandId: product.brandId || 'None',
        });
      } else if (hasHeroImage && !galleryHasValidImages) {
        productsWithPartialImages.push({
          id: product.id,
          name: product.name || 'Unnamed',
          hasHero: true,
          hasGallery: false,
        });
      } else if (!hasHeroImage && galleryHasValidImages) {
        productsWithPartialImages.push({
          id: product.id,
          name: product.name || 'Unnamed',
          hasHero: false,
          hasGallery: true,
        });
      }
    });
    
    if (productsWithoutImages.length > 0) {
      console.log(`Found ${productsWithoutImages.length} products WITHOUT any images:\n`);
      productsWithoutImages.forEach((product, index) => {
        console.log(`${index + 1}. ${product.name}`);
        console.log(`   ID: ${product.id}`);
        console.log(`   Category: ${product.categoryId}`);
        console.log(`   Brand: ${product.brandId}`);
        console.log('');
      });
    } else {
      console.log('✓ All products have at least one image\n');
    }
    
    if (productsWithPartialImages.length > 0) {
      console.log(`\nFound ${productsWithPartialImages.length} products with PARTIAL images:\n`);
      productsWithPartialImages.forEach((product, index) => {
        console.log(`${index + 1}. ${product.name}`);
        console.log(`   ID: ${product.id}`);
        console.log(`   Has Hero Image: ${product.hasHero ? 'Yes' : 'No'}`);
        console.log(`   Has Gallery: ${product.hasGallery ? 'Yes' : 'No'}`);
        console.log('');
      });
    }
    
    // Summary statistics
    console.log('\n=== SUMMARY ===');
    console.log(`Total products: ${products.length}`);
    console.log(`Products with images: ${products.length - productsWithoutImages.length}`);
    console.log(`Products without images: ${productsWithoutImages.length}`);
    console.log(`Products with partial images: ${productsWithPartialImages.length}`);
    console.log(`Potential duplicates: ${duplicates.length}`);
    
    // Check for empty/invalid image URLs
    console.log('\n=== CHECKING FOR INVALID IMAGE URLs ===\n');
    const invalidImages = [];
    
    products.forEach((product) => {
      const issues = [];
      
      if (product.heroImage) {
        const heroUrl = product.heroImage.trim();
        if (heroUrl.length === 0 || heroUrl === 'null' || heroUrl === 'undefined' || !heroUrl.startsWith('http')) {
          issues.push(`Invalid heroImage: "${heroUrl}"`);
        }
      }
      
      if (Array.isArray(product.gallery)) {
        product.gallery.forEach((img, idx) => {
          if (img) {
            const imgUrl = img.trim();
            if (imgUrl.length === 0 || imgUrl === 'null' || imgUrl === 'undefined' || !imgUrl.startsWith('http')) {
              issues.push(`Invalid gallery[${idx}]: "${imgUrl}"`);
            }
          }
        });
      }
      
      if (issues.length > 0) {
        invalidImages.push({
          id: product.id,
          name: product.name || 'Unnamed',
          issues,
        });
      }
    });
    
    if (invalidImages.length > 0) {
      console.log(`Found ${invalidImages.length} products with invalid image URLs:\n`);
      invalidImages.forEach((product, index) => {
        console.log(`${index + 1}. ${product.name} (ID: ${product.id})`);
        product.issues.forEach(issue => console.log(`   - ${issue}`));
        console.log('');
      });
    } else {
      console.log('✓ All image URLs appear valid\n');
    }
    
    console.log('\nAnalysis complete!');
  } catch (error) {
    console.error('Failed to analyze products:', error);
    process.exit(1);
  }
}

analyzeProductImages()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });


