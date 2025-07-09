# PayPal Integration Setup Guide

## Overview
This guide walks you through setting up PayPal payment integration for Fashai Brand Forge. Note that PayPal is now an optional payment gateway, depending on the `VITE_ACTIVE_PAYMENT_GATEWAY` environment variable. If you intend to use Stripe, you can skip this guide.

## Prerequisites
- PayPal Business Account (or Personal account for testing)
- Access to PayPal Developer Dashboard
- Supabase project with admin access
- Node.js environment for testing

## Step 1: PayPal Developer Account Setup

### 1.1 Create PayPal Developer Account
1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/)
2. Sign in with your PayPal account
3. Create a new application:
   - **Application Name**: "Fashai Brand Forge"
   - **Merchant**: Select your business account
   - **Platform**: Web
   - **Intent**: Capture
   - **Features**: Accept payments, Send payments (for creator payouts)

### 1.2 Get API Credentials
After creating the application, you'll receive:
- **Client ID**: Used for frontend PayPal SDK
- **Client Secret**: Used for server-side API calls
- **Webhook URL**: For payment notifications

## Step 2: Environment Configuration

### 2.1 Frontend Environment Variables
Add these variables to your `.env.local` file:

```env
# PayPal Configuration
VITE_PAYPAL_CLIENT_ID=your_sandbox_client_id
```

### 2.2 Production Environment Variables
For production, update the environment:

```env
# PayPal Production Configuration
VITE_PAYPAL_CLIENT_ID=your_production_client_id
VITE_PAYPAL_CLIENT_SECRET=your_production_client_secret
VITE_PAYPAL_ENVIRONMENT=production
VITE_PAYPAL_WEBHOOK_SECRET=your_production_webhook_secret
```

## Step 3: Database Setup

### 3.1 Run Database Migrations
Execute the PayPal migration to add required tables:

```bash
# If using Supabase CLI
supabase db push

# Or run the migration file directly in Supabase Dashboard
```

### 3.2 Required Tables
The migration creates:
- `creator_payouts` - Tracks creator earnings and PayPal payouts
- `payment_webhook_events` - Logs webhook events for debugging
- Adds PayPal columns to `orders` table
- Creates analytics views

## Step 4: Webhook Configuration

### 4.1 Set Up Webhook Endpoint
1. In PayPal Developer Dashboard, go to your application
2. Navigate to "Webhooks" section
3. Add webhook URL: `https://your-supabase-project.supabase.co/functions/v1/paypal-webhook`
4. Select these events:
   - `CHECKOUT.ORDER.APPROVED`
   - `CHECKOUT.ORDER.COMPLETED`
   - `PAYMENT.CAPTURE.COMPLETED`
   - `PAYMENT.CAPTURE.DENIED`
   - `PAYMENT.CAPTURE.REFUNDED`

### 4.2 Webhook Security
- Enable webhook signature verification in production
- Store webhook secret in environment variables
- Test webhook delivery using PayPal's webhook simulator

## Step 5: Testing PayPal Integration

### 5.1 Sandbox Testing
1. Use sandbox credentials for testing
2. Create test buyer accounts in PayPal sandbox
3. Test payment flows:
   - Order creation
   - Payment capture
   - Webhook processing
   - Creator payouts

### 5.2 Test Scenarios
Test these payment scenarios:
- ✅ Successful payment
- ❌ Failed payment
- 🔄 Pending payment
- 💰 Refund processing
- 👥 Creator payout

## Step 6: Creator Payout System

### 6.1 Enable Mass Payments
1. In PayPal Business Account, enable "PayPal Payouts"
2. Complete business verification if required
3. Set up payout preferences

### 6.2 Payout Configuration
Configure minimum payout amounts and schedules:
- **Minimum Payout**: $10.00 (recommended)
- **Payout Frequency**: Weekly or Monthly
- **Creator Commission**: 75% (25% platform fee)

### 6.3 Process Payouts
Use the creator payout function:

