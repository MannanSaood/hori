import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/client';

const SizeVariants = ({ sizeVariantIds, currentProductId, categoryId }) => {
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sizeVariantIds || sizeVariantIds.length === 0) {
      setLoading(false);
      return;
    }

    const fetchVariants = async () => {
      try {
        const variantPromises = sizeVariantIds.map(async (variantId) => {
          try {
            const variantDoc = await getDoc(doc(db, 'products', variantId));
            if (variantDoc.exists()) {
              return { id: variantDoc.id, ...variantDoc.data() };
            }
            return null;
          } catch (error) {
            console.error(`Failed to fetch variant ${variantId}:`, error);
            return null;
          }
        });

        const fetchedVariants = (await Promise.all(variantPromises)).filter(Boolean);
        
        // Sort variants by name to maintain consistent order
        fetchedVariants.sort((a, b) => a.name.localeCompare(b.name));
        
        setVariants(fetchedVariants);
      } catch (error) {
        console.error('Failed to fetch size variants:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVariants();
  }, [sizeVariantIds]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white/70 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-sm font-semibold text-gray-900">Available variants</h3>
          <span className="h-1.5 w-1.5 rounded-full bg-[#45C5BE] animate-pulse" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-8 w-16 bg-gray-200 rounded-full animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (variants.length === 0) {
    return null;
  }

  // Extract size from product name for display - more precise to avoid false matches
  const extractSizeLabel = (name) => {
    if (!name) return null;
    
    // Try to extract size patterns in order of specificity
    // Be careful not to match "L" from words like "Large" or "Left"
    const patterns = [
      // Explicit "Size X.X" patterns
      /\bSize\s*(\d+[.\d]*)\b/i,
      /-\s*Size\s*(\d+[.\d]*)\b/i,
      
      // Units at the end (Fr, ML, cm, mm)
      /(\d+[.\d]*)\s*Fr\s*$/i,
      /-\s*(\d+[.\d]*)\s*Fr\s*$/i,
      /(\d+[.\d]*)\s*ML\s*$/i,
      /-\s*(\d+[.\d]*)\s*ML\s*$/i,
      /(\d+[.\d]*)\s*(cm|mm)\s*$/i,
      
      // Size letters ONLY at the end, after dash or space, not part of words
      /-\s*(S|M|L|XL|XXL)\s*$/i, // "- S" or "- L" at end
      /\s+(S|M|L|XL|XXL)\s*$/i, // " S" or " L" at end (but not "Large")
      
      // Full words at the end
      /-\s*(Small|Medium|Large)\s*$/i,
      /\s+(Small|Medium|Large)\s*$/i,
      
      // Special descriptors
      /-\s*(NV|V|Vented|Non-Vented|Non\s*-\s*Vented)\s*$/i,
      /-\s*(Cuffed|Uncuffed)\s*$/i,
      
      // Numbers in parentheses at end (like "Size 1-0" or "BNVL01")
      /\([^)]*(\d+[.\d]*)\)\s*$/i,
    ];
    
    for (const pattern of patterns) {
      const match = name.match(pattern);
      if (match) {
        const extracted = match[1] || match[0].replace(/[-\s()]/g, '').trim();
        // Double-check: if it's just "L", make sure it's not from "Large" or "Left"
        if (extracted === 'L' || extracted === 'l') {
          // Only accept if it's clearly a size indicator (at end, after dash/space)
          const lPattern = /[- ](L|XL|XXL)\s*$/i;
          if (!lPattern.test(name)) {
            continue; // Skip this match, try next pattern
          }
        }
        return extracted;
      }
    }
    
    // Fallback: try to find the last number in the name
    const numericMatches = name.match(/\d+[.\d]*/g);
    if (numericMatches && numericMatches.length > 0) {
      const lastNumber = numericMatches[numericMatches.length - 1];
      // Special case: avoid using "2" from "Easy 2" product families as size
      if (lastNumber === '2' && /easy\s*2/i.test(name)) {
        return null;
      }
      return lastNumber;
    }
    
    return null;
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white/70 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-900 tracking-wide">
            Available variants
          </h3>
          <span className="text-[11px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
            {variants.length} {variants.length === 1 ? 'option' : 'options'}
          </span>
        </div>
        <span className="text-[11px] text-gray-500">
          Tap to switch size
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {variants.map((variant) => {
          const sizeLabel = extractSizeLabel(variant.name);
          const variantPath = `/${categoryId}/${variant.id}`;
          const isCurrent = variant.id === currentProductId;
          
          return (
            <Link
              key={variant.id}
              to={variantPath}
              className={`
                group relative inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all
                ${isCurrent
                  ? 'border-[#136f6a] bg-[#136f6a]/10 text-[#136f6a]'
                  : 'border-gray-300 bg-white text-gray-700 hover:border-[#45C5BE] hover:bg-[#45C5BE]/5 hover:text-[#136f6a]'}
              `}
            >
              {variant.heroImage && (
                <span className="h-6 w-6 rounded-full bg-gray-50 overflow-hidden flex items-center justify-center border border-gray-200">
                  <img
                    src={variant.heroImage}
                    alt={variant.name}
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </span>
              )}
              <div className="flex flex-col items-start">
                <span className={isCurrent ? 'font-semibold' : ''}>
                  {variant.name}
                </span>
                {sizeLabel && (
                  <span className="text-[10px] uppercase tracking-wide text-gray-400">
                    {sizeLabel}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default SizeVariants;

