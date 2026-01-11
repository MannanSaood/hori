# Product Image Guide

This guide explains how to find and add real product images to your catalog.

## Quick Start

1. **Generate the template**: `npm run generate:images`
2. **Find and add images** (see methods below)
3. **Update Firebase**: `npm run update:images`

## Methods to Find Product Images

### Method 1: Manual Entry (Recommended for accuracy)

1. Open `HORI PRODUCT IMAGES.xlsx`
2. For each product, use the "Search Suggestions" column
3. Search on:
   - **Google Images**: Search the suggested terms
   - **Manufacturer websites**: Visit brand websites (ResMed, Tuoren, etc.)
   - **Medical equipment catalogs**: Check distributor websites
   - **Product datasheets**: Often include product photos
4. Copy image URLs (right-click image → "Copy image address")
5. Paste into the "Image 1", "Image 2", "Image 3" columns
6. Save the file

### Method 2: Bulk Import from File

If you have a list of image URLs:

1. Create a file in `public/` folder:
   - `product-images.csv` (CSV format)
   - `product-images.json` (JSON format)
   - `product-images.txt` (Text format)

2. **CSV Format** (`product-images.csv`):
   ```csv
   Product Name,Image URL
   BIBAP CIRCUIT TUBING,https://example.com/image1.jpg
   Bronco Mask Non-Vented-M,https://example.com/image2.jpg
   ```

3. **JSON Format** (`product-images.json`):
   ```json
   [
     {"productName": "BIBAP CIRCUIT TUBING", "imageUrl": "https://example.com/image1.jpg"},
     {"productName": "Bronco Mask Non-Vented-M", "imageUrl": "https://example.com/image2.jpg"}
   ]
   ```

4. **Text Format** (`product-images.txt`):
   ```
   BIBAP CIRCUIT TUBING|https://example.com/image1.jpg
   Bronco Mask Non-Vented-M|https://example.com/image2.jpg
   ```

5. Run: `npm run import:images`

### Method 3: Using Image Search Tools

#### Google Images Search
1. Go to [Google Images](https://images.google.com)
2. Search using the "Search Suggestions" from the Excel file
3. Filter by "Large" size for better quality
4. Right-click → "Copy image address"
5. Paste into Excel

#### Manufacturer Websites
- **ResMed**: https://www.resmed.com
- **Tuoren**: Check distributor websites
- **Other brands**: Search for official websites

#### Medical Equipment Distributors
- Check major medical equipment supplier websites
- They often have product catalogs with images

## Image Requirements

- **Format**: JPG, PNG, WebP
- **Size**: Recommended 1200px width or larger
- **Quality**: Clear, professional product photos
- **Content**: Actual product images (not stock photos)

## Excel File Structure

The `HORI PRODUCT IMAGES.xlsx` file contains:

- **Product ID**: Unique identifier (auto-filled)
- **Product Name**: Product name (auto-filled)
- **Brand**: Brand name (auto-filled)
- **Category**: Category (auto-filled)
- **Search Suggestions**: Suggested search terms
- **Image 1 (Hero)**: Primary product image
- **Image 2**: Secondary product image
- **Image 3**: Tertiary product image
- **All Images**: Comma-separated URLs (alternative to individual columns)
- **Notes**: Optional notes

## Workflow

1. **Generate Template**
   ```bash
   npm run generate:images
   ```

2. **Add Images** (choose one method above)

3. **Import from File** (if using bulk import)
   ```bash
   npm run import:images
   ```

4. **Update Firebase**
   ```bash
   npm run update:images
   ```

## Tips

- **Start with high-priority products**: Focus on best-selling items first
- **Use manufacturer websites**: Most reliable source for accurate product images
- **Check product codes**: Some products have model numbers that help find exact matches
- **Save as you go**: Don't lose your work - save the Excel file frequently
- **Verify URLs**: Make sure image URLs are accessible and not broken

## Troubleshooting

**Images not showing after update?**
- Check that URLs are accessible (open in browser)
- Ensure URLs are direct image links (not page URLs)
- Verify product IDs match between files

**Import not matching products?**
- Check product names match exactly (case-sensitive)
- Use Product ID instead of Product Name for better matching
- Check the console output for unmatched entries

## Next Steps

After adding images:
1. Review the Excel file
2. Run `npm run update:images` to push to Firebase
3. Check your website to verify images display correctly

