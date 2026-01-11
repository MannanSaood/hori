import { initializeApp } from 'firebase/app';
import { collection, doc, getDocs, getFirestore, orderBy, query, setDoc, serverTimestamp } from 'firebase/firestore';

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

// Helper to normalize product names for similarity matching
const normalizeName = (name) => {
  if (!name) return '';
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s-]/g, '')
    .replace(/\d+/g, ''); // Remove numbers for better matching
};

// Extract keywords from product name
const extractKeywords = (name) => {
  if (!name) return [];
  const normalized = normalizeName(name);
  const words = normalized.split(/\s+/).filter(w => w.length > 2);
  return words;
};

// Calculate similarity score between two product names
const calculateSimilarity = (name1, name2) => {
  const keywords1 = extractKeywords(name1);
  const keywords2 = extractKeywords(name2);
  
  if (keywords1.length === 0 || keywords2.length === 0) return 0;
  
  const commonKeywords = keywords1.filter(k => keywords2.includes(k));
  const totalKeywords = new Set([...keywords1, ...keywords2]).size;
  
  return commonKeywords.length / totalKeywords;
};

// Check if image is valid HTTP URL
const isValidImageUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.length > 0 && 
    trimmed.startsWith('http') && 
    !trimmed.includes('data:image') &&
    !trimmed.includes('[Image link placeholder]');
};

// Get valid images from a product
const getValidImages = (product) => {
  const images = [];
  
  if (isValidImageUrl(product.heroImage)) {
    images.push(product.heroImage);
  }
  
  if (Array.isArray(product.gallery)) {
    product.gallery.forEach(img => {
      if (isValidImageUrl(img) && !images.includes(img)) {
        images.push(img);
      }
    });
  }
  
  return images;
};

