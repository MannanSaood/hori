import { initializeApp } from 'firebase/app';
import { doc, getFirestore, setDoc, serverTimestamp } from 'firebase/firestore';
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

async function updateProductImages() {
  try {
    console.log('Reading image Excel file...');
    const excelPath = join(__dirname, '..', 'public', 'HORI PRODUCT IMAGES.xlsx');
    const fileBuffer = readFileSync(excelPath);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    
    // Get the first sheet
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
    
    if (data.length < 2) {
      console.log('Excel file appears to be empty or has no headers');
      return;
    }
    
    // First row is headers
    const headers = data[0].map((h) => (h || '').toString().trim().toLowerCase());
    
    // Find column indices
    const idIdx = headers.findIndex((h) => h.includes('id') || h.includes('product id'));
    const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('product name'));
    const heroIdx = headers.findIndex((h) => h.includes('image 1') || h.includes('hero'));
    const image2Idx = headers.findIndex((h) => h.includes('image 2'));
    const image3Idx = headers.findIndex((h) => h.includes('image 3'));
    const allImagesIdx = headers.findIndex((h) => h.includes('all images') || h.includes('comma'));
    
    console.log('Column mapping:', {
      id: idIdx >= 0 ? headers[idIdx] : 'NOT FOUND',
      name: nameIdx >= 0 ? headers[nameIdx] : 'NOT FOUND',
      hero: heroIdx >= 0 ? headers[heroIdx] : 'NOT FOUND',
      image2: image2Idx >= 0 ? headers[image2Idx] : 'NOT FOUND',
      image3: image3Idx >= 0 ? headers[image3Idx] : 'NOT FOUND',
      allImages: allImagesIdx >= 0 ? headers[allImagesIdx] : 'NOT FOUND',
    });
    
    if (idIdx < 0 && nameIdx < 0) {
      console.error('Could not find product ID or name column.');
      process.exit(1);
    }
    
    // Process rows
    const rows = data.slice(1);
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    console.log(`\nProcessing ${rows.length} products...\n`);
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productId = idIdx >= 0 ? row[idIdx]?.toString().trim() : null;
      const productName = nameIdx >= 0 ? row[nameIdx]?.toString().trim() : '';
      
      if (!productId && !productName) {
        console.log(`Row ${i + 2}: Skipping empty row`);
        continue;
      }
      
      try {
        // Get image URLs
        let imageUrls = [];
        
        // Try to get from "All Images" column first
        if (allImagesIdx >= 0 && row[allImagesIdx]) {
          const allImages = row[allImagesIdx].toString().trim();
          imageUrls = allImages.split(',').map(url => url.trim()).filter(url => url.length > 0);
        } else {
          // Otherwise, get individual images
          if (heroIdx >= 0 && row[heroIdx]) imageUrls.push(row[heroIdx].toString().trim());
          if (image2Idx >= 0 && row[image2Idx]) imageUrls.push(row[image2Idx].toString().trim());
          if (image3Idx >= 0 && row[image3Idx]) imageUrls.push(row[image3Idx].toString().trim());
        }
        
        // Filter out empty URLs
        imageUrls = imageUrls.filter(url => url && url.length > 0);
        
        if (imageUrls.length === 0) {
          console.log(`Row ${i + 2}: No images found for "${productName || productId}"`);
          continue;
        }
        
        const heroImage = imageUrls[0];
        const gallery = imageUrls.length > 1 ? imageUrls : [];
        
        // Update product in Firebase
        const productRef = doc(db, 'products', productId || productName.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'));
        
        await setDoc(productRef, {
          heroImage: heroImage,
          gallery: gallery,
          updatedAt: serverTimestamp(),
        }, { merge: true });
        
        console.log(`✓ Row ${i + 2}: Updated images for "${productName || productId}" (${imageUrls.length} images)`);
        successCount++;
      } catch (error) {
        console.error(`✗ Row ${i + 2}: Failed to update "${productName || productId}"`, error.message);
        errors.push({ row: i + 2, name: productName || productId, error: error.message });
        errorCount++;
      }
    }
    
    console.log(`\n=== Update Summary ===`);
    console.log(`Successfully updated: ${successCount} products`);
    console.log(`Errors: ${errorCount} products`);
    
    if (errors.length > 0) {
      console.log('\nErrors:');
      errors.forEach((e) => {
        console.log(`  Row ${e.row}: ${e.name} - ${e.error}`);
      });
    }
    
    console.log('\nUpdate complete!');
  } catch (error) {
    console.error('Failed to update product images:', error);
    process.exit(1);
  }
}

updateProductImages()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });


