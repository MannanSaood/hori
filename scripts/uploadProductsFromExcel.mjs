import { initializeApp } from 'firebase/app';
import { collection, doc, getDocs, getFirestore, setDoc, serverTimestamp } from 'firebase/firestore';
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

// Helper function to create slug from name
const createSlug = (name) => {
  if (!name) return '';
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

// Helper function to normalize brand/category names
const normalizeName = (name) => {
  if (!name) return '';
  return name.trim();
};

// Helper function to find or create brand ID
const findBrandId = async (brandName, brandsMap) => {
  if (!brandName) return null;
  const normalized = normalizeName(brandName);
  const existing = brandsMap.find((b) => b.name.toLowerCase() === normalized.toLowerCase());
  if (existing) return existing.id;
  
  // Create new brand if not found
  const brandId = createSlug(normalized);
  const brandData = {
    name: normalized,
    logo: null,
    createdAt: serverTimestamp(),
  };
  
  await setDoc(doc(db, 'brands', brandId), brandData, { merge: true });
  brandsMap.push({ id: brandId, name: normalized });
  console.log(`Created new brand: ${normalized} (${brandId})`);
  return brandId;
};

// Category keyword mapping for smart categorization
const categoryKeywords = {
  'surgical-devices': [
    'surgical', 'surgery', 'scalpel', 'forceps', 'trocar', 'laparoscopic', 'endoscope',
    'endoscopic', 'suture', 'suturing', 'dissector', 'grasper', 'clamp', 'scissors',
    'retractor', 'cannula', 'needle', 'holder', 'instrument', 'disposable', 'sterile',
    'operating', 'procedure', 'surgical kit', 'surgical set', 'surgical device',
  ],
  'pediatric-care': [
    'pediatric', 'paediatric', 'neonatal', 'infant', 'baby', 'child', 'children',
    'pediatric', 'newborn', 'premature', 'nicu', 'picu', 'pediatric care',
    'pediatric device', 'pediatric equipment', 'pediatric solution',
  ],
  'respiratory-care': [
    'respiratory', 'ventilator', 'ventilation', 'cpap', 'bipap', 'oxygen', 'airway',
    'breathing', 'mask', 'nasal', 'cannula', 'tracheostomy', 'suction', 'nebulizer',
    'spirometer', 'respirator', 'breathing circuit', 'airway management', 'ventilation',
  ],
  'diagnostics': [
    'diagnostic', 'diagnosis', 'test', 'testing', 'monitor', 'monitoring', 'imaging',
    'ultrasound', 'x-ray', 'xray', 'ecg', 'ekg', 'blood pressure', 'thermometer',
    'pulse oximeter', 'glucometer', 'analyzer', 'analyzer', 'sensor', 'probe',
    'transducer', 'diagnostic device', 'diagnostic equipment',
  ],
};

// Smart categorization function based on product name and description
const categorizeProduct = (productName, description, categoriesMap) => {
  if (!productName) return null;
  
  const searchText = `${productName} ${description || ''}`.toLowerCase();
  
  // Score each category based on keyword matches
  const categoryScores = {};
  
  for (const [categoryId, keywords] of Object.entries(categoryKeywords)) {
    let score = 0;
    for (const keyword of keywords) {
      if (searchText.includes(keyword)) {
        score += 1;
        // Give more weight to longer/more specific keywords
        if (keyword.length > 6) score += 0.5;
      }
    }
    if (score > 0) {
      categoryScores[categoryId] = score;
    }
  }
  
  // Find the category with the highest score
  const bestCategoryId = Object.keys(categoryScores).reduce((a, b) => 
    categoryScores[a] > categoryScores[b] ? a : b, null
  );
  
  // Verify the category exists in the map
  if (bestCategoryId) {
    const category = categoriesMap.find((c) => c.id === bestCategoryId);
    if (category) {
      return bestCategoryId;
    }
  }
  
  return null;
};

// Helper function to find or create category ID
const findCategoryId = async (categoryName, categoriesMap) => {
  if (!categoryName) return null;
  const normalized = normalizeName(categoryName);
  const existing = categoriesMap.find((c) => c.name.toLowerCase() === normalized.toLowerCase());
  if (existing) return existing.id;
  
  // Create new category if not found
  const categoryId = createSlug(normalized);
  const categoryData = {
    name: normalized,
    description: `Products in the ${normalized} category.`,
    banner: null,
    order: categoriesMap.length + 1,
    createdAt: serverTimestamp(),
  };
  
  await setDoc(doc(db, 'categories', categoryId), categoryData, { merge: true });
  categoriesMap.push({ id: categoryId, name: normalized });
  console.log(`Created new category: ${normalized} (${categoryId})`);
  return categoryId;
};

// Default categories to ensure they exist
const defaultCategories = [
  {
    id: 'surgical-devices',
    name: 'Surgical Devices',
    description: 'Precision instruments and consumables for operating rooms.',
    order: 1,
  },
  {
    id: 'pediatric-care',
    name: 'Pediatric Care',
    description: 'Compassionate solutions tailored for neonatal and pediatric care.',
    order: 2,
  },
  {
    id: 'respiratory-care',
    name: 'Respiratory Care',
    description: 'Ventilators, CPAP, and airway management for critical care.',
    order: 3,
  },
  {
    id: 'diagnostics',
    name: 'Diagnostics',
    description: 'Point-of-care testing and imaging accessories you can rely on.',
    order: 4,
  },
];

async function ensureDefaultCategories(categoriesMap) {
  for (const defaultCat of defaultCategories) {
    const exists = categoriesMap.find((c) => c.id === defaultCat.id);
    if (!exists) {
      const categoryData = {
        name: defaultCat.name,
        description: defaultCat.description,
        banner: null,
        order: defaultCat.order,
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'categories', defaultCat.id), categoryData, { merge: true });
      categoriesMap.push({ id: defaultCat.id, name: defaultCat.name });
      console.log(`Created default category: ${defaultCat.name}`);
    }
  }
}

