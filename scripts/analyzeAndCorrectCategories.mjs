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

// Enhanced category keyword mapping with more comprehensive terms
const categoryKeywords = {
  'surgical-devices': [
    // Surgical instruments
    'surgical', 'surgery', 'scalpel', 'forceps', 'trocar', 'laparoscopic', 'endoscope',
    'endoscopic', 'suture', 'suturing', 'dissector', 'grasper', 'clamp', 'scissors',
    'retractor', 'cannula', 'needle', 'holder', 'instrument', 'disposable', 'sterile',
    'operating', 'procedure', 'surgical kit', 'surgical set', 'surgical device',
    // Specific surgical terms
    'biopsy', 'catheter', 'guidewire', 'dilator', 'sheath', 'introducer', 'balloon',
    'stent', 'basket', 'snare', 'grasper', 'stone', 'ureter', 'nephrostomy',
    'cholecystectomy', 'appendectomy', 'cholangio', 'ptis', 'ptcd', 'ercp',
    'bronchoscopy', 'broncho', 'bronco', 'endotracheal', 'tracheostomy',
    'laryngoscope', 'laryngo', 'intubation', 'airway', 'bougie',
    // Medical devices
    'medical device', 'medical equipment', 'surgical equipment',
    // Additional surgical terms
    'anesthesia', 'anesthetic', 'cvc', 'central venous', 'foley', 'fuser', 'infusion',
    'chest drain', 'drainage', 'tamponade', 'radiation protection', 'glove', 'apron',
    'lead', 'pb', 'cathlab', 'hanger', 'rack', 'wall mount',
  ],
  'pediatric-care': [
    'pediatric', 'paediatric', 'neonatal', 'infant', 'baby', 'child', 'children',
    'newborn', 'premature', 'nicu', 'picu', 'pediatric care',
    'pediatric device', 'pediatric equipment', 'pediatric solution',
    'neonatal care', 'infant care', 'child care',
  ],
  'respiratory-care': [
    'respiratory', 'ventilator', 'ventilation', 'cpap', 'bipap', 'oxygen', 'airway',
    'breathing', 'mask', 'nasal', 'cannula', 'tracheostomy', 'suction', 'nebulizer',
    'spirometer', 'respirator', 'breathing circuit', 'airway management', 'ventilation',
    'circuit', 'tubing', 'filter', 'humidifier', 'ventilator', 'respiratory',
    'resmed', 'fisher', 'paykel', 'circuit', 'mask', 'nasal', 'prongs', 'interface',
    'cpap', 'bipap', 'apap', 'pap', 'ventilation', 'breathing', 'respiratory therapy',
    'oxygen therapy', 'airway', 'tracheostomy', 'tracheal', 'endotracheal',
    'endobronchial', 'endobrochial', 'bronchial', 'double-lumen', 'double lumen',
  ],
  'diagnostics': [
    'diagnostic', 'diagnosis', 'test', 'testing', 'monitor', 'monitoring', 'imaging',
    'ultrasound', 'x-ray', 'xray', 'ecg', 'ekg', 'blood pressure', 'thermometer',
    'pulse oximeter', 'glucometer', 'analyzer', 'sensor', 'probe', 'transducer',
    'diagnostic device', 'diagnostic equipment', 'monitoring', 'monitor',
    'vital signs', 'patient monitor', 'ecg', 'ekg', 'spo2', 'nibp', 'ibp',
  ],
};

