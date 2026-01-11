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

// Extract base product name (remove size / number variations more broadly)
const extractBaseName = (name) => {
  if (!name) return '';

  // Normalise first - handle case variations and common abbreviations
  let baseName = name.toLowerCase().trim();

  // Normalize common variations
  baseName = baseName
    .replace(/\btuoren\b/gi, 'tuoren') // Normalize Tuoren/TUORen/TUOREN
    .replace(/\bresmed\b/gi, 'resmed') // Normalize ResMed/Resmed
    .replace(/\bfisher\s*&\s*paykel\b/gi, 'fisher paykel')
    .replace(/\bcook\s*medical\b/gi, 'cook medical')
    .replace(/\bendotracheal\b/gi, 'endotracheal')
    .replace(/\btracheotomy\b/gi, 'tracheotomy')
    .replace(/\btracheostomy\b/gi, 'tracheotomy') // Normalize both spellings
    .replace(/\btracheotamy\b/gi, 'tracheotomy') // Handle typo variations
    .replace(/\btracheostamy\b/gi, 'tracheotomy')
    .replace(/\btrachesotamy\b/gi, 'tracheotomy')
    .replace(/\bendobronchial\b/gi, 'endobronchial')
    .replace(/\bendobrochial\b/gi, 'endobronchial') // Handle typo
    .replace(/\bdouble\s*-\s*lumen\b/gi, 'double lumen')
    .replace(/\bdouble\s*lumen\b/gi, 'double lumen')
    .replace(/\breinforced\b/gi, 'reinforced')
    .replace(/\breinfored\b/gi, 'reinforced') // Handle typo
    .replace(/\breinfore\b/gi, 'reinforced')
    .replace(/\bcuffed\b/gi, 'cuffed')
    .replace(/\buncuffed\b/gi, 'uncuffed')
    .replace(/\bnormal\b/gi, 'normal')
    .replace(/\bnasal\b/gi, 'nasal')
    .replace(/\boral\b/gi, 'oral')
    .replace(/\bsuction\b/gi, 'suction')
    .replace(/\binner\s*cannula\b/gi, 'inner cannula')
    .replace(/\bfenestrated\b/gi, 'fenestrated')
    .replace(/\bblockbuster\b/gi, 'blockbuster')
    .replace(/\blma\b/gi, 'lma')
    .replace(/\banesthesia\b/gi, 'anesthesia')
    .replace(/\banesth\b/gi, 'anesthesia')
    .replace(/\bergo\b/gi, 'ergo')
    .replace(/\bmask\b/gi, 'mask')
    .replace(/\btube\b/gi, 'tube')
    .replace(/\btub\b/gi, 'tube') // Handle abbreviation
    .replace(/\bcatheter\b/gi, 'catheter')
    .replace(/\bblade\b/gi, 'blade')
    .replace(/\beasy\s*2\b/gi, 'easy 2')
    .replace(/\beasy2\b/gi, 'easy 2')
    .replace(/\bniv\b/gi, 'niv')
    .replace(/\bneb\b/gi, 'neb')
    .replace(/\bvented\b/gi, 'vented')
    .replace(/\bnon\s*-\s*vented\b/gi, 'non vented')
    .replace(/\bnon\s*vented\b/gi, 'non vented');

  // Remove parentheses content (often contains size / codes)
  baseName = baseName.replace(/\s*\([^)]*\)/g, '');

  // Remove common trailing size descriptors (small/medium/large, S/M/L, etc.)
  baseName = baseName
    .replace(/\s*-\s*size\s*\d+[.\d]*/gi, '')
    .replace(/\s*size\s*\d+[.\d]*/gi, '')
    .replace(/\s*-\s*(small|medium|large|s|m|l|xl|xxl)\s*$/gi, '')
    .replace(/\s*(small|medium|large|s|m|l|xl|xxl)\s*$/gi, '')
    .replace(/\s*-\s*(nv|v|vented|non-vented|non vented)\s*$/gi, '')
    .replace(/\s*-\s*(cuffed|uncuffed)\s*$/gi, '');

  // Remove units with numbers anywhere in the string (Fr, ML, cm, mm)
  baseName = baseName
    .replace(/\b\d+[.\d]*\s*(fr|ml|cm|mm)\b/gi, '')
    .replace(/\b(fr|ml|cm|mm)\s*\d+[.\d]*\b/gi, '');

  // Remove standalone numeric tokens (7.0, 26, 1000, etc.) – these are usually the size
  // But be careful with product codes that might be important
  baseName = baseName.replace(/\b\d+[.\d]*\b/g, '');

  // Normalize punctuation and spacing
  baseName = baseName
    .replace(/[-–—]+/g, ' ') // All dashes to spaces
    .replace(/[_\.,;:]+/g, ' ') // Remove punctuation
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .trim();

  // Remove common prefixes/suffixes that don't affect grouping
  baseName = baseName
    .replace(/^\s*(the|a|an)\s+/i, '') // Remove articles
    .replace(/\s+(the|a|an)\s+$/i, '');

  return baseName;
};

