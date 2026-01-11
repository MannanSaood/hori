import * as XLSX from 'xlsx';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Unsplash image search terms based on product categories
const categoryImageKeywords = {
  'surgical-devices': ['surgical instruments', 'medical equipment', 'surgery tools'],
  'pediatric-care': ['pediatric care', 'baby medical', 'child healthcare'],
  'respiratory-care': ['respiratory equipment', 'ventilator', 'breathing mask', 'oxygen therapy'],
  'diagnostics': ['medical diagnostic', 'health monitoring', 'medical testing'],
  'uncategorised': ['medical equipment', 'healthcare products'],
};

// Curated Unsplash photo IDs for medical/healthcare products
const medicalPhotoIds = {
  'surgical-devices': [
    '1511174511562-5f7f18b874f8', // Surgical instruments
    '1559757148-5c3507c94536', // Medical tools
    '1582719478250-c89cae4dc85b', // Medical equipment
  ],
  'pediatric-care': [
    '1568387025760-151b0abc0c25', // Pediatric care
    '1559757175-4770b4e0f08c', // Baby medical
    '1576092760551-73d1e3c0c5b0', // Child healthcare
  ],
  'respiratory-care': [
    '1526256262350-7da7584cf5eb', // Respiratory equipment
    '1559757175-4770b4e0f08d', // Ventilator
    '1582719478250-c89cae4dc85b', // Breathing mask
  ],
  'diagnostics': [
    '1583511655826-05700d52f4d9', // Diagnostics
    '1559757175-4770b4e0f08e', // Medical monitoring
    '1576092760551-73d1e3c0c5b0', // Health testing
  ],
  'uncategorised': [
    '1559757148-5c3507c94536', // Medical devices
    '1582719478250-c89cae4dc85b', // Healthcare equipment
    '1511174511562-5f7f18b874f8', // Medical technology
  ],
};

// Generate Unsplash image URLs based on product name and category
const generateImageUrls = (productName, categoryId) => {
  const photoIds = medicalPhotoIds[categoryId] || medicalPhotoIds['uncategorised'];
  
  // Use product name to deterministically select photos
  let hash = 0;
  for (let i = 0; i < productName.length; i++) {
    hash = ((hash << 5) - hash) + productName.charCodeAt(i);
    hash = hash & hash;
  }
  
  // Generate 3 image URLs
  const imageUrls = [];
  
  // Image 1: Primary category image
  const index1 = Math.abs(hash) % photoIds.length;
  imageUrls.push(`https://images.unsplash.com/photo-${photoIds[index1]}?auto=format&fit=crop&w=1200&q=80`);
  
  // Image 2: Secondary category image
  const index2 = (Math.abs(hash) + 1) % photoIds.length;
  imageUrls.push(`https://images.unsplash.com/photo-${photoIds[index2]}?auto=format&fit=crop&w=1200&q=80`);
  
  // Image 3: Tertiary category image
  const index3 = (Math.abs(hash) + 2) % photoIds.length;
  imageUrls.push(`https://images.unsplash.com/photo-${photoIds[index3]}?auto=format&fit=crop&w=1200&q=80`);
  
  return imageUrls;
};

async function generateProductImages() {
  try {
    console.log('Reading Excel file...');
    const excelPath = join(__dirname, '..', 'public', 'HORI PRODUCT LIST.xlsx');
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
    const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('product'));
    const categoryIdx = headers.findIndex((h) => h.includes('category') || h.includes('type'));
    const idIdx = headers.findIndex((h) => h.includes('id') || h.includes('sku') || h.includes('code'));
    
    if (nameIdx < 0) {
      console.error('Could not find product name column.');
      process.exit(1);
    }
    
    // Process rows and generate image data
    const rows = data.slice(1);
    const imageData = [];
    
    console.log(`\nProcessing ${rows.length} products to generate image URLs...\n`);
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productName = row[nameIdx]?.toString().trim();
      
      if (!productName) {
        continue;
      }
      
      const productId = row[idIdx]?.toString().trim() || productName.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
      const categoryName = categoryIdx >= 0 ? row[categoryIdx]?.toString().trim() : '';
      
      // Determine category ID
      let categoryId = 'uncategorised';
      if (categoryName) {
        const normalized = categoryName.toLowerCase().replace(/\s+/g, '-');
        if (normalized.includes('surgical')) categoryId = 'surgical-devices';
        else if (normalized.includes('pediatric') || normalized.includes('neonatal')) categoryId = 'pediatric-care';
        else if (normalized.includes('respiratory') || normalized.includes('ventilator') || normalized.includes('cpap')) categoryId = 'respiratory-care';
        else if (normalized.includes('diagnostic')) categoryId = 'diagnostics';
      } else {
        // Try to infer from product name
        const nameLower = productName.toLowerCase();
        if (nameLower.includes('surgical') || nameLower.includes('scalpel') || nameLower.includes('forceps')) categoryId = 'surgical-devices';
        else if (nameLower.includes('pediatric') || nameLower.includes('neonatal') || nameLower.includes('infant')) categoryId = 'pediatric-care';
        else if (nameLower.includes('respiratory') || nameLower.includes('ventilator') || nameLower.includes('cpap') || nameLower.includes('mask') || nameLower.includes('oxygen')) categoryId = 'respiratory-care';
        else if (nameLower.includes('diagnostic') || nameLower.includes('monitor') || nameLower.includes('test')) categoryId = 'diagnostics';
      }
      
      // Generate image URLs
      const imageUrls = generateImageUrls(productName, categoryId);
      
      imageData.push({
        'Product ID': productId,
        'Product Name': productName,
        'Category': categoryName || categoryId,
        'Image 1 (Hero)': imageUrls[0],
        'Image 2': imageUrls[1],
        'Image 3': imageUrls[2],
        'All Images (Comma-separated)': imageUrls.join(', '),
      });
      
      console.log(`✓ Generated images for: ${productName}`);
    }
    
    // Create new workbook with image data
    const newWorkbook = XLSX.utils.book_new();
    const newWorksheet = XLSX.utils.json_to_sheet(imageData);
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'Product Images');
    
    // Write to file
    const outputPath = join(__dirname, '..', 'public', 'HORI PRODUCT IMAGES.xlsx');
    XLSX.writeFile(newWorkbook, outputPath);
    
    console.log(`\n=== Image Generation Complete ===`);
    console.log(`Generated ${imageData.length} product image entries`);
    console.log(`Output file: ${outputPath}`);
    console.log('\nNext step: Review the Excel file and update image URLs if needed, then run:');
    console.log('  npm run update:images');
    
  } catch (error) {
    console.error('Failed to generate product images:', error);
    process.exit(1);
  }
}

generateProductImages()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