// Enhanced categorization function with usage-first preference
const categorizeProduct = (productName, description, currentCategoryId) => {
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
        // Extra weight for exact matches
        if (searchText.includes(` ${keyword} `) || searchText.startsWith(`${keyword} `) || searchText.endsWith(` ${keyword}`)) {
          score += 1;
        }
      }
    }
    if (score > 0) {
      categoryScores[categoryId] = score;
    }
  }
  
  const scoredCategories = Object.entries(categoryScores)
    .sort(([, scoreA], [, scoreB]) => scoreB - scoreA);
  
  // Find the category with the highest score
  const bestCategoryId = scoredCategories.length ? scoredCategories[0][0] : null;

  // Usage-first preference: if a product matches both pediatric-care and a
  // usage category (surgical / respiratory / diagnostics), prefer the
  // usage category when scores are close. This avoids almost everything
  // becoming "pediatric" just because the overview mentions pediatric portfolio.
  if (bestCategoryId === 'pediatric-care') {
    const preferredOrder = ['surgical-devices', 'respiratory-care', 'diagnostics'];
    for (const usageCategory of preferredOrder) {
      const usageScore = categoryScores[usageCategory];
      const pediatricScore = categoryScores['pediatric-care'];
      if (usageScore && pediatricScore && usageScore >= pediatricScore - 1) {
        // If a usage category is within 1 point of pediatric, treat it as primary
        return usageCategory;
      }
    }
  }
  
  // If current category has a good score, keep it unless another is significantly better
  if (currentCategoryId && categoryScores[currentCategoryId]) {
    const currentScore = categoryScores[currentCategoryId];
    const bestScore = bestCategoryId ? categoryScores[bestCategoryId] : 0;
    // Only change if new category is at least 2 points better
    if (bestScore <= currentScore + 1.5) {
      return currentCategoryId;
    }
  }
  
  return bestCategoryId;
};

async function analyzeAndCorrectCategories() {
  try {
    console.log('Fetching all products from Firebase...');
    const productsSnapshot = await getDocs(collection(db, 'products'));
    const products = productsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    
    console.log(`Found ${products.length} products to analyze\n`);
    
    const corrections = [];
    const correct = [];
    const uncategorized = [];
    
    for (const product of products) {
      const productName = product.name || '';
      const description = product.overview || '';
      const currentCategoryId = product.categoryId || null;
      
      const suggestedCategoryId = categorizeProduct(productName, description, currentCategoryId);
      
      if (!suggestedCategoryId) {
        uncategorized.push({
          id: product.id,
          name: productName,
          currentCategory: currentCategoryId || 'None',
        });
        continue;
      }
      
      if (currentCategoryId !== suggestedCategoryId) {
        corrections.push({
          id: product.id,
          name: productName,
          currentCategory: currentCategoryId || 'None',
          suggestedCategory: suggestedCategoryId,
        });
      } else {
        correct.push({
          id: product.id,
          name: productName,
          category: currentCategoryId,
        });
      }
    }
    
    console.log('=== CATEGORY ANALYSIS RESULTS ===\n');
    console.log(`✓ Correctly categorized: ${correct.length} products`);
    console.log(`⚠ Needs correction: ${corrections.length} products`);
    console.log(`? Uncategorized: ${uncategorized.length} products\n`);
    
    if (corrections.length > 0) {
      console.log('PRODUCTS THAT NEED CATEGORY CORRECTION:\n');
      corrections.forEach((item, index) => {
        console.log(`${index + 1}. ${item.name}`);
        console.log(`   Current: ${item.currentCategory || 'None'}`);
        console.log(`   Suggested: ${item.suggestedCategory}`);
        console.log('');
      });
      
      console.log('\n=== APPLYING CORRECTIONS ===\n');
      
      let successCount = 0;
      let errorCount = 0;
      
      for (const correction of corrections) {
        try {
          await setDoc(
            doc(db, 'products', correction.id),
            {
              categoryId: correction.suggestedCategory,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          console.log(`✓ Updated "${correction.name}" → ${correction.suggestedCategory}`);
          successCount++;
        } catch (error) {
          console.error(`✗ Failed to update "${correction.name}":`, error.message);
          errorCount++;
        }
      }
      
      console.log(`\n=== CORRECTION SUMMARY ===`);
      console.log(`Successfully updated: ${successCount} products`);
      console.log(`Errors: ${errorCount} products`);
    }
    
    if (uncategorized.length > 0) {
      console.log('\n=== UNCATEGORIZED PRODUCTS ===');
      console.log('These products could not be automatically categorized:\n');
      uncategorized.forEach((item, index) => {
        console.log(`${index + 1}. ${item.name} (Current: ${item.currentCategory})`);
      });
      console.log('\nPlease manually review and categorize these products.');
    }
    
    console.log('\nAnalysis complete!');
  } catch (error) {
    console.error('Failed to analyze and correct categories:', error);
    process.exit(1);
  }
}

analyzeAndCorrectCategories()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

