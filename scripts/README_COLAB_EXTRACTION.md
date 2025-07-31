# Google Colab Printify Catalog Extraction

This guide explains how to extract all 1,000+ Printify products to CSV using Google Colab to avoid timeout issues.

## 🎯 Problem Solved

The existing Supabase edge functions were timing out when trying to refresh the complete catalog with 1,000+ products. Google Colab provides a cloud environment where we can run long-running scripts without timeout constraints.

## 📋 Files Overview

1. **`printify_catalog_extractor.py`** - Main extraction script for Google Colab
2. **`import_csv_to_database.py`** - Import the generated CSV into your database
3. **`test_colab_extraction.py`** - Test script to verify the approach works
4. **`README_COLAB_EXTRACTION.md`** - This instruction guide

## 🚀 Step-by-Step Instructions

### Step 1: Prepare Google Colab

1. Go to [Google Colab](https://colab.research.google.com/)
2. Create a new notebook
3. Upload `printify_catalog_extractor.py` to the Colab environment
4. Install required dependencies:

```python
!pip install requests pandas supabase
```

### Step 2: Configure the Script

1. Open `printify_catalog_extractor.py` in Colab
2. Update these configuration variables:

```python
SUPABASE_URL = "https://your-project.supabase.co"  # Your Supabase URL
SUPABASE_KEY = "your-service-role-key"  # Service role key (not anon key)
```

**Where to find these values:**
- Supabase URL: Project Settings → API → Project URL
- Service Role Key: Project Settings → API → service_role key (keep this secret!)

### Step 3: Run the Extraction

```python
# In Google Colab cell
exec(open('printify_catalog_extractor.py').read())
main()
```

**Expected behavior:**
- Script will run for 30-60 minutes
- Progress updates every 50 products
- Processes 10 products per batch with delays
- Handles errors and retries automatically
- Generates a timestamped CSV file

### Step 4: Download the CSV

1. After completion, check the Colab file browser (left panel)
2. Find the generated CSV file (format: `printify_products_YYYYMMDD_HHMMSS.csv`)
3. Right-click and download the file

### Step 5: Import to Database

1. Download `import_csv_to_database.py` to your local machine
2. Install dependencies locally:
```bash
pip install pandas supabase-py
```

3. Run the import script:
```bash
python import_csv_to_database.py products.csv https://your-project.supabase.co your-service-role-key
```

## 📊 Expected Results

### CSV Output Contains:
- **Basic Info**: ID, title, description, brand, category
- **Availability**: Provider info, availability status
- **Product Data**: Variants, sizes, colors, pricing
- **Print Areas**: Coordinates, surfaces, positioning data
- **Bucketing Data**: Category hints, complexity scores
- **Metadata**: Extraction timestamps, source info

### Database Import:
- Upserts into `printify_product_cache` table
- Handles duplicates automatically
- Batch processing for reliability
- Progress tracking and error reporting

## 🧪 Testing First (Recommended)

Before running the full extraction, test with a small batch:

1. Use the `test_colab_extraction.py` script locally
2. Update the configuration variables
3. Run: `python test_colab_extraction.py`
4. Verify it extracts 5 products successfully

## ⚙️ Configuration Options

### Extraction Settings (in `printify_catalog_extractor.py`):

```python
self.batch_size = 10        # Products per batch
self.batch_delay = 5        # Seconds between batches
self.max_retries = 3        # Retry attempts per request
self.base_delay = 2         # Initial retry delay
```

### Performance Tuning:
- **Faster**: Reduce `batch_delay` to 2-3 seconds
- **More Reliable**: Increase `batch_delay` to 10 seconds
- **Smaller Batches**: Reduce `batch_size` to 5 if getting timeouts

## 🔧 Troubleshooting

### Common Issues:

1. **"Request timed out"**
   - Increase batch delays
   - Reduce batch size
   - Check internet connection

2. **"API returned error"**
   - Verify Supabase credentials
   - Check if edge functions are deployed
   - Ensure service role key has proper permissions

3. **"No products extracted"**
   - Test with smaller batch first
   - Check Supabase function logs
   - Verify API endpoints are working

4. **"Import failed"**
   - Check CSV file format
   - Verify database table exists
   - Ensure service role key has write permissions

### Debugging Steps:

1. **Check Configuration**: Verify URLs and keys are correct
2. **Test Small Batch**: Use the test script first
3. **Check Logs**: Look at Colab output and error messages
4. **Verify Database**: Ensure the table schema matches expectations

## 📈 Expected Performance

- **Total Products**: ~1,000-1,200 products
- **Extraction Time**: 30-60 minutes
- **CSV Size**: ~2-5 MB
- **Success Rate**: 95%+ (some products may fail due to API issues)
- **Import Time**: 2-5 minutes

## 🔄 Next Steps After Import

Once the CSV is imported into your database:

1. **Run Bucketing Analysis**: Use the comprehensive catalog data for the bucketing system
2. **Update Canvas Templates**: Products now have detailed print area data
3. **Verify Data Quality**: Check categories and availability status
4. **Set Up Incremental Updates**: Plan for regular catalog refreshes

## 💡 Alternative Approaches

If Google Colab doesn't work for your setup:

1. **Local Python Script**: Run the extractor locally (may hit timeouts)
2. **Cloud Functions**: Deploy to Google Cloud Functions or AWS Lambda
3. **Server Environment**: Run on a VPS or dedicated server
4. **Batch Scheduling**: Use cron jobs for incremental updates

## 🛡️ Security Notes

- **Keep Service Role Key Secret**: Never commit it to version control
- **Use Environment Variables**: Store credentials securely
- **Rotate Keys Regularly**: Update keys periodically for security
- **Monitor Usage**: Check Supabase logs for unusual activity

## 📞 Support

If you encounter issues:

1. Check the error logs in both Colab and Supabase
2. Verify all configuration values
3. Test with the small batch script first
4. Review the troubleshooting section above

The Google Colab approach should successfully extract all products without the timeout issues we encountered with the edge functions.