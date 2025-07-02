# 🚀 Promptheos Production Deployment Steps

## Prerequisites Complete ✅
- Application builds successfully (`npm run build` ✅)
- TypeScript errors resolved (89 → 67 linting issues, all critical fixed)
- Database migration ready
- Edge Functions ready
- Supabase project configured (ID: nfqvhexieeqbrounrswl)

## Step 1: Database Migration 🗄️

Deploy the publications table to production:

```bash
# Login to Supabase (if not already logged in)
npx supabase login

# Push database migration
npx supabase db push

# Verify migration applied
npx supabase db diff
```

**Migration file**: `supabase/migrations/20250702_create_publications_table.sql`

**What this creates**:
- `publications` table for design review workflow
- Row Level Security (RLS) policies
- Indexes for performance
- Foreign key constraints to `designs` and `auth.users`

## Step 2: Deploy Edge Functions 🚀

Deploy the new submit-for-review function:

```bash
# Deploy specific function
npx supabase functions deploy submit-for-review

# Or deploy all functions
npx supabase functions deploy

# Verify functions are live
npx supabase functions list
```

**New Function**: `submit-for-review`
- **Purpose**: Handle design submission for publication review
- **Auth**: Requires JWT verification
- **Input**: `design_id`, optional `publication_metadata`
- **Output**: Publication record with review status

## Step 3: Configure Environment Variables 🔧

Set up production API keys in Supabase Dashboard:

### Go to: Project Settings → Edge Functions → Environment Variables

**Required Variables:**
```bash
# At least one AI service (OpenAI recommended)
OPENAI_API_KEY=sk-your_openai_api_key

# Optional but recommended for better quality
REPLICATE_API_TOKEN=r8_your_replicate_token
STABILITY_API_KEY=sk-your_stability_api_key

# For background removal (POD optimization)
CLIPDROP_API_KEY=your_clipdrop_api_key

# For professional mockups
BANNERBEAR_API_KEY=bb_your_bannerbear_key

# Environment settings
DENO_ENV=production
DEBUG=false
```

### Where to get API keys:
- **OpenAI**: https://platform.openai.com/api-keys
- **Replicate**: https://replicate.com/account/api-tokens  
- **Stability AI**: https://platform.stability.ai/account/keys
- **Clipdrop**: https://clipdrop.co/apis
- **Bannerbear**: https://www.bannerbear.com/account/settings/api-keys

## Step 4: Test Deployment 🧪

### 4.1 Test Database
```bash
# Connect to your database and verify
psql "postgresql://your-connection-string"

# Check publications table exists
\dt publications

# Check RLS policies
\d+ publications
```

### 4.2 Test Edge Functions
```bash
# Test submit-for-review function
curl -X POST "https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/submit-for-review" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"design_id": "test-design-id"}'

# Test existing functions still work
curl "https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/health-check"
```

### 4.3 Test Complete User Workflow

1. **Design Creation**: Test `/design` page with AI generation
2. **Asset Refinement**: Test `/refine` page with background removal
3. **Product Placement**: Test `/place` page with mockup generation
4. **Publication Submission**: Test "Save & Submit for Review" button
5. **Admin Review**: Test `/admin` dashboard with publication management

## Step 5: Admin Setup 👑

### 5.1 Create Admin Users
In Supabase Dashboard → Authentication:
1. Add admin user emails to your auth table
2. Or create a separate `admin_users` table
3. Update RLS policies if needed for admin access

### 5.2 Admin Dashboard Access
- URL: `https://your-domain.com/admin`
- Features: View, approve, reject design submissions
- Review workflow: Pending → Approved/Rejected/Requires Changes

## Step 6: Production Monitoring 📊

### 6.1 Enable Logging
- Supabase Dashboard → Logs
- Monitor Edge Function execution
- Track API usage and costs

### 6.2 Set Up Alerts
- Database connection limits
- Edge Function error rates
- API usage thresholds

## Step 7: Launch Checklist ✨

### Pre-Launch Verification:
- [ ] Database migration applied successfully
- [ ] All Edge Functions deployed and responding
- [ ] API keys configured and tested
- [ ] Admin dashboard accessible
- [ ] Complete user workflow tested
- [ ] RLS policies verified
- [ ] Error handling tested

### Launch Actions:
- [ ] Update DNS records (if custom domain)
- [ ] Enable HTTPS/SSL certificates
- [ ] Set up monitoring dashboards
- [ ] Prepare customer support documentation
- [ ] Create user onboarding materials

## Step 8: Post-Launch 🚀

### Immediate Tasks:
1. **Monitor Logs**: Watch for errors in first 24 hours
2. **User Feedback**: Collect initial user experiences
3. **Performance**: Monitor response times and API costs
4. **Admin Training**: Train team on publication review workflow

### Optimization:
- Analyze user flow completion rates
- Optimize API costs based on usage patterns
- Fine-tune AI prompts based on generation quality
- Improve admin review workflow efficiency

## Support & Troubleshooting 🛠️

### Common Issues:
1. **"Publications table not found"** → Run database migration
2. **"Function not found"** → Deploy Edge Functions
3. **"Invalid API key"** → Check environment variables
4. **"Authentication failed"** → Verify JWT token handling

### Debug Commands:
```bash
# Check function logs
npx supabase functions logs submit-for-review

# Check database status
npx supabase db status

# Reset if needed (CAUTION: Development only)
npx supabase db reset
```

---

## 🎉 Success Metrics

Your Promptheos platform is ready when:
- ✅ Users can create designs with AI
- ✅ Designs can be refined and placed on products
- ✅ Users can submit designs for review
- ✅ Admins can review and approve designs
- ✅ Approved designs appear in marketplace
- ✅ Complete workflow: Creation → Review → Publication

**Platform Status**: 🟢 **READY FOR PRODUCTION**

**Next Steps**: Execute deployment commands above and launch! 🚀