// Extract size/variant label from product name
const extractSize = (name) => {
  if (!name) return null;

  // Try explicit patterns first
  const sizePatterns = [
    /size\s*(\d+[.\d]*)/i,
    /-\s*size\s*(\d+[.\d]*)/i,
    /(\d+[.\d]*)\s*fr\b/i,
    /(\d+[.\d]*)\s*ml\b/i,
    /(\d+[.\d]*)\s*(cm|mm)\b/i,
    /-\s*(s|m|l|xl|xxl)\s*$/i,
    /\s+(s|m|l|xl|xxl)\s*$/i,
    /-\s*(small|medium|large)\s*$/i,
    /\s+(small|medium|large)\s*$/i,
    /-\s*(nv|v|vented|non-vented|cuffed|uncuffed)\s*$/i,
  ];

  for (const pattern of sizePatterns) {
    const match = name.match(pattern);
    if (match) {
      // If we captured a unit like cm/mm, include it
      if (match[2]) {
        return `${match[1]} ${match[2]}`;
      }
      return match[1] || match[0].replace(/[-\s]/g, '').trim();
    }
  }

  // Fallback: use the last numeric token if present
  const numericMatches = name.match(/\d+[.\d]*/g);
  if (numericMatches && numericMatches.length > 0) {
    return numericMatches[numericMatches.length - 1];
  }

  return null;
};

async function groupProductsBySizeVariants() {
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
    
    console.log(`Found ${products.length} products to analyze\n`);
    
    // Group products by base name with fuzzy matching
    const groups = new Map();
    const processedProducts = new Set();
    
    products.forEach((product) => {
      if (processedProducts.has(product.id)) return;
      
      const baseName = extractBaseName(product.name);
      if (!baseName || baseName.length < 3) return; // Skip invalid names
      
      // Try to find existing group with similar base name
      let matchedGroup = null;
      let matchedKey = null;
      
      for (const [key, groupProducts] of groups.entries()) {
        // Check if base names are similar (fuzzy match)
        const similarity = calculateSimilarity(baseName, key);
        if (similarity > 0.85) { // 85% similarity threshold
          matchedGroup = groupProducts;
          matchedKey = key;
          break;
        }
      }
      
      if (matchedGroup) {
        // Add to existing group
        matchedGroup.push({
          ...product,
          extractedSize: extractSize(product.name),
        });
        processedProducts.add(product.id);
      } else {
        // Create new group
        groups.set(baseName, [{
          ...product,
          extractedSize: extractSize(product.name),
        }]);
        processedProducts.add(product.id);
      }
    });
    
    // Helper function to calculate string similarity
    function calculateSimilarity(str1, str2) {
      const longer = str1.length > str2.length ? str1 : str2;
      const shorter = str1.length > str2.length ? str2 : str1;
      if (longer.length === 0) return 1.0;
      
      const distance = levenshteinDistance(longer, shorter);
      return (longer.length - distance) / longer.length;
    }
    
    // Levenshtein distance for fuzzy matching
    function levenshteinDistance(str1, str2) {
      const matrix = [];
      for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
      }
      for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
      }
      for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
          if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
            matrix[i][j] = matrix[i - 1][j - 1];
          } else {
            matrix[i][j] = Math.min(
              matrix[i - 1][j - 1] + 1,
              matrix[i][j - 1] + 1,
              matrix[i - 1][j] + 1
            );
          }
        }
      }
      return matrix[str2.length][str1.length];
    }
    
    // Filter groups that have multiple products (size variants)
    const sizeVariantGroups = [];
    
    groups.forEach((groupProducts, baseName) => {
      if (groupProducts.length > 1) {
        // Sort by extracted size if available
        groupProducts.sort((a, b) => {
          if (a.extractedSize && b.extractedSize) {
            const aNum = parseFloat(a.extractedSize);
            const bNum = parseFloat(b.extractedSize);
            if (!isNaN(aNum) && !isNaN(bNum)) {
              return aNum - bNum;
            }
            return a.extractedSize.localeCompare(b.extractedSize);
          }
          return a.name.localeCompare(b.name);
        });
        
        sizeVariantGroups.push({
          baseName,
          products: groupProducts,
        });
      }
    });
    
    console.log(`Found ${sizeVariantGroups.length} product groups with size variants\n`);
    
    // Update products with size variant links
    let updateCount = 0;
    let errorCount = 0;
    
    for (const group of sizeVariantGroups) {
      const variantIds = group.products.map(p => p.id);
      
      for (const product of group.products) {
        try {
          await setDoc(
            doc(db, 'products', product.id),
            {
              sizeVariants: variantIds.filter(id => id !== product.id), // Exclude self
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          
          updateCount++;
        } catch (error) {
          console.error(`✗ Failed to update "${product.name}":`, error.message);
          errorCount++;
        }
      }
      
      // Log the group
      console.log(`Group: "${group.baseName}" (${group.products.length} variants)`);
      group.products.forEach((p, idx) => {
        const size = p.extractedSize ? ` [Size: ${p.extractedSize}]` : '';
        console.log(`  ${idx + 1}. ${p.name}${size}`);
      });
      console.log('');
    }
    
    console.log(`\n=== UPDATE SUMMARY ===`);
    console.log(`Successfully updated: ${updateCount} products`);
    console.log(`Errors: ${errorCount} products`);
    console.log(`Total groups: ${sizeVariantGroups.length}`);
    
    console.log('\nGrouping complete!');
  } catch (error) {
    console.error('Failed to group products:', error);
    process.exit(1);
  }
}

groupProductsBySizeVariants()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