async function copyImagesFromSimilarProducts() {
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
    
    const allProducts = snapshot.docs.map((doc) => ({ 
      id: doc.id, 
      ...doc.data() 
    }));
    
    // Separate products with and without images
    const productsWithImages = [];
    const productsWithoutImages = [];
    
    allProducts.forEach((product) => {
      const images = getValidImages(product);
      if (images.length > 0) {
        productsWithImages.push({ ...product, validImages: images });
      } else {
        productsWithoutImages.push(product);
      }
    });
    
    console.log(`Found ${productsWithImages.length} products with images`);
    console.log(`Found ${productsWithoutImages.length} products without images\n`);
    
    const updates = [];
    const noMatch = [];
    
    // For each product without images, find similar products
    for (const productWithoutImage of productsWithoutImages) {
      let bestMatch = null;
      let bestScore = 0;
      
      // First try: Match by brand and category with similar name
      for (const productWithImage of productsWithImages) {
        if (productWithoutImage.brandId && productWithImage.brandId && 
            productWithoutImage.brandId === productWithImage.brandId &&
            productWithoutImage.categoryId && productWithImage.categoryId &&
            productWithoutImage.categoryId === productWithImage.categoryId) {
          const score = calculateSimilarity(productWithoutImage.name, productWithImage.name);
          if (score > bestScore && score > 0.3) {
            bestScore = score;
            bestMatch = productWithImage;
          }
        }
      }
      
      // Second try: Match by brand only with similar name
      if (!bestMatch && productWithoutImage.brandId) {
        for (const productWithImage of productsWithImages) {
          if (productWithImage.brandId === productWithoutImage.brandId) {
            const score = calculateSimilarity(productWithoutImage.name, productWithImage.name);
            if (score > bestScore && score > 0.3) {
              bestScore = score;
              bestMatch = productWithImage;
            }
          }
        }
      }
      
      // Third try: Match by category only with similar name
      if (!bestMatch && productWithoutImage.categoryId) {
        for (const productWithImage of productsWithImages) {
          if (productWithImage.categoryId === productWithoutImage.categoryId) {
            const score = calculateSimilarity(productWithoutImage.name, productWithImage.name);
            if (score > bestScore && score > 0.3) {
              bestScore = score;
              bestMatch = productWithImage;
            }
          }
        }
      }
      
      // Fourth try: Match by brand + category (any similarity)
      if (!bestMatch && productWithoutImage.brandId && productWithoutImage.categoryId) {
        for (const productWithImage of productsWithImages) {
          if (productWithImage.brandId === productWithoutImage.brandId &&
              productWithImage.categoryId === productWithoutImage.categoryId) {
            const score = calculateSimilarity(productWithoutImage.name, productWithImage.name);
            if (score > bestScore) {
              bestScore = score;
              bestMatch = productWithImage;
            }
          }
        }
      }
      
      // Fifth try: Match by product family keywords (e.g., "Optiflow", "ResMed", "Bronco")
      if (!bestMatch) {
        const productKeywords = extractKeywords(productWithoutImage.name);
        const brandKeywords = productWithoutImage.brandId ? [productWithoutImage.brandId.toLowerCase()] : [];
        const allKeywords = [...productKeywords, ...brandKeywords];
        
        for (const productWithImage of productsWithImages) {
          const matchKeywords = extractKeywords(productWithImage.name);
          const matchBrandKeywords = productWithImage.brandId ? [productWithImage.brandId.toLowerCase()] : [];
          const matchAllKeywords = [...matchKeywords, ...matchBrandKeywords];
          
          // Check if they share any significant keywords
          const commonKeywords = allKeywords.filter(k => matchAllKeywords.includes(k) && k.length > 4);
          if (commonKeywords.length > 0 && productWithImage.categoryId === productWithoutImage.categoryId) {
            const score = commonKeywords.length / Math.max(allKeywords.length, matchAllKeywords.length);
            if (score > bestScore) {
              bestScore = score;
              bestMatch = productWithImage;
            }
          }
        }
      }
      
      // Sixth try: Match by name similarity only (lower threshold)
      if (!bestMatch) {
        for (const productWithImage of productsWithImages) {
          const score = calculateSimilarity(productWithoutImage.name, productWithImage.name);
          if (score > bestScore && score > 0.15) {
            bestScore = score;
            bestMatch = productWithImage;
          }
        }
      }
      
      // Seventh try: Match by brand only (any product from same brand)
      if (!bestMatch && productWithoutImage.brandId) {
        for (const productWithImage of productsWithImages) {
          if (productWithImage.brandId === productWithoutImage.brandId) {
            bestMatch = productWithImage;
            bestScore = 0.15; // Higher priority than category-only match
            break;
          }
        }
      }
      
      // Eighth try: Match by category only (any product in same category)
      if (!bestMatch && productWithoutImage.categoryId) {
        for (const productWithImage of productsWithImages) {
          if (productWithImage.categoryId === productWithoutImage.categoryId) {
            bestMatch = productWithImage;
            bestScore = 0.1; // Low score but still a match
            break;
          }
        }
      }
      
      if (bestMatch && bestMatch.validImages.length > 0) {
        updates.push({
          product: productWithoutImage,
          match: bestMatch,
          score: bestScore,
          images: bestMatch.validImages,
        });
      } else {
        noMatch.push(productWithoutImage);
      }
    }
    
    console.log(`\n=== MATCHING RESULTS ===\n`);
    console.log(`Found matches: ${updates.length} products`);
    console.log(`No matches found: ${noMatch.length} products\n`);
    
    if (updates.length > 0) {
      console.log('PRODUCTS THAT WILL BE UPDATED:\n');
      updates.forEach((update, index) => {
        console.log(`${index + 1}. ${update.product.name}`);
        console.log(`   → Matched with: ${update.match.name} (similarity: ${(update.score * 100).toFixed(1)}%)`);
        console.log(`   → Will copy ${update.images.length} image(s)`);
        console.log('');
      });
      
      console.log('\n=== UPDATING FIREBASE ===\n');
      
      let successCount = 0;
      let errorCount = 0;
      
      for (const update of updates) {
        try {
          const heroImage = update.images[0];
          const gallery = update.images.length > 1 ? update.images : [heroImage];
          
          await setDoc(
            doc(db, 'products', update.product.id),
            {
              heroImage: heroImage,
              gallery: gallery,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          
          console.log(`✓ Updated "${update.product.name}" with images from "${update.match.name}"`);
          successCount++;
        } catch (error) {
          console.error(`✗ Failed to update "${update.product.name}":`, error.message);
          errorCount++;
        }
      }
      
      console.log(`\n=== UPDATE SUMMARY ===`);
      console.log(`Successfully updated: ${successCount} products`);
      console.log(`Errors: ${errorCount} products`);
    }
    
    if (noMatch.length > 0) {
      console.log(`\n=== PRODUCTS WITHOUT MATCHES (${noMatch.length}) ===`);
      console.log('These products could not be matched with similar products:\n');
      noMatch.forEach((product, index) => {
        console.log(`${index + 1}. ${product.name} (${product.categoryId || 'No category'} / ${product.brandId || 'No brand'})`);
      });
      console.log('\nThese products will need manual image assignment.');
    }
    
    console.log('\nImage copying complete!');
  } catch (error) {
    console.error('Failed to copy images:', error);
    process.exit(1);
  }
}

copyImagesFromSimilarProducts()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

