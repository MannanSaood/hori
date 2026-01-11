import * as XLSX from 'xlsx';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Generate search suggestions for finding product images
const generateSearchTerms = (productName, brandName, categoryName) => {
  const terms = [];
  
  // Add product name as primary search term
  terms.push(productName);
  
  // Add brand + product name
  if (brandName) {
    terms.push(`${brandName} ${productName}`);
  }
  
  // Add category-specific search terms
  if (categoryName) {
    terms.push(`${productName} ${categoryName}`);
  }
  
  // Add medical/healthcare context
  terms.push(`${productName} medical device`);
  terms.push(`${productName} healthcare equipment`);
  
  return terms.slice(0, 3).join('; ');
};

async function generateImageTemplate() {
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
    const brandIdx = headers.findIndex((h) => h.includes('brand') || h.includes('company') || h.includes('manufacturer'));
    const categoryIdx = headers.findIndex((h) => h.includes('category') || h.includes('type'));
    const idIdx = headers.findIndex((h) => h.includes('id') || h.includes('sku') || h.includes('code'));
    
    if (nameIdx < 0) {
      console.error('Could not find product name column.');
      process.exit(1);
    }
    
    // Process rows and generate template data
    const rows = data.slice(1);
    const templateData = [];
    
    console.log(`\nProcessing ${rows.length} products to generate image template...\n`);
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productName = row[nameIdx]?.toString().trim();
      
      if (!productName) {
        continue;
      }
      
      const productId = row[idIdx]?.toString().trim() || productName.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
      const brandName = brandIdx >= 0 ? row[brandIdx]?.toString().trim() : '';
      const categoryName = categoryIdx >= 0 ? row[categoryIdx]?.toString().trim() : '';
      
      // Generate search suggestions
      const searchTerms = generateSearchTerms(productName, brandName, categoryName);
      
      templateData.push({
        'Product ID': productId,
        'Product Name': productName,
        'Brand': brandName || '',
        'Category': categoryName || '',
        'Search Suggestions': searchTerms,
        'Image 1 (Hero) - Paste URL here': '',
        'Image 2 - Paste URL here': '',
        'Image 3 - Paste URL here': '',
        'All Images (Comma-separated)': '',
        'Notes': '',
      });
      
      if ((i + 1) % 50 === 0) {
        console.log(`✓ Processed ${i + 1} products...`);
      }
    }
    
    // Create new workbook with template data
    const newWorkbook = XLSX.utils.book_new();
    const newWorksheet = XLSX.utils.json_to_sheet(templateData);
    
    // Set column widths for better readability
    const colWidths = [
      { wch: 25 }, // Product ID
      { wch: 40 }, // Product Name
      { wch: 20 }, // Brand
      { wch: 20 }, // Category
      { wch: 50 }, // Search Suggestions
      { wch: 60 }, // Image 1
      { wch: 60 }, // Image 2
      { wch: 60 }, // Image 3
      { wch: 80 }, // All Images
      { wch: 30 }, // Notes
    ];
    newWorksheet['!cols'] = colWidths;
    
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'Product Images');
    
    // Write to file
    const outputPath = join(__dirname, '..', 'public', 'HORI PRODUCT IMAGES.xlsx');
    XLSX.writeFile(newWorkbook, outputPath);
    
    console.log(`\n=== Image Template Generated ===`);
    console.log(`Generated template for ${templateData.length} products`);
    console.log(`Output file: ${outputPath}`);
    console.log('\n📋 INSTRUCTIONS:');
    console.log('1. Open the Excel file: HORI PRODUCT IMAGES.xlsx');
    console.log('2. For each product, use the "Search Suggestions" column to find product images');
    console.log('3. Search on Google Images, manufacturer websites, or medical equipment catalogs');
    console.log('4. Copy image URLs and paste them into the "Image 1", "Image 2", "Image 3" columns');
    console.log('5. OR paste all URLs (comma-separated) in the "All Images" column');
    console.log('6. Save the file and run: npm run update:images');
    console.log('\n💡 TIP: You can also use the "All Images" column to paste multiple URLs at once');
    console.log('   Format: https://image1.com, https://image2.com, https://image3.com');
    
  } catch (error) {
    console.error('Failed to generate image template:', error);
    process.exit(1);
  }
}

generateImageTemplate()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

