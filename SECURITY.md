# 🔒 Security Guide - API Key Management

## ⚠️ CRITICAL: Never Put API Keys in Code!

### ❌ WRONG - Dangerous Approaches:
```typescript
// NEVER DO THIS - Keys exposed in frontend
const OPENAI_API_KEY = "sk-1234567890abcdef"

// NEVER DO THIS - Keys in git repository  
const config = {
  openaiKey: "sk-1234567890abcdef"
}

// NEVER DO THIS - Keys in React components
export const API_KEY = process.env.REACT_APP_OPENAI_KEY
```

### ✅ CORRECT - Secure Approach:

API keys should ONLY exist in **Supabase Edge Functions secrets**:

```bash
# Set secrets in Supabase (these stay on server-side only)
supabase secrets set OPENAI_API_KEY=sk-your-actual-key
supabase secrets set REPLICATE_API_TOKEN=r8_your-actual-token
supabase secrets set STABILITY_API_KEY=sk-your-actual-key
supabase secrets set BANNERBEAR_API_KEY=bb_your-actual-key
```

## 🛡️ Security Architecture

### How Our System Works Securely:

1. **Frontend (React)** - No API keys, only calls Supabase functions
   ```typescript
   // ✅ Safe - No API keys in frontend
   const { data } = await supabase.functions.invoke('create-asset', {
     body: { prompt: 'cat design' }
   })
   ```

2. **Edge Functions** - Access secrets via environment variables
   ```typescript
   // ✅ Safe - Keys only in server environment
   const apiKey = Deno.env.get('OPENAI_API_KEY')
   ```

3. **Database** - User authentication with RLS policies
   ```sql
   -- ✅ Users can only access their own data
   CREATE POLICY "Users can only access own designs" 
   ON designs FOR ALL USING (auth.uid() = user_id);
   ```

## 🔧 Secure Setup Steps

### 1. Install Supabase CLI
```bash
npm install -g supabase
supabase login
```

### 2. Link Your Project
```bash
supabase link --project-ref your-project-id
```

### 3. Set Secrets (Server-Side Only)
```bash
# Required: Choose at least ONE AI service
supabase secrets set OPENAI_API_KEY=sk-your-openai-key

# Optional: Additional AI services  
supabase secrets set REPLICATE_API_TOKEN=r8_your-replicate-token
supabase secrets set STABILITY_API_KEY=sk-your-stability-key

# Optional: Mockup service
supabase secrets set BANNERBEAR_API_KEY=bb_your-bannerbear-key

# Debug mode (optional)
supabase secrets set DEBUG=true
```

### 4. Deploy Functions
```bash
supabase functions deploy
```

### 5. Verify Security
```bash
# Check what secrets are set (values hidden for security)
supabase secrets list
```

## 🕵️ Security Features Built-In

### ✅ Authentication & Authorization
- **User authentication** required for API access
- **Row Level Security (RLS)** - users only access their data
- **API rate limiting** to prevent abuse
- **Request validation** on all endpoints

### ✅ API Key Protection
- **Server-side only** - API keys never leave Supabase Edge Functions
- **Environment isolation** - keys not accessible from frontend
- **Secret rotation** - easy to update keys without code changes
- **Audit logging** - track API usage and costs

### ✅ Data Protection
- **User data isolation** via RLS policies
- **Input sanitization** for all user prompts
- **Error message sanitization** - no sensitive data in errors
- **CORS protection** for API endpoints

## 🚨 Security Checklist

Before going live, ensure:

- [ ] API keys set via `supabase secrets set` (not in code)
- [ ] Edge Functions deployed and tested
- [ ] RLS policies enabled on all tables
- [ ] User authentication working
- [ ] Rate limiting configured
- [ ] Error handling doesn't expose sensitive data
- [ ] CORS properly configured
- [ ] Regular API key rotation planned

## 🔍 Testing Security

### Test API Key Security:
```bash
# Should show secrets exist but hide values
supabase secrets list

# Should work without exposing keys
curl -X POST "https://your-project.supabase.co/functions/v1/create-asset" \
  -H "Authorization: Bearer YOUR_SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "test design"}'
```

### Test Authentication:
```bash
# Should fail without auth token
curl -X POST "https://your-project.supabase.co/functions/v1/create-asset" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "test design"}'
```

## 💡 Security Best Practices

1. **Never commit secrets to git**
2. **Use different API keys for dev/prod**
3. **Monitor API usage and costs regularly**
4. **Rotate API keys quarterly**
5. **Use least-privilege access principles**
6. **Enable Supabase audit logging**
7. **Set up billing alerts on AI services**

## 🆘 If You Accidentally Expose Keys

1. **Immediately revoke** the exposed API key
2. **Generate new** API key from provider
3. **Update** Supabase secrets with new key
4. **Redeploy** Edge Functions
5. **Review** git history and remove any committed keys

---

**✅ SAFE TO USE:** The system architecture keeps your API keys secure on the server-side only!