```bash
# Process all pending payouts
curl -X POST "https://your-supabase-project.supabase.co/functions/v1/process-creator-payouts"

# Process specific creator
curl -X POST "https://your-supabase-project.supabase.co/functions/v1/process-creator-payouts?creatorId=user-id"
```

## Step 7: Mobile Optimization

### 7.1 PayPal Mobile SDK
The integration includes mobile-optimized PayPal buttons:
- Touch-friendly button sizes
- Responsive design
- Fast checkout flow
- Apple Pay/Google Pay alternatives

### 7.2 Mobile Testing
Test on various devices:
- iOS Safari
- Android Chrome
- Various screen sizes
- Touch interactions

## Step 8: Analytics and Monitoring

### 8.1 Payment Analytics
Monitor key metrics:
- Total revenue
- Payment success rate
- Average order value
- PayPal transaction volume
- Creator payout status

### 8.2 Error Handling
Implement robust error handling:
- Network failures
- PayPal API errors
- Webhook processing failures
- Database connection issues

## Step 9: Production Deployment

### 9.1 Pre-deployment Checklist
- [ ] PayPal production credentials configured
- [ ] Database migrations applied
- [ ] Webhook endpoints configured
- [ ] SSL certificates valid
- [ ] Environment variables set
- [ ] Error logging enabled

### 9.2 Go Live Process
1. Switch to production PayPal credentials
2. Update webhook URLs to production
3. Test payment flow with real money (small amount)
4. Monitor logs for first few transactions
5. Announce payment system to users

## Step 10: Maintenance and Support

### 10.1 Regular Tasks
- Monitor payment success rates
- Process creator payouts regularly
- Check webhook delivery status
- Update PayPal SDK versions
- Review transaction fees

### 10.2 Support Scenarios
Common issues and solutions:
- **Payment not completing**: Check webhook configuration
- **Creator not receiving payout**: Verify PayPal email address
- **High failure rate**: Check PayPal account status
- **Webhook errors**: Review log files and retry

## Revenue Optimization Tips

### 10.1 Conversion Optimization
- Position PayPal as primary payment method
- Highlight "No PayPal account required"
- Use social proof ("Secure payments by PayPal")
- Optimize button colors and sizes

### 10.2 Creator Retention
- Transparent payout schedules
- Low minimum payout thresholds
- Real-time earnings tracking
- Prompt payout processing

## Security Best Practices

### 10.1 API Security
- Never expose client secrets in frontend
- Use HTTPS for all API calls
- Implement rate limiting
- Validate webhook signatures

### 10.2 Data Protection
- Encrypt sensitive payment data
- Implement proper access controls
- Log security events
- Regular security audits

## Support Resources

### 10.1 PayPal Resources
- [PayPal Developer Documentation](https://developer.paypal.com/docs/)
- [PayPal Sandbox Testing](https://developer.paypal.com/developer/accounts/)
- [PayPal API Reference](https://developer.paypal.com/api/rest/)

### 10.2 Troubleshooting
- Check Supabase function logs
- Review PayPal webhook logs
- Test with PayPal's API tools
- Contact PayPal merchant support

## Success Metrics

Track these KPIs to measure success:
- **Revenue Growth**: Month-over-month revenue increase
- **Payment Success Rate**: Target >95%
- **Creator Satisfaction**: Timely payouts and transparency
- **Mobile Conversion**: Mobile vs desktop payment rates
- **Customer Satisfaction**: Payment experience ratings

---

## Quick Start Commands

```bash
# Install dependencies
npm install

# Set VITE_ACTIVE_PAYMENT_GATEWAY=paypal in your .env.local file

# Start development server
npm run dev

# Test PayPal integration
# 1. Set up environment variables
# 2. Run database migrations
# 3. Test payment flow
# 4. Check webhook delivery

# Deploy to production
npm run build
# Deploy to your hosting platform
```

---

**Note**: This integration enables immediate revenue generation from your AI-powered creative marketplace. With PayPal's global reach and trusted payment processing, you can start monetizing your platform right away while building toward your $5K monthly revenue target.

For questions or support, refer to the PayPal Developer documentation or contact your development team.