import * as XLSX from 'xlsx';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * This script helps import image URLs from various sources into the image Excel file
 * 
 * Supported formats:
 * 1. CSV file with columns: Product Name, Image URL (or Product ID, Image URL)
 * 2. JSON file with array of {productName, imageUrl} or {productId, imageUrl}
 * 3. Text file with format: Product Name|Image URL (one per line)
 */

async function importImagesFromFile() {
  try {
    const imageTemplatePath = join(__dirname, '..', 'public', 'HORI PRODUCT IMAGES.xlsx');
    
    if (!existsSync(imageTemplatePath)) {
      console.error('Image template file not found. Please run: npm run generate:images');
      process.exit(1);
    }
    
    // Read the image template
    console.log('Reading image template file...');
    const templateBuffer = readFileSync(imageTemplatePath);
    const templateWorkbook = XLSX.read(templateBuffer, { type: 'buffer' });
    const templateSheet = templateWorkbook.Sheets[templateWorkbook.SheetNames[0]];
    const templateData = XLSX.utils.sheet_to_json(templateSheet);
    
    console.log(`Found ${templateData.length} products in template`);
    
    // Check for import file
    const importPaths = [
      join(__dirname, '..', 'public', 'product-images.csv'),
      join(__dirname, '..', 'public', 'product-images.json'),
      join(__dirname, '..', 'public', 'product-images.txt'),
    ];
    
    let importData = null;
    let importPath = null;
    
    for (const path of importPaths) {
      if (existsSync(path)) {
        importPath = path;
        console.log(`\nFound import file: ${path}`);
        
        if (path.endsWith('.csv')) {
          const csvBuffer = readFileSync(path);
          const csvWorkbook = XLSX.read(csvBuffer, { type: 'buffer' });
          const csvSheet = csvWorkbook.Sheets[csvWorkbook.SheetNames[0]];
          importData = XLSX.utils.sheet_to_json(csvSheet);
        } else if (path.endsWith('.json')) {
          const jsonContent = readFileSync(path, 'utf-8');
          importData = JSON.parse(jsonContent);
        } else if (path.endsWith('.txt')) {
          const txtContent = readFileSync(path, 'utf-8');
          const lines = txtContent.split('\n').filter(line => line.trim());
          importData = lines.map(line => {
            const [name, ...urlParts] = line.split('|');
            return {
              'Product Name': name?.trim(),
              'Image URL': urlParts.join('|').trim(),
            };
          });
        }
        break;
      }
    }
    
    if (!importData) {
      console.log('\n📋 No import file found. Creating example files...');
      console.log('\nTo import images, create one of these files:');
      console.log('1. public/product-images.csv - CSV with columns: Product Name, Image URL');
      console.log('2. public/product-images.json - JSON array: [{"productName": "...", "imageUrl": "..."}]');
      console.log('3. public/product-images.txt - Text file: Product Name|Image URL (one per line)');
      console.log('\nExample CSV format:');
      console.log('Product Name,Image URL');
      console.log('BIBAP CIRCUIT TUBING,https://example.com/image1.jpg');
      console.log('Bronco Mask Non-Vented-M,https://example.com/image2.jpg');
      console.log('\nExample JSON format:');
      console.log('[{"productName": "BIBAP CIRCUIT TUBING", "imageUrl": "https://example.com/image1.jpg"}]');
      console.log('\nExample TXT format:');
      console.log('BIBAP CIRCUIT TUBING|https://example.com/image1.jpg');
      console.log('Bronco Mask Non-Vented-M|https://example.com/image2.jpg');
      return;
    }
    
    console.log(`\nFound ${importData.length} image entries to import`);
    
    // Match import data to template
    let matchedCount = 0;
    let unmatched = [];
    
    for (const importItem of importData) {
      const productName = importItem['Product Name'] || importItem.productName || importItem.name;
      const productId = importItem['Product ID'] || importItem.productId || importItem.id;
      const imageUrl = importItem['Image URL'] || importItem.imageUrl || importItem.url || importItem.image;
      
      if (!imageUrl) continue;
      
      // Find matching product in template
      const templateItem = templateData.find(item => {
        if (productId && item['Product ID'] === productId) return true;
        if (productName && item['Product Name']?.toLowerCase() === productName?.toLowerCase()) return true;
        return false;
      });
      
      if (templateItem) {
        // Add image URL to the first empty image column
        if (!templateItem['Image 1 (Hero) - Paste URL here']) {
          templateItem['Image 1 (Hero) - Paste URL here'] = imageUrl;
        } else if (!templateItem['Image 2 - Paste URL here']) {
          templateItem['Image 2 - Paste URL here'] = imageUrl;
        } else if (!templateItem['Image 3 - Paste URL here']) {
          templateItem['Image 3 - Paste URL here'] = imageUrl;
        } else {
          // Append to "All Images" column
          const existing = templateItem['All Images (Comma-separated)'] || '';
          templateItem['All Images (Comma-separated)'] = existing 
            ? `${existing}, ${imageUrl}` 
            : imageUrl;
        }
        matchedCount++;
      } else {
        unmatched.push({ productName, productId, imageUrl });
      }
    }
    
    // Update the Excel file
    const newWorkbook = XLSX.utils.book_new();
    const newWorksheet = XLSX.utils.json_to_sheet(templateData);
    
    // Set column widths
    const colWidths = [
      { wch: 25 }, { wch: 40 }, { wch: 20 }, { wch: 20 }, { wch: 50 },
      { wch: 60 }, { wch: 60 }, { wch: 60 }, { wch: 80 }, { wch: 30 },
    ];
    newWorksheet['!cols'] = colWidths;
    
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'Product Images');
    XLSX.writeFile(newWorkbook, imageTemplatePath);
    
    console.log(`\n=== Import Complete ===`);
    console.log(`Matched and imported: ${matchedCount} images`);
    
    if (unmatched.length > 0) {
      console.log(`\n⚠️  Unmatched entries (${unmatched.length}):`);
      unmatched.slice(0, 10).forEach(item => {
        console.log(`  - ${item.productName || item.productId || 'Unknown'}`);
      });
      if (unmatched.length > 10) {
        console.log(`  ... and ${unmatched.length - 10} more`);
      }
    }
    
    console.log(`\n✓ Updated: ${imageTemplatePath}`);
    console.log('\nNext step: Review the file and run: npm run update:images');
    
  } catch (error) {
    console.error('Failed to import images:', error);
    process.exit(1);
  }
}

importImagesFromFile()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