async function loadExistingData() {
  const brandsSnapshot = await getDocs(collection(db, 'brands'));
  const categoriesSnapshot = await getDocs(collection(db, 'categories'));
  
  const brands = brandsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const categories = categoriesSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  
  // Ensure default categories exist
  await ensureDefaultCategories(categories);
  
  return { brands, categories };
}

async function uploadProductsFromExcel() {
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
    console.log('Headers found:', headers);
    
    // Find column indices
    const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('product'));
    const brandIdx = headers.findIndex((h) => h.includes('brand') || h.includes('company') || h.includes('manufacturer'));
    const categoryIdx = headers.findIndex((h) => h.includes('category') || h.includes('type'));
    const imageIdx = headers.findIndex((h) => h.includes('image') || h.includes('photo') || h.includes('picture'));
    const priceIdx = headers.findIndex((h) => h.includes('price') || h.includes('cost'));
    const descriptionIdx = headers.findIndex((h) => h.includes('description') || h.includes('overview') || h.includes('detail'));
    const idIdx = headers.findIndex((h) => h.includes('id') || h.includes('sku') || h.includes('code'));
    
    console.log('Column mapping:', {
      name: nameIdx >= 0 ? headers[nameIdx] : 'NOT FOUND',
      brand: brandIdx >= 0 ? headers[brandIdx] : 'NOT FOUND',
      category: categoryIdx >= 0 ? headers[categoryIdx] : 'NOT FOUND',
      image: imageIdx >= 0 ? headers[imageIdx] : 'NOT FOUND',
      price: priceIdx >= 0 ? headers[priceIdx] : 'NOT FOUND',
      description: descriptionIdx >= 0 ? headers[descriptionIdx] : 'NOT FOUND',
      id: idIdx >= 0 ? headers[idIdx] : 'NOT FOUND',
    });
    
    if (nameIdx < 0) {
      console.error('Could not find product name column. Please ensure your Excel file has a column with "name" or "product" in the header.');
      process.exit(1);
    }
    
    // Load existing brands and categories
    console.log('Loading existing brands and categories...');
    const { brands, categories } = await loadExistingData();
    const brandsMap = [...brands];
    const categoriesMap = [...categories];
    
    console.log(`Found ${brandsMap.length} existing brands and ${categoriesMap.length} existing categories`);
    
    // Process rows (skip header row)
    const rows = data.slice(1);
    let successCount = 0;
    let errorCount = 0;
    const errors = [];
    
    console.log(`\nProcessing ${rows.length} products...\n`);
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productName = row[nameIdx]?.toString().trim();
      
      if (!productName) {
        console.log(`Row ${i + 2}: Skipping empty row`);
        continue;
      }
      
      try {
        const productId = row[idIdx]?.toString().trim() || createSlug(productName);
        const brandName = brandIdx >= 0 ? row[brandIdx]?.toString().trim() : '';
        const categoryName = categoryIdx >= 0 ? row[categoryIdx]?.toString().trim() : '';
        const imageUrlRaw = imageIdx >= 0 ? row[imageIdx]?.toString().trim() : '';
        const priceText = priceIdx >= 0 ? row[priceIdx]?.toString().trim() : '';
        const description = descriptionIdx >= 0 ? row[descriptionIdx]?.toString().trim() : '';
        
        // Parse image URLs (handle comma-separated or single URL)
        const imageUrls = imageUrlRaw
          ? imageUrlRaw.split(',').map((url) => url.trim()).filter((url) => url.length > 0)
          : [];
        const heroImage = imageUrls.length > 0 ? imageUrls[0] : null;
        const gallery = imageUrls.length > 1 ? imageUrls : (heroImage ? [heroImage] : []);
        
        // Get or create brand and category
        const brandId = brandName ? await findBrandId(brandName, brandsMap) : null;
        
        // First try to use category from Excel, otherwise use smart categorization
        let categoryId = categoryName ? await findCategoryId(categoryName, categoriesMap) : null;
        
        // If no category was provided or found, use smart categorization
        if (!categoryId) {
          const autoCategoryId = categorizeProduct(productName, description, categoriesMap);
          if (autoCategoryId) {
            categoryId = autoCategoryId;
            console.log(`  → Auto-categorized as: ${categoriesMap.find(c => c.id === autoCategoryId)?.name || autoCategoryId}`);
          }
        }
        
        if (!categoryId && categoryName) {
          console.warn(`Row ${i + 2}: Could not create category "${categoryName}"`);
        }
        
        // Build product data
        const productData = {
          name: productName,
          categoryId: categoryId || null,
          brandId: brandId || null,
          heroImage: heroImage,
          gallery: gallery,
          overview: description || `${productName} - Available for inquiry.`,
          highlights: [],
          priceHint: priceText || 'Request a quote',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        
        await setDoc(doc(db, 'products', productId), productData, { merge: true });
        console.log(`✓ Row ${i + 2}: Uploaded "${productName}" (ID: ${productId})`);
        successCount++;
      } catch (error) {
        console.error(`✗ Row ${i + 2}: Failed to upload "${productName}"`, error.message);
        errors.push({ row: i + 2, name: productName, error: error.message });
        errorCount++;
      }
    }
    
    console.log(`\n=== Upload Summary ===`);
    console.log(`Successfully uploaded: ${successCount} products`);
    console.log(`Errors: ${errorCount} products`);
    console.log(`Total brands: ${brandsMap.length}`);
    console.log(`Total categories: ${categoriesMap.length}`);
    
    if (errors.length > 0) {
      console.log('\nErrors:');
      errors.forEach((e) => {
        console.log(`  Row ${e.row}: ${e.name} - ${e.error}`);
      });
    }
    
    console.log('\nUpload complete!');
  } catch (error) {
    console.error('Failed to upload products:', error);
    process.exit(1);
  }
}

uploadProductsFromExcel()